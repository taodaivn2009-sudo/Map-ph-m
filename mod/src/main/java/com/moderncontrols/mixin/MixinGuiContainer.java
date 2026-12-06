package com.moderncontrols.mixin;

import com.moderncontrols.keybind.HotbarHandler;
import net.minecraft.src.GuiContainer;
import net.minecraft.src.GuiScreen;
import net.minecraft.src.Slot;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Replaces hardcoded 1..9 keys in GuiContainer.checkHotbarKeys(int) with key.hotbar.1..9
 * and enables Mouse 1-5 (button - 100) hotbar item swapping inside inventories, chests, and crafting tables.
 */
@Mixin(GuiContainer.class)
public abstract class MixinGuiContainer extends GuiScreen {
    @Shadow
    private Slot theSlot;

    @Shadow
    protected abstract void handleMouseClick(Slot slot, int slotNumber, int clickedButton, int clickType);

    @Shadow
    protected abstract boolean checkHotbarKeys(int keyCode);

    @Inject(method = "checkHotbarKeys(I)Z", at = @At("HEAD"), cancellable = true)
    private void modernControls$checkRemappedHotbarKeys(int keyCode, CallbackInfoReturnable<Boolean> cir) {
        if (this.mc != null
            && this.mc.thePlayer != null
            && this.mc.thePlayer.inventory.getItemStack() == null
            && this.theSlot != null) {
            int slotIndex = HotbarHandler.resolveHotbarSlot(keyCode);
            if (slotIndex >= 0 && slotIndex < 9) {
                this.handleMouseClick(this.theSlot, this.theSlot.slotNumber, slotIndex, 2);
                cir.setReturnValue(Boolean.TRUE);
                return;
            }
        }
        cir.setReturnValue(Boolean.FALSE);
    }

    @Inject(method = "mouseClicked(III)V", at = @At("HEAD"), cancellable = true)
    private void modernControls$checkMouseHotbarSwap(int mouseX, int mouseY, int mouseButton, CallbackInfo ci) {
        if (mouseButton >= 0 && this.theSlot != null) {
            int mouseKeyCode = mouseButton - 100;
            if (HotbarHandler.resolveHotbarSlot(mouseKeyCode) >= 0 && this.checkHotbarKeys(mouseKeyCode)) {
                ci.cancel();
            }
        }
    }
}
