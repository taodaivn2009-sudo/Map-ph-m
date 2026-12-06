package com.moderncontrols.keybind;

import net.minecraft.src.KeyBinding;

import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.Map;

/**
 * Captures the original default keyCode of every KeyBinding (Vanilla, BTW CE 3.1.1,
 * Modern Controls, and third-party mods) before GameSettings.loadOptions() applies user overrides.
 */
public final class KeyBindingDefaults {
    private static final Map<KeyBinding, Integer> BY_INSTANCE = new IdentityHashMap<KeyBinding, Integer>();
    private static final Map<String, Integer> BY_DESCRIPTION = new HashMap<String, Integer>();

    private KeyBindingDefaults() {
    }

    public static void captureAll(KeyBinding[] bindings) {
        if (bindings == null) {
            return;
        }
        for (int i = 0; i < bindings.length; i++) {
            captureIfAbsent(bindings[i]);
        }
    }

    public static void captureIfAbsent(KeyBinding binding) {
        if (binding == null) {
            return;
        }
        if (!BY_INSTANCE.containsKey(binding)) {
            BY_INSTANCE.put(binding, Integer.valueOf(binding.keyCode));
        }
        if (binding.keyDescription != null && !BY_DESCRIPTION.containsKey(binding.keyDescription)) {
            BY_DESCRIPTION.put(binding.keyDescription, Integer.valueOf(binding.keyCode));
        }
    }

    public static int getDefaultKeyCode(KeyBinding binding) {
        if (binding == null) {
            return 0;
        }
        Integer val = BY_INSTANCE.get(binding);
        if (val != null) {
            return val.intValue();
        }
        if (binding.keyDescription != null) {
            Integer byDesc = BY_DESCRIPTION.get(binding.keyDescription);
            if (byDesc != null) {
                return byDesc.intValue();
            }
        }
        return binding.keyCode;
    }

    public static boolean isDefault(KeyBinding binding) {
        return binding != null && binding.keyCode == getDefaultKeyCode(binding);
    }

    public static void reset(KeyBinding binding) {
        if (binding != null) {
            binding.keyCode = getDefaultKeyCode(binding);
        }
    }
}
