package com.leosiqra.app;

import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EmoneyPlugin.class);
        registerPlugin(BilahSistemPlugin.class);
        registerPlugin(NotifBankPlugin.class);
        registerPlugin(BerkasPlugin.class);
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                String alamat = webView.getUrl();
                if (alamat != null && alamat.startsWith("https://localhost/")) tutupSplash();
            }
        });
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) setRecentsScreenshotEnabled(false);
    }

    private void tutupSplash() {
        getBridge().callPluginMethod("SplashScreen", "hide", new PluginCall(null, "SplashScreen", PluginCall.CALLBACK_ID_DANGLING, "hide", new JSObject()) {
            @Override
            public void resolve() {}
        });
    }
}
