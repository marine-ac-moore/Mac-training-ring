"use client";

import { useEffect, useState } from "react";
import { summarizeGroups, type PhotoFolder } from "@/lib/photo-batch";
import { PhotoQueue } from "@/components/tech/photos/PhotoQueue";
import { appendPhotosToForm, type QueuedPhoto } from "@/components/tech/photos/queue";

const field =
  "w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-aqua/50";
const label = "mb-1 block text-[13px] font-semibold text-ink-soft";

interface UploadResponse {
  ok: boolean;
  error?: string;
  needsResolution?: boolean;
  typed?: string;
  suggestions?: string[];
  vessel?: string;
  saved?: number;
  skipped?: number;
  folders?: { folder: PhotoFolder; count: number }[];
}

export function PhotoUpload(): React.ReactElement {
  const [vessels, setVessels] = useState<string[]>([]);
  const [vessel, setVessel] = useState("");
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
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
    if (photos.length === 0) return setResult({ ok: false, text: "Add at least one photo or video." });

    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("vessel", vessel);
      fd.set("createNew", String(createNew));
      appendPhotosToForm(fd, photos);
      const resp = await fetch("/api/tech/photos", { method: "POST", body: fd });
      const data = (await resp.json()) as UploadResponse;
      if (data.needsResolution) {
        setResolution({ typed: data.typed ?? vessel, suggestions: data.suggestions ?? [] });
        return;
      }
      if (data.ok) {
        const skipped = data.skipped ? ` ${data.skipped} skipped — over the 100 MB limit.` : "";
        const n = data.saved ?? 0;
        setResult({
          ok: true,
          text: `${n} file${n === 1 ? "" : "s"} filed to ${data.vessel ?? vessel.trim()}: ${summarizeGroups(data.folders ?? [])}.${skipped}`,
        });
        setPhotos([]);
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

      <PhotoQueue items={photos} onChange={setPhotos} disabled={busy} />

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
      <button type="button" disabled={busy} onClick={() => void submit()}
        className="rounded-xl bg-signal py-3.5 text-base font-bold text-onaccent transition disabled:opacity-50">
        {busy ? "Uploading…" : photos.length ? `Upload ${photos.length} to boat folder` : "Upload to boat folder"}
      </button>
    </div>
  );
}
