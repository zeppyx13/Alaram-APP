import type { IoniconName } from '@/constants/objects';

export type ScanObject = {
  cocoLabel: string;
  nameId: string;
  ionIcon: IoniconName;
  isPro: boolean;
};

// All scan targets are free for now. PRO gating returns in a later phase.
export const SCAN_OBJECTS: ScanObject[] = [
  { cocoLabel: 'bottle', nameId: 'Botol Minum', ionIcon: 'water-outline', isPro: false },
  { cocoLabel: 'cell phone', nameId: 'Handphone', ionIcon: 'phone-portrait-outline', isPro: false },
  { cocoLabel: 'laptop', nameId: 'Laptop', ionIcon: 'laptop-outline', isPro: false },
];

/** Pick a random scan object. Target is chosen when the alarm rings, not at creation. */
export function getRandomScanObject(): ScanObject {
  const index = Math.floor(Math.random() * SCAN_OBJECTS.length);
  return SCAN_OBJECTS[index];
}
