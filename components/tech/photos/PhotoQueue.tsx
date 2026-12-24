"use client";

import { useEffect, useRef, useState } from "react";
import { EVIDENCE, folderKey, folderLabel, MAX_LABEL_CHARS, type PhotoFolder } from "@/lib/photo-batch";
import { PhotoViewer } from "./PhotoViewer";
import { appendPhotos, isVideo, revokeDropped, type QueuedPhoto } from "./queue";

interface PhotoQueueProps {
  items: QueuedPhoto[];
  onChange: (next: QueuedPhoto[]) => void;
  disabled?: boolean;
}

const chip = "rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft disabled:opacity-50";
const activeChip = "rounded-full border border-aqua bg-aqua px-3 py-1.5 text-xs font-semibold text-onaccent disabled:opacity-50";
const select = "min-w-0 rounded-md border border-line bg-paper px-2 py-1.5 text-xs text-ink";
const smallField =
  "w-full rounded-md border border-line bg-paper px-2 py-1.5 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-aqua/50";

/** Evidence first, then the tech's folders, then anything a photo still points at (never lose an option). */
function allFolders(custom: PhotoFolder[], items: QueuedPhoto[]): PhotoFolder[] {
  const out = new Map<string, PhotoFolder>([[folderKey(EVIDENCE), EVIDENCE]]);
  for (const f of [...custom, ...items.map((p) => p.folder)]) {
    const k = folderKey(f);
    if (!out.has(k)) out.set(k, f);
  }
  return [...out.values()];
}

/**
 * The photo area of the paperwork and Boat Photos forms: add pictures in as
 * many picks as needed, see each one, label it, and send it to its own
 * folder on the boat's NAS share. Nothing uploads until the form is filed.
 */
export function PhotoQueue({ items, onChange, disabled = false }: PhotoQueueProps): React.ReactElement {
  const [custom, setCustom] = useState<PhotoFolder[]>([]);
  const [target, setTarget] = useState<PhotoFolder>(EVIDENCE);
  const [adding, setAdding] = useState<"spec" | "job" | null>(null);
  const [newName, setNewName] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [viewing, setViewing] = useState<string | null>(null);
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const libraryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const prevItems = useRef<QueuedPhoto[]>(items);

  // Free preview memory for anything that left the queue (removed, or cleared after filing).
  useEffect(() => {
    revokeDropped(prevItems.current, items);
    prevItems.current = items;
  }, [items]);

  const folders = allFolders(custom, items);
  const viewIndex = viewing ? items.findIndex((p) => p.id === viewing) : -1;

  function patch(id: string, p: Partial<Pick<QueuedPhoto, "label" | "folder">>): void {
    onChange(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }

  function remove(id: string): void {
    onChange(items.filter((x) => x.id !== id));
    setSelected((s) => {
      const n = new Set(s);
      n.delete(id);
      return n;
    });
  }

  function addFiles(list: FileList | null): void {
    if (!list?.length) return;
    onChange(appendPhotos(items, Array.from(list), target));
  }

  function addFolder(): void {
    const name = newName.replace(/\s+/g, " ").trim();
    if (!adding || !name) return;
    const folder: PhotoFolder = adding === "spec" ? { kind: "spec", unit: name } : { kind: "job", name };
    if (!custom.some((f) => folderKey(f) === folderKey(folder))) setCustom([...custom, folder]);
    setTarget(folder);
    setAdding(null);
    setNewName("");
  }

  function removeFolder(folder: PhotoFolder): void {
    const k = folderKey(folder);
    setCustom(custom.filter((f) => folderKey(f) !== k));
    if (folderKey(target) === k) setTarget(EVIDENCE);
    onChange(items.map((p) => (folderKey(p.folder) === k ? { ...p, folder: EVIDENCE } : p)));
  }

  function toggleSelected(id: string): void {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function moveSelected(folder: PhotoFolder): void {
    onChange(items.map((p) => (selected.has(p.id) ? { ...p, folder } : p)));
  }

  function removeSelected(): void {
    onChange(items.filter((p) => !selected.has(p.id)));
    setSelected(new Set());
    setSelectMode(false);
  }

  function folderSelect(value: PhotoFolder, onPick: (f: PhotoFolder) => void, ariaLabel: string, className = select): React.ReactElement {
    return (
      <select
        aria-label={ariaLabel}
        className={className}
        value={folderKey(value)}
        disabled={disabled}
        onChange={(e) => {
          const next = folders.find((f) => folderKey(f) === e.target.value);
          if (next) onPick(next);
        }}
      >
        {folders.map((f) => (
          <option key={folderKey(f)} value={folderKey(f)}>
            {folderLabel(f)}
          </option>
        ))}
      </select>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-paper p-3" aria-label="Photos">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[13px] font-semibold text-ink-soft">Photos → boat folder</span>
        {items.length > 0 && (
          <span className="text-xs text-muted">
            {items.length} ready
          </span>
        )}
      </div>

      {/* Where the next pictures go. Pick a folder, add that group, pick another, add the next group. */}
      <div className="mb-2 flex items-center gap-2">
        <span className="shrink-0 text-xs text-muted">Adding to</span>
        {folderSelect(target, setTarget, "Folder for new photos", `${select} flex-1 py-2 text-sm`)}
      </div>
      <div className="mb-2 flex flex-wrap gap-2">
        <button type="button" aria-pressed={adding === "spec"} disabled={disabled}
          className={adding === "spec" ? activeChip : chip}
          onClick={() => { setAdding(adding === "spec" ? null : "spec"); setNewName(""); }}>
          + Unit spec folder
        </button>
        <button type="button" aria-pressed={adding === "job"} disabled={disabled}
          className={adding === "job" ? activeChip : chip}
          onClick={() => { setAdding(adding === "job" ? null : "job"); setNewName(""); }}>
          + Job folder
        </button>
      </div>

      {adding && (
        <div className="mb-2 rounded-lg border border-aqua/50 bg-aqua/5 p-2">
          <p className="mb-1 text-xs font-semibold text-aqua">
            {adding === "spec" ? "New unit spec folder — type the unit, then Add" : "New job folder — type the name, then Add"}
          </p>
          <div className="flex items-center gap-2">
          <input
            autoFocus
            className={smallField}
            value={newName}
            placeholder={adding === "spec" ? "Unit name (e.g. chiller, air handler)" : "Folder name (e.g. Flush hook up)"}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addFolder();
              }
            }}
          />
          <button type="button" className="rounded-md bg-aqua px-3 py-1.5 text-xs font-semibold text-onaccent disabled:opacity-50" disabled={!newName.trim()} onClick={addFolder}>
            Add
          </button>
          <button type="button" className={chip} onClick={() => setAdding(null)}>
            Cancel
          </button>
          </div>
        </div>
      )}

      {custom.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {custom.map((f) => (
            <span key={folderKey(f)} className="inline-flex items-center gap-1 rounded-full bg-aqua/10 px-2.5 py-1 text-xs font-semibold text-aqua">
              {folderLabel(f)}
              <button type="button" aria-label={`Remove folder ${folderLabel(f)}`} className="text-aqua/70" disabled={disabled} onClick={() => removeFolder(f)}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" disabled={disabled} onClick={() => libraryRef.current?.click()}
          className="flex-1 rounded-lg border border-aqua/50 bg-aqua/10 py-2.5 text-sm font-semibold text-aqua disabled:opacity-50">
          Add photos
        </button>
        <button type="button" disabled={disabled} onClick={() => cameraRef.current?.click()}
          className="flex-1 rounded-lg border border-line py-2.5 text-sm font-semibold text-ink-soft disabled:opacity-50">
          Take photo
        </button>
        <input ref={libraryRef} type="file" accept="image/*,video/*" multiple className="hidden" aria-label="Add photos from library"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Take a photo"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      </div>

      {items.length > 0 && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {selectMode ? (
              <>
                <span className="text-xs font-semibold text-ink">{selected.size} selected</span>
                <button type="button" className={chip} onClick={() => setSelected(new Set(items.map((p) => p.id)))}>All</button>
                {selected.size > 0 && (
                  <>
                    <span className="text-xs text-muted">Move to</span>
                    {folderSelect(items.find((p) => selected.has(p.id))?.folder ?? EVIDENCE, moveSelected, "Move selected photos to folder")}
                    <button type="button" className={`${chip} border-coral/50 text-coral`} onClick={removeSelected}>Remove</button>
                  </>
                )}
                <button type="button" className={`${chip} ml-auto`} onClick={() => { setSelectMode(false); setSelected(new Set()); }}>Done</button>
              </>
            ) : (
              <>
                <span className="text-xs text-muted">Tap a picture to see it full size.</span>
                <button type="button" className={`${chip} ml-auto`} disabled={disabled} onClick={() => setSelectMode(true)}>Select</button>
              </>
            )}
          </div>

          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Queued photos">
            {items.map((p) => {
              const isSel = selected.has(p.id);
              return (
                <li key={p.id} className={`overflow-hidden rounded-lg border ${isSel ? "border-aqua ring-2 ring-aqua/40" : "border-line"} bg-[var(--bg-deep)]`}>
                  <button
                    type="button"
                    aria-label={selectMode ? `${isSel ? "Deselect" : "Select"} ${p.label || p.file.name}` : `Open ${p.label || p.file.name}`}
                    aria-pressed={selectMode ? isSel : undefined}
                    onClick={() => (selectMode ? toggleSelected(p.id) : setViewing(p.id))}
                    className="relative block aspect-square w-full"
                  >
                    {isVideo(p) ? (
                      <video src={p.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    ) : broken.has(p.id) ? (
                      <span className="flex h-full w-full items-center justify-center p-2 text-center text-[11px] text-muted">{p.file.name}</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- local object URL, not an optimizable asset
                      <img src={p.url} alt="" className="h-full w-full object-cover"
                        onError={() => setBroken((b) => new Set(b).add(p.id))} />
                    )}
                    {selectMode && (
                      <span aria-hidden className={`absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold ${
                        isSel ? "border-aqua bg-aqua text-onaccent" : "border-white/80 bg-black/40 text-transparent"
                      }`}>✓</span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-0.5 text-left text-[10px] font-semibold text-white">
                      {folderLabel(p.folder)}
                    </span>
                  </button>
                  <div className="flex flex-col gap-1 p-1.5">
                    <input
                      className={smallField}
                      value={p.label}
                      maxLength={MAX_LABEL_CHARS}
                      placeholder="Label this photo"
                      disabled={disabled}
                      onChange={(e) => patch(p.id, { label: e.target.value })}
                    />
                    <div className="flex items-center gap-1">
                      {folderSelect(p.folder, (f) => patch(p.id, { folder: f }), `Folder for ${p.label || p.file.name}`, `${select} flex-1`)}
                      <button type="button" aria-label={`Remove ${p.label || p.file.name}`} disabled={disabled}
                        className="rounded-md border border-line px-2 py-1.5 text-xs text-ink-soft disabled:opacity-50"
                        onClick={() => remove(p.id)}>
                        ×
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <p className="mt-2 text-xs text-muted">
        Labels become the file names on the boat&apos;s share (&ldquo;Compressor nameplate.jpg&rdquo;). Unlabeled pictures keep the camera&apos;s name. Nothing uploads until you file.
      </p>

      {viewIndex >= 0 && (
        <PhotoViewer
          items={items}
          index={viewIndex}
          folders={folders}
          onIndex={(i) => setViewing(items[i]?.id ?? null)}
          onPatch={patch}
          onRemove={remove}
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  );
}
