"use client";

import { useEffect, useRef, useState } from "react";
import type { PartLine } from "@/lib/paperwork";

const TECHS = [
  { id: "edgar", label: "Edgar" },
  { id: "brandon", label: "Brandon" },
  { id: "other", label: "Other" },
] as const;

function today(): string {
  return new Date().toLocaleDateString("en-CA");
}

function nowTime(offsetMin = 0): string {
  const d = new Date(Date.now() + offsetMin * 60_000);
  return d.toTimeString().slice(0, 5);
}

const field =
  "w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-aqua/50";
const label = "mb-1 block text-[13px] font-semibold text-ink-soft";

export function PaperworkForm(): React.ReactElement {
  const [tech, setTech] = useState<string>(() => {
    try {
      return localStorage.getItem("macm_tech") || "edgar";
    } catch {
      return "edgar";
    }
  });
  const [vessels, setVessels] = useState<string[]>([]);
  const [vessel, setVessel] = useState("");
  const [date, setDate] = useState(today());
  const [startTime, setStartTime] = useState(nowTime(-60));
  const [endTime, setEndTime] = useState(nowTime());
  const [customerNotes, setCustomerNotes] = useState("");
  const [jobHours, setJobHours] = useState("");
  const [travelMinutes, setTravelMinutes] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [parts, setParts] = useState<PartLine[]>([{ name: "", qty: "", price: "", source: "" }]);
  const [futureWork, setFutureWork] = useState("");
  const [readyToBill, setReadyToBill] = useState(false);
  const [photoFolder, setPhotoFolder] = useState<"evidence" | "spec" | "job">("evidence");
  const [photoFolderName, setPhotoFolderName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoCount, setPhotoCount] = useState(0);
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

  useEffect(() => {
    try {
      localStorage.setItem("macm_tech", tech);
    } catch {
      /* storage unavailable — fine */
    }
  }, [tech]);

  function setPart(i: number, patch: Partial<PartLine>): void {
    setParts((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  }

  async function submit(): Promise<void> {
    setResult(null);
    if (!vessel.trim()) return setResult({ ok: false, text: "Boat name is required." });
    if (!jobDescription.trim())
      return setResult({ ok: false, text: "Job description is required." });
    if (!jobHours.trim())
      return setResult({ ok: false, text: "Job time is required (e.g. 2 hrs)." });

    setBusy(true);
    try {
      const fd = new FormData();
      fd.set(
        "paperwork",
        JSON.stringify({
          vessel, tech, date, startTime, endTime, customerNotes,
          jobHours, travelMinutes, jobDescription, parts, futureWork, readyToBill,
        }),
      );
      fd.set("photoFolder", photoFolder);
      fd.set("photoFolderName", photoFolderName);
      fd.set("createNew", String(createNew));
      for (const f of Array.from(fileRef.current?.files ?? [])) fd.append("photos", f);

      const resp = await fetch("/api/tech/paperwork", { method: "POST", body: fd });
      const data = await resp.json();
      if (data.needsResolution) {
        setResolution({ typed: data.typed, suggestions: data.suggestions ?? [] });
        return;
      }
      if (!data.ok) {
        setResult({ ok: false, text: data.error || "Something went wrong — try again." });
      } else {
        const photoNote = data.photos?.error
          ? ` ⚠️ ${data.photos.error}`
          : data.photos?.saved
            ? ` ${data.photos.saved} photo(s) filed.`
            : "";
        const invNote = data.deducted?.length
          ? ` Truck inventory updated: ${data.deducted
              .map((d: { name: string; qty: number; nowOnHand: number }) => `${d.qty}x ${d.name} (${d.nowOnHand} left)`)
              .join(", ")}.`
          : "";
        setResult({ ok: true, text: `Paperwork filed to the calendar.${photoNote}${invNote}` });
        setCustomerNotes(""); setJobHours(""); setTravelMinutes("");
        setJobDescription(""); setFutureWork(""); setReadyToBill(false);
        setParts([{ name: "", qty: "", price: "", source: "" }]);
        setPhotoCount(0);
        if (fileRef.current) fileRef.current.value = "";
      }
    } catch {
      setResult({ ok: false, text: "Network problem — paperwork NOT saved. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <span className={label}>Who are you?</span>
        <div className="flex gap-2">
          {TECHS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTech(t.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                tech === t.id ? "bg-signal text-onaccent" : "bg-paper border border-line text-ink-soft"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className={label}>Boat name</span>
        <input list="macm-vessels" className={field} value={vessel} placeholder="e.g. Skull Duggary"
          onChange={(e) => { setVessel(e.target.value); setCreateNew(false); setResolution(null); }} />
        <datalist id="macm-vessels">
          {vessels.map((v) => <option key={v} value={v} />)}
        </datalist>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <span className={label}>Date</span>
          <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <span className={label}>Start</span>
          <input type="time" className={field} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>
        <div>
          <span className={label}>End</span>
          <input type="time" className={field} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
      </div>

      <div>
        <span className={label}>Customer notes to tech (what were you sent for?)</span>
        <textarea rows={2} className={field} value={customerNotes}
          placeholder="AC not cooling in salon…" onChange={(e) => setCustomerNotes(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className={label}>Job time</span>
          <input className={field} value={jobHours} placeholder="2 hrs / Service call"
            onChange={(e) => setJobHours(e.target.value)} />
        </div>
        <div>
          <span className={label}>Travel (min)</span>
          <input className={field} value={travelMinutes} placeholder="30" inputMode="numeric"
            onChange={(e) => setTravelMinutes(e.target.value)} />
        </div>
      </div>

      <div>
        <span className={label}>Job description — one line per step, be detailed</span>
        <textarea rows={7} className={field} value={jobDescription}
          placeholder={"Traveled to vessel and inspected salon unit\nFound clogged condensate drain line\nCleared and flushed drain line…"}
          onChange={(e) => setJobDescription(e.target.value)} />
      </div>

      <div>
        <span className={label}>Parts used</span>
        <div className="flex flex-col gap-2">
          {parts.map((p, i) => (
            <div key={i} className="grid grid-cols-[1fr_64px_84px_1fr] gap-1.5">
              <input className={field} value={p.name} placeholder="Part"
                onChange={(e) => setPart(i, { name: e.target.value })} />
              <input className={field} value={p.qty} placeholder="Qty" inputMode="numeric"
                onChange={(e) => setPart(i, { qty: e.target.value })} />
              <input className={field} value={p.price} placeholder="$ or blank" inputMode="decimal"
                onChange={(e) => setPart(i, { price: e.target.value })} />
              <input className={field} value={p.source} placeholder="Source (RDP…)"
                onChange={(e) => setPart(i, { source: e.target.value })} />
            </div>
          ))}
        </div>
        <button type="button" className="mt-2 text-sm font-semibold text-aqua"
          onClick={() => setParts((prev) => [...prev, { name: "", qty: "", price: "", source: "" }])}>
          + add part
        </button>
        <p className="mt-1 text-xs text-muted">No price? Leave it blank — it gets flagged PRICE TBD with your source.</p>
      </div>

      <div>
        <span className={label}>Future work / recommendations (quoted separately — never on this invoice)</span>
        <textarea rows={2} className={field} value={futureWork}
          placeholder="Recommend evaporator replacement…" onChange={(e) => setFutureWork(e.target.value)} />
      </div>

      <div className="rounded-xl border border-line bg-paper p-3">
        <span className={label}>Photos → boat folder</span>
        <div className="mb-2 flex flex-wrap gap-2">
          {(
            [
              ["evidence", "Evidence"],
              ["spec", "Unit info / spec"],
              ["job", "Job folder"],
            ] as const
          ).map(([id, lab]) => (
            <button key={id} type="button" onClick={() => setPhotoFolder(id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                photoFolder === id ? "bg-aqua text-onaccent" : "border border-line text-ink-soft"
              }`}>
              {lab}
            </button>
          ))}
        </div>
        {photoFolder !== "evidence" && (
          <input className={`${field} mb-2`} value={photoFolderName}
            placeholder={photoFolder === "spec" ? "Unit name (e.g. chiller, air handler)" : "Folder name (e.g. Flush hook up)"}
            onChange={(e) => setPhotoFolderName(e.target.value)} />
        )}
        <input ref={fileRef} type="file" accept="image/*,video/*" multiple
          className="text-sm text-ink-soft" onChange={(e) => setPhotoCount(e.target.files?.length ?? 0)} />
        {photoCount > 0 && <p className="mt-1 text-xs text-muted">{photoCount} file(s) ready</p>}
      </div>

      <label className="flex items-center gap-3 rounded-xl border border-line bg-paper p-3">
        <input type="checkbox" checked={readyToBill} onChange={(e) => setReadyToBill(e.target.checked)}
          className="size-5 accent-[#188038]" />
        <span className="text-sm text-ink">
          <strong>Job complete — ready to bill</strong> (adds the ✅)
        </span>
      </label>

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
        {busy ? "Filing…" : "File paperwork"}
      </button>
    </div>
  );
}
