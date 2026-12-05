package app.dayflow.tracker;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.text.Collator;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;

@CapacitorPlugin(name = "FocusBlocker")
public class FocusBlockerPlugin extends Plugin {
    @PluginMethod
    public void getState(PluginCall call) {
        FocusBlocking.reconcileSelection(getContext());
        call.resolve(state());
    }

    @PluginMethod
    public void listApps(PluginCall call) {
        JSArray apps = new JSArray();
        Collator labels = Collator.getInstance();
        FocusBlocking.apps(getContext()).entrySet().stream()
            .sorted((a, b) -> labels.compare(a.getValue(), b.getValue()))
            .forEach(entry -> apps.put(new JSObject().put("id", entry.getKey()).put("label", entry.getValue())));
        call.resolve(new JSObject().put("apps", apps));
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.unavailable("Accessibility settings are unavailable");
        }
    }

    @PluginMethod
    public void configure(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        JSArray requested = call.getArray("selected");
        if (enabled == null || requested == null) {
            call.reject("Expected enabled and selected");
            return;
        }
        Set<String> selected = new HashSet<>();
        for (int i = 0; i < requested.length(); i++) {
            Object value = requested.opt(i);
            if (value instanceof String) selected.add((String) value);
        }
        FocusBlocking.configure(getContext(), enabled, selected);
        call.resolve(state());
    }

    @PluginMethod
    public void setDeadline(PluginCall call) {
        Object value = call.getData().opt("deadline");
        if (value != null && value != JSONObject.NULL && !(value instanceof Number)) {
            call.reject("Expected a timestamp or null");
            return;
        }
        FocusBlocking.setDeadline(getContext(), value instanceof Number ? ((Number) value).longValue() : null);
        call.resolve();
    }

    private JSObject state() {
        return new JSObject()
            .put("permission", FocusBlocking.hasPermission(getContext()))
            .put("enabled", FocusBlocking.enabled(getContext()))
            .put("selected", new JSArray(FocusBlocking.selected(getContext())));
    }
}
