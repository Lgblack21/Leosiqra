package com.leosiqra.app;

import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Plugin "BilahSistem": warnai area bilah status Android (dekat jam) supaya
// menyatu dengan pita kepala halaman /app. Android 15+ memaksa edge-to-edge,
// jadi bilah status transparan dan yang terlihat di baliknya adalah latar
// DecorView — itu yang diwarnai. Android < 15 memakai setStatusBarColor.
// Ikon jam/baterai ikut terang/gelap sesuai warna latar.
@CapacitorPlugin(name = "BilahSistem")
public class BilahSistemPlugin extends Plugin {

    @PluginMethod
    public void setColor(PluginCall call) {
        String hex = call.getString("color");
        if (hex == null) {
            call.reject("color wajib diisi");
            return;
        }
        final int color;
        try {
            color = Color.parseColor(hex);
        } catch (IllegalArgumentException e) {
            call.reject("warna tidak valid: " + hex);
            return;
        }
        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            View decor = window.getDecorView();
            decor.setBackgroundColor(color);
            if (Build.VERSION.SDK_INT < 35) {
                window.setStatusBarColor(color);
            }
            // Luminans sederhana: latar terang → ikon gelap.
            double lum = (0.299 * Color.red(color) + 0.587 * Color.green(color) + 0.114 * Color.blue(color)) / 255;
            WindowInsetsControllerCompat ctl = WindowCompat.getInsetsController(window, decor);
            ctl.setAppearanceLightStatusBars(lum > 0.6);
            call.resolve();
        });
    }
}
