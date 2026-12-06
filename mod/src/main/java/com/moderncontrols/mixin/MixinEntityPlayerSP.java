package com.moderncontrols.mixin;

import com.moderncontrols.keybind.SprintController;
import net.minecraft.src.EntityPlayerSP;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Injects Hold/Toggle Sprint Key handling into EntityPlayerSP.onLivingUpdate() right before
 * Vanilla & Better Than Wolves CE 3.1.1 evaluate their stop-sprint safety conditions.
 *
 * Because the stop-sprint gate runs immediately afterward on the exact same tick, BTW CE 3.1.1's
 * hunger/fat, leg injury, Gloom, blindness, sneaking, collision, and item-use restrictions are
 * 100% preserved without ever forcing illegal sprinting. Double-tap W remains untouched.
 */
@Mixin(EntityPlayerSP.class)
public abstract class MixinEntityPlayerSP {
    @Inject(
        method = "onLivingUpdate()V",
        at = @At(
            value = "INVOKE",
            target = "Lnet/minecraft/src/EntityPlayerSP;isSprinting()Z",
            ordinal = 1
        )
    )
    private void modernControls$handleSprintKey(CallbackInfo ci) {
        SprintController.handleSprintTick((EntityPlayerSP) (Object) this);
    }
}
