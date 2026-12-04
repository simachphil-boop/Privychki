package app.dayflow.tracker;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;
import android.widget.Toast;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class FocusAccessibilityService extends AccessibilityService {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable refresh = this::refreshFilter;
    private final SharedPreferences.OnSharedPreferenceChangeListener preferenceListener =
        (preferences, key) -> {
            handler.removeCallbacks(refresh);
            handler.post(refresh);
        };
    private Set<String> targets = Collections.emptySet();
    private long lastRedirect;
    private Toast notice;

    @Override
    protected void onServiceConnected() {
        FocusBlocking.preferences(this).registerOnSharedPreferenceChangeListener(preferenceListener);
        refreshFilter();
    }

    private void refreshFilter() {
        handler.removeCallbacks(refresh);
        long remaining = FocusBlocking.remaining(this);
        List<String> selected = remaining > 0 ? FocusBlocking.selected(this) : Collections.emptyList();
        targets = new HashSet<>(selected);
        AccessibilityServiceInfo info = getServiceInfo();
        if (info == null) return;
        // Keeping a package filter even while idle avoids receiving other apps' events.
        info.packageNames = targets.isEmpty() ? new String[] { getPackageName() } : selected.toArray(new String[0]);
        setServiceInfo(info);
        if (!targets.isEmpty()) handler.postDelayed(refresh, remaining);
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
        CharSequence source = event.getPackageName();
        if (source == null || !targets.contains(source.toString())) return;
        if (FocusBlocking.remaining(this) <= 0) {
            refreshFilter();
            return;
        }
        String id = source.toString();
        if (!FocusBlocking.selected(this).contains(id) || !FocusBlocking.isStillSafeTarget(this, id)) return;
        long now = SystemClock.elapsedRealtime();
        if (lastRedirect != 0 && now - lastRedirect < 500) return;
        if (performGlobalAction(GLOBAL_ACTION_HOME)) {
            lastRedirect = now;
            if (notice != null) notice.cancel();
            notice = Toast.makeText(this, R.string.focus_block_notice, Toast.LENGTH_SHORT);
            notice.show();
        }
    }

    @Override
    public void onInterrupt() {
        if (notice != null) notice.cancel();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(refresh);
        FocusBlocking.preferences(this).unregisterOnSharedPreferenceChangeListener(preferenceListener);
        if (notice != null) notice.cancel();
        super.onDestroy();
    }
}
