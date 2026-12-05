package app.dayflow.tracker;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FocusBlockerPlugin.class);
        registerPlugin(HabitWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
