package com.moderncontrols.keybind;

import net.minecraft.src.KeyBinding;

/**
 * Resolves keyboard and mouse (button - 100) keyCodes against the 9 remappable Hotbar keybinds.
 * Unbound slots (keyCode == 0) are safely skipped so they never misfire.
 */
public final class HotbarHandler {
    private HotbarHandler() {
    }

    /**
     * @param keyCode LWJGL keyboard key code (> 0) or MC 1.6.4 mouse code (button - 100, < 0).
     * @return hotbar slot index 0..8, or -1 if no hotbar slot matches (or keyCode == 0).
     */
    public static int resolveHotbarSlot(int keyCode) {
        if (keyCode == 0) {
            return -1;
        }
        KeyBinding[] hotbar = ModernControlsKeys.KEY_HOTBAR;
        for (int i = 0; i < hotbar.length; i++) {
            KeyBinding kb = hotbar[i];
            if (kb != null && kb.keyCode != 0 && kb.keyCode == keyCode) {
                return i;
            }
        }
        return -1;
    }
}
