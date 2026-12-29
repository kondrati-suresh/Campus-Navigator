package io.github.kondratisuresh.campusnavigator;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

/** Serves the same offline campus demo as the browser, with no JavaScript bridge. */
public final class MainActivity extends Activity {
    private static final String START_URL =
            "https://" + WebViewAssetLoader.DEFAULT_DOMAIN + "/assets/index.html";
    private WebView campus;

    @Override
    @SuppressLint("SetJavaScriptEnabled") // Only bundled assets can load in this WebView.
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        FrameLayout content = new FrameLayout(this);
        campus = new WebView(this);
        content.addView(campus);
        // Android 15 enforces edge-to-edge. Older releases already fit the content.
        if (Build.VERSION.SDK_INT >= 35) {
            content.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(content);

        WebSettings settings = campus.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        campus.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse asset = loader.shouldInterceptRequest(request.getUrl());
                // Never fall back to the network, even for missing assets.
                return asset != null ? asset : new WebResourceResponse("text/plain", "UTF-8", null);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !START_URL.equals(request.getUrl().toString());
            }
        });
        campus.loadUrl(START_URL);

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    private void handleBack() {
        campus.evaluateJavascript(
                "typeof window.campusBack === 'function' && window.campusBack()",
                handled -> {
                    if (!"true".equals(handled) && !isDestroyed() && !moveTaskToBack(false)) {
                        finish();
                    }
                });
    }

    @Override
    @SuppressWarnings("deprecation") // Android 12 and earlier.
    public void onBackPressed() {
        handleBack();
    }

    @Override
    protected void onDestroy() {
        ((FrameLayout) campus.getParent()).removeView(campus);
        campus.destroy();
        super.onDestroy();
    }
}
