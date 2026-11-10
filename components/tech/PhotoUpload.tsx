"use client";

import { useEffect, useRef, useState } from "react";

const field =
  "w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-aqua/50";
const label = "mb-1 block text-[13px] font-semibold text-ink-soft";

export function PhotoUpload(): React.ReactElement {
  const [vessels, setVessels] = useState<string[]>([]);
  const [vessel, setVessel] = useState("");
  const [folder, setFolder] = useState<"evidence" | "spec" | "job">("evidence");
  const [folderName, setFolderName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [resolution, setResolution] = useState<{ typed: string; suggestions: string[] } | null>(null);
  const [createNew, setCreateNew] = useState(false);

  useEffect(() => {
    fetch("/api/tech/vessels")
      .then((r) => r.json())
      .then((d) => setVessels(d.vessels ?? []))
      .catch(() => setVessels([]));
  }, []);

  async function submit(): Promise<void> {
    setResult(null);
    if (!vessel.trim()) return setResult({ ok: false, text: "Boat name is required." });
    if (!fileRef.current?.files?.length)
      return setResult({ ok: false, text: "Pick at least one photo or video." });

    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("vessel", vessel);
      fd.set("photoFolder", folder);
      fd.set("photoFolderName", folderName);
      fd.set("createNew", String(createNew));
      for (const f of Array.from(fileRef.current.files)) fd.append("photos", f);
      const resp = await fetch("/api/tech/photos", { method: "POST", body: fd });
      const data = await resp.json();
      if (data.needsResolution) {
        setResolution({ typed: data.typed, suggestions: data.suggestions ?? [] });
        return;
      }
      if (data.ok) {
        setResult({ ok: true, text: `${data.saved} file(s) filed to ${vessel.trim()}.` });
        setCount(0);
        if (fileRef.current) fileRef.current.value = "";
      } else {
        setResult({ ok: false, text: data.error || "Upload failed — try again." });
      }
    } catch {
      setResult({ ok: false, text: "Network problem — nothing uploaded. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <span className={label}>Boat name</span>
        <input list="macm-vessels-photos" className={field} value={vessel}
          placeholder="e.g. 143 lucy (halter marine )" onChange={(e) => { setVessel(e.target.value); setCreateNew(false); setResolution(null); }} />
        <datalist id="macm-vessels-photos">
          {vessels.map((v) => <option key={v} value={v} />)}
        </datalist>
      </div>

      <div>
        <span className={label}>Where do these go?</span>
        <div className="mb-2 flex flex-wrap gap-2">
          {(
            [
              ["evidence", "Evidence"],
              ["spec", "Unit info / spec"],
              ["job", "Job folder"],
            ] as const
          ).map(([id, lab]) => (
            <button key={id} type="button" onClick={() => setFolder(id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                folder === id ? "bg-aqua text-onaccent" : "border border-line text-ink-soft"
              }`}>
              {lab}
            </button>
          ))}
        </div>
        {folder !== "evidence" && (
          <input className={field} value={folderName}
            placeholder={folder === "spec" ? "Unit name (e.g. chiller, air handler)" : "Folder name (e.g. Flush hook up)"}
            onChange={(e) => setFolderName(e.target.value)} />
        )}
      </div>

      <div className="rounded-xl border border-line bg-paper p-3">
        <input ref={fileRef} type="file" accept="image/*,video/*" multiple
          className="text-sm text-ink-soft" onChange={(e) => setCount(e.target.files?.length ?? 0)} />
        {count > 0 && <p className="mt-1 text-xs text-muted">{count} file(s) ready</p>}
      </div>

      {result && (
        <p className={`rounded-lg p-3 text-sm font-medium ${
          result.ok ? "bg-aqua/10 text-aqua" : "bg-coral/10 text-coral"
        }`}>
          {result.text}
        </p>
      )}

      {resolution && (
        <div className="rounded-xl border border-signal/40 bg-signal/5 p-3">
          <p className="mb-2 text-sm font-semibold text-ink">
            &ldquo;{resolution.typed}&rdquo; isn&apos;t a boat folder we have. Did you mean:
          </p>
          <div className="flex flex-col gap-1.5">
            {resolution.suggestions.map((sugg) => (
              <button key={sugg} type="button"
                onClick={() => { setVessel(sugg); setResolution(null); }}
                className="rounded-lg border border-line bg-paper px-3 py-2 text-left text-sm font-semibold text-aqua">
                {sugg}
              </button>
            ))}
            <button type="button"
              onClick={() => { setResolution(null); setCreateNew(true); }}
              className="rounded-lg border border-dashed border-line px-3 py-2 text-left text-sm text-ink-soft">
              None of these — create NEW boat folder &ldquo;{resolution.typed}&rdquo;
            </button>
          </div>
        </div>
      )}
      <button type="button" disabled={busy} onClick={submit}
        className="rounded-xl bg-signal py-3.5 text-base font-bold text-onaccent transition disabled:opacity-50">
        {busy ? "Uploading…" : "Upload to boat folder"}
      </button>
    </div>
  );
}
