"use client";

import type { RigCalls as Need } from "@/lib/apprentice/types";
import { fmtCallDate, type RigCall } from "./rig-calls";

interface RigCallsProps {
  need: Need;
  calls: RigCall[];
  tech: string;
  fromServer: boolean;
}

/** The tech's Service calls for one worksheet task, pulled from the shop server. */
export function RigCalls({ need, calls, tech, fromServer }: RigCallsProps): React.ReactElement {
  const met = calls.length >= need.n;
  const hint = !tech.trim()
    ? "Put your name in at the top so your calls can be matched to you."
    : !fromServer
      ? "Shop server not reachable. Your calls will show when it is."
      : calls.length === 0
        ? `No ${need.sim} Service calls under your name yet. Open the rig, work them, then come back here.`
        : null;

  return (
    <div className="mt-3 pl-7" aria-label={`${need.sim} service calls`}>
      <p className={`text-xs font-semibold ${met ? "text-aqua" : "text-muted"}`}>
        {Math.min(calls.length, need.n)} of {need.n} {need.sim} calls worked{met ? " · ready to tick off" : ""}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {calls.length > 0 && (
        <ol className="mt-2 space-y-1 text-xs text-ink-soft">
          {calls.map((c, i) => (
            <li key={`${c.at}-${i}`} className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-muted">{i + 1}.</span>
              <span className="font-semibold text-ink">{c.unit}</span>
              <span>{c.fault}</span>
              <span className={c.ok ? "font-semibold text-aqua" : "font-semibold text-coral"}>{c.ok ? "Correct" : "Missed"}</span>
              {c.strikes > 0 && <span className="text-coral">{c.strikes} strike{c.strikes === 1 ? "" : "s"}</span>}
              <span className="text-muted">{fmtCallDate(c.at)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
