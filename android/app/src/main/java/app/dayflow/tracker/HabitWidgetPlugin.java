package app.dayflow.tracker;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "HabitWidget")
public final class HabitWidgetPlugin extends Plugin {
    @PluginMethod
    public void sync(PluginCall call) {
        String snapshot = call.getString("snapshot");
        if (snapshot == null || snapshot.length() > 620000) {
            call.reject("Invalid habit widget data");
            return;
        }
        try {
            new JSONObject(snapshot);
        } catch (JSONException invalid) {
            call.reject("Invalid habit widget data");
            return;
        }
        HabitWidgetProvider.save(getContext(), snapshot);
        call.resolve();
    }

    @PluginMethod
    public void pin(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        boolean requested = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.isRequestPinAppWidgetSupported() &&
            manager.requestPinAppWidget(new ComponentName(getContext(), HabitWidgetProvider.class), null, null);
        call.resolve(new JSObject().put("requested", requested));
    }
}
