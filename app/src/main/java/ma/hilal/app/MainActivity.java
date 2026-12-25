package ma.hilal.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.Surface;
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
    private boolean compassWanted;
    private float declination;
    private long lastHeading;

    /** Sends the direction the top of the phone points to, in degrees from true north. */
    private final SensorEventListener compass = new SensorEventListener() {
        @Override public void onSensorChanged(SensorEvent e) {
            long now = System.currentTimeMillis();
            if (now - lastHeading < 100) return;
            lastHeading = now;
            float[] m = new float[9], turned = new float[9], o = new float[3];
            SensorManager.getRotationMatrixFromVector(m, e.values);
            int x = SensorManager.AXIS_X, y = SensorManager.AXIS_Y;
            int screen = getWindowManager().getDefaultDisplay().getRotation();
            if (screen == Surface.ROTATION_90) { x = SensorManager.AXIS_Y; y = SensorManager.AXIS_MINUS_X; }
            else if (screen == Surface.ROTATION_180) { x = SensorManager.AXIS_MINUS_X; y = SensorManager.AXIS_MINUS_Y; }
            else if (screen == Surface.ROTATION_270) { x = SensorManager.AXIS_MINUS_Y; y = SensorManager.AXIS_X; }
            // Held upright, the top of the phone points at the sky, so use the way the back faces.
            if (Math.abs(m[7]) > 0.75f) { x = SensorManager.AXIS_X; y = SensorManager.AXIS_Z; }
            SensorManager.remapCoordinateSystem(m, x, y, turned);
            SensorManager.getOrientation(turned, o);
            double heading = (Math.toDegrees(o[0]) + declination + 360) % 360;
            js("window.heading&&heading(" + heading + ")");
        }
        @Override public void onAccuracyChanged(Sensor s, int accuracy) {
            js("window.compassWeak&&compassWeak(" + (accuracy <= SensorManager.SENSOR_STATUS_ACCURACY_LOW) + ")");
        }
    };

    /** A field far from the Earth's (about 25 to 65 microtesla) means metal or a magnet is close. */
    private final SensorEventListener magnet = new SensorEventListener() {
        private long last;
        @Override public void onSensorChanged(SensorEvent e) {
            if (System.currentTimeMillis() - last < 1000) return;
            last = System.currentTimeMillis();
            double v = Math.sqrt(e.values[0] * e.values[0] + e.values[1] * e.values[1] + e.values[2] * e.values[2]);
            js("window.compassField&&compassField(" + v + ")");
        }
        @Override public void onAccuracyChanged(Sensor s, int accuracy) { }
    };

    private android.speech.SpeechRecognizer ear;
    private boolean hearing;
    private int failures;

    private void hear() {
        if (!hearing) return;
        if (ear != null) ear.destroy();
        if (!android.speech.SpeechRecognizer.isRecognitionAvailable(this)) { deaf(); return; }
        ear = android.speech.SpeechRecognizer.createSpeechRecognizer(this);
        ear.setRecognitionListener(new android.speech.RecognitionListener() {
            @Override public void onResults(Bundle b) { failures = 0; report(b, true); again(100); }
            @Override public void onPartialResults(Bundle b) { report(b, false); }
            @Override public void onError(int code) {
                // Silence is normal between ayahs: just listen again.
                boolean quiet = code == android.speech.SpeechRecognizer.ERROR_NO_MATCH
                        || code == android.speech.SpeechRecognizer.ERROR_SPEECH_TIMEOUT;
                if (quiet || ++failures < 4) again(quiet ? 100 : 700); else deaf();
            }
            @Override public void onReadyForSpeech(Bundle b) { }
            @Override public void onBeginningOfSpeech() { }
            @Override public void onRmsChanged(float v) { }
            @Override public void onBufferReceived(byte[] b) { }
            @Override public void onEndOfSpeech() { }
            @Override public void onEvent(int type, Bundle b) { }
        });
        ear.startListening(new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "ar-SA")
                .putExtra(android.speech.RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                .putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS, 5)
                .putExtra(android.speech.RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L));
    }

    private void again(int delay) { web.postDelayed(this::hear, delay); }

    private void report(Bundle b, boolean done) {
        java.util.ArrayList<String> said = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);
        if (said == null) return;
        String json = new org.json.JSONArray(said).toString();
        js("window.heard&&heard(" + org.json.JSONObject.quote(json) + "," + done + ")");
    }

    private void deaf() {
        endHearing();
        js("window.listenFailed&&listenFailed()");
    }

    private void endHearing() {
        hearing = false;
        if (ear != null) { ear.destroy(); ear = null; }
    }

    private void useCompass(boolean on) {
        SensorManager sm = getSystemService(SensorManager.class);
        sm.unregisterListener(compass);
        sm.unregisterListener(magnet);
        if (!on) return;
        Sensor sensor = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (sensor == null) js("window.noCompass&&noCompass()");
        else {
            sm.registerListener(compass, sensor, SensorManager.SENSOR_DELAY_UI);
            Sensor field = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
            if (field != null) sm.registerListener(magnet, field, SensorManager.SENSOR_DELAY_UI);
        }
    }

    @Override protected void onPause() {
        super.onPause();
        stopLocating();
        useCompass(false);
        endHearing();
    }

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
                ? new String[]{Manifest.permission.POST_NOTIFICATIONS,
                        Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}
                : new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, 1);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 2 && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            chooser = null;
        }
    }

    @Override public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        asking = false;
        if (req == 5) {
            if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) { hearing = true; failures = 0; hear(); }
            else js("window.listenFailed&&listenFailed()");
            return;
        }
        if (mayLocate()) locate(); else js("window.locationFailed&&locationFailed()");
    }

    @Override protected void onResume() {
        super.onResume();
        js("window.refreshLocation&&refreshLocation()");
        if (compassWanted) useCompass(true);
    }

    private boolean mayLocate() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private LocationListener watching;
    private float bestAccuracy;

    /** Listens to GPS, Wi-Fi and mobile network for 30 seconds and sends each better position. */
    private void locate() {
        if (!mayLocate()) return;
        LocationManager lm = getSystemService(LocationManager.class);
        stopLocating();
        bestAccuracy = Float.MAX_VALUE;
        Location recent = null;
        for (String name : lm.getProviders(true)) {
            try {
                Location l = lm.getLastKnownLocation(name);
                // An old position could be from another town, so only a recent one counts.
                if (l != null && System.currentTimeMillis() - l.getTime() < 10 * 60 * 1000
                        && (recent == null || l.getAccuracy() < recent.getAccuracy())) recent = l;
            } catch (SecurityException ignored) { }
        }
        if (recent != null) offer(recent);
        watching = new LocationListener() {
            @Override public void onLocationChanged(Location l) { offer(l); }
            @Override public void onStatusChanged(String n, int status, Bundle extras) { }
            @Override public void onProviderEnabled(String n) { }
            @Override public void onProviderDisabled(String n) { }
        };
        boolean any = false;
        for (String name : new String[]{"fused", LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER}) {
            if (!lm.getProviders(true).contains(name)) continue;
            try {
                lm.requestLocationUpdates(name, 1000, 0, watching, getMainLooper());
                any = true;
            } catch (Exception e) {
                android.util.Log.e("Hilal", "No position from " + name, e);
            }
        }
        LocationListener started = watching;
        web.postDelayed(() -> {
            if (watching != started) return;
            stopLocating();
            if (bestAccuracy == Float.MAX_VALUE) js("window.locationFailed&&locationFailed()");
        }, 30000);
        if (!any && recent == null) js("window.locationFailed&&locationFailed()");
    }

    private void stopLocating() {
        if (watching != null) getSystemService(LocationManager.class).removeUpdates(watching);
        watching = null;
    }

    private void offer(Location l) {
        float accuracy = l.getAccuracy();
        if (accuracy > bestAccuracy * 0.7f) return;
        bestAccuracy = accuracy;
        js("window.gotLocation&&gotLocation(" + l.getLatitude() + "," + l.getLongitude() + "," + accuracy + ")");
        if (accuracy < 30) stopLocating();
    }

    private File surah(String reciter, int n) {
        String safe = reciter.replaceAll("[^a-z0-9-]", "_");
        return new File(getExternalFilesDir(Environment.DIRECTORY_MUSIC), safe + "_" + n + ".mp3");
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private class Bridge {
        @JavascriptInterface public void listen() {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 5);
                    return;
                }
                hearing = true;
                failures = 0;
                hear();
            });
        }

        @JavascriptInterface public void stopListening() { runOnUiThread(MainActivity.this::endHearing); }

        /** The town at this position, from the phone's own geocoder (needs internet). */
        @SuppressWarnings("deprecation")
        @JavascriptInterface public void placeName(double lat, double lng, String lang) {
            new Thread(() -> {
                String name = "";
                try {
                    java.util.List<android.location.Address> found = new android.location.Geocoder(
                            MainActivity.this, new java.util.Locale(lang)).getFromLocation(lat, lng, 1);
                    if (found != null && !found.isEmpty()) {
                        android.location.Address a = found.get(0);
                        name = a.getLocality() != null ? a.getLocality()
                                : a.getSubAdminArea() != null ? a.getSubAdminArea() : "";
                    }
                } catch (Exception e) {
                    android.util.Log.e("Hilal", "Could not name the place", e);
                }
                js("window.gotPlace&&gotPlace(" + org.json.JSONObject.quote(name) + ")");
            }).start();
        }

        /** Ayah start and end times of one surah, kept on the phone once fetched. */
        @JavascriptInterface public void timings(int read, int sura) {
            if (read < 1 || sura < 1 || sura > 114) return;
            new Thread(() -> {
                File out = new File(getExternalFilesDir(null), "times_" + read + "_" + sura + ".json");
                String json = "";
                try {
                    if (out.exists()) {
                        json = new String(java.nio.file.Files.readAllBytes(out.toPath()), java.nio.charset.StandardCharsets.UTF_8);
                    } else {
                        HttpURLConnection con = (HttpURLConnection) new URL(
                                "https://mp3quran.net/api/v3/ayat_timing?surah=" + sura + "&read=" + read).openConnection();
                        con.setConnectTimeout(15000);
                        con.setReadTimeout(30000);
                        if (con.getResponseCode() == 200) {
                            java.io.ByteArrayOutputStream all = new java.io.ByteArrayOutputStream();
                            try (InputStream in = con.getInputStream()) {
                                byte[] buf = new byte[16384];
                                for (int r; (r = in.read(buf)) > 0; ) all.write(buf, 0, r);
                            }
                            json = all.toString("UTF-8");
                            if (json.startsWith("[{")) java.nio.file.Files.write(out.toPath(), all.toByteArray());
                        }
                    }
                } catch (Exception e) {
                    android.util.Log.e("Hilal", "Could not get the ayah timings", e);
                }
                js("window.gotTimings&&gotTimings(" + read + "," + sura + "," + org.json.JSONObject.quote(json) + ")");
            }).start();
        }

        /** Opens the phone's own settings for this app ("app") or for volume ("sound"). */
        @JavascriptInterface public void openSettings(String what) {
            Intent i = "sound".equals(what)
                    ? new Intent(android.provider.Settings.ACTION_SOUND_SETTINGS)
                    : "location".equals(what)
                    ? new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)
                    : new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            Uri.fromParts("package", getPackageName(), null));
            startActivity(i);
        }

        @JavascriptInterface public void compass(boolean on, double lat, double lng) {
            runOnUiThread(() -> {
                compassWanted = on;
                declination = new GeomagneticField((float) lat, (float) lng, 0, System.currentTimeMillis()).getDeclination();
                useCompass(on);
            });
        }

        @JavascriptInterface public void locate() {
            runOnUiThread(() -> {
                if (mayLocate()) MainActivity.this.locate();
                else if (!asking) {
                    asking = true;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,
                            Manifest.permission.ACCESS_FINE_LOCATION}, 1);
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
