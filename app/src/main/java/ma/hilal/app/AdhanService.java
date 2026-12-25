package ma.hilal.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.IBinder;
import android.os.PowerManager;

public class AdhanService extends Service {
    private MediaPlayer player;

    @Override public int onStartCommand(Intent i, int flags, int id) {
        if (i == null || "stop".equals(i.getAction())) { stopSelf(); return START_NOT_STICKY; }
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel("adhan", "Adhan", NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(null, null);
        nm.createNotificationChannel(ch);
        PendingIntent stop = PendingIntent.getService(this, 1, new Intent(this, AdhanService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        String title = i.getStringExtra("title");
        startForeground(1, new Notification.Builder(this, "adhan")
                .setSmallIcon(R.drawable.icon).setContentTitle(title == null ? "Adhan" : title)
                .setCategory(Notification.CATEGORY_ALARM).setDeleteIntent(stop)
                .addAction(new Notification.Action.Builder(null, "Stop", stop).build()).build());
        play(i.getStringExtra("voice"));
        return START_NOT_STICKY;
    }

    private void play(String voice) {
        release();
        if (voice == null || voice.isEmpty()) { stopSelf(); return; }
        try (AssetFileDescriptor f = getAssets().openFd("adhan/" + voice + ".mp3")) {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            player.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            player.setOnCompletionListener(p -> stopSelf());
            player.prepare();
            player.start();
        } catch (Exception e) {
            android.util.Log.e("Hilal", "Could not play the adhan", e);
            stopSelf();
        }
    }

    private void release() { if (player != null) { player.release(); player = null; } }
    @Override public void onDestroy() { release(); super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
