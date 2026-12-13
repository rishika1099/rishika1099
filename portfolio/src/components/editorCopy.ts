import { copyDefaults, type CopyMap } from "@/data/copy";
import { adminApi } from "./editing";

// Editors mounted together share only the pending read. A later visit or
// revert always reads fresh data, and separate admin keys never share a read.
const pending = new Map<string, Promise<CopyMap>>();

export function editorCopy(key: string) {
  const existing = pending.get(key);
  if (existing) return existing;
  const request = adminApi(key)<{ overrides: CopyMap }>("/api/admin/copy?view=editor")
    .then(({ overrides }) => Object.fromEntries(
      Object.entries(copyDefaults).map(([id, block]) => [id, overrides[id] ?? block.text]),
    ))
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}
