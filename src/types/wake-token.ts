export type WakeTokenWallet = {
  balance: number;
  totalPurchased?: number;
  totalSpent?: number;
  totalBonus?: number;
};

export type WakeTokenPackage = {
  key: string;
  tokens: number;
  price: number;
  label: string;
};

export type WakeTokenTransaction = {
  id: string;
  type: string;
  reason: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
};

export type WakeTokenCheckout = {
  orderId: string;
  snapToken?: string | null;
  redirectUrl: string;
};

export type WakeTokenSpendResult = {
  wallet: WakeTokenWallet | null;
  includedWithPro: boolean;
};
