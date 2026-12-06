package com.moderncontrols.mixin;

import com.moderncontrols.gui.GuiModernControls;
import com.moderncontrols.keybind.HotbarHandler;
import net.minecraft.src.EntityClientPlayerMP;
import net.minecraft.src.GuiControls;
import net.minecraft.src.GuiScreen;
import net.minecraft.src.InventoryPlayer;
import net.minecraft.src.Minecraft;
import org.lwjgl.input.Keyboard;
import org.lwjgl.input.Mouse;
import org.objectweb.asm.Opcodes;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * 1. Replaces hardcoded Keyboard.KEY_1..KEY_9 hotbar switching inside Minecraft.runTick() with
 *    remappable key.hotbar.1..9 supporting both keyboard and Mouse 1-5 (button - 100).
 * 2. Intercepts Minecraft.displayGuiScreen(GuiScreen) so opening GuiControls opens GuiModernControls.
 */
@Mixin(Minecraft.class)
public abstract class MixinMinecraft {
    @Shadow
    public EntityClientPlayerMP thePlayer;

    @Shadow
    public GuiScreen currentScreen;

    @ModifyVariable(
        method = "displayGuiScreen(Lnet/minecraft/src/GuiScreen;)V",
        at = @At("HEAD"),
        argsOnly = true
    )
    private GuiScreen modernControls$replaceGuiControls(GuiScreen screen) {
        if (screen instanceof GuiControls && !(screen instanceof GuiModernControls)) {
            GuiControlsAccessor accessor = (GuiControlsAccessor) screen;
            return new GuiModernControls(
                accessor.modernControls$getParentScreen(),
                accessor.modernControls$getOptions()
            );
        }
        return screen;
    }

    /**
     * Suppresses the vanilla hardcoded 1..9 keyboard hotbar assignment inside runTick().
     */
    @Redirect(
        method = "runTick()V",
        at = @At(
            value = "FIELD",
            target = "Lnet/minecraft/src/InventoryPlayer;currentItem:I",
            opcode = Opcodes.PUTFIELD
        )
    )
    private void modernControls$suppressHardcodedHotbar(InventoryPlayer inventory, int ignoredSlot) {
        // Handled dynamically by modernControls$onKeyboardHotbar and modernControls$onMouseHotbar
    }

    /**
     * Handles remapped keyboard hotbar keys during the Keyboard.next() loop in runTick().
     */
    @Inject(
        method = "runTick()V",
        at = @At(
            value = "INVOKE",
            target = "Lnet/minecraft/src/KeyBinding;setKeyBindState(IZ)V",
            ordinal = 0
        )
    )
    private void modernControls$onMouseHotbar(CallbackInfo ci) {
        if (this.currentScreen == null && this.thePlayer != null && Mouse.getEventButtonState()) {
            int button = Mouse.getEventButton();
            if (button >= 0) {
                int slot = HotbarHandler.resolveHotbarSlot(button - 100);
                if (slot >= 0 && slot < 9) {
                    this.thePlayer.inventory.currentItem = slot;
                }
            }
        }
    }

    @Inject(
        method = "runTick()V",
        at = @At(
            value = "INVOKE",
            target = "Lnet/minecraft/src/KeyBinding;setKeyBindState(IZ)V",
            ordinal = 1
        )
    )
    private void modernControls$onKeyboardHotbar(CallbackInfo ci) {
        if (this.currentScreen == null && this.thePlayer != null && Keyboard.getEventKeyState()) {
            int key = Keyboard.getEventKey();
            int slot = HotbarHandler.resolveHotbarSlot(key);
            if (slot >= 0 && slot < 9) {
                this.thePlayer.inventory.currentItem = slot;
            }
        }
    }
}
