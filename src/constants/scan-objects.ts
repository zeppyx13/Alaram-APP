export type ScanObject = {
  cocoLabel: string;
  nameId: string;
  emoji: string;
  isPro: boolean;
};

// All scan targets are free for now. PRO gating returns in a later phase.
export const SCAN_OBJECTS: ScanObject[] = [
  { cocoLabel: 'bottle', nameId: 'Botol Minum', emoji: '🍶', isPro: false },
  { cocoLabel: 'cup', nameId: 'Cangkir', emoji: '☕', isPro: false },
  { cocoLabel: 'book', nameId: 'Buku', emoji: '📖', isPro: false },
  { cocoLabel: 'cell phone', nameId: 'Handphone', emoji: '📱', isPro: false },
  { cocoLabel: 'laptop', nameId: 'Laptop', emoji: '💻', isPro: false },
  { cocoLabel: 'keyboard', nameId: 'Keyboard', emoji: '⌨️', isPro: false },
  { cocoLabel: 'chair', nameId: 'Kursi', emoji: '🪑', isPro: false },
  { cocoLabel: 'toothbrush', nameId: 'Sikat Gigi', emoji: '🪥', isPro: false },
];

/** Pick a random scan object. Target is chosen when the alarm rings, not at creation. */
export function getRandomScanObject(): ScanObject {
  const index = Math.floor(Math.random() * SCAN_OBJECTS.length);
  return SCAN_OBJECTS[index];
}
