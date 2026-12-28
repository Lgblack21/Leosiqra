package com.leosiqra.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Telephony;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

// Aplikasi yang isi notifikasinya tidak pernah dibaca Leosiqra, walau dipilih: SMS, telepon,
// chat, email, dan pembuat kode. Di situlah OTP dan percakapan pribadi muncul.
final class AplikasiTerlarang {
    private static final Set<String> PAKET = new HashSet<>(Arrays.asList(
        // SMS & telepon
        "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms", "com.android.mms.service",
        "com.android.messaging", "com.coloros.mms", "com.oneplus.mms", "com.miui.smsextra", "com.huawei.message",
        "com.android.phone", "com.android.server.telecom", "com.android.dialer", "com.google.android.dialer", "com.samsung.android.dialer",
        "com.truecaller",
        // Chat
        "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.telegram.messenger.web", "org.thunderdog.challegram",
        "jp.naver.line.android", "com.facebook.orca", "com.facebook.mlite", "com.instagram.android", "com.discord", "com.viber.voip",
        "org.thoughtcrime.securesms", "com.tencent.mm", "com.kakao.talk", "com.bbm.enterprise", "com.Slack", "com.microsoft.teams",
        // Email
        "com.google.android.gm", "com.google.android.gm.lite", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail",
        "com.samsung.android.email.provider", "com.android.email", "ch.protonmail.android", "com.google.android.apps.dynamite",
        // Pembuat kode & sandi
        "com.google.android.apps.authenticator2", "com.azure.authenticator", "com.authy.authy", "com.google.android.gms"));
    private static final Pattern NAMA = Pattern.compile(
        "\\b(?:sms|mms|messag\\w*|messenger|pesan|perpesanan|whatsapp|telegram|authenticator|otp|e-?mail|gmail|outlook)\\b|autentikator",
        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private AplikasiTerlarang() { }

    static boolean dikenal(String paket, String nama) {
        return PAKET.contains(paket) || NAMA.matcher(nama).find();
    }

    static boolean diblokir(Context c, String paket) {
        if (dikenal(paket, NotifBankPlugin.namaAplikasi(c, paket))) return true;
        try {
            if (paket.equals(Telephony.Sms.getDefaultSmsPackage(c))) return true;
        } catch (RuntimeException e) {
            // Tablet tanpa SMS: lanjut ke pemeriksaan berikutnya.
        }
        // Aplikasi SMS mana pun, termasuk yang mereknya tidak ada di daftar.
        Intent kirimSms = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:0")).setPackage(paket);
        return !c.getPackageManager().queryIntentActivities(kirimSms, 0).isEmpty();
    }
}
