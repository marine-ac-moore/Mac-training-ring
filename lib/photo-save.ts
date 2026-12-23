import { nasGuard, savePhotos } from "@/lib/nas";
import { groupByFolder, parsePhotoMeta, type PhotoFolder } from "@/lib/photo-batch";

/**
 * Server side of a photo batch: pull the files and their per-photo metadata
 * out of the multipart form, then write each folder's group to the boat's
 * NAS folder under the tech's labels. Used by both the paperwork route and
 * the stand-alone Boat Photos route so the two never drift.
 */

export const MAX_BATCH_FILES = 30;

export interface FolderCount {
  folder: PhotoFolder;
  count: number;
}

export interface PhotoBatchResult {
  saved: number;
  /** Files dropped before saving because they were over the size limit. */
  skipped: number;
  folders: FolderCount[];
  error?: string;
}

/** Files from the form, in the order the tech queued them, oversize ones counted but dropped. */
export function batchFiles(form: FormData, maxBytes: number): { files: File[]; skipped: number } {
  const all = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const files = all.filter((f) => f.size <= maxBytes).slice(0, MAX_BATCH_FILES);
  return { files, skipped: all.length - files.length };
}

export async function savePhotoBatch(
  vessel: string,
  form: FormData,
  files: File[],
  allowCreate: boolean,
): Promise<{ saved: number; folders: FolderCount[] }> {
  const metas = parsePhotoMeta(String(form.get("photoMeta") ?? ""), files.length);
  const groups = groupByFolder(files, metas, (f) => f.name, (f) => f.type);

  const folders: FolderCount[] = [];
  let saved = 0;
  for (const group of groups) {
    const buffers = [] as { name: string; data: Buffer }[];
    for (const { item, name } of group.items) {
      buffers.push({ name, data: Buffer.from(await item.arrayBuffer()) });
    }
    const result = await nasGuard(savePhotos(vessel, group.folder, buffers, allowCreate));
    saved += result.saved.length;
    folders.push({ folder: group.folder, count: result.saved.length });
  }
  return { saved, folders };
}
