import "@fontsource-variable/inter";
import "./globals.css";
import Link from "next/link";
import { buttonVariants } from "../components/ui/button";
export const metadata = {
  title: "ReproProof · Browser regression testing",
  description:
    "Explore how a browser recording becomes a shorter Playwright regression test.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <nav className="wrap flex items-center justify-between">
            <Link className="brand" href="/">
              <img alt="" width="34" height="34" src="/icon.svg" />
              ReproProof
            </Link>
            <div className="flex items-center gap-7 text-sm font-medium">
              <Link className="desktop" href="/demo">
                Interactive demo
              </Link>
              <a
                className="desktop"
                href="https://github.com/shilpakha/reproproof"
              >
                GitHub
              </a>
              <Link
                href="/dashboard"
                className={buttonVariants({ size: "sm", variant: "outline" })}
              >
                Workspace
              </Link>
            </div>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="wrap flex justify-between flex-wrap gap-4">
          <span>ReproProof · Codex Build Challenge</span>
          <Link href="/login">Sign in</Link>
        </footer>
      </body>
    </html>
  );
}
