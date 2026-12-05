package app.dayflow.tracker;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.Base64;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

public final class HabitWidgetProvider extends AppWidgetProvider {
    static final String PREFERENCES = "dayflow_habit_widget";
    private static final String SNAPSHOT = "snapshot";
    private static final String ACTION_REFRESH = "app.dayflow.tracker.action.REFRESH_HABIT_WIDGET";
    private static final String PNG_PREFIX = "data:image/png;base64,";

    static void save(Context context, String snapshot) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit().putString(SNAPSHOT, snapshot).apply();
        refresh(context);
    }

    private static JSONObject snapshot(Context context) {
        String raw = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getString(SNAPSHOT, "{}");
        try {
            return new JSONObject(raw);
        } catch (JSONException ignored) {
            return new JSONObject();
        }
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, HabitWidgetProvider.class));
        if (ids.length != 0) {
            update(context, manager, ids);
            scheduleRefresh(context);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_REFRESH.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action) ||
            Intent.ACTION_TIMEZONE_CHANGED.equals(action) || Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            refresh(context);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        update(context, manager, ids);
        scheduleRefresh(context);
    }

    @Override
    public void onDisabled(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.cancel(refreshIntent(context));
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, HabitWidgetProvider.class).setAction(ACTION_REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void scheduleRefresh(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms == null) return;
        Calendar next = Calendar.getInstance();
        next.add(Calendar.DATE, 1);
        next.set(Calendar.HOUR_OF_DAY, 0);
        next.set(Calendar.MINUTE, 1);
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        alarms.set(AlarmManager.RTC, next.getTimeInMillis(), refreshIntent(context));
    }

    private static Context localContext(Context context, String language) {
        if (!"en".equals(language) && !"ru".equals(language)) return context;
        Configuration config = new Configuration(context.getResources().getConfiguration());
        config.setLocale(Locale.forLanguageTag(language));
        return context.createConfigurationContext(config);
    }

    private static Bitmap character(JSONObject data, String mood) {
        if (data == null) return null;
        String uri = data.optString(mood, "");
        if (!uri.startsWith(PNG_PREFIX) || uri.length() > 162000) return null;
        try {
            byte[] binary = Base64.decode(uri.substring(PNG_PREFIX.length()), Base64.DEFAULT);
            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(binary, 0, binary.length, options);
            if (options.outWidth < 1 || options.outHeight < 1 || options.outWidth > 320 || options.outHeight > 320) return null;
            options.inJustDecodeBounds = false;
            return BitmapFactory.decodeByteArray(binary, 0, binary.length, options);
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    private static PendingIntent launch(Context context, String habitId, int id) {
        Uri.Builder target = new Uri.Builder().scheme("app.dayflow.tracker").authority("habit-widget");
        if (!habitId.isEmpty()) target.appendQueryParameter("id", habitId);
        Intent intent = new Intent(Intent.ACTION_VIEW, target.build(), context, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void update(Context context, AppWidgetManager manager, int[] ids) {
        JSONObject data = snapshot(context);
        Context local = localContext(context, data.optString("lang"));
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
        JSONObject days = data.optJSONObject("days");
        JSONObject day = days == null ? null : days.optJSONObject(today);
        String mood = day == null ? "calm" : day.optString("mood", "calm");
        String habitId = day == null ? "" : day.optString("habitId", "");
        String title = day == null ? "" : day.optString("title", "");
        int pending = day == null ? 0 : day.optInt("pending");
        int bg = R.drawable.dayflow_widget_calm_background;
        int art = R.drawable.dayflow_widget_calm;
        int color = R.color.dayflow_widget_calm_text;
        String label;

        switch (mood) {
            case "due":
                bg = R.drawable.dayflow_widget_due_background;
                art = R.drawable.dayflow_widget_due;
                color = R.color.dayflow_widget_due_text;
                label = pending > 1
                    ? local.getString(R.string.habit_widget_due_more, pending - 1)
                    : local.getString(R.string.habit_widget_due);
                break;
            case "done":
                bg = R.drawable.dayflow_widget_done_background;
                art = R.drawable.dayflow_widget_done;
                color = R.color.dayflow_widget_done_text;
                label = local.getString(R.string.habit_widget_done);
                break;
            default:
                label = local.getString(!data.optBoolean("hasHabits") ? R.string.habit_widget_empty
                    : day == null ? R.string.habit_widget_refresh : R.string.habit_widget_rest);
        }
        Bitmap bitmap = character(data.optJSONObject("images"), mood);
        String heading = title.isEmpty() ? local.getString(R.string.app_name) : title;
        for (int id : ids) {
            RemoteViews view = new RemoteViews(context.getPackageName(), R.layout.habit_widget);
            view.setInt(R.id.habit_widget_card, "setBackgroundResource", bg);
            if (bitmap == null) view.setImageViewResource(R.id.habit_widget_character, art);
            else view.setImageViewBitmap(R.id.habit_widget_character, bitmap);
            view.setTextViewText(R.id.habit_widget_title, heading);
            view.setTextViewText(R.id.habit_widget_status, label);
            view.setTextColor(R.id.habit_widget_title, local.getColor(color));
            view.setTextColor(R.id.habit_widget_status, local.getColor(color));
            view.setContentDescription(R.id.habit_widget_card, heading + ". " + label);
            view.setOnClickPendingIntent(R.id.habit_widget_card, launch(context, habitId, id));
            manager.updateAppWidget(id, view);
        }
    }
}
