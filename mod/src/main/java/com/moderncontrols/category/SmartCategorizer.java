package com.moderncontrols.category;

import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import net.minecraft.src.KeyBinding;
import net.minecraft.src.StatCollector;

import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Multi-tier automatic KeyBinding categorizer for Minecraft 1.6.4 (where KeyBinding lacks a category field).
 *
 * Priority order:
 * 1. Fixed Vanilla categories (Movement, Gameplay, Inventory, Multiplayer)
 * 2. Better Than Wolves CE 3.1.1 keys
 * 3. Third-party mods (prefix extraction + FabricLoader mod display name + dynamic key.categories.<modid> lang check)
 * 4. Misc fallback (including key.fog and key.achievements)
 */
public final class SmartCategorizer {
    public static final int TIER_MOVEMENT = 0;
    public static final int TIER_GAMEPLAY = 1;
    public static final int TIER_INVENTORY = 2;
    public static final int TIER_MULTIPLAYER = 3;
    public static final int TIER_BTW = 4;
    public static final int TIER_MOD = 5;
    public static final int TIER_MISC = 6;

    private static final Set<String> MOVEMENT_KEYS = new HashSet<String>(Arrays.asList(
        "key.forward", "key.back", "key.left", "key.right",
        "key.jump", "key.sneak", "key.sprint"
    ));

    private static final Set<String> GAMEPLAY_KEYS = new HashSet<String>(Arrays.asList(
        "key.attack", "key.use", "key.pickItem", "key.drop"
    ));

    private static final Set<String> INVENTORY_KEYS = new HashSet<String>(Arrays.asList(
        "key.inventory",
        "key.hotbar.1", "key.hotbar.2", "key.hotbar.3",
        "key.hotbar.4", "key.hotbar.5", "key.hotbar.6",
        "key.hotbar.7", "key.hotbar.8", "key.hotbar.9"
    ));

    private static final Set<String> MULTIPLAYER_KEYS = new HashSet<String>(Arrays.asList(
        "key.chat", "key.command", "key.playerlist"
    ));

    private static final Set<String> MISC_VANILLA_KEYS = new HashSet<String>(Arrays.asList(
        "key.fog", "key.achievements"
    ));

    private static final Set<String> BTW_EXACT_KEYS = new HashSet<String>(Arrays.asList(
        "key.special", "key.zoom", "key.btw.zoom", "key.btw.special", "key.fc.special"
    ));

    private static final Set<String> BTW_PREFIXES = new HashSet<String>(Arrays.asList(
        "btw", "fc", "betterthanwolves", "btwce"
    ));

    private SmartCategorizer() {
    }

    public static final class CategoryInfo implements Comparable<CategoryInfo> {
        public final String id;
        public final int tier;
        public final String langKey;
        public final String fallbackDisplayName;

        public CategoryInfo(String id, int tier, String langKey, String fallbackDisplayName) {
            this.id = id;
            this.tier = tier;
            this.langKey = langKey;
            this.fallbackDisplayName = fallbackDisplayName;
        }

        /**
         * Resolves translated display name dynamically on every render call (never statically cached).
         */
        public String resolveDisplayName() {
            if (langKey != null) {
                String translated = StatCollector.translateToLocal(langKey);
                if (translated != null && !translated.equals(langKey)) {
                    return translated;
                }
            }
            return fallbackDisplayName;
        }

        @Override
        public int compareTo(CategoryInfo other) {
            if (this.tier != other.tier) {
                return this.tier - other.tier;
            }
            return this.resolveDisplayName().compareToIgnoreCase(other.resolveDisplayName());
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof CategoryInfo)) return false;
            CategoryInfo that = (CategoryInfo) o;
            return this.id.equals(that.id);
        }

        @Override
        public int hashCode() {
            return this.id.hashCode();
        }
    }

    public static CategoryInfo categorize(KeyBinding binding) {
        if (binding == null || binding.keyDescription == null) {
            return miscCategory();
        }

        String raw = binding.keyDescription.trim();
        String lower = raw.toLowerCase(Locale.ROOT);

        // Tier 1: Fixed Vanilla categories
        if (MOVEMENT_KEYS.contains(raw)) {
            return new CategoryInfo("vanilla:movement", TIER_MOVEMENT, "key.categories.movement", "Movement");
        }
        if (GAMEPLAY_KEYS.contains(raw)) {
            return new CategoryInfo("vanilla:gameplay", TIER_GAMEPLAY, "key.categories.gameplay", "Gameplay");
        }
        if (INVENTORY_KEYS.contains(raw)) {
            return new CategoryInfo("vanilla:inventory", TIER_INVENTORY, "key.categories.inventory", "Inventory");
        }
        if (MULTIPLAYER_KEYS.contains(raw)) {
            return new CategoryInfo("vanilla:multiplayer", TIER_MULTIPLAYER, "key.categories.multiplayer", "Multiplayer");
        }
        if (MISC_VANILLA_KEYS.contains(raw)) {
            return miscCategory();
        }

        // Tier 2: Better Than Wolves CE 3.1.1
        if (BTW_EXACT_KEYS.contains(lower) || lower.startsWith("key.btw.") || lower.startsWith("btw.")
            || lower.startsWith("key.fc.") || lower.startsWith("fc.")) {
            return new CategoryInfo("mod:btw", TIER_BTW, "key.categories.btw", "Better Than Wolves");
        }

        // Tier 3: Third-party mods via prefix extraction + FabricLoader lookup
        String prefix = extractModPrefix(raw);
        if (prefix != null && !prefix.isEmpty()) {
            String normalizedPrefix = normalizeId(prefix);
            if (BTW_PREFIXES.contains(normalizedPrefix)) {
                return new CategoryInfo("mod:btw", TIER_BTW, "key.categories.btw", "Better Than Wolves");
            }

            Map<String, ModContainer> modIndex = buildLoadedModIndex();
            ModContainer matchedMod = modIndex.get(normalizedPrefix);
            if (matchedMod != null) {
                String modId = matchedMod.getMetadata().getId();
                String modName = matchedMod.getMetadata().getName();
                if (modName == null || modName.trim().isEmpty()) {
                    modName = formatTitleCase(modId);
                }
                return new CategoryInfo("mod:" + modId, TIER_MOD, "key.categories." + modId, modName);
            }

            // Fallback: check key.categories.<prefix> or prettify prefix
            String cleanId = prefix.toLowerCase(Locale.ROOT);
            return new CategoryInfo("mod:" + cleanId, TIER_MOD, "key.categories." + cleanId, formatTitleCase(prefix));
        }

        // Tier 4: Misc fallback
        return miscCategory();
    }

    private static CategoryInfo miscCategory() {
        return new CategoryInfo("vanilla:misc", TIER_MISC, "key.categories.misc", "Misc");
    }

    /**
     * Extracts candidate mod prefix from key patterns:
     * - key.<modid>.<action>
     * - <modid>.key.<action>
     * - <modid>:<action> or <modid>_<action> or <modid>.<action>
     */
    public static String extractModPrefix(String keyDescription) {
        if (keyDescription == null) {
            return null;
        }
        String trimmed = keyDescription.trim();
        if (trimmed.isEmpty()) {
            return null;
        }

        // Handle colon syntax: modid:action
        int colonIdx = trimmed.indexOf(':');
        if (colonIdx > 0) {
            String left = trimmed.substring(0, colonIdx);
            if (!"key".equalsIgnoreCase(left) && !"minecraft".equalsIgnoreCase(left)) {
                return left;
            }
        }

        // Split by dot
        String[] dotParts = trimmed.split("\\.");
        if (dotParts.length >= 3) {
            if ("key".equalsIgnoreCase(dotParts[0]) || "keys".equalsIgnoreCase(dotParts[0])) {
                return dotParts[1];
            }
            if ("key".equalsIgnoreCase(dotParts[1]) || "keys".equalsIgnoreCase(dotParts[1])) {
                return dotParts[0];
            }
            return dotParts[0];
        }
        if (dotParts.length == 2) {
            if ("key".equalsIgnoreCase(dotParts[0]) || "keys".equalsIgnoreCase(dotParts[0])) {
                // Single action like "key.someaction" -> check underscore prefix e.g. key.minimap_toggle
                int under = dotParts[1].indexOf('_');
                if (under > 1) {
                    return dotParts[1].substring(0, under);
                }
                return null;
            }
            return dotParts[0];
        }

        // Underscore-separated standalone key: minimap_toggle
        int underIdx = trimmed.indexOf('_');
        if (underIdx > 1) {
            return trimmed.substring(0, underIdx);
        }

        return null;
    }

    private static Map<String, ModContainer> buildLoadedModIndex() {
        Map<String, ModContainer> map = new HashMap<String, ModContainer>();
        try {
            Collection<ModContainer> mods = FabricLoader.getInstance().getAllMods();
            for (ModContainer mod : mods) {
                String id = mod.getMetadata().getId();
                if (id == null || "minecraft".equals(id) || "java".equals(id) || "fabricloader".equals(id)) {
                    continue;
                }
                map.put(id.toLowerCase(Locale.ROOT), mod);
                map.put(normalizeId(id), mod);
            }
        } catch (Throwable ignored) {
        }
        return map;
    }

    private static String normalizeId(String raw) {
        return raw.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    public static String formatTitleCase(String input) {
        if (input == null || input.trim().isEmpty()) {
            return "Misc";
        }
        String spaced = input.replace('_', ' ').replace('-', ' ').trim();
        String[] words = spaced.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < words.length; i++) {
            if (words[i].isEmpty()) continue;
            if (sb.length() > 0) sb.append(' ');
            sb.append(Character.toUpperCase(words[i].charAt(0)));
            if (words[i].length() > 1) {
                sb.append(words[i].substring(1));
            }
        }
        return sb.toString();
    }
}
