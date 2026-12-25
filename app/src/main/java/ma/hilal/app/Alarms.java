package ma.hilal.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Keeps the schedule sent by the page and turns it into exact alarms. */
final class Alarms {
    private static final int MAX = 200;

    static void save(Context c, String json) {
        c.getSharedPreferences("alarms", Context.MODE_PRIVATE).edit().putString("list", json).apply();
        schedule(c);
    }

    static void schedule(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        SharedPreferences p = c.getSharedPreferences("alarms", Context.MODE_PRIVATE);
        for (int i = 0; i < MAX; i++) {
            PendingIntent old = PendingIntent.getBroadcast(c, i, new Intent(c, AlarmReceiver.class),
                    PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (old != null) { am.cancel(old); old.cancel(); }
        }
        try {
            JSONArray list = new JSONArray(p.getString("list", "[]"));
            long now = System.currentTimeMillis();
            int n = 0;
            PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
            for (int i = 0; i < list.length() && n < MAX; i++) {
                JSONObject o = list.getJSONObject(i);
                long at = o.getLong("at");
                if (at <= now) continue;
                Intent in = new Intent(c, AlarmReceiver.class)
                        .putExtra("voice", o.getString("voice")).putExtra("title", o.getString("title"));
                PendingIntent pi = PendingIntent.getBroadcast(c, n++, in,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, open), pi);
            }
        } catch (Exception e) {
            android.util.Log.e("Hilal", "Could not schedule the adhan", e);
        }
    }
}
