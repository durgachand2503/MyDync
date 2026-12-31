import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uuid } from '@/lib/utils';
import type { ParsedSmsTransaction, SmsTxType } from '@/features/finance';

/**
 * Stores ONLY structured parsed fields — NEVER raw SMS message bodies!
 * Suggestions always require explicit user confirmation (Add / Edit / Ignore).
 */
export interface SmsSuggestion {
  id: string;
  fingerprint: string;
  type: SmsTxType;
  amountMinor: number;
  currency: string;
  merchant: string;
  occurredOn: string;
  refNumber: string | null;
  suggestedCategory: string;
  isRefund: boolean;
  detectedAt: string;
}

interface SmsTransactionsState {
  /** Strictly OFF by default until the user reads the disclosure and enables it */
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  suggestions: SmsSuggestion[];
  /** Rolling deduplication history (fingerprints only, never raw SMS text) */
  seenFingerprints: string[];
  /** Enqueues a parsed transaction only if completed/refund and not a duplicate */
  enqueueParsed: (parsed: ParsedSmsTransaction) => 'added' | 'duplicate' | 'skipped';
  dismissSuggestion: (id: string) => void;
  markAdded: (id: string) => void;
  clearSuggestions: () => void;
}

const MAX_SEEN = 500;

export const useSmsTransactionsStore = create<SmsTransactionsState>()(
  persist(
    (set, get) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
      suggestions: [],
      seenFingerprints: [],
      enqueueParsed: (parsed) => {
        if (parsed.status !== 'completed' && parsed.status !== 'refund') {
          return 'skipped';
        }
        const state = get();
        if (
          state.seenFingerprints.includes(parsed.fingerprint) ||
          state.suggestions.some((s) => s.fingerprint === parsed.fingerprint)
        ) {
          return 'duplicate';
        }
        const item: SmsSuggestion = {
          id: uuid(),
          fingerprint: parsed.fingerprint,
          type: parsed.type,
          amountMinor: parsed.amountMinor,
          currency: parsed.currency,
          merchant: parsed.merchant,
          occurredOn: parsed.occurredOn,
          refNumber: parsed.refNumber,
          suggestedCategory: parsed.suggestedCategory,
          isRefund: parsed.isRefund,
          detectedAt: new Date().toISOString(),
        };
        set({
          suggestions: [item, ...state.suggestions].slice(0, 50),
          seenFingerprints: [parsed.fingerprint, ...state.seenFingerprints].slice(0, MAX_SEEN),
        });
        return 'added';
      },
      dismissSuggestion: (id) =>
        set((s) => ({
          suggestions: s.suggestions.filter((x) => x.id !== id),
        })),
      markAdded: (id) =>
        set((s) => ({
          suggestions: s.suggestions.filter((x) => x.id !== id),
        })),
      clearSuggestions: () => set({ suggestions: [] }),
    }),
    {
      name: 'mydync-sms-suggestions',
    },
  ),
);
