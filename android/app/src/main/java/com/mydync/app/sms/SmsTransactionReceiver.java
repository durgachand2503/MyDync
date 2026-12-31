package com.mydync.app.sms;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.mydync.app.MainActivity;
import com.mydync.app.R;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * On-device bank/card/UPI SMS transaction detector.
 * PRIVACY GUARANTEE:
 * - Runs ONLY when the user explicitly turns on SMS detection in Finance.
 * - Parses strictly in RAM. Raw SMS body is NEVER logged, persisted, or uploaded.
 * - Drops OTPs, PIN/CVV alerts, personal chats, failed payments, and balance-only alerts.
 * - Queues ONLY structured fields for user review (Add / Edit / Ignore). Never auto-adds.
 */
public class SmsTransactionReceiver extends BroadcastReceiver {
    public static final String PREFS_NAME = "mydync_sms";
    public static final String KEY_ENABLED = "sms_detection_enabled";
    public static final String KEY_QUEUE = "pending_suggestions_json";
    public static final String KEY_SEEN = "seen_fingerprints_json";
    private static final String CHANNEL_ID = "mydync_sms_suggestions";
    private static final int MAX_QUEUE = 40;
    private static final int MAX_SEEN = 300;

    private static final Pattern OTP_PATTERN = Pattern.compile(
        "\\b(otp|one[\\s-]?time[\\s-]?password|verification\\s+code|auth(?:entication)?\\s+code|security\\s+code|cvv|mpin|upi\\s+pin|do\\s+not\\s+share|secret\\s+code|login\\s+code)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern FAILED_PATTERN = Pattern.compile(
        "\\b(failed|declined|unsuccessful|could\\s+not\\s+be\\s+processed|rejected|timed\\s*out|insufficient\\s+funds|not\\s+debited|cancelled|canceled)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern REFUND_PATTERN = Pattern.compile(
        "\\b(refund(?:ed)?|reversal|reversed|cashback|credited\\s+back|chargeback|returned\\s+to)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern DEBIT_PATTERN = Pattern.compile(
        "\\b(debited|spent|paid|sent|purchase(?:d)?|charged|withdrawn|deducted|auto[\\s-]?debit|emi\\s+paid|bill\\s+paid)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern CREDIT_PATTERN = Pattern.compile(
        "\\b(credited|received|deposited|salary|neft\\s+cr|imps\\s+cr|upi\\s+cr|payout)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern BALANCE_ONLY_PATTERN = Pattern.compile(
        "\\b(avl\\.?\\s*bal(?:ance)?|available\\s+bal(?:ance)?|bal(?:ance)?\\s+is|closing\\s+bal(?:ance)?|statement\\s+generated)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern SENDER_PATTERN = Pattern.compile(
        "(HDFC|ICICI|SBI|AXIS|KOTAK|PNB|BOB|CANARA|IDFC|INDUS|YESB|SCBL|CITI|AMEX|HSBC|UNION|PAYTM|PHONEPE|GPAY|BHIM|UPI|CARD|BANK|BNK|INDB|FEDB|RBL|AUFB|CRED|ONECARD|AMAZON)",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern AMOUNT_PATTERN = Pattern.compile(
        "(?:INR|Rs\\.?|₹|USD|\\$|EUR|€|GBP|£)\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern REF_PATTERN = Pattern.compile(
        "\\b(?:UTR|UPI\\s*Ref(?:\\s*No)?|Ref(?:\\s*No)?\\.?|TXN(?:\\s*ID)?|Txn\\s*No)\\s*[:#\\-]?\\s*([A-Z0-9]{6,22})",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern MERCHANT_PATTERN = Pattern.compile(
        "\\bfrom\\s+(?!a/c|acct|account|your\\s+a/c)([A-Za-z0-9@._&\\-\\s]{2,36}?)(?=\\s+(?:on|ref|utr|avl|bal|via|to\\s+a/c)|[.,;\\n]|$)|\\b(?:to\\s+VPA|to|at|towards|for|merchant)\\s+(?!your\\s+)([A-Za-z0-9@._&\\-\\s]{2,36}?)(?=\\s+(?:on|ref|utr|avl|bal|via|using|not\\s+you|if\\s+not)|[.,;\\n]|$)",
        Pattern.CASE_INSENSITIVE
    );

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) {
            return;
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, false)) {
            return;
        }

        try {
            SmsMessage[] messages = Telephony.Sms.Intents.getMessagesFromIntent(intent);
            if (messages == null || messages.length == 0) return;

            String sender = "";
            StringBuilder bodyBuilder = new StringBuilder();
            long timestamp = System.currentTimeMillis();
            for (SmsMessage msg : messages) {
                if (msg == null) continue;
                if (sender.isEmpty() && msg.getOriginatingAddress() != null) {
                    sender = msg.getOriginatingAddress();
                }
                if (msg.getMessageBody() != null) {
                    bodyBuilder.append(msg.getMessageBody()).append(' ');
                }
                if (msg.getTimestampMillis() > 0) {
                    timestamp = msg.getTimestampMillis();
                }
            }

            // Extract ONLY structured fields; raw message string goes out of scope immediately.
            JSONObject parsed = parseInMemory(bodyBuilder.toString(), sender, timestamp);
            if (parsed == null) return;

            boolean added = enqueueStructured(context, parsed);
            if (added) {
                notifyReview(context, parsed);
            }
        } catch (Throwable ignored) {
            // Never log SMS errors containing message fragments
        }
    }

    /** Parses SMS strictly in memory. Returns null for OTPs, spam, personal, failed, or balance-only alerts. */
    public static JSONObject parseInMemory(String rawBody, String sender, long tsMillis) {
        if (rawBody == null) return null;
        String body = rawBody.replaceAll("\\s+", " ").trim();
        if (body.length() < 12) return null;

        if (OTP_PATTERN.matcher(body).find()) return null;
        if (FAILED_PATTERN.matcher(body).find()) return null;

        boolean hasBankSender = sender != null && SENDER_PATTERN.matcher(sender).find();
        Matcher amtMatcher = AMOUNT_PATTERN.matcher(body);
        if (!amtMatcher.find()) return null;
        if (!hasBankSender && !body.toLowerCase(Locale.US).matches(".*\\b(a/c|acct|account|card|upi|vpa|bank|imps|neft)\\b.*")) {
            return null;
        }

        boolean isRefund = REFUND_PATTERN.matcher(body).find();
        boolean isDebit = DEBIT_PATTERN.matcher(body).find() && !isRefund;
        boolean isCredit = CREDIT_PATTERN.matcher(body).find() || isRefund;

        if (BALANCE_ONLY_PATTERN.matcher(body).find() && !isDebit && !isCredit) {
            return null;
        }
        if (!isDebit && !isCredit) return null;

        String rawAmt = amtMatcher.group(1);
        if (rawAmt == null) return null;
        long amountMinor;
        try {
            double major = Double.parseDouble(rawAmt.replace(",", ""));
            if (major <= 0) return null;
            amountMinor = Math.round(major * 100.0);
        } catch (NumberFormatException e) {
            return null;
        }

        String type = (isRefund || (isCredit && !DEBIT_PATTERN.matcher(body).find())) ? "income" : "expense";
        String refNumber = null;
        Matcher refMatcher = REF_PATTERN.matcher(body);
        if (refMatcher.find()) {
            refNumber = refMatcher.group(1) != null ? refMatcher.group(1).toUpperCase(Locale.US) : null;
        }

        String merchant = "Bank / UPI Transaction";
        Matcher mMatcher = MERCHANT_PATTERN.matcher(body);
        if (mMatcher.find()) {
            String rawGroup = mMatcher.group(1) != null ? mMatcher.group(1) : mMatcher.group(2);
            if (rawGroup != null) {
                String cleaned = rawGroup.replaceAll("[*@#_]+", " ").replaceAll("\\s+", " ").trim();
                if (cleaned.length() >= 2 && cleaned.length() <= 44) {
                    merchant = cleaned;
                }
            }
        }

        String occurredOn = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(tsMillis));
        String fp = (refNumber != null && !refNumber.isEmpty())
            ? "ref:" + refNumber
            : "fp:" + type + ":" + amountMinor + ":" + occurredOn + ":" +
              merchant.toLowerCase(Locale.US).replaceAll("[^a-z0-9]+", "");

        try {
            JSONObject obj = new JSONObject();
            obj.put("fingerprint", fp);
            obj.put("type", type);
            obj.put("amountMinor", amountMinor);
            obj.put("currency", "INR");
            obj.put("merchant", merchant);
            obj.put("occurredOn", occurredOn);
            obj.put("refNumber", refNumber != null ? refNumber : JSONObject.NULL);
            obj.put("isRefund", isRefund);
            obj.put("detectedAt", new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).format(new Date()));
            return obj;
        } catch (Throwable e) {
            return null;
        }
    }

    public static synchronized boolean enqueueStructured(Context context, JSONObject item) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String fp = item.optString("fingerprint", "");
        if (fp.isEmpty()) return false;

        try {
            JSONArray seen = new JSONArray(prefs.getString(KEY_SEEN, "[]"));
            for (int i = 0; i < seen.length(); i++) {
                if (fp.equals(seen.optString(i))) return false;
            }

            JSONArray queue = new JSONArray(prefs.getString(KEY_QUEUE, "[]"));
            for (int i = 0; i < queue.length(); i++) {
                JSONObject existing = queue.optJSONObject(i);
                if (existing != null && fp.equals(existing.optString("fingerprint"))) return false;
            }

            JSONArray nextQueue = new JSONArray();
            nextQueue.put(item);
            for (int i = 0; i < queue.length() && i < MAX_QUEUE - 1; i++) {
                nextQueue.put(queue.get(i));
            }

            JSONArray nextSeen = new JSONArray();
            nextSeen.put(fp);
            for (int i = 0; i < seen.length() && i < MAX_SEEN - 1; i++) {
                nextSeen.put(seen.get(i));
            }

            prefs.edit()
                .putString(KEY_QUEUE, nextQueue.toString())
                .putString(KEY_SEEN, nextSeen.toString())
                .apply();
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    private void notifyReview(Context context, JSONObject item) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Detected Transactions (Review)",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                ch.setDescription("On-device transaction suggestions waiting for your review. Never auto-added.");
                manager.createNotificationChannel(ch);
            }
        }

        String typeLabel = item.optBoolean("isRefund", false)
            ? "Refund"
            : ("income".equals(item.optString("type")) ? "Income" : "Expense");
        double major = item.optLong("amountMinor", 0) / 100.0;
        String merchant = item.optString("merchant", "Transaction");

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openIntent.putExtra("mydync_route", "/finance");
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(context, 4201, openIntent, flags);

        NotificationCompat.Builder b = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(typeLabel + " detected · Review in MyDync")
            .setContentText(String.format(Locale.US, "₹%.2f · %s (tap to Add / Edit / Ignore)", major, merchant))
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE) // Hide amounts on lock screen!
            .setAutoCancel(true)
            .setContentIntent(pi);

        try {
            NotificationManagerCompat.from(context).notify((int) (System.currentTimeMillis() % 100000), b.build());
        } catch (SecurityException ignored) {
            // Notification permission not granted
        }
    }
}
