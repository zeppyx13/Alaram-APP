import type { ScanObject } from '@/types/api';

export function pickRandomItem<T>(items: T[]): T | null {
  if (!items.length) return null;
  return items[Math.floor(Math.random() * items.length)] ?? null;
}

/** Objects allowed for a given pool. Empty/invalid pool -> all objects. */
export function getObjectsFromPool(
  allObjects: ScanObject[],
  pool?: string[] | null,
): ScanObject[] {
  if (!Array.isArray(pool) || pool.length === 0) return allObjects;
  const poolSet = new Set(pool);
  const filtered = allObjects.filter((item) => poolSet.has(item.cocoLabel));
  return filtered.length > 0 ? filtered : allObjects;
}

/** Pick exactly one scan object: from the custom pool if set, else from all. */
export function pickRandomScanObject(
  allObjects: ScanObject[],
  pool?: string[] | null,
): ScanObject | null {
  return pickRandomItem(getObjectsFromPool(allObjects, pool));
}

/** Display the selected target names (max 4), or the random fallback copy. */
export function getSelectedSummary(objects: ScanObject[], selectedLabels: string[]): string {
  if (selectedLabels.length === 0) {
    return 'Sistem akan memilih objek acak saat alarm berbunyi.';
  }
  const selected = objects.filter((obj) => selectedLabels.includes(obj.cocoLabel));
  if (selected.length === 0) return `${selectedLabels.length} objek dipilih`;
  return selected
    .slice(0, 4)
    .map((obj) => obj.nameId)
    .join(', ');
}
