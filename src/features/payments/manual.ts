export const manualPaymentLabels = {
  bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', upay: 'Upay', tap: 'Tap',
  surecash: 'SureCash', 'ok-wallet': 'OK Wallet', 'bank-transfer': 'Bank transfer',
} as const;

export type ManualPaymentProvider = keyof typeof manualPaymentLabels;

export interface ManualPaymentOption {
  provider: ManualPaymentProvider;
  accountType: 'personal' | 'merchant';
  recipient: string;
  instructions: string;
  active: boolean;
}
