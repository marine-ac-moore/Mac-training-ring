import { spawn } from "node:child_process";
import { createCalendarEvent } from "@/lib/gcal";
import { deductFromTruck } from "@/lib/inventory";
import { nasGuard, resolveVessel } from "@/lib/nas";
import {
  buildDescription,
  eventTitle,
  TECH_COLOR,
  type Paperwork,
} from "@/lib/paperwork";
import { buildTechSystem, FILE_PAPERWORK_MARKER } from "@/lib/tech-ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 240;

const CLAUDE_TIMEOUT_MS = 180_000;
const MAX_HISTORY = 12;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function runClaude(system: string, prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const bin = process.env.CLAUDE_BIN || "claude";
    // Tools are enabled but read-only and internal-only: the KB lives on the
    // NAS, and this endpoint is reachable only inside the tailnet.
    const child = spawn(
      bin,
      [
        "-p",
        "--system-prompt", system,
        "--allowedTools", "Read,Grep,Glob",
        "--disallowedTools", "Bash,Write,Edit,WebSearch,WebFetch,Task",
        "--max-turns", "15",
        prompt,
      ],
      { timeout: CLAUDE_TIMEOUT_MS, killSignal: "SIGKILL", cwd: process.cwd() },
    );
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", (e) => reject(e));
    child.on("close", (code) => {
      if (code === 0) resolve(out.trim());
      else reject(new Error(err.trim() || `assistant exited with code ${code}`));
    });
  });
}

/** Pull a file_paperwork action block out of the reply, if present. */
function extractPaperwork(reply: string): { clean: string; paperwork: Paperwork | null } {
  const idx = reply.indexOf(FILE_PAPERWORK_MARKER);
  if (idx === -1) return { clean: reply, paperwork: null };
  const rest = reply.slice(idx + FILE_PAPERWORK_MARKER.length);
  const end = rest.indexOf("```");
  if (end === -1) return { clean: reply, paperwork: null };
  try {
    const paperwork = JSON.parse(rest.slice(0, end).trim()) as Paperwork;
    const clean = (reply.slice(0, idx) + rest.slice(end + 3)).trim();
    return { clean, paperwork };
  } catch {
    return { clean: reply, paperwork: null };
  }
}

async function filePaperwork(p: Paperwork): Promise<string> {
  if (!p.vessel?.trim() || !p.date || !p.jobDescription?.trim() || !p.jobHours?.trim()) {
    return "⚠️ Couldn't file — missing boat, date, job time, or description. Tell me what's missing and we'll retry.";
  }
  if (!Array.isArray(p.parts)) p.parts = [];

  // Boat-name resolution — same no-silent-create rule as the forms.
  try {
    const res = await nasGuard(resolveVessel(p.vessel));
    if (res.kind === "exact") {
      p.vessel = res.name;
    } else if (res.kind === "suggest") {
      return `⚠️ Not filed yet — "${p.vessel}" isn't a boat folder we have. Close matches: ${res.suggestions.join(", ")}. Tell me which one (or say it's a brand-new boat).`;
    }
    // kind "new": allow — the calendar event still files; folder creation
    // happens only when photos are added with explicit confirmation.
  } catch {
    // NAS unreachable — don't block calendar filing.
  }

  const created = await createCalendarEvent({
    title: eventTitle(p),
    description: buildDescription(p),
    startISO: `${p.date}T${p.startTime || "09:00"}:00`,
    endISO: `${p.date}T${p.endTime || "10:00"}:00`,
    colorId: TECH_COLOR[p.tech],
  });

  let invNote = "";
  try {
    const deducted = await deductFromTruck(p.tech, p.parts);
    if (deducted.length) {
      invNote =
        " Truck inventory: " +
        deducted.map((d) => `${d.qty}x ${d.name} (${d.nowOnHand} left)`).join(", ") +
        ".";
    }
  } catch (e) {
    console.error("tech chat: inventory deduct failed", e);
  }

  return `✅ Filed: "${eventTitle(p)}" on ${p.date}.${invNote} (event ${created.id.slice(0, 8)}…)`;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { messages?: ChatMessage[]; tech?: string };
    const messages = (body.messages ?? []).slice(-MAX_HISTORY);
    if (messages.length === 0) {
      return Response.json({ error: "No messages provided." }, { status: 400 });
    }
    const tech = body.tech === "brandon" ? "brandon" : body.tech === "edgar" ? "edgar" : "other";
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

    const system = await buildTechSystem(tech, today);
    const transcript = messages
      .map((m) => `${m.role === "user" ? "Tech" : "Assistant"}: ${m.content}`)
      .join("\n\n");

    const raw = await runClaude(system, transcript);
    const { clean, paperwork } = extractPaperwork(raw);

    let reply = clean;
    if (paperwork) {
      try {
        const outcome = await filePaperwork(paperwork);
        reply = `${clean}\n\n${outcome}`.trim();
      } catch (e) {
        console.error("tech chat: paperwork filing failed", e);
        reply = `${clean}\n\n⚠️ Filing failed — the calendar couldn't be reached. Nothing was saved; try again or use the paperwork form.`.trim();
      }
    }
    return Response.json({ reply });
  } catch (e) {
    console.error("tech chat failed", e);
    return Response.json(
      { error: "The tech assistant is unavailable right now — use the paperwork form, or call the office." },
      { status: 500 },
    );
  }
}
