package com.moderncontrols.mixin;

import com.moderncontrols.keybind.KeyBindingDefaults;
import com.moderncontrols.keybind.ModernControlsKeys;
import net.minecraft.src.GameSettings;
import net.minecraft.src.KeyBinding;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Appends key.sprint and key.hotbar.1..9 into GameSettings.keyBindings strictly BEFORE
 * GameSettings.loadOptions() parses options.txt so Minecraft reads and saves them natively.
 * Also snapshots default key codes of all registered KeyBindings prior to loading user overrides.
 */
@Mixin(GameSettings.class)
public abstract class MixinGameSettings {
    @Shadow
    public KeyBinding[] keyBindings;

    @Unique
    private boolean modernControls$injected = false;

    @Inject(method = "loadOptions()V", at = @At("HEAD"))
    private void modernControls$beforeLoadOptions(CallbackInfo ci) {
        if (this.modernControls$injected) {
            return;
        }
        this.modernControls$injected = true;
        this.modernControls$appendAndCaptureDefaults();
    }

    @Inject(method = "<init>()V", at = @At("RETURN"))
    private void modernControls$onDefaultConstructor(CallbackInfo ci) {
        if (!this.modernControls$injected) {
            this.modernControls$injected = true;
            this.modernControls$appendAndCaptureDefaults();
        }
    }

    @Unique
    private void modernControls$appendAndCaptureDefaults() {
        List<KeyBinding> list = new ArrayList<KeyBinding>();
        Set<String> existingDescriptions = new HashSet<String>();

        if (this.keyBindings != null) {
            list.addAll(Arrays.asList(this.keyBindings));
            for (int i = 0; i < this.keyBindings.length; i++) {
                KeyBinding kb = this.keyBindings[i];
                if (kb != null && kb.keyDescription != null) {
                    existingDescriptions.add(kb.keyDescription);
                }
            }
        }

        KeyBinding[] added = ModernControlsKeys.getAllAddedKeys();
        for (int i = 0; i < added.length; i++) {
            KeyBinding candidate = added[i];
            if (!existingDescriptions.contains(candidate.keyDescription)) {
                list.add(candidate);
                existingDescriptions.add(candidate.keyDescription);
            }
        }

        this.keyBindings = list.toArray(new KeyBinding[list.size()]);
        KeyBindingDefaults.captureAll(this.keyBindings);
        KeyBinding.resetKeyBindingArrayAndHash();
    }
}
