package ma.hilal.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private GeolocationPermissions.Callback geo;
    private String geoOrigin;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            // Outside links open in the browser, so no web page ever gets the bridge.
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme())) startActivity(new Intent(Intent.ACTION_VIEW, u));
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                startActivityForResult(p.createIntent(), 2);
                return true;
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    cb.invoke(origin, true, false);
                } else {
                    geo = cb; geoOrigin = origin;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, 3);
                }
            }
        });
        setContentView(web);
        web.setFitsSystemWindows(true);
        web.loadUrl("file:///android_asset/index.html");
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 2 && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            chooser = null;
        }
    }

    @Override public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        if (req == 3 && geo != null) {
            geo.invoke(geoOrigin, r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED, false);
            geo = null;
        }
    }

    private File surah(String reciter, int n) {
        String safe = reciter.replaceAll("[^a-z0-9-]", "_");
        return new File(getExternalFilesDir(Environment.DIRECTORY_MUSIC), safe + "_" + n + ".mp3");
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private class Bridge {
        @JavascriptInterface public void schedule(String json) { Alarms.save(MainActivity.this, json); }

        @JavascriptInterface public void play(String voice) {
            startForegroundService(new Intent(MainActivity.this, AdhanService.class)
                    .putExtra("voice", voice).putExtra("title", "Adhan"));
        }

        @JavascriptInterface public void stop() { stopService(new Intent(MainActivity.this, AdhanService.class)); }

        /** Local address of a saved surah, or an empty string. */
        @JavascriptInterface public String saved(String reciter, int n) {
            File f = surah(reciter, n);
            return f.exists() ? Uri.fromFile(f).toString() : "";
        }

        @JavascriptInterface public void download(String reciter, int n) {
            if (!reciter.matches("[a-z0-9-]+/r[0-9]+") || n < 1 || n > 114) return;
            new Thread(() -> {
                File out = surah(reciter, n), part = new File(out.getPath() + ".part");
                boolean ok = false;
                try {
                    URL u = new URL(String.format(java.util.Locale.US, "https://cdn.mp3quran.net/audio/%s/%03d.mp3", reciter, n));
                    HttpURLConnection con = (HttpURLConnection) u.openConnection();
                    con.setConnectTimeout(15000);
                    con.setReadTimeout(30000);
                    if (con.getResponseCode() == 200) {
                        try (InputStream in = con.getInputStream(); OutputStream o = new FileOutputStream(part)) {
                            byte[] buf = new byte[65536];
                            for (int r; (r = in.read(buf)) > 0; ) o.write(buf, 0, r);
                        }
                        ok = part.renameTo(out);
                    }
                } catch (Exception e) {
                    android.util.Log.e("Hilal", "Download failed", e);
                }
                if (!ok) part.delete();
                js("window.downloadDone(" + ok + ")");
            }).start();
        }
    }
}
