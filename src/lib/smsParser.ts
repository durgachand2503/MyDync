/**
 * On-device SMS transaction parser for bank, card, and UPI alerts.
 * PRIVACY INVARIANTS:
 * - Pure in-memory parsing only — NEVER logs, persists, or uploads raw SMS text.
 * - Rejects OTPs, verification codes, PIN/CVV alerts, promotional spam, and personal messages.
 * - Flags failed/declined payments and balance-only alerts so they are never suggested as spend.
 * - Handles refunds/reversals cleanly as income suggestions.
 */

export type SmsTxType = 'expense' | 'income';
export type SmsTxStatus = 'completed' | 'refund' | 'failed' | 'balance_only' | 'ignored';

export interface ParsedSmsTransaction {
  fingerprint: string;
  status: SmsTxStatus;
  type: SmsTxType;
  amountMinor: number;
  currency: string;
  merchant: string;
  occurredOn: string; // YYYY-MM-DD
  refNumber: string | null;
  suggestedCategory: string;
  isRefund: boolean;
  reason?: string;
}

const OTP_RE =
  /\b(otp|one[\s-]?time[\s-]?password|verification\s+code|auth(?:entication)?\s+code|security\s+code|cvv|mpin|upi\s+pin|do\s+not\s+share|secret\s+code|login\s+code)\b/i;

const FAILED_RE =
  /\b(failed|declined|unsuccessful|could\s+not\s+be\s+processed|rejected|timed\s*out|payment\s+pending|insufficient\s+funds|not\s+debited|cancelled|canceled)\b/i;

const REFUND_RE =
  /\b(refund(?:ed)?|reversal|reversed|cashback|credited\s+back|chargeback|returned\s+to)\b/i;

const DEBIT_RE =
  /\b(debited|spent|paid|sent|purchase(?:d)?|charged|withdrawn|deducted|txn\s+of|transfer(?:red)?\s+to|auto[\s-]?debit|emi\s+paid|bill\s+paid)\b/i;

const CREDIT_RE =
  /\b(credited|received|deposited|salary|neft\s+cr|imps\s+cr|upi\s+cr|payout)\b/i;

const BALANCE_ONLY_RE =
  /\b(avl\.?\s*bal(?:ance)?|available\s+bal(?:ance)?|bal(?:ance)?\s+is|closing\s+bal(?:ance)?|min\.?\s*bal(?:ance)?|statement\s+generated|due\s+on|minimum\s+amount\s+due)\b/i;

const PROMO_RE =
  /\b(offer|discount|pre[\s-]?approved|apply\s+now|cashback\s+up\s+to|win\s+rs|loan\s+up\s+to|unsubscribe|t&c\s+apply|reward\s+points\s+expir)\b/i;

const BANK_SENDER_RE =
  /(HDFC|ICICI|SBI|AXIS|KOTAK|PNB|BOB|CANARA|IDFC|INDUS|YESB|SCBL|CITI|AMEX|HSBC|UNION|PAYTM|PHONEPE|GPAY|BHIM|UPI|CARD|BANK|BNK|INDB|FEDB|RBL|AUFB|JUPITR|FI|SLICE|CRED|ONECARD|AMAZON)/i;

const AMOUNT_RE =
  /(?:INR|Rs\.?|₹|USD|\$|EUR|€|GBP|£)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i;

const AMOUNT_ALT_RE =
  /(?:debited|credited|spent|paid|sent|received|refund(?:ed)?|of)\s+(?:by\s+|for\s+|with\s+)?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i;

const REF_RE =
  /\b(?:UTR|UPI\s*Ref(?:\s*No)?|Ref(?:\s*No)?\.?|Reference(?:\s*No)?|TXN(?:\s*ID)?|Txn\s*No)\s*[:#\-]?\s*([A-Z0-9]{6,22})/i;

const CATEGORY_RULES: Array<[RegExp, string]> = [
  [/\b(swiggy|zomato|blinkit|zepto|instamart|bigbasket|dmart|starbucks|cafe|coffee|restaurant|pizza|burger|kfc|mcdonald|dominos|grocer|food|bakery|tea)\b/i, 'Food'],
  [/\b(uber|ola|rapido|metro|irctc|redbus|indigo|air\s*india|vistara|fuel|petrol|diesel|hpcl|bpcl|iocl|shell|fastag|toll|parking|cab|auto)\b/i, 'Transport'],
  [/\b(netflix|spotify|youtube|prime|hotstar|jio|airtel|vi\b|bsnl|act\s*fibernet|broadband|wifi|electricity|bescom|apspdcl|apepdcl|tsspdcl|gas|water\s+bill|recharge|insurance|lic|emi|rent|subscription|icloud|apple|google\s+one)\b/i, 'Bills'],
  [/\b(amazon|flipkart|myntra|ajio|meesho|nykaa|croma|reliance\s+digital|ikea|decathlon|mall|shop|store|mart)\b/i, 'Shopping'],
  [/\b(apollo|medplus|1mg|pharmeasy|hospital|clinic|doctor|dental|pharmacy|lab|diagnostic|gym|cult\.?fit|fitness|health)\b/i, 'Health'],
  [/\b(udemy|coursera|books|kindle|school|college|tuition|exam|fee|education)\b/i, 'Education'],
  [/\b(bookmyshow|pvr|inox|movie|concert|game|steam|playstation|entertainment)\b/i, 'Entertainment'],
];

function localDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateFromText(text: string, fallbackDate: string): string {
  // DD-MM-YYYY, DD/MM/YY, DD-MM-YY
  const numMatch = text.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/);
  if (numMatch) {
    const day = Number(numMatch[1]);
    const month = Number(numMatch[2]);
    let year = Number(numMatch[3]);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 2000 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  // DD-Mon-YY or DD Mon YYYY (e.g. 31-Dec-26 or 31 Dec 2026)
  const monMap: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  };
  const monMatch = text.match(/\b(\d{1,2})[\s\-\/]([A-Za-z]{3})[A-Za-z]*[\s\-\/](\d{2,4})\b/);
  if (monMatch) {
    const day = Number(monMatch[1]);
    const month = monMap[monMatch[2].toLowerCase()];
    let year = Number(monMatch[3]);
    if (year < 100) year += 2000;
    if (month && day >= 1 && day <= 31 && year >= 2000 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return fallbackDate;
}

function cleanMerchant(raw: string): string {
  return raw
    .replace(/\b(ref(?:\s*no)?|utr|avl|bal|on|dated|not\s+you|info|if\s+not|call|sms|via|upi)\b.*$/i, '')
    .replace(/[*@#_]+/g, ' ')
    .replace(/[.,;:()\[\]]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
}

function extractMerchant(text: string): string {
  // Prefer `from <merchant>` when present in refund/credit messages ("to your HDFC card from AMAZON")
  const patterns = [
    /\bfrom\s+(?!a\/c|acct|account|your\s+a\/c)([A-Za-z0-9@._&\-\s]{2,42}?)(?=\s+(?:on|ref|utr|avl|bal|via|to\s+a\/c|\d{2}[\/\-])|[.,;\n]|$)/i,
    /\b(?:to\s+VPA|to|at|towards|for|merchant|info[:\s]+UPI\/[A-Z0-9]+\/|VPA)\s+(?!your\s+)([A-Za-z0-9@._&\-\s]{2,42}?)(?=\s+(?:on|ref|utr|avl|bal|via|using|not\s+you|if\s+not|\d{2}[\/\-])|[.,;\n]|$)/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const cleaned = cleanMerchant(m[1]);
      if (cleaned.length >= 2 && !/^(a\/c|acct|account|your|bank|card|rs|inr|upi)$/i.test(cleaned)) {
        return cleaned;
      }
    }
  }
  return 'Bank / UPI Transaction';
}

export function suggestCategoryForMerchant(merchant: string, type: SmsTxType, isRefund: boolean): string {
  if (isRefund) return 'Refund';
  if (type === 'income') return 'Income';
  for (const [re, category] of CATEGORY_RULES) {
    if (re.test(merchant)) return category;
  }
  return 'Other';
}

function normalizeMerchantKey(merchant: string): string {
  return merchant.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20);
}

export function buildSmsFingerprint(params: {
  refNumber: string | null;
  type: SmsTxType;
  amountMinor: number;
  occurredOn: string;
  merchant: string;
}): string {
  if (params.refNumber) {
    return `ref:${params.refNumber.toUpperCase()}`;
  }
  return `fp:${params.type}:${params.amountMinor}:${params.occurredOn}:${normalizeMerchantKey(params.merchant)}`;
}

function detectCurrency(text: string): string {
  if (/\bUSD\b|\$/.test(text)) return 'USD';
  if (/\bEUR\b|€/.test(text)) return 'EUR';
  if (/\bGBP\b|£/.test(text)) return 'GBP';
  return 'INR';
}

/**
 * Parses a single SMS message strictly in memory.
 * Returns null if the message is not a financial alert (e.g. personal chat or OTP).
 */
export function parseTransactionSms(
  rawBody: string,
  sender = '',
  receivedAt: Date = new Date(),
): ParsedSmsTransaction | null {
  const body = (rawBody ?? '').replace(/\s+/g, ' ').trim();
  if (body.length < 12) return null;

  // 1. Always reject OTP / verification / security alerts immediately
  if (OTP_RE.test(body)) {
    return null;
  }

  // 2. Check sender/content signal so personal messages are never parsed
  const hasBankSender = sender ? BANK_SENDER_RE.test(sender) : false;
  const hasAmountSignal = AMOUNT_RE.test(body) || AMOUNT_ALT_RE.test(body);
  const hasActionSignal = DEBIT_RE.test(body) || CREDIT_RE.test(body) || REFUND_RE.test(body);
  const hasAccountSignal = /\b(a\/c|acct|account|card|ending|xx\d{3,4}|upi|vpa|bank|imps|neft|rtgs)\b/i.test(body);

  if (!hasBankSender && !(hasAmountSignal && (hasActionSignal || hasAccountSignal))) {
    return null;
  }

  // 3. Reject promotional spam without real debit/account context
  if (PROMO_RE.test(body) && !hasAccountSignal) {
    return null;
  }

  const fallbackDate = localDateStr(receivedAt);
  const occurredOn = parseDateFromText(body, fallbackDate);
  const currency = detectCurrency(body);

  const amtMatch = body.match(AMOUNT_RE) ?? body.match(AMOUNT_ALT_RE);
  if (!amtMatch) {
    return null;
  }
  const major = Number(amtMatch[1].replaceAll(',', ''));
  if (!Number.isFinite(major) || major <= 0) return null;
  const amountMinor = Math.round(major * 100);

  const refMatch = body.match(REF_RE);
  const refNumber = refMatch?.[1] ? refMatch[1].toUpperCase() : null;
  const merchant = extractMerchant(body);

  // 4. Ignore failed/declined/pending payment notifications (never suggest as spend)
  if (FAILED_RE.test(body)) {
    return {
      fingerprint: buildSmsFingerprint({ refNumber, type: 'expense', amountMinor, occurredOn, merchant }),
      status: 'failed',
      type: 'expense',
      amountMinor,
      currency,
      merchant,
      occurredOn,
      refNumber,
      suggestedCategory: 'Other',
      isRefund: false,
      reason: 'Failed or declined payment alert — ignored automatically.',
    };
  }

  const isRefund = REFUND_RE.test(body);
  const isDebit = DEBIT_RE.test(body) && !isRefund;
  const isCredit = CREDIT_RE.test(body) || isRefund;

  // 5. Ignore pure balance / due-date reminders with no completed debit/credit action
  if (BALANCE_ONLY_RE.test(body) && !isDebit && !isCredit) {
    return {
      fingerprint: buildSmsFingerprint({ refNumber, type: 'expense', amountMinor, occurredOn, merchant }),
      status: 'balance_only',
      type: 'expense',
      amountMinor,
      currency,
      merchant,
      occurredOn,
      refNumber,
      suggestedCategory: 'Other',
      isRefund: false,
      reason: 'Balance or statement alert — no transaction to add.',
    };
  }

  if (!isDebit && !isCredit) {
    return null;
  }

  // Prefer credit/refund when both appear (e.g. "refund credited to card used to pay...")
  const type: SmsTxType = isRefund || (isCredit && !DEBIT_RE.test(body)) ? 'income' : 'expense';
  const suggestedCategory = suggestCategoryForMerchant(`${merchant} ${body}`, type, isRefund);

  return {
    fingerprint: buildSmsFingerprint({ refNumber, type, amountMinor, occurredOn, merchant }),
    status: isRefund ? 'refund' : 'completed',
    type,
    amountMinor,
    currency,
    merchant,
    occurredOn,
    refNumber,
    suggestedCategory,
    isRefund,
  };
}
