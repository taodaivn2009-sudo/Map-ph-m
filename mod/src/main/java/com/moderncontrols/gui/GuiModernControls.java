package com.moderncontrols.gui;

import com.moderncontrols.category.SmartCategorizer;
import com.moderncontrols.config.ModernControlsConfig;
import com.moderncontrols.keybind.KeyBindingDefaults;
import net.minecraft.src.GameSettings;
import net.minecraft.src.GuiButton;
import net.minecraft.src.GuiScreen;
import net.minecraft.src.GuiTextField;
import net.minecraft.src.I18n;
import net.minecraft.src.KeyBinding;
import net.minecraft.src.StatCollector;
import org.lwjgl.input.Keyboard;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/**
 * Modern scrollable, searchable, mod-categorized Controls GUI replacing vanilla GuiControls.
 * All UI strings are resolved dynamically via I18n / StatCollector during rendering (never statically cached)
 * so switching game language updates the interface immediately.
 */
public class GuiModernControls extends GuiScreen {
    public enum FilterMode {
        ALL,
        CONFLICTS,
        UNBOUND;

        public FilterMode next() {
            FilterMode[] values = values();
            return values[(this.ordinal() + 1) % values.length];
        }
    }

    private static final int BTN_FILTER = 200;
    private static final int BTN_SPRINT_MODE = 201;
    private static final int BTN_RESET_ALL = 202;
    private static final int BTN_DONE = 203;

    private final GuiScreen parentScreen;
    final GameSettings options;

    private GuiTextField searchField;
    private GuiControlsListSlot listSlot;
    private GuiButton filterButton;
    private GuiButton sprintModeButton;
    private GuiButton resetAllButton;
    private GuiButton doneButton;

    private FilterMode filterMode = FilterMode.ALL;
    private String lastSearchQuery = "";

    KeyBinding activeBinding = null;
    final List<GuiControlsListSlot.ListEntry> visibleEntries = new ArrayList<GuiControlsListSlot.ListEntry>();
    final Map<Integer, Integer> keyCodeCounts = new HashMap<Integer, Integer>();

    public GuiModernControls(GuiScreen parentScreen, GameSettings options) {
        this.parentScreen = parentScreen;
        this.options = options;
    }

    @Override
    public void initGui() {
        Keyboard.enableRepeatEvents(true);
        this.buttonList.clear();

        if (this.options != null && this.options.keyBindings != null) {
            KeyBindingDefaults.captureAll(this.options.keyBindings);
        }

        int headerTop = 26;
        int controlWidth = Math.min(this.width - 24, 340);
        int leftEdge = (this.width - controlWidth) / 2;

        int searchWidth = Math.max(96, controlWidth - 196);
        int filterWidth = 92;
        int sprintWidth = 96;

        this.searchField = new GuiTextField(this.fontRenderer, leftEdge, headerTop, searchWidth, 18);
        this.searchField.setMaxStringLength(64);
        this.searchField.setText(this.lastSearchQuery);
        this.searchField.setFocused(false);

        this.filterButton = new GuiButton(BTN_FILTER, leftEdge + searchWidth + 4, headerTop - 1, filterWidth, 20, "");
        this.sprintModeButton = new GuiButton(BTN_SPRINT_MODE, leftEdge + searchWidth + filterWidth + 8, headerTop - 1, sprintWidth, 20, "");

        int footerY = this.height - 28;
        int footerBtnWidth = Math.min(150, (controlWidth - 8) / 2);
        this.resetAllButton = new GuiButton(BTN_RESET_ALL, this.width / 2 - footerBtnWidth - 4, footerY, footerBtnWidth, 20, "");
        this.doneButton = new GuiButton(BTN_DONE, this.width / 2 + 4, footerY, footerBtnWidth, 20, "");

        this.buttonList.add(this.filterButton);
        this.buttonList.add(this.sprintModeButton);
        this.buttonList.add(this.resetAllButton);
        this.buttonList.add(this.doneButton);

        this.listSlot = new GuiControlsListSlot(this, this.mc, this.width, this.height, 54, this.height - 34, 24);

        this.rebuildEntries();
        this.refreshDynamicLabels();
    }

    @Override
    public void onGuiClosed() {
        Keyboard.enableRepeatEvents(false);
        this.persistSettings();
    }

    @Override
    public void updateScreen() {
        if (this.searchField != null) {
            this.searchField.updateCursorCounter();
        }
        this.refreshDynamicLabels();
    }

    private void persistSettings() {
        if (this.options != null) {
            this.options.saveOptions();
        }
        KeyBinding.resetKeyBindingArrayAndHash();
        ModernControlsConfig.save();
    }

    void refreshDynamicLabels() {
        if (this.filterButton != null) {
            String modeKey;
            if (this.filterMode == FilterMode.CONFLICTS) {
                modeKey = "moderncontrols.filter.conflicts";
            } else if (this.filterMode == FilterMode.UNBOUND) {
                modeKey = "moderncontrols.filter.unbound";
            } else {
                modeKey = "moderncontrols.filter.all";
            }
            this.filterButton.displayString = translate(modeKey, this.filterMode.name());
        }

        if (this.sprintModeButton != null) {
            boolean isToggle = ModernControlsConfig.getSprintMode() == ModernControlsConfig.SprintMode.TOGGLE;
            String sprintKey = isToggle ? "moderncontrols.sprint.toggle" : "moderncontrols.sprint.hold";
            this.sprintModeButton.displayString = translate(sprintKey, isToggle ? "Sprint: Toggle" : "Sprint: Hold");
        }

        if (this.resetAllButton != null) {
            this.resetAllButton.displayString = translate("moderncontrols.resetAll", "Reset All");
            this.resetAllButton.enabled = this.hasAnyModifiedKey();
        }

        if (this.doneButton != null) {
            this.doneButton.displayString = I18n.getString("gui.done");
        }
    }

    private boolean hasAnyModifiedKey() {
        if (this.options == null || this.options.keyBindings == null) {
            return false;
        }
        for (int i = 0; i < this.options.keyBindings.length; i++) {
            if (!KeyBindingDefaults.isDefault(this.options.keyBindings[i])) {
                return true;
            }
        }
        return false;
    }

    void recomputeConflicts() {
        this.keyCodeCounts.clear();
        if (this.options == null || this.options.keyBindings == null) {
            return;
        }
        for (int i = 0; i < this.options.keyBindings.length; i++) {
            KeyBinding kb = this.options.keyBindings[i];
            if (kb != null && kb.keyCode != 0) {
                Integer current = this.keyCodeCounts.get(Integer.valueOf(kb.keyCode));
                int next = (current == null) ? 1 : (current.intValue() + 1);
                this.keyCodeCounts.put(Integer.valueOf(kb.keyCode), Integer.valueOf(next));
            }
        }
    }

    boolean isConflicting(KeyBinding binding) {
        if (binding == null || binding.keyCode == 0) {
            return false;
        }
        Integer count = this.keyCodeCounts.get(Integer.valueOf(binding.keyCode));
        return count != null && count.intValue() >= 2;
    }

    void rebuildEntries() {
        this.recomputeConflicts();
        this.visibleEntries.clear();

        if (this.options == null || this.options.keyBindings == null) {
            return;
        }

        String query = (this.searchField != null) ? this.searchField.getText().trim().toLowerCase(Locale.ROOT) : "";
        this.lastSearchQuery = (this.searchField != null) ? this.searchField.getText() : "";

        Map<SmartCategorizer.CategoryInfo, List<KeyBinding>> grouped =
            new TreeMap<SmartCategorizer.CategoryInfo, List<KeyBinding>>();

        for (int i = 0; i < this.options.keyBindings.length; i++) {
            KeyBinding kb = this.options.keyBindings[i];
            if (kb == null) continue;

            if (this.filterMode == FilterMode.CONFLICTS && !this.isConflicting(kb)) {
                continue;
            }
            if (this.filterMode == FilterMode.UNBOUND && kb.keyCode != 0) {
                continue;
            }

            SmartCategorizer.CategoryInfo cat = SmartCategorizer.categorize(kb);
            if (!query.isEmpty() && !matchesQuery(kb, cat, query)) {
                continue;
            }

            List<KeyBinding> bucket = grouped.get(cat);
            if (bucket == null) {
                bucket = new ArrayList<KeyBinding>();
                grouped.put(cat, bucket);
            }
            bucket.add(kb);
        }

        for (Map.Entry<SmartCategorizer.CategoryInfo, List<KeyBinding>> entry : grouped.entrySet()) {
            SmartCategorizer.CategoryInfo cat = entry.getKey();
            List<KeyBinding> keys = entry.getValue();
            if (keys.isEmpty()) continue;

            // Keep hotbar 1..9 and vanilla movement in natural order; sort third-party mod keys cleanly
            if (cat.tier == SmartCategorizer.TIER_MOD) {
                Collections.sort(keys, new Comparator<KeyBinding>() {
                    @Override
                    public int compare(KeyBinding a, KeyBinding b) {
                        return getActionDisplayName(a).compareToIgnoreCase(getActionDisplayName(b));
                    }
                });
            }

            this.visibleEntries.add(GuiControlsListSlot.ListEntry.category(cat));
            for (int i = 0; i < keys.size(); i++) {
                this.visibleEntries.add(GuiControlsListSlot.ListEntry.keybind(keys.get(i)));
            }
        }
    }

    private boolean matchesQuery(KeyBinding kb, SmartCategorizer.CategoryInfo category, String lowerQuery) {
        String actionName = getActionDisplayName(kb).toLowerCase(Locale.ROOT);
        if (actionName.contains(lowerQuery)) {
            return true;
        }
        String rawDesc = kb.keyDescription != null ? kb.keyDescription.toLowerCase(Locale.ROOT) : "";
        if (rawDesc.contains(lowerQuery)) {
            return true;
        }
        String catName = category.resolveDisplayName().toLowerCase(Locale.ROOT);
        if (catName.contains(lowerQuery)) {
            return true;
        }
        String keyLabel = getKeyDisplayLabel(kb.keyCode).toLowerCase(Locale.ROOT);
        return keyLabel.contains(lowerQuery);
    }

    public static String getActionDisplayName(KeyBinding kb) {
        if (kb == null || kb.keyDescription == null) {
            return "";
        }
        if (StatCollector.func_94522_b(kb.keyDescription)) {
            return StatCollector.translateToLocal(kb.keyDescription);
        }
        return kb.keyDescription;
    }

    public static String getKeyDisplayLabel(int keyCode) {
        if (keyCode == 0) {
            return translate("moderncontrols.key.none", "None");
        }
        return GameSettings.getKeyDisplayString(keyCode);
    }

    public static String translate(String key, String fallback) {
        if (StatCollector.func_94522_b(key)) {
            return StatCollector.translateToLocal(key);
        }
        return fallback;
    }

    @Override
    protected void actionPerformed(GuiButton button) {
        if (!button.enabled) {
            return;
        }
        this.activeBinding = null;

        if (button.id == BTN_FILTER) {
            this.filterMode = this.filterMode.next();
            this.rebuildEntries();
            this.refreshDynamicLabels();
        } else if (button.id == BTN_SPRINT_MODE) {
            ModernControlsConfig.toggleSprintMode();
            this.refreshDynamicLabels();
        } else if (button.id == BTN_RESET_ALL) {
            if (this.options != null && this.options.keyBindings != null) {
                for (int i = 0; i < this.options.keyBindings.length; i++) {
                    KeyBindingDefaults.reset(this.options.keyBindings[i]);
                }
            }
            this.persistSettings();
            this.rebuildEntries();
            this.refreshDynamicLabels();
        } else if (button.id == BTN_DONE) {
            this.persistSettings();
            this.mc.displayGuiScreen(this.parentScreen);
        }
    }

    @Override
    protected void mouseClicked(int mouseX, int mouseY, int mouseButton) {
        if (this.activeBinding != null) {
            // Bind Mouse 1-5 using MC 1.6.4 convention: button - 100
            this.activeBinding.keyCode = mouseButton - 100;
            this.activeBinding = null;
            this.persistSettings();
            this.rebuildEntries();
            this.refreshDynamicLabels();
            return;
        }

        if (this.searchField != null) {
            this.searchField.mouseClicked(mouseX, mouseY, mouseButton);
        }

        if (this.listSlot != null && this.listSlot.handleRowMouseClick(mouseX, mouseY, mouseButton)) {
            return;
        }

        super.mouseClicked(mouseX, mouseY, mouseButton);
    }

    @Override
    protected void keyTyped(char typedChar, int keyCode) {
        if (this.activeBinding != null) {
            // ESC, DELETE, or BACKSPACE unbinds (keyCode = 0) without closing the screen
            if (keyCode == Keyboard.KEY_ESCAPE
                || keyCode == Keyboard.KEY_DELETE
                || keyCode == Keyboard.KEY_BACK) {
                this.activeBinding.keyCode = 0;
            } else {
                this.activeBinding.keyCode = keyCode;
            }
            this.activeBinding = null;
            this.persistSettings();
            this.rebuildEntries();
            this.refreshDynamicLabels();
            return;
        }

        if (this.searchField != null && this.searchField.isFocused()) {
            if (keyCode == Keyboard.KEY_ESCAPE) {
                this.searchField.setFocused(false);
                return;
            }
            String before = this.searchField.getText();
            this.searchField.textboxKeyTyped(typedChar, keyCode);
            if (!before.equals(this.searchField.getText())) {
                this.rebuildEntries();
            }
            return;
        }

        if (keyCode == Keyboard.KEY_ESCAPE) {
            this.persistSettings();
            this.mc.displayGuiScreen(this.parentScreen);
            return;
        }

        super.keyTyped(typedChar, keyCode);
    }

    @Override
    public void drawScreen(int mouseX, int mouseY, float partialTicks) {
        this.drawDefaultBackground();

        if (this.listSlot != null) {
            this.listSlot.drawScreen(mouseX, mouseY, partialTicks);
        }

        // Dynamic localized title (never cached)
        String title = I18n.getString("controls.title");
        this.drawCenteredString(this.fontRenderer, title, this.width / 2, 10, 0xFFFFFF);

        if (this.searchField != null) {
            this.searchField.drawTextBox();
            if (this.searchField.getText().isEmpty() && !this.searchField.isFocused()) {
                String placeholder = translate("moderncontrols.search.placeholder", "Search keys, mods...");
                int maxW = this.searchField.getWidth() - 8;
                String clipped = this.fontRenderer.trimStringToWidth(placeholder, maxW);
                this.fontRenderer.drawStringWithShadow(clipped, this.searchField.xPos + 4, this.searchField.yPos + 5, 0x808080);
            }
        }

        super.drawScreen(mouseX, mouseY, partialTicks);
    }
}
