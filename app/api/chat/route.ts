import { spawn } from "node:child_process";
import { buildSystemContext } from "@/lib/ai-context";
import { LANG_NAME, isLang } from "@/lib/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_HISTORY = 8;
const CLAUDE_TIMEOUT_MS = 90_000;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Unexpected error";
}

/**
 * Runs the prompt through the local `claude` CLI (subscription auth) for testing.
 * Production should swap this for the Anthropic API with a funded key + prompt
 * caching — the rest of the route stays the same.
 */
function runClaude(system: string, prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const bin = process.env.CLAUDE_BIN || "claude";
    // --system-prompt REPLACES the CLI's default coding-agent persona, so the
    // model answers purely as the Marine A/C & Moore assistant (no tool/agent meta).
    const child = spawn(bin, ["-p", "--system-prompt", system, prompt], {
      timeout: CLAUDE_TIMEOUT_MS,
      killSignal: "SIGKILL",
    });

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

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      messages?: ChatMessage[];
      lang?: string;
    };
    const messages = body.messages;
    const lang = body.lang && isLang(body.lang) ? body.lang : "en";

    if (!Array.isArray(messages) || messages.length === 0) {
      return Response.json({ error: "No messages provided." }, { status: 400 });
    }

    const transcript = messages
      .slice(-MAX_HISTORY)
      .map(
        (m) =>
          `${m.role === "user" ? "Customer" : "Assistant"}: ${m.content}`,
      )
      .join("\n\n");

    let system = buildSystemContext();
    if (lang !== "en") {
      system += `\n\nIMPORTANT: The customer's selected language is ${LANG_NAME[lang]}. Reply ENTIRELY in ${LANG_NAME[lang]}, even though the knowledge above is written in English. Keep equipment fault codes (e.g. HPF, LPF, LC) in their original letters, and keep the phone number as-is.`;
    }

    const reply = await runClaude(system, transcript);
    return Response.json({ reply });
  } catch (error: unknown) {
    return Response.json(
      { error: getErrorMessage(error) },
      { status: 500 },
    );
  }
}
