package app.dayflow.tracker;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.Settings;
import android.telecom.TelecomManager;
import android.view.accessibility.AccessibilityManager;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

final class FocusBlocking {
    static final String PREFERENCES = "dayflow_focus_blocking";
    private static final String WALL_DEADLINE = "wallDeadline";
    private static final String ELAPSED_DEADLINE = "elapsedDeadline";
    private static final String BOOT_COUNT = "bootCount";
    private static final long MAX_SESSION_MS = 4 * 60 * 60 * 1000L;

    private FocusBlocking() {}

    static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    static boolean hasPermission(Context context) {
        AccessibilityManager manager = context.getSystemService(AccessibilityManager.class);
        if (manager == null || !manager.isEnabled()) return false;
        ComponentName service = new ComponentName(context, FocusAccessibilityService.class);
        return manager.getEnabledAccessibilityServiceList(android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_GENERIC)
            .stream()
            .map(info -> info.getResolveInfo().serviceInfo)
            .anyMatch(info -> service.equals(new ComponentName(info.packageName, info.name)));
    }

    static boolean enabled(Context context) {
        return preferences(context).getBoolean("enabled", false);
    }

    static List<String> selected(Context context) {
        Set<String> selected = preferences(context).getStringSet("selected", Collections.emptySet());
        return new ArrayList<>(selected);
    }

    static void configure(Context context, boolean enabled, Set<String> selected) {
        if (!selected.isEmpty()) selected.retainAll(apps(context).keySet());
        saveSelection(context, enabled, selected);
    }

    static void reconcileSelection(Context context) {
        Set<String> selected = new HashSet<>(selected(context));
        if (!selected.isEmpty() && selected.retainAll(apps(context).keySet())) {
            saveSelection(context, enabled(context), selected);
        } else if (selected.isEmpty() && enabled(context)) {
            saveSelection(context, false, selected);
        }
    }

    private static void saveSelection(Context context, boolean enabled, Set<String> selected) {
        boolean active = enabled && !selected.isEmpty();
        SharedPreferences.Editor changes = preferences(context).edit()
            .putBoolean("enabled", active)
            .putStringSet("selected", selected);
        if (!active) clearDeadline(changes);
        changes.apply();
    }

    private static int bootCount(Context context) {
        return Settings.Global.getInt(context.getContentResolver(), Settings.Global.BOOT_COUNT, -1);
    }

    static void setDeadline(Context context, Long deadline) {
        long now = System.currentTimeMillis();
        SharedPreferences preferences = preferences(context);
        SharedPreferences.Editor changes = preferences.edit();
        if (deadline == null || deadline <= now || deadline > now + MAX_SESSION_MS || !enabled(context) || !hasPermission(context)) {
            clearDeadline(changes);
        } else {
            int boot = bootCount(context);
            // Reapplying a running timer after returning to Dayflow must keep its monotonic expiry.
            if (preferences.getLong(WALL_DEADLINE, 0) == deadline && preferences.getInt(BOOT_COUNT, -1) == boot) return;
            changes.putLong(WALL_DEADLINE, deadline)
                .putLong(ELAPSED_DEADLINE, SystemClock.elapsedRealtime() + (deadline - now))
                .putInt(BOOT_COUNT, boot);
        }
        changes.apply();
    }

    private static void clearDeadline(SharedPreferences.Editor changes) {
        changes.remove(WALL_DEADLINE).remove(ELAPSED_DEADLINE).remove(BOOT_COUNT);
    }

    static long remaining(Context context) {
        SharedPreferences preferences = preferences(context);
        long deadline = preferences.getLong(WALL_DEADLINE, 0);
        if (!enabled(context) || deadline == 0 || preferences.getInt(BOOT_COUNT, -1) != bootCount(context)) return 0;
        return Math.max(0, Math.min(
            deadline - System.currentTimeMillis(),
            preferences.getLong(ELAPSED_DEADLINE, 0) - SystemClock.elapsedRealtime()
        ));
    }

    private static void addHandlers(PackageManager packages, Set<String> ids, Intent intent) {
        for (ResolveInfo activity : packages.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY)) {
            ids.add(activity.activityInfo.packageName);
        }
    }

    private static Set<String> protectedPackages(Context context) {
        PackageManager packages = context.getPackageManager();
        Set<String> ids = new HashSet<>();
        ids.add(context.getPackageName());
        addHandlers(packages, ids, new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME));
        addHandlers(packages, ids, new Intent(Intent.ACTION_DIAL, Uri.parse("tel:")));
        addHandlers(packages, ids, new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:")));
        TelecomManager telecom = context.getSystemService(TelecomManager.class);
        if (telecom != null) ids.add(telecom.getDefaultDialerPackage());
        return ids;
    }

    private static boolean isSelectableApp(ApplicationInfo app) {
        if ((app.flags & (ApplicationInfo.FLAG_SYSTEM | ApplicationInfo.FLAG_UPDATED_SYSTEM_APP)) == 0) return true;
        // These media apps come preinstalled on some devices.
        return app.packageName.equals("com.google.android.youtube") || app.packageName.equals("com.google.android.apps.youtube.music");
    }

    static boolean isStillSafeTarget(Context context, String id) {
        if (protectedPackages(context).contains(id)) return false;
        try {
            PackageManager packages = context.getPackageManager();
            return isSelectableApp(packages.getApplicationInfo(id, 0)) && packages.getLaunchIntentForPackage(id) != null;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    static Map<String, String> apps(Context context) {
        PackageManager packages = context.getPackageManager();
        Intent launcher = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        Set<String> protectedIds = protectedPackages(context);
        Map<String, String> results = new LinkedHashMap<>();
        for (ResolveInfo activity : packages.queryIntentActivities(launcher, 0)) {
            ApplicationInfo app = activity.activityInfo.applicationInfo;
            if (isSelectableApp(app) && !protectedIds.contains(app.packageName)) {
                results.putIfAbsent(app.packageName, app.loadLabel(packages).toString());
            }
        }
        return results;
    }
}
