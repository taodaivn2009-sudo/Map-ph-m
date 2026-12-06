package com.moderncontrols.gui;

import com.moderncontrols.category.SmartCategorizer;
import com.moderncontrols.keybind.KeyBindingDefaults;
import net.minecraft.src.FontRenderer;
import net.minecraft.src.GuiButton;
import net.minecraft.src.GuiSlot;
import net.minecraft.src.KeyBinding;
import net.minecraft.src.Minecraft;
import net.minecraft.src.ScaledResolution;
import net.minecraft.src.Tessellator;
import org.lwjgl.opengl.GL11;

/**
 * Custom scrollable list rendered with fixed-function OpenGL 1.5/2.1 calls only,
 * fully safe on GL4ES / ARM Mali GPUs (no shaders, ScaledResolution glScissor in try/finally,
 * explicit GL state restoration, responsive column math preventing text/button overlap).
 */
public class GuiControlsListSlot extends GuiSlot {
    public static final class ListEntry {
        public final boolean isCategory;
        public final SmartCategorizer.CategoryInfo category;
        public final KeyBinding keyBinding;

        private ListEntry(boolean isCategory, SmartCategorizer.CategoryInfo category, KeyBinding keyBinding) {
            this.isCategory = isCategory;
            this.category = category;
            this.keyBinding = keyBinding;
        }

        public static ListEntry category(SmartCategorizer.CategoryInfo cat) {
            return new ListEntry(true, cat, null);
        }

        public static ListEntry keybind(KeyBinding kb) {
            return new ListEntry(false, null, kb);
        }
    }

    private static final int COLOR_WHITE = 0xFFFFFF;
    private static final int COLOR_CATEGORY = 0xFFFFFF;
    private static final int COLOR_CONFLICT = 0xFFFF5555;
    private static final int COLOR_WAITING = 0xFFFFFF55;

    private final GuiModernControls parent;
    private final Minecraft mc;
    private final int screenWidth;
    private final int topY;
    private final int bottomY;
    private final int slotHeightVal;

    // Reusable GuiButton instances (avoids per-frame allocation)
    private final GuiButton bindButton = new GuiButton(0, 0, 0, 78, 20, "");
    private final GuiButton resetButton = new GuiButton(1, 0, 0, 50, 20, "");

    private int lastMouseX = -1;
    private int lastMouseY = -1;

    public GuiControlsListSlot(
        GuiModernControls parent,
        Minecraft mc,
        int width,
        int height,
        int top,
        int bottom,
        int slotHeight
    ) {
        super(mc, width, height, top, bottom, slotHeight);
        this.parent = parent;
        this.mc = mc;
        this.screenWidth = width;
        this.topY = top;
        this.bottomY = bottom;
        this.slotHeightVal = slotHeight;
    }

    @Override
    protected int getSize() {
        return this.parent.visibleEntries.size();
    }

    @Override
    protected void elementClicked(int slotIndex, boolean isDoubleClick) {
        // Button clicks are handled precisely inside handleRowMouseClick()
    }

    @Override
    protected boolean isSelected(int slotIndex) {
        return false;
    }

    @Override
    protected int getContentHeight() {
        return this.getSize() * this.slotHeightVal;
    }

    @Override
    protected void drawBackground() {
        // Handled by parent GuiModernControls
    }

    private int getRowWidth() {
        return Math.min(this.screenWidth - 28, 340);
    }

    private int getRowLeft() {
        return (this.screenWidth - this.getRowWidth()) / 2;
    }

    @Override
    protected int getScrollBarX() {
        return this.getRowLeft() + this.getRowWidth() + 6;
    }

    @Override
    public void drawScreen(int mouseX, int mouseY, float partialTicks) {
        this.lastMouseX = mouseX;
        this.lastMouseY = mouseY;

        ScaledResolution sr = new ScaledResolution(this.mc.gameSettings, this.mc.displayWidth, this.mc.displayHeight);
        int scale = sr.getScaleFactor();
        int scissorY = this.mc.displayHeight - (this.bottomY * scale);
        int scissorH = Math.max(0, (this.bottomY - this.topY) * scale);

        GL11.glEnable(GL11.GL_SCISSOR_TEST);
        try {
            GL11.glScissor(0, scissorY, this.mc.displayWidth, scissorH);
            super.drawScreen(mouseX, mouseY, partialTicks);
        } finally {
            GL11.glDisable(GL11.GL_SCISSOR_TEST);
            GL11.glColor4f(1.0F, 1.0F, 1.0F, 1.0F);
        }
    }

    @Override
    protected void drawSlot(int slotIndex, int xPos, int yPos, int heightIn, Tessellator tessellator) {
        if (slotIndex < 0 || slotIndex >= this.parent.visibleEntries.size()) {
            return;
        }
        if (yPos + heightIn < this.topY || yPos > this.bottomY) {
            return;
        }

        ListEntry entry = this.parent.visibleEntries.get(slotIndex);
        FontRenderer fr = this.mc.fontRenderer;
        int rowLeft = this.getRowLeft();
        int rowWidth = this.getRowWidth();

        if (entry.isCategory) {
            String title = "\u00a7l" + entry.category.resolveDisplayName();
            int textWidth = fr.getStringWidth(title);
            int centerX = rowLeft + (rowWidth - textWidth) / 2;
            fr.drawStringWithShadow(title, centerX, yPos + 7, COLOR_CATEGORY);
            return;
        }

        KeyBinding kb = entry.keyBinding;
        int resetW = 50;
        int bindW = Math.min(88, Math.max(66, rowWidth / 4));
        int gap = 4;

        int resetX = rowLeft + rowWidth - resetW;
        int bindX = resetX - gap - bindW;
        int maxLabelW = Math.max(40, bindX - rowLeft - 6);

        // Left-aligned action label with ellipsis truncation so text never overlaps buttons
        String actionLabel = GuiModernControls.getActionDisplayName(kb);
        String clippedLabel = trimWithEllipsis(fr, actionLabel, maxLabelW);
        fr.drawStringWithShadow(clippedLabel, rowLeft, yPos + 6, COLOR_WHITE);

        // Keybind button
        boolean isWaiting = (this.parent.activeBinding == kb);
        boolean isConflict = !isWaiting && this.parent.isConflicting(kb);

        this.bindButton.xPosition = bindX;
        this.bindButton.yPosition = yPos;
        this.bindButton.width = bindW;
        this.bindButton.height = 20;
        this.bindButton.enabled = true;

        String rawKeyText;
        if (isWaiting) {
            rawKeyText = "> ... <";
        } else {
            String baseName = GuiModernControls.getKeyDisplayLabel(kb.keyCode);
            rawKeyText = isConflict ? ("! " + baseName) : baseName;
        }
        this.bindButton.displayString = "";
        this.bindButton.drawButton(this.mc, this.lastMouseX, this.lastMouseY);

        int keyTextColor = isWaiting ? COLOR_WAITING : (isConflict ? COLOR_CONFLICT : 0xE0E0E0);
        String clippedKey = trimWithEllipsis(fr, rawKeyText, bindW - 8);
        int keyTextX = bindX + (bindW - fr.getStringWidth(clippedKey)) / 2;
        fr.drawStringWithShadow(clippedKey, keyTextX, yPos + 6, keyTextColor);

        // Reset button (disabled when key matches default)
        this.resetButton.xPosition = resetX;
        this.resetButton.yPosition = yPos;
        this.resetButton.width = resetW;
        this.resetButton.height = 20;
        this.resetButton.enabled = !KeyBindingDefaults.isDefault(kb);
        this.resetButton.displayString = trimWithEllipsis(
            fr,
            GuiModernControls.translate("moderncontrols.reset", "Reset"),
            resetW - 6
        );
        this.resetButton.drawButton(this.mc, this.lastMouseX, this.lastMouseY);

        // Restore GL state cleanly for GL4ES
        GL11.glColor4f(1.0F, 1.0F, 1.0F, 1.0F);
    }

    public boolean handleRowMouseClick(int mouseX, int mouseY, int mouseButton) {
        if (mouseButton != 0 || mouseY < this.topY || mouseY > this.bottomY) {
            return false;
        }

        int rowLeft = this.getRowLeft();
        int rowWidth = this.getRowWidth();
        if (mouseX < rowLeft || mouseX > rowLeft + rowWidth) {
            return false;
        }

        int relativeY = mouseY - this.topY - 4 + this.getAmountScrolled();
        int slotIndex = relativeY / this.slotHeightVal;
        if (slotIndex < 0 || slotIndex >= this.parent.visibleEntries.size()) {
            return false;
        }

        ListEntry entry = this.parent.visibleEntries.get(slotIndex);
        if (entry.isCategory || entry.keyBinding == null) {
            return false;
        }

        int resetW = 50;
        int bindW = Math.min(88, Math.max(66, rowWidth / 4));
        int gap = 4;
        int resetX = rowLeft + rowWidth - resetW;
        int bindX = resetX - gap - bindW;

        int slotTopY = this.topY + 4 + (slotIndex * this.slotHeightVal) - this.getAmountScrolled();
        if (mouseY < slotTopY || mouseY > slotTopY + 20) {
            return false;
        }

        KeyBinding kb = entry.keyBinding;

        // Clicked Keybind button -> enter capture mode
        if (mouseX >= bindX && mouseX <= bindX + bindW) {
            this.parent.activeBinding = kb;
            this.mc.sndManager.playSoundFX("random.click", 1.0F, 1.0F);
            return true;
        }

        // Clicked Reset button -> restore default if enabled
        if (mouseX >= resetX && mouseX <= resetX + resetW) {
            if (!KeyBindingDefaults.isDefault(kb)) {
                KeyBindingDefaults.reset(kb);
                this.parent.options.saveOptions();
                KeyBinding.resetKeyBindingArrayAndHash();
                this.parent.rebuildEntries();
                this.parent.refreshDynamicLabels();
                this.mc.sndManager.playSoundFX("random.click", 1.0F, 1.0F);
            }
            return true;
        }

        return false;
    }

    private static String trimWithEllipsis(FontRenderer fr, String text, int maxWidth) {
        if (text == null) return "";
        if (fr.getStringWidth(text) <= maxWidth) {
            return text;
        }
        String ellipsis = "...";
        int ellipsisW = fr.getStringWidth(ellipsis);
        if (maxWidth <= ellipsisW) {
            return ellipsis;
        }
        return fr.trimStringToWidth(text, maxWidth - ellipsisW) + ellipsis;
    }
}
