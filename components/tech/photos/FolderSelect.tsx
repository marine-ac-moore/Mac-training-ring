"use client";

import { useRef, useState } from "react";
import { folderKey, folderLabel, type PhotoFolder } from "@/lib/photo-batch";

interface FolderSelectProps {
  value: PhotoFolder;
  /** Folders that already exist for this filing: Evidence first, then the tech's. */
  folders: PhotoFolder[];
  onPick: (folder: PhotoFolder) => void;
  /** Called with a brand-new folder before onPick, so the parent can remember it. */
  onCreate: (folder: PhotoFolder) => void;
  ariaLabel: string;
  className?: string;
  tone?: "light" | "dark";
  disabled?: boolean;
}

const NEW_SPEC = "new:spec";
const NEW_JOB = "new:job";

/**
 * The one folder control used everywhere a photo can be aimed: Evidence,
 * any folder already named, or "Unit spec folder…" / "Job folder…" which
 * open a name box right under the dropdown. Add makes the folder and picks it.
 */
export function FolderSelect({ value, folders, onPick, onCreate, ariaLabel, className = "", tone = "light", disabled = false }: FolderSelectProps): React.ReactElement {
  const [naming, setNaming] = useState<"spec" | "job" | null>(null);
  const [name, setName] = useState("");
  // Set on Cancel's pointer-down, which fires before the input's blur, so blur does not commit a name the tech is discarding.
  const cancelling = useRef(false);

  const dark = tone === "dark";
  const selectCls = dark
    ? "min-w-0 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-sm text-white"
    : "min-w-0 rounded-md border border-line bg-paper px-2 py-1.5 text-xs text-ink";
  const panelCls = dark ? "border-white/25 bg-white/10" : "border-aqua/50 bg-aqua/5";
  const titleCls = dark ? "text-white" : "text-aqua";
  const inputCls = dark
    ? "w-full rounded-md border border-white/25 bg-black/40 px-2 py-1.5 text-[15px] text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/40"
    : "w-full rounded-md border border-line bg-paper px-2 py-1.5 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-aqua/50";
  const cancelCls = dark
    ? "rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white"
    : "rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft";

  /** Make the folder from the typed name. Runs on Add, Enter, and when the box loses focus, so a typed name is never silently dropped. */
  function finish(): void {
    const clean = name.replace(/\s+/g, " ").trim();
    if (!naming || !clean) return;
    const folder: PhotoFolder = naming === "spec" ? { kind: "spec", unit: clean } : { kind: "job", name: clean };
    onCreate(folder);
    onPick(folder);
    setNaming(null);
    setName("");
  }

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <select
        aria-label={ariaLabel}
        className={`${selectCls} w-full`}
        value={naming ? (naming === "spec" ? NEW_SPEC : NEW_JOB) : folderKey(value)}
        disabled={disabled}
        onChange={(e) => {
          const v = e.target.value;
          if (v === NEW_SPEC || v === NEW_JOB) {
            setNaming(v === NEW_SPEC ? "spec" : "job");
            setName("");
            return;
          }
          setNaming(null);
          const next = folders.find((f) => folderKey(f) === v);
          if (next) onPick(next);
        }}
      >
        {folders.map((f) => (
          <option key={folderKey(f)} value={folderKey(f)} className={dark ? "text-black" : undefined}>
            {folderLabel(f)}
          </option>
        ))}
        <option value={NEW_SPEC} className={dark ? "text-black" : undefined}>Unit spec folder…</option>
        <option value={NEW_JOB} className={dark ? "text-black" : undefined}>Job folder…</option>
      </select>

      {naming && (
        <div className={`rounded-lg border p-2 ${panelCls}`}>
          <p className={`mb-1 text-xs font-semibold ${titleCls}`}>
            {naming === "spec" ? "Unit name, then Add" : "Folder name, then Add"}
          </p>
          <div className="flex items-center gap-2">
            <input
              autoFocus
              className={inputCls}
              value={name}
              placeholder={naming === "spec" ? "e.g. chiller, air handler" : "e.g. Flush hook up"}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (cancelling.current) return;
                if (name.trim()) finish();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  finish();
                }
              }}
            />
            <button type="button" className="rounded-md bg-aqua px-3 py-1.5 text-xs font-semibold text-onaccent disabled:opacity-50" disabled={!name.trim()} onClick={finish}>
              Add
            </button>
            <button type="button" className={cancelCls}
              onPointerDown={() => { cancelling.current = true; }}
              onClick={() => { cancelling.current = false; setNaming(null); setName(""); }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
