package app.dayflow.tracker;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FocusBlockerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
