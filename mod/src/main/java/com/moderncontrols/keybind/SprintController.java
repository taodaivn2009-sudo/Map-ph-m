package com.moderncontrols.keybind;

import com.moderncontrols.config.ModernControlsConfig;
import net.minecraft.src.EntityPlayer;
import net.minecraft.src.EntityPlayerSP;
import net.minecraft.src.Potion;

import java.lang.reflect.Method;

/**
 * Handles Sprint key (Hold / Toggle) safely alongside Better Than Wolves CE 3.1.1.
 *
 * Safety invariant:
 * 1. Never forces setSprinting(true) when basic Vanilla or BTW CE 3.1.1 restrictions fail.
 * 2. Invoked strictly BEFORE BTW/Vanilla's own stop-sprint check inside EntityPlayerSP.onLivingUpdate(),
 *    so any BTW survival penalty (hunger/fat, leg injury/health penalty, Gloom, mud/web, heavy block)
 *    still immediately vetoes sprinting in the exact same tick before physics apply.
 * 3. Never interferes with vanilla double-tap W sprint activation.
 */
public final class SprintController {
    private static boolean wasSprintKeyDown = false;
    private static boolean toggleSprintActive = false;

    private static boolean reflectionChecked = false;
    private static Method btwCanSprintMethod = null;
    private static Method btwHasMovementPenaltyMethod = null;
    private static Method btwIsInGloomMethod = null;

    private SprintController() {
    }

    public static void resetState() {
        wasSprintKeyDown = false;
        toggleSprintActive = false;
    }

    public static void handleSprintTick(EntityPlayerSP player) {
        if (player == null || player.movementInput == null) {
            return;
        }

        int keyCode = ModernControlsKeys.KEY_SPRINT.keyCode;
        boolean keyDown = keyCode != 0 && ModernControlsKeys.isKeyCodeDown(keyCode);

        boolean wantsSprint;
        if (ModernControlsConfig.getSprintMode() == ModernControlsConfig.SprintMode.TOGGLE) {
            if (keyDown && !wasSprintKeyDown) {
                toggleSprintActive = !toggleSprintActive;
            }
            // Clear toggle gracefully when player stops moving forward, sneaks, collides, or uses an item
            if (player.movementInput.moveForward < 0.8F
                || player.isSneaking()
                || player.isCollidedHorizontally
                || player.isUsingItem()
                || player.isRiding()) {
                toggleSprintActive = false;
            }
            wantsSprint = toggleSprintActive;
        } else {
            toggleSprintActive = false;
            wantsSprint = keyDown;
        }
        wasSprintKeyDown = keyDown;

        if (!wantsSprint) {
            return;
        }

        if (canSafelyAttemptSprint(player)) {
            if (!player.isSprinting()) {
                player.setSprinting(true);
            }
        } else if (ModernControlsConfig.getSprintMode() == ModernControlsConfig.SprintMode.TOGGLE) {
            toggleSprintActive = false;
        }
    }

    private static boolean canSafelyAttemptSprint(EntityPlayerSP player) {
        // Core Vanilla & movement gates
        if (player.movementInput.moveForward < 0.8F) {
            return false;
        }
        if (player.isSneaking() || player.isUsingItem() || player.isCollidedHorizontally || player.isRiding()) {
            return false;
        }
        if (player.isPotionActive(Potion.blindness)) {
            return false;
        }

        // Food / Creative flight gate (Vanilla + BTW food bar)
        boolean hasFoodOrFlight = player.capabilities.allowFlying
            || (player.getFoodStats() != null && (float) player.getFoodStats().getFoodLevel() > 6.0F);
        if (!hasFoodOrFlight) {
            return false;
        }

        // Reflective BTW CE 3.1.1 penalty checks (Injury, Gloom, Fat/Hunger movement penalties)
        ensureReflectionInitialized(player);
        try {
            if (btwCanSprintMethod != null) {
                Object res = btwCanSprintMethod.invoke(player);
                if (res instanceof Boolean && !((Boolean) res).booleanValue()) {
                    return false;
                }
            }
            if (btwHasMovementPenaltyMethod != null) {
                Object res = btwHasMovementPenaltyMethod.invoke(player);
                if (res instanceof Boolean && ((Boolean) res).booleanValue()) {
                    return false;
                }
            }
            if (btwIsInGloomMethod != null) {
                Object res = btwIsInGloomMethod.invoke(player);
                if (res instanceof Boolean && ((Boolean) res).booleanValue()) {
                    return false;
                }
            }
        } catch (Throwable ignored) {
            // BTW CE's own post-check in onLivingUpdate() still enforces all rules on this same tick.
        }

        return true;
    }

    private static void ensureReflectionInitialized(EntityPlayer player) {
        if (reflectionChecked) {
            return;
        }
        reflectionChecked = true;
        Class<?> cls = player.getClass();
        btwCanSprintMethod = findNoArgBooleanMethod(cls, "canSprint", "hasValidFoodLevelForSprint");
        btwHasMovementPenaltyMethod = findNoArgBooleanMethod(cls, "hasStatusPenalty", "isStarving");
        btwIsInGloomMethod = findNoArgBooleanMethod(cls, "isInGloom");
    }

    private static Method findNoArgBooleanMethod(Class<?> cls, String... candidates) {
        for (int i = 0; i < candidates.length; i++) {
            try {
                Method m = cls.getMethod(candidates[i]);
                if (m.getReturnType() == boolean.class || m.getReturnType() == Boolean.class) {
                    return m;
                }
            } catch (NoSuchMethodException ignored) {
            }
        }
        return null;
    }
}
