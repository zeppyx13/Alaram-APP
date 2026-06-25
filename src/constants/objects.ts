import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type ScanObjectOption = {
  cocoLabel: string;
  nameId: string;
  ionIcon: IoniconName;
  isPro: boolean;
};

export const SCAN_OBJECTS: ScanObjectOption[] = [
  { cocoLabel: 'bottle', nameId: 'Botol Minum', ionIcon: 'water-outline', isPro: false },
  { cocoLabel: 'cup', nameId: 'Cangkir', ionIcon: 'cafe-outline', isPro: false },
  { cocoLabel: 'book', nameId: 'Buku', ionIcon: 'book-outline', isPro: false },
  { cocoLabel: 'cell phone', nameId: 'Handphone', ionIcon: 'phone-portrait-outline', isPro: false },
  { cocoLabel: 'laptop', nameId: 'Laptop', ionIcon: 'laptop-outline', isPro: false },
  { cocoLabel: 'keyboard', nameId: 'Keyboard', ionIcon: 'grid-outline', isPro: false },
  { cocoLabel: 'mouse', nameId: 'Mouse', ionIcon: 'navigate-outline', isPro: false },
  { cocoLabel: 'chair', nameId: 'Kursi', ionIcon: 'bed-outline', isPro: false },
];

export function getObjectName(cocoLabel: string) {
  return SCAN_OBJECTS.find((item) => item.cocoLabel === cocoLabel)?.nameId ?? cocoLabel;
}

/** Ionicons glyph name for a COCO label; 'random' -> dice, unknown -> cube. */
export function getObjectIcon(cocoLabel: string): IoniconName {
  if (cocoLabel === 'random') return 'dice-outline';
  return SCAN_OBJECTS.find((item) => item.cocoLabel === cocoLabel)?.ionIcon ?? 'cube-outline';
}

export function resolveScanObjectIcon(obj: {
  cocoLabel: string;
  emoji?: string | null;
}): IoniconName {
  const fromDb = obj.emoji?.trim();
  if (fromDb) return fromDb as IoniconName;
  return getObjectIcon(obj.cocoLabel);
}
