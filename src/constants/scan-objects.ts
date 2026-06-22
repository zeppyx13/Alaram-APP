export type ScanObject = {
  cocoLabel: string;
  nameId: string;
  emoji: string;
};

// Free-tier scan targets used during the random scan flow.
export const FREE_SCAN_OBJECTS: ScanObject[] = [
  { cocoLabel: 'bottle', nameId: 'Botol Minum', emoji: '🍶' },
  { cocoLabel: 'cup', nameId: 'Cangkir', emoji: '☕' },
  { cocoLabel: 'book', nameId: 'Buku', emoji: '📖' },
];

/** Pick a random scan object. Target is chosen when the alarm rings, not at creation. */
export function getRandomScanObject(): ScanObject {
  const index = Math.floor(Math.random() * FREE_SCAN_OBJECTS.length);
  return FREE_SCAN_OBJECTS[index];
}
