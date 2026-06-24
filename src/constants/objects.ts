export type ScanObjectOption = {
  cocoLabel: string;
  nameId: string;
  emoji: string;
  isPro: boolean;
};

export const SCAN_OBJECTS: ScanObjectOption[] = [
  { cocoLabel: 'bottle', nameId: 'Botol Minum', emoji: '🍶', isPro: false },
  { cocoLabel: 'cell phone', nameId: 'Handphone', emoji: '📱', isPro: true },
  { cocoLabel: 'laptop', nameId: 'Laptop', emoji: '💻', isPro: true },
];

export function getObjectName(cocoLabel: string) {
  return SCAN_OBJECTS.find((item) => item.cocoLabel === cocoLabel)?.nameId ?? cocoLabel;
}

export function getObjectEmoji(cocoLabel: string) {
  return SCAN_OBJECTS.find((item) => item.cocoLabel === cocoLabel)?.emoji ?? '📦';
}
