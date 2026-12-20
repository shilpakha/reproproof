"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { Button } from "../components/ui/button";

function temporaryClient(callback: boolean) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error("Missing configuration");
  return createClient(url, key, {
    auth: {
      storageKey: "reproproof-recovery",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: callback,
      flowType: "implicit",
    },
  });
}

const limited = "Too many requests. Wait a few minutes before trying again.";

export function ForgotPassword() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [busy, lock] = useState(false);
  const [message, say] = useState("");
  const [sent, done] = useState(false);
  const client = useRef<SupabaseClient | null>(null);
  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    lock(true);
    say("");
    try {
      client.current ??= temporaryClient(false);
      const { error } = await client.current.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/login",
      });
      if (error?.status === 429) say(limited);
      else if (error && error.code !== "user_not_found")
        say("Could not request a reset email. Please try again later.");
      else done(true);
    } catch {
      say("Password recovery is unavailable. Please try again later.");
    } finally {
      lock(false);
    }
  }
  return (
    <section className="box">
      <h1>{sent ? "Check your email" : "Forgot password?"}</h1>
      {sent ? (
        <>
          <p role="status">
            If an account exists for that address, you’ll receive a password
            reset link. Check your spam folder and use the latest email.
          </p>
          <button className="under" onClick={() => done(false)}>
            Try another email
          </button>
        </>
      ) : (
        <>
          <p>
            Enter the email you used for ReproProof. We’ll send a link to reset
            your password.
          </p>
          <form method="post" onSubmit={request}>
            <label>
              Email
              <input
                disabled={!mounted}
                type="email"
                name="email"
                autoComplete="email"
                required
              />
            </label>
            <p role="status" className="my-4 text-sm">
              {message}
            </p>
            <Button disabled={!mounted || busy}>
              {busy ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        </>
      )}
      <Link className="under" href="/login">
        Back to sign in
      </Link>
    </section>
  );
}

export function Recovery({ children }: { children: ReactNode }) {
  const [state, change] = useState<
    "normal" | "checking" | "expired" | "ready" | "done"
  >("normal");
  const [email, identify] = useState("");
  const [busy, lock] = useState(false);
  const [message, say] = useState("");
  const client = useRef<SupabaseClient | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.get("type") !== "recovery" && !params.has("error")) return;
    if (client.current) return;
    const clear = () =>
      history.replaceState(history.state, "", location.pathname);
    if (
      params.has("error") ||
      !params.get("access_token") ||
      !params.get("refresh_token")
    ) {
      clear();
      change("expired");
      return;
    }
    change("checking");
    async function verify() {
      try {
        const isolated = temporaryClient(true);
        client.current = isolated;
        // Supabase processes the recovery fragment and verifies it with Auth.
        const { data, error } = await isolated.auth.getSession();
        if (
          error ||
          !data.session?.user.email ||
          !data.session.expires_at ||
          data.session.expires_at <= Date.now() / 1000
        ) {
          change("expired");
          return;
        }
        identify(data.session.user.email);
        change("ready");
      } catch {
        change("expired");
      } finally {
        clear();
      }
    }
    void verify();
  }, []);

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) {
      say("Passwords do not match.");
      return;
    }
    if (!client.current || state !== "ready" || busy) return;
    lock(true);
    say("");
    try {
      const auth = client.current.auth;
      const { error } = await auth.updateUser({ password });
      if (error) {
        if (
          error.status === 401 ||
          error.status === 403 ||
          error.code === "session_not_found"
        )
          change("expired");
        else if (error.status === 429) say(limited);
        else if (error.code === "same_password")
          say("Choose a password different from your current one.");
        else
          say(
            "Could not update your password. Try a stronger password or request a new link.",
          );
        return;
      }
      client.current = null;
      change("done");
      await auth.signOut({ scope: "local" }).catch(() => {});
    } catch {
      say("Could not update your password. Please try again.");
    } finally {
      lock(false);
    }
  }
  if (state === "normal") return children;
  return (
    <section className="box">
      {state === "checking" && <p role="status">Checking your reset link…</p>}
      {state === "expired" && (
        <>
          <h1>Link unavailable</h1>
          <p>This email link may have expired or already been used.</p>
          <a className="under" href="/forgot-password">
            Request a new reset link
          </a>
        </>
      )}
      {state === "ready" && (
        <>
          <h1>Reset password</h1>
          <p className="break-all">Choose a new password for {email}.</p>
          <form onSubmit={update}>
            <label>
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <p className="text-sm">Use at least 8 characters.</p>
            <label>
              Confirm password
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <p role="status" className="my-4 text-sm">
              {message}
            </p>
            <Button disabled={busy}>
              {busy ? "Updating…" : "Update password"}
            </Button>
          </form>
        </>
      )}
      {state === "done" && (
        <>
          <h1>Password updated</h1>
          <p>Sign in with your new password.</p>
        </>
      )}
      <a className="under" href="/login">
        Back to sign in
      </a>
    </section>
  );
}
