package com.iambrizo.mossvale;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;

public final class TownActivity extends Activity {
    private static final String HOME = "https://www.iambrizo.com/mossvale/";
    private static final int EXPORT_PHOTO = 1;
    private WebView game;
    private byte[] photo;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        game = new WebView(this);
        frame.addView(game);
        frame.setBackgroundColor(0xff143e44);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebViewClient(new TownClient());
        game.setDownloadListener((url, agent, disposition, mime, size) -> exportPhoto(url));
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        game.loadUrl(HOME);
    }

    // Keep the web game's HTTPS origin for session cookies and POSTs. Serve all
    // executable content locally, with no filesystem access or JavaScript bridge.
    private final class TownClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if (url.equals(HOME + "api/town-chat") && request.getMethod().equals("POST")) return null;
            if (url.startsWith(HOME) && request.getMethod().equals("GET")) {
                String name = url.substring(HOME.length());
                String type = null;
                switch (name) {
                    case "": name = "town.html"; type = "text/html"; break;
                    case "town.js":
                    case "town-horizon.js": type = "application/javascript"; break;
                    case "town-icon.png": type = "image/png"; break;
                    case "town-theme.m4a": type = "audio/mp4"; break;
                }
                if (type != null) {
                    try {
                        WebResourceResponse res = new WebResourceResponse(type,
                                type.startsWith("text/") || type.endsWith("javascript") ? "UTF-8" : null,
                                getAssets().open(name));
                        if (name.equals("town.html")) {
                            res.setResponseHeaders(Collections.singletonMap("Content-Security-Policy",
                                    "default-src 'none'; script-src 'self'; worker-src 'self'; connect-src 'self'; "
                                    + "style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; base-uri 'none'"));
                        }
                        return res;
                    } catch (IOException missing) {
                        // Fall through to a local error, never a different build on the network.
                    }
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (request.isForMainFrame() && "https".equals(uri.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException unavailable) {
                    Toast.makeText(TownActivity.this, "请安装浏览器后再打开链接", Toast.LENGTH_SHORT).show();
                }
            }
            return true;
        }
    }

    // The album exports a data URL. Let the player choose a file without a
    // storage permission or granting the WebView access to content providers.
    private void exportPhoto(String url) {
        if (photo != null || url.length() > 8 * 1024 * 1024) return;
        String ext = url.startsWith("data:image/webp;base64,") ? "webp" : "png";
        if (!url.startsWith("data:image/" + ext + ";base64,")) return;
        try {
            photo = Base64.decode(url.substring(url.indexOf(',') + 1), Base64.DEFAULT);
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("image/" + ext)
                    .putExtra(Intent.EXTRA_TITLE, "Mossvale-" + System.currentTimeMillis() + "." + ext), EXPORT_PHOTO);
        } catch (ActivityNotFoundException | IllegalArgumentException error) {
            photo = null;
            Toast.makeText(this, "照片导出失败", Toast.LENGTH_SHORT).show();
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != EXPORT_PHOTO || photo == null) return;
        byte[] bytes = photo;
        photo = null;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
            if (out == null) throw new IOException();
            out.write(bytes);
        } catch (IOException | SecurityException error) {
            Toast.makeText(this, "照片保存失败", Toast.LENGTH_SHORT).show();
        }
    }

    private void back() {
        game.evaluateJavascript("(() => {if (!document.querySelector('#layer:not([hidden]),"
                + "#speech:not([hidden]),#zoom-toggle[aria-expanded=true]')) return false;"
                + "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));"
                + "return true})()", handled -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
    }

    @Override public void onBackPressed() { back(); }
    @Override protected void onPause() { game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); game.onResume(); }
    @Override protected void onDestroy() {
        ((FrameLayout) game.getParent()).removeView(game);
        game.destroy();
        super.onDestroy();
    }
}
