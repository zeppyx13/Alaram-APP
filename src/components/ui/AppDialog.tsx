import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Colors, Radius, Spacing } from '@/constants/theme';

type AlertOptions = {
  title: string;
  message?: string;
  confirmText?: string;
};

type ConfirmOptions = AlertOptions & {
  cancelText?: string;
  destructive?: boolean;
};

type DialogContextValue = {
  alert: (options: AlertOptions) => Promise<void>;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const DialogContext = createContext<DialogContextValue | undefined>(undefined);

type DialogState =
  | { kind: 'alert'; options: AlertOptions }
  | { kind: 'confirm'; options: ConfirmOptions };

export function AppDialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DialogState | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((value: boolean) => {
    resolverRef.current?.(value);
    resolverRef.current = null;
    setState(null);
  }, []);

  const alert = useCallback((options: AlertOptions) => {
    setState({ kind: 'alert', options });
    return new Promise<void>((resolve) => {
      resolverRef.current = () => resolve();
    });
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    setState({ kind: 'confirm', options });
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const value = useMemo(() => ({ alert, confirm }), [alert, confirm]);

  const isConfirm = state?.kind === 'confirm';

  return (
    <DialogContext.Provider value={value}>
      {children}

      <Modal visible={!!state} transparent animationType="fade" onRequestClose={() => settle(false)}>
        <View style={styles.backdrop}>
          {state ? (
            <View style={styles.card}>
              <Text style={styles.title}>{state.options.title}</Text>
              {state.options.message ? (
                <Text style={styles.message}>{state.options.message}</Text>
              ) : null}

              <View style={styles.actions}>
                {isConfirm ? (
                  <View style={styles.buttonHalf}>
                    <AppButton
                      title={(state.options as ConfirmOptions).cancelText ?? 'Batal'}
                      variant="primary"
                      onPress={() => settle(false)}
                    />
                  </View>
                ) : null}
                <View style={isConfirm ? styles.buttonHalf : styles.buttonFull}>
                  <AppButton
                    title={state.options.confirmText ?? 'OK'}
                    variant={isConfirm && (state.options as ConfirmOptions).destructive ? 'danger' : 'primary'}
                    onPress={() => settle(true)}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used within an AppDialogProvider');
  return ctx;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 18,
    fontWeight: '700',
  },
  message: {
    color: Colors.textSubtle,
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  buttonHalf: {
    flex: 1,
  },
  buttonFull: {
    flex: 1,
  },
});
