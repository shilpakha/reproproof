import { Recovery } from "./recovery";
import {
  ArrowRight,
  Play,
  Scissors,
  MousePointerClick,
  ListChecks,
  Route,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "../components/ui/button";
import Replay from "./replay";
export default function Home() {
  return (
    <Recovery>
      <div className="field">
        <div className="wrap hero">
          <div>
            <div className="eyebrow">
              <Route size={17} /> BROWSER REGRESSION TESTING
            </div>
            <h1>
              Reproduce the bug.
              <br />
              <em>Prove the fix.</em>
            </h1>
            <p className="lead">
              Turn a browser recording into a shorter Playwright test. See which
              steps trigger the bug and check the fix against the same test.
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link href="/demo" className={buttonVariants()}>
                <Play size={16} fill="currentColor" /> Explore demo
              </Link>
              <Link
                className={buttonVariants({ variant: "outline" })}
                href="/register"
              >
                Create account <ArrowRight size={17} />
              </Link>
            </div>
            <p className="mt-4 text-sm">Try the sample without signing in.</p>
          </div>
          <Replay compact />
        </div>
      </div>
      <div className="wrap features">
        {[MousePointerClick, Scissors, ListChecks].map((Icon, i) => (
          <div key={i}>
            <div className="flex items-center gap-3">
              <Icon color="#5b36d5" size={22} />
              <h2>
                {
                  [
                    "Record the failure",
                    "Remove extra steps",
                    "Compare the results",
                  ][i]
                }
              </h2>
            </div>
            <p>
              {
                [
                  "Capture the actions and the value you expected to see.",
                  "Keep a shorter sequence only when it triggers the same mismatch.",
                  "Check five runs on each revision, including every failed attempt.",
                ][i]
              }
            </p>
          </div>
        ))}
      </div>
    </Recovery>
  );
}
