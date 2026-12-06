package com.moderncontrols.mixin;

import net.minecraft.src.GameSettings;
import net.minecraft.src.GuiControls;
import net.minecraft.src.GuiScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;

@Mixin(GuiControls.class)
public interface GuiControlsAccessor {
    @Accessor("parentScreen")
    GuiScreen modernControls$getParentScreen();

    @Accessor("options")
    GameSettings modernControls$getOptions();
}
