package com.moderncontrols.keybind;

import net.minecraft.src.KeyBinding;
import org.lwjgl.input.Keyboard;
import org.lwjgl.input.Mouse;

public final class ModernControlsKeys {
    public static final KeyBinding KEY_SPRINT = new KeyBinding("key.sprint", Keyboard.KEY_LCONTROL);
    public static final KeyBinding[] KEY_HOTBAR = new KeyBinding[9];

    private static final int[] DEFAULT_HOTBAR_CODES = new int[] {
        Keyboard.KEY_1,
        Keyboard.KEY_2,
        Keyboard.KEY_3,
        Keyboard.KEY_4,
        Keyboard.KEY_5,
        Keyboard.KEY_6,
        Keyboard.KEY_7,
        Keyboard.KEY_8,
        Keyboard.KEY_9
    };

    static {
        for (int i = 0; i < 9; i++) {
            KEY_HOTBAR[i] = new KeyBinding("key.hotbar." + (i + 1), DEFAULT_HOTBAR_CODES[i]);
        }
    }

    private ModernControlsKeys() {
    }

    public static KeyBinding[] getAllAddedKeys() {
        KeyBinding[] all = new KeyBinding[10];
        all[0] = KEY_SPRINT;
        System.arraycopy(KEY_HOTBAR, 0, all, 1, 9);
        return all;
    }

    /**
     * Checks live hardware state for both keyboard (>= 1) and mouse buttons (button - 100).
     * Safely returns false when unbound (keyCode == 0).
     */
    public static boolean isKeyCodeDown(int keyCode) {
        if (keyCode == 0) {
            return false;
        }
        if (keyCode < 0) {
            int button = keyCode + 100;
            return button >= 0 && button < Mouse.getButtonCount() && Mouse.isButtonDown(button);
        }
        return keyCode < Keyboard.KEYBOARD_SIZE && Keyboard.isKeyDown(keyCode);
    }
}
