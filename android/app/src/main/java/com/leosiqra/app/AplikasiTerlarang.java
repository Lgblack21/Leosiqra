package com.leosiqra.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.provider.Telephony;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

final class AplikasiTerlarang {
    private static final Set<String> PAKET = new HashSet<>(Arrays.asList(
        "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms", "com.android.mms.service",
        "com.android.messaging", "com.coloros.mms", "com.oneplus.mms", "com.miui.smsextra", "com.huawei.message",
        "com.android.phone", "com.android.server.telecom", "com.android.dialer", "com.google.android.dialer", "com.samsung.android.dialer",
        "com.truecaller",
        "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.telegram.messenger.web", "org.thunderdog.challegram",
        "jp.naver.line.android", "com.facebook.orca", "com.facebook.mlite", "com.instagram.android", "com.discord", "com.viber.voip",
        "org.thoughtcrime.securesms", "com.tencent.mm", "com.kakao.talk", "com.bbm.enterprise", "com.Slack", "com.microsoft.teams",
        "com.google.android.gm", "com.google.android.gm.lite", "com.microsoft.office.outlook", "com.yahoo.mobile.client.android.mail",
        "com.samsung.android.email.provider", "com.android.email", "ch.protonmail.android", "com.google.android.apps.dynamite",
        "com.google.android.apps.authenticator2", "com.azure.authenticator", "com.authy.authy", "com.google.android.gms"));
    private static final Pattern NAMA = Pattern.compile(
        "\\b(?:sms|mms|messag\\w*|messenger|pesan|perpesanan|whatsapp|telegram|authenticator|otp|e-?mail|gmail|outlook)\\b|autentikator",
        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private AplikasiTerlarang() { }

    static boolean dikenal(String paket, String nama) {
        return PAKET.contains(paket) || NAMA.matcher(nama).find();
    }

    static List<String> terpasang(Context c) {
        PackageManager pm = c.getPackageManager();
        Set<String> calon = new HashSet<>(PAKET);
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0))
            calon.add(r.activityInfo.packageName);
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:0")), 0))
            calon.add(r.activityInfo.packageName);
        List<String> hasil = new ArrayList<>();
        for (String p : calon) {
            if (p.equals(c.getPackageName())) continue;
            try {
                pm.getApplicationInfo(p, 0);
            } catch (PackageManager.NameNotFoundException e) {
                continue;
            }
            if (diblokir(c, p)) hasil.add(p);
        }
        return hasil;
    }

    static boolean diblokir(Context c, String paket) {
        if (dikenal(paket, NotifBankPlugin.namaAplikasi(c, paket))) return true;
        try {
            if (paket.equals(Telephony.Sms.getDefaultSmsPackage(c))) return true;
        } catch (RuntimeException e) {
        }
        Intent kirimSms = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:0")).setPackage(paket);
        return !c.getPackageManager().queryIntentActivities(kirimSms, 0).isEmpty();
    }
}
