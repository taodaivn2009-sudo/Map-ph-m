package com.moderncontrols;

import com.moderncontrols.config.ModernControlsConfig;
import net.fabricmc.api.ClientModInitializer;

public class ModernControlsMod implements ClientModInitializer {
    public static final String MOD_ID = "moderncontrols";

    @Override
    public void onInitializeClient() {
        ModernControlsConfig.load();
    }
}
