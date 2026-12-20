"use client";
import { useState, useEffect, type FormEvent } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Button } from "../components/ui/button";
import Cases from "./cases";
import Link from "next/link";
let instance: SupabaseClient | undefined;
function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error("Missing configuration");
  return (instance ??= createClient(url, key));
}
export function Account({ signup = false }: { signup?: boolean }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const credentials = {
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    };
    setBusy(true);
    setMessage("");
    try {
      const auth = client().auth;
      const { data, error } = signup
        ? await auth.signUp({
            ...credentials,
            options: { emailRedirectTo: location.origin + "/dashboard" },
          })
        : await auth.signInWithPassword(credentials);
      if (error) {
        setMessage(
          error.status === 429
            ? "Too many requests. Please wait before retrying."
            : signup
              ? "Could not register. Check your details or try signing in."
              : "Sign-in failed. Check your email, password and email confirmation.",
        );
        return;
      }
      if (data.session) window.location.replace("/dashboard");
      else
        setMessage(
          "Check your email for a confirmation link. Then return here to sign in.",
        );
    } catch {
      setMessage("Authentication is unavailable. Try again later.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="box">
      <h1>{signup ? "Create account" : "Sign in"}</h1>
      <p>
        {signup
          ? "Set up your ReproProof workspace."
          : "Access your ReproProof workspace."}
      </p>
      <form method="post" onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength={signup ? 8 : 1}
            autoComplete={signup ? "new-password" : "current-password"}
            required
          />
        </label>
        {!signup && <Link className="under" href="/forgot-password">Forgot password?</Link>}
        {signup && <p className="text-sm">Use at least 8 characters.</p>}
        <p role="status" className="my-4 text-sm">
          {message}
        </p>
        <Button disabled={busy}>
          {busy ? "Working…" : signup ? "Create account" : "Sign in"}
        </Button>
      </form>
      <Link className="under" href={signup ? "/login" : "/register"}>
        {signup ? "Already registered? Sign in" : "Create an account"}
      </Link>
    </section>
  );
}
export function Dashboard() {
  const [email, show] = useState(""),
    [failed, fail] = useState(false);
  useEffect(() => {
    let live = true,
      unsubscribe = () => {};
    async function check() {
      try {
        const auth = client().auth;
        let verified = "";
        const { data } = auth.onAuthStateChange((event, session) => {
          if (
            event === "SIGNED_IN" &&
            verified &&
            session?.user.id !== verified
          )
            window.location.reload();
          if (event === "SIGNED_OUT") window.location.replace("/login");
        });
        unsubscribe = () => data.subscription.unsubscribe();
        const res = await auth.getUser();
        if (!live) return;
        if (
          res.error?.status === 0 ||
          (res.error?.status && res.error.status >= 500)
        ) {
          fail(true);
          return;
        }
        if (!res.data.user) {
          window.location.replace("/login");
          return;
        }
        verified = res.data.user.id;
        show(res.data.user.email || "Signed in");
      } catch {
        if (live) fail(true);
      }
    }
    check();
    return () => {
      live = false;
      unsubscribe();
    };
  }, []);
  return (
    <section className="box">
      {failed ? (
        <>
          <h1>Session unavailable</h1>
          <Link href="/login">Back to sign in</Link>
        </>
      ) : !email ? (
        <p role="status">Checking your session…</p>
      ) : (
        <>
          <h1>My cases</h1>
          <p className="break-all">{email}</p>
          <Cases key={email} auth={client().auth} owner={email} />
          <button
            className="under"
            onClick={async () => {
              const { error } = await client().auth.signOut({ scope: "local" });
              if (error) fail(true);
            }}
          >
            Sign out
          </button>
        </>
      )}
    </section>
  );
}
