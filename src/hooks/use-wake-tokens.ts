import { useCallback, useState } from 'react';

import {
  checkoutWakeTokenPackage,
  getWakeTokenPackages,
  getWakeTokenTransactions,
  getWakeTokenWallet,
  spendWakeTokenForEmergencyDismiss,
  spendWakeTokenForSkipQuestion,
} from '@/services/api';
import type {
  WakeTokenCheckout,
  WakeTokenPackage,
  WakeTokenSpendResult,
  WakeTokenTransaction,
  WakeTokenWallet,
} from '@/types/wake-token';

export function useWakeTokens() {
  const [wallet, setWallet] = useState<WakeTokenWallet | null>(null);
  const [packages, setPackages] = useState<WakeTokenPackage[]>([]);
  const [transactions, setTransactions] = useState<WakeTokenTransaction[]>([]);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [loadingPackages, setLoadingPackages] = useState(false);

  const refreshWallet = useCallback(async () => {
    setLoadingWallet(true);
    try {
      const next = await getWakeTokenWallet();
      setWallet(next);
      return next;
    } finally {
      setLoadingWallet(false);
    }
  }, []);

  const loadPackages = useCallback(async () => {
    setLoadingPackages(true);
    try {
      const next = await getWakeTokenPackages();
      setPackages(next);
      return next;
    } finally {
      setLoadingPackages(false);
    }
  }, []);

  const loadTransactions = useCallback(async (limit = 50) => {
    const next = await getWakeTokenTransactions({ limit });
    setTransactions(next);
    return next;
  }, []);

  const checkoutPackage = useCallback(
    (packageKey: string): Promise<WakeTokenCheckout> => checkoutWakeTokenPackage(packageKey),
    [],
  );

  // Apply the wallet a spend endpoint returns so balance stays fresh without a refetch.
  const applySpendResult = useCallback((result: WakeTokenSpendResult) => {
    if (result.wallet) setWallet(result.wallet);
    return result;
  }, []);

  const spendSkip = useCallback(
    async (payload: {
      alarmId: string | number;
      difficultyLevel: number;
      questionIndex: number;
    }) => applySpendResult(await spendWakeTokenForSkipQuestion(payload)),
    [applySpendResult],
  );

  const spendEmergencyDismiss = useCallback(
    async (payload: { alarmId: string | number; method?: 'emergency_dismiss' }) =>
      applySpendResult(await spendWakeTokenForEmergencyDismiss(payload)),
    [applySpendResult],
  );

  return {
    wallet,
    balance: wallet?.balance ?? 0,
    packages,
    transactions,
    loadingWallet,
    loadingPackages,
    refreshWallet,
    loadPackages,
    loadTransactions,
    checkoutPackage,
    spendSkip,
    spendEmergencyDismiss,
  };
}
