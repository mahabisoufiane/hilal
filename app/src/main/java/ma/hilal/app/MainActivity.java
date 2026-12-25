package ma.hilal.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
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
    private boolean asking;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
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
        });
        setContentView(web);
        web.setFitsSystemWindows(true);
        web.loadUrl("file:///android_asset/index.html");
        // Android shows one permission request at a time, so ask for both together.
        asking = true;
        requestPermissions(Build.VERSION.SDK_INT >= 33
                ? new String[]{Manifest.permission.POST_NOTIFICATIONS, Manifest.permission.ACCESS_COARSE_LOCATION}
                : new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 2 && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            chooser = null;
        }
    }

    @Override public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        asking = false;
        if (mayLocate()) locate(); else js("window.locationFailed&&locationFailed()");
    }

    @Override protected void onResume() {
        super.onResume();
        js("window.refreshLocation&&refreshLocation()");
    }

    private boolean mayLocate() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    /** Sends the last known position at once, then a fresh one when the phone has it. */
    private void locate() {
        if (!mayLocate()) return;
        LocationManager lm = getSystemService(LocationManager.class);
        Location best = null;
        for (String name : lm.getProviders(true)) {
            try {
                Location l = lm.getLastKnownLocation(name);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            } catch (SecurityException ignored) { }
        }
        if (best != null) send(best);
        String provider = null;
        for (String name : new String[]{"fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER}) {
            if (lm.getProviders(true).contains(name)) { provider = name; break; }
        }
        if (provider == null) {
            if (best == null) js("window.locationFailed&&locationFailed()");
            return;
        }
        try {
            lm.requestSingleUpdate(provider, new LocationListener() {
                @Override public void onLocationChanged(Location l) { send(l); }
                @Override public void onStatusChanged(String n, int status, Bundle extras) { }
                @Override public void onProviderEnabled(String n) { }
                @Override public void onProviderDisabled(String n) { }
            }, getMainLooper());
        } catch (Exception e) {
            android.util.Log.e("Hilal", "Could not get the position", e);
            if (best == null) js("window.locationFailed&&locationFailed()");
        }
    }

    private void send(Location l) {
        js("window.gotLocation&&gotLocation(" + l.getLatitude() + "," + l.getLongitude() + ")");
    }

    private File surah(String reciter, int n) {
        String safe = reciter.replaceAll("[^a-z0-9-]", "_");
        return new File(getExternalFilesDir(Environment.DIRECTORY_MUSIC), safe + "_" + n + ".mp3");
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private class Bridge {
        @JavascriptInterface public void locate() {
            runOnUiThread(() -> {
                if (mayLocate()) MainActivity.this.locate();
                else if (!asking) {
                    asking = true;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
                }
            });
        }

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
