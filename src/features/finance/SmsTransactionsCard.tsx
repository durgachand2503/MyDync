import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  MessageSquareText,
  Pencil,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useUIStore } from '@/app/store';
import { useSmsTransactionsStore, type SmsSuggestion } from '@/features/finance';
import { parseTransactionSms, suggestCategoryForMerchant } from '@/features/finance';
import { addTransaction } from '@/db/actions';
import { formatMoney } from '@/lib/utils';
import type { TransactionCategory, TransactionType } from '@/types';
import { Button, Card, Input, Label, Modal } from '@/components/ui/primitives';

interface SmsNativeBridge {
  getSmsPermissionStatus?: () => boolean;
  requestSmsPermission?: () => void;
  setSmsDetectionEnabled?: (enabled: boolean) => void;
  drainSmsSuggestions?: () => string;
  scanRecentBankSms?: () => string;
}

function getNativeSms(): SmsNativeBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { MyDyncNative?: SmsNativeBridge }).MyDyncNative;
}

interface SmsTransactionsCardProps {
  userId: string | null;
  currency: string;
  categories: TransactionCategory[];
  onEditSuggestion: (preset: {
    type: TransactionType;
    amountMinor: number;
    occurredOn: string;
    note: string;
    categoryId: string;
    suggestionId: string;
  }) => void;
}

export function SmsTransactionsCard({
  userId,
  currency,
  categories,
  onEditSuggestion,
}: SmsTransactionsCardProps) {
  const { pushToast } = useUIStore();
  const {
    enabled,
    setEnabled,
    suggestions,
    enqueueParsed,
    dismissSuggestion,
    markAdded,
  } = useSmsTransactionsStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteOpen, setPasteOpen] = useState(false);
  const native = getNativeSms();
  const isNativeAndroid = Boolean(native?.requestSmsPermission);

  const ingestRawText = (raw: string, showFeedback = true) => {
    const parsed = parseTransactionSms(raw, '', new Date());
    if (!parsed) {
      if (showFeedback) {
        pushToast({
          title: 'No transaction detected',
          description: 'OTPs, personal messages, and non-transaction alerts are ignored.',
        });
      }
      return;
    }
    if (parsed.status === 'failed' || parsed.status === 'balance_only') {
      if (showFeedback) {
        pushToast({
          title: parsed.status === 'failed' ? 'Failed payment ignored' : 'Balance alert ignored',
          description: parsed.reason,
        });
      }
      return;
    }
    const status = enqueueParsed(parsed);
    if (showFeedback) {
      pushToast({
        title:
          status === 'added'
            ? `${parsed.isRefund ? 'Refund' : parsed.type === 'income' ? 'Income' : 'Expense'} detected — review below`
            : 'Duplicate skipped',
        variant: status === 'added' ? 'success' : 'default',
      });
    }
  };

  // Support iPhone Shortcuts / Share sheet URL deep link: `/finance?sms=<encoded text>`
  useEffect(() => {
    const sharedSms = searchParams.get('sms');
    if (!sharedSms) return;
    ingestRawText(sharedSms, true);
    const next = new URLSearchParams(searchParams);
    next.delete('sms');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Drain any structured SMS suggestions parsed natively on Android in RAM
  useEffect(() => {
    if (!isNativeAndroid || !enabled) return;
    const drain = () => {
      try {
        const raw = getNativeSms()?.drainSmsSuggestions?.() ?? '[]';
        const items = JSON.parse(raw) as Array<{
          fingerprint: string;
          type: 'expense' | 'income';
          amountMinor: number;
          currency?: string;
          merchant: string;
          occurredOn: string;
          refNumber?: string | null;
          isRefund?: boolean;
        }>;
        for (const it of items) {
          enqueueParsed({
            fingerprint: it.fingerprint,
            status: it.isRefund ? 'refund' : 'completed',
            type: it.type,
            amountMinor: it.amountMinor,
            currency: it.currency ?? currency,
            merchant: it.merchant,
            occurredOn: it.occurredOn,
            refNumber: it.refNumber ?? null,
            suggestedCategory: suggestCategoryForMerchant(it.merchant, it.type, Boolean(it.isRefund)),
            isRefund: Boolean(it.isRefund),
          });
        }
      } catch {
        // Never log SMS payloads
      }
    };
    drain();
    window.addEventListener('mydync-app-resume', drain);
    return () => window.removeEventListener('mydync-app-resume', drain);
  }, [isNativeAndroid, enabled, currency, enqueueParsed]);

  const handleToggle = () => {
    if (enabled) {
      setEnabled(false);
      getNativeSms()?.setSmsDetectionEnabled?.(false);
      pushToast({ title: 'SMS detection turned off' });
      return;
    }
    setDisclosureOpen(true);
  };

  const confirmEnable = () => {
    setDisclosureOpen(false);
    setEnabled(true);
    if (isNativeAndroid) {
      getNativeSms()?.setSmsDetectionEnabled?.(true);
      if (!getNativeSms()?.getSmsPermissionStatus?.()) {
        getNativeSms()?.requestSmsPermission?.();
      }
    }
    pushToast({
      title: isNativeAndroid ? 'On-device SMS detection enabled' : 'Paste & Shortcuts detection enabled',
      variant: 'success',
    });
  };

  const handleScanRecent = () => {
    const n = getNativeSms();
    if (!n?.scanRecentBankSms) return;
    if (!n.getSmsPermissionStatus?.()) {
      n.requestSmsPermission?.();
      pushToast({ title: 'Grant SMS permission first, then tap Scan again' });
      return;
    }
    try {
      const items = JSON.parse(n.scanRecentBankSms() || '[]') as Array<{
        fingerprint: string;
        type: 'expense' | 'income';
        amountMinor: number;
        currency?: string;
        merchant: string;
        occurredOn: string;
        refNumber?: string | null;
        isRefund?: boolean;
      }>;
      let added = 0;
      for (const it of items) {
        const res = enqueueParsed({
          fingerprint: it.fingerprint,
          status: it.isRefund ? 'refund' : 'completed',
          type: it.type,
          amountMinor: it.amountMinor,
          currency: it.currency ?? currency,
          merchant: it.merchant,
          occurredOn: it.occurredOn,
          refNumber: it.refNumber ?? null,
          suggestedCategory: suggestCategoryForMerchant(it.merchant, it.type, Boolean(it.isRefund)),
          isRefund: Boolean(it.isRefund),
        });
        if (res === 'added') added += 1;
      }
      pushToast({
        title: added > 0 ? `Found ${added} new transaction${added === 1 ? '' : 's'} to review` : 'No new transactions found',
        variant: added > 0 ? 'success' : 'default',
      });
    } catch {
      pushToast({ title: 'Could not scan messages', variant: 'danger' });
    }
  };

  const findCategoryId = (suggested: string, type: TransactionType): string => {
    if (type === 'income') return '';
    const exact = categories.find(
      (c) => c.kind === 'expense' && c.name.toLowerCase() === suggested.toLowerCase(),
    );
    return exact?.id ?? categories.find((c) => c.kind === 'expense')?.id ?? '';
  };

  const handleAccept = async (s: SmsSuggestion) => {
    if (!userId) return;
    const catId = findCategoryId(s.suggestedCategory, s.type);
    const note = s.refNumber ? `${s.merchant} (Ref ${s.refNumber})` : s.merchant;
    await addTransaction(userId, {
      type: s.type,
      amount_minor: s.amountMinor,
      category_id: s.type === 'income' ? null : catId || null,
      goal_id: null,
      occurred_on: s.occurredOn,
      note,
      recurring_rule_id: null,
    });
    markAdded(s.id);
    pushToast({
      title: `Added ${s.isRefund ? 'refund' : s.type}: ${s.merchant}`,
      variant: 'success',
    });
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-[var(--accent-finance)] shrink-0" />
            SMS Transaction Detection
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Parsed strictly on your device. Raw messages are never uploaded or logged.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setPasteOpen((v) => !v)}>
            <Sparkles className="h-3.5 w-3.5" /> Paste SMS
          </Button>
          {isNativeAndroid && enabled && (
            <Button size="sm" variant="outline" onClick={handleScanRecent}>
              Scan 30 days
            </Button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Toggle SMS transaction detection"
            onClick={handleToggle}
            className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors cursor-pointer ${
              enabled
                ? 'border-transparent bg-[var(--accent-habits)]'
                : 'border-[var(--border-strong)] bg-[var(--surface-alt)]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Paste / iPhone Shortcuts box (works on iOS, Android, Web) */}
      {pasteOpen && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3.5 space-y-2.5">
          <Label htmlFor="sms-paste-input">
            Paste a bank, card, or UPI alert (iPhone: works with Shortcuts automation too)
          </Label>
          <Input
            id="sms-paste-input"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="e.g., INR 450.00 debited from A/c XX1234 to SWIGGY on 31-12-26 Ref 412345678901"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setPasteText(''); setPasteOpen(false); }}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (!pasteText.trim()) return;
                ingestRawText(pasteText, true);
                setPasteText(''); // Immediately clear raw text from UI state
              }}
            >
              Detect
            </Button>
          </div>
        </div>
      )}

      {/* Pending Suggestions (NEVER auto-added) */}
      {suggestions.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-habits)] shrink-0" />
          {enabled
            ? 'No pending suggestions. New bank, card, or UPI alerts appear here for review.'
            : 'Turn on SMS detection or paste a bank/UPI message to review suggestions.'}
        </p>
      ) : (
        <div className="space-y-2">
          {suggestions.map((s) => (
            <div
              key={s.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 px-3.5 py-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      s.isRefund
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : s.type === 'income'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {s.isRefund ? 'Refund' : s.type}
                  </span>
                  <span className="text-sm font-semibold truncate">{s.merchant}</span>
                  <span className="text-[10px] text-[var(--text-muted)] rounded-full border border-[var(--border)] px-2 py-0.5">
                    {s.suggestedCategory}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] font-num">
                  {s.occurredOn}
                  {s.refNumber ? ` · Ref ${s.refNumber}` : ''}
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span
                  className="font-display text-sm font-bold tabular-nums whitespace-nowrap mr-1"
                  style={{ color: s.type === 'income' ? 'var(--accent-habits)' : 'var(--text)' }}
                >
                  {s.type === 'income' ? '+' : '−'}
                  {formatMoney(s.amountMinor, s.currency || currency)}
                </span>
                <Button size="sm" onClick={() => void handleAccept(s)} className="h-8 px-2.5 text-xs">
                  <Check className="h-3.5 w-3.5" /> Add
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onEditSuggestion({
                      type: s.type,
                      amountMinor: s.amountMinor,
                      occurredOn: s.occurredOn,
                      note: s.refNumber ? `${s.merchant} (Ref ${s.refNumber})` : s.merchant,
                      categoryId: findCategoryId(s.suggestedCategory, s.type),
                      suggestionId: s.id,
                    })
                  }
                  className="h-8 px-2 text-xs"
                  aria-label="Edit suggestion"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    dismissSuggestion(s.id);
                    pushToast({ title: 'Suggestion ignored' });
                  }}
                  className="h-8 px-2 text-xs text-[var(--text-muted)] hover:text-[var(--danger)]"
                  aria-label="Ignore suggestion"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Explicit Permission & Privacy Disclosure Modal */}
      <Modal open={disclosureOpen} onOpenChange={setDisclosureOpen} title="SMS Detection Privacy">
        <div className="space-y-4 text-sm text-[var(--text-muted)] leading-relaxed">
          <div className="flex items-start gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)]/55 p-3">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-habits)] shrink-0 mt-0.5" />
            <p className="text-[var(--text)] text-xs leading-relaxed">
              <strong>100% on-device parsing.</strong> Raw SMS messages are processed strictly in
              memory and are <strong>never uploaded, stored, or logged</strong>.
            </p>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-xs">
            <li>
              <strong>Android:</strong> requests <code>READ_SMS</code> and <code>RECEIVE_SMS</code>{' '}
              only to read bank, card, and UPI alerts.
            </li>
            <li>
              <strong>iPhone:</strong> Apple does not permit automatic SMS reading; use{' '}
              <strong>Paste SMS</strong> or the iOS Shortcuts automation (<code>?sms=</code>).
            </li>
            <li>
              OTPs, PIN/CVV alerts, failed payments, balance alerts, and personal messages are
              ignored immediately.
            </li>
            <li>
              Transactions are <strong>never added automatically</strong> — you always tap{' '}
              <strong>Add</strong>, <strong>Edit</strong>, or <strong>Ignore</strong>.
            </li>
          </ul>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDisclosureOpen(false)}>Cancel</Button>
            <Button onClick={confirmEnable}>I understand, turn on</Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
