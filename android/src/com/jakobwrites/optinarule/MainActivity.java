package com.jakobwrites.optinarule;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String APP_HOST = "optina.local";
    private static final String START_URL = "https://" + APP_HOST + "/index.html";
    private static final String PREFS_NAME = "optina_prefs";
    private static final String KEY_THEME = "theme";
    private static final int COLOR_LIGHT_BG = 0xFFF6F1E7;
    private static final int COLOR_OLED_BG = Color.BLACK;

    private FrameLayout rootLayout;
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootLayout = new FrameLayout(this);
        rootLayout.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        rootLayout.addView(webView);
        setContentView(rootLayout);

        setupInsets();
        applySystemBars(initialDarkMode());
        setupWebView();
        setupBackNavigation();

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (prefs.getString(KEY_THEME, null) == null) {
            int nightFlags = newConfig.uiMode & Configuration.UI_MODE_NIGHT_MASK;
            applySystemBars(nightFlags == Configuration.UI_MODE_NIGHT_YES);
        }
    }

    private boolean initialDarkMode() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        String saved = prefs.getString(KEY_THEME, null);
        if ("dark".equals(saved)) return true;
        if ("light".equals(saved)) return false;
        int nightFlags = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return nightFlags == Configuration.UI_MODE_NIGHT_YES;
    }

    private void setupInsets() {
        rootLayout.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets bars = insets.getInsets(
                            WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    Insets ime = insets.getInsets(WindowInsets.Type.ime());
                    int bottom = Math.max(bars.bottom, ime.bottom);
                    v.setPadding(bars.left, bars.top, bars.right, bottom);
                    return WindowInsets.CONSUMED;
                } else {
                    v.setPadding(
                            insets.getSystemWindowInsetLeft(),
                            insets.getSystemWindowInsetTop(),
                            insets.getSystemWindowInsetRight(),
                            insets.getSystemWindowInsetBottom());
                    return insets;
                }
            }
        });
        rootLayout.requestApplyInsets();
    }

    private void applySystemBars(boolean isDark) {
        int bg = isDark ? COLOR_OLED_BG : COLOR_LIGHT_BG;
        rootLayout.setBackgroundColor(bg);
        if (webView != null) {
            webView.setBackgroundColor(bg);
        }

        Window window = getWindow();
        if (window == null) return;

        if (Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(bg);
            window.setNavigationBarColor(bg);
        }

        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(isDark ? 0 : mask, mask);
            }
        } else {
            View decor = window.getDecorView();
            int flags = decor.getSystemUiVisibility();
            if (isDark) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            } else {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                }
            }
            decor.setSystemUiVisibility(flags);
        }
    }

    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new OptinaBridge(), "OptinaAndroid");
        webView.setWebViewClient(new LocalAssetWebViewClient());
    }

    private void setupBackNavigation() {
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    new OnBackInvokedCallback() {
                        @Override
                        public void onBackInvoked() {
                            if (webView != null && webView.canGoBack()) {
                                webView.goBack();
                            } else {
                                finish();
                            }
                        }
                    });
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            rootLayout.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private final class OptinaBridge {
        @JavascriptInterface
        public void syncBars(final String theme) {
            final boolean isDark = "dark".equals(theme);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applySystemBars(isDark);
                }
            });
        }

        @JavascriptInterface
        public void saveTheme(final String theme) {
            final boolean isDark = "dark".equals(theme);
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                    .edit()
                    .putString(KEY_THEME, isDark ? "dark" : "light")
                    .apply();
            syncBars(theme);
        }

        @JavascriptInterface
        public void setTheme(final String theme) {
            saveTheme(theme);
        }

        @JavascriptInterface
        public void shareText(final String title, final String text) {
            if (text == null || text.isEmpty()) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    if (title != null && !title.isEmpty()) {
                        send.putExtra(Intent.EXTRA_SUBJECT, title);
                    }
                    send.putExtra(Intent.EXTRA_TEXT, text);
                    try {
                        startActivity(Intent.createChooser(send, title != null ? title : "Share notes"));
                    } catch (ActivityNotFoundException ignored) {
                        /* No share target available. */
                    }
                }
            });
        }

        @JavascriptInterface
        public void shareImage(final String base64Png, final String filename, final String caption) {
            if (base64Png == null || base64Png.isEmpty()) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                        File shareDir = new File(getCacheDir(), "share");
                        if (!shareDir.exists()) {
                            shareDir.mkdirs();
                        }
                        String safeName = (filename != null && filename.matches("[a-zA-Z0-9._-]+\\.png"))
                                ? filename
                                : "optina-verse.png";
                        File outFile = new File(shareDir, safeName);
                        try (FileOutputStream fos = new FileOutputStream(outFile)) {
                            fos.write(bytes);
                        }
                        Uri contentUri = Uri.parse("content://" + ShareImageProvider.AUTHORITY + "/" + safeName);
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("image/png");
                        send.putExtra(Intent.EXTRA_STREAM, contentUri);
                        if (caption != null && !caption.isEmpty()) {
                            send.putExtra(Intent.EXTRA_TEXT, caption);
                        }
                        send.setClipData(ClipData.newRawUri("Optina verse card", contentUri));
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(send, "Share verse card"));
                    } catch (Exception ignored) {
                        /* Failed to decode or share image. */
                    }
                }
            });
        }
    }

    private final class LocalAssetWebViewClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !APP_HOST.equals(uri.getHost())) {
                return super.shouldInterceptRequest(view, request);
            }

            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) {
                path = "index.html";
            } else {
                while (path.startsWith("/")) {
                    path = path.substring(1);
                }
                if (path.isEmpty() || path.endsWith("/")) {
                    path = path + "index.html";
                }
            }

            if (path.contains("..")) {
                return notFound();
            }

            try {
                InputStream stream = getAssets().open("www/" + path);
                String mime = guessMime(path);
                String encoding = isTextMime(mime) ? "utf-8" : null;
                return new WebResourceResponse(mime, encoding, stream);
            } catch (IOException err) {
                return notFound();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null) return false;
            if (APP_HOST.equals(uri.getHost())) {
                return false;
            }
            String scheme = uri.getScheme();
            if ("http".equals(scheme) || "https".equals(scheme)) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                    /* No browser installed; stay put. */
                }
                return true;
            }
            return true;
        }

        private WebResourceResponse notFound() {
            byte[] body = "Not found".getBytes(StandardCharsets.UTF_8);
            return new WebResourceResponse(
                    "text/plain",
                    "utf-8",
                    404,
                    "Not Found",
                    null,
                    new ByteArrayInputStream(body));
        }

        private String guessMime(String path) {
            String lower = path.toLowerCase();
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".js")) return "application/javascript";
            if (lower.endsWith(".woff2")) return "font/woff2";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".json")) return "application/json";
            return "application/octet-stream";
        }

        private boolean isTextMime(String mime) {
            return mime.startsWith("text/")
                    || "application/javascript".equals(mime)
                    || "application/json".equals(mime)
                    || "image/svg+xml".equals(mime);
        }
    }
}
