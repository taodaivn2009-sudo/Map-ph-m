import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVisibleRows,
  categorizeKeyBinding,
  computeKeyCodeCounts,
  createInitialKeyBindings,
  DEFAULT_LOADED_MODS,
  evaluateBtwSprintTick,
  extractModPrefix,
  isKeyConflicting,
  resolveHotbarSlot,
  TIER_BTW,
  TIER_GAMEPLAY,
  TIER_INVENTORY,
  TIER_MISC,
  TIER_MOD,
  TIER_MOVEMENT,
  TIER_MULTIPLAYER,
  type BtwPlayerState,
} from './controlsEngine';
import { formatKeyCode, isUnbindKey, mouseButtonToMcKeyCode } from './lwjglKeys';
import { buildZipArchive, crc32 } from './zipBuilder';

test('SmartCategorizer classifies Vanilla, BTW CE 3.1.1, 3rd-party mods, and Misc in exact tier order', () => {
  assert.equal(categorizeKeyBinding('key.sprint').tier, TIER_MOVEMENT);
  assert.equal(categorizeKeyBinding('key.attack').tier, TIER_GAMEPLAY);
  assert.equal(categorizeKeyBinding('key.hotbar.7').tier, TIER_INVENTORY);
  assert.equal(categorizeKeyBinding('key.playerlist').tier, TIER_MULTIPLAYER);
  assert.equal(categorizeKeyBinding('key.btw.zoom').tier, TIER_BTW);
  assert.equal(categorizeKeyBinding('key.fc.special').tier, TIER_BTW);
  assert.equal(categorizeKeyBinding('key.fog').tier, TIER_MISC);
  assert.equal(categorizeKeyBinding('key.achievements').tier, TIER_MISC);

  const minimapCat = categorizeKeyBinding('key.minimap.toggle', DEFAULT_LOADED_MODS);
  assert.equal(minimapCat.tier, TIER_MOD);
  assert.equal(minimapCat.fallbackName, "Rei's Minimap");

  const neiCat = categorizeKeyBinding('nei.key.recipe', DEFAULT_LOADED_MODS);
  assert.equal(neiCat.tier, TIER_MOD);
  assert.equal(neiCat.fallbackName, 'Not Enough Items');

  const unknownModCat = categorizeKeyBinding('custom_spell:cast', DEFAULT_LOADED_MODS);
  assert.equal(unknownModCat.tier, TIER_MOD);
  assert.equal(unknownModCat.fallbackName, 'Custom Spell');
});

test('extractModPrefix handles key.<modid>.<action>, <modid>.key.<action>, colon and underscore', () => {
  assert.equal(extractModPrefix('key.waystones.teleport'), 'waystones');
  assert.equal(extractModPrefix('nei.key.usage'), 'nei');
  assert.equal(extractModPrefix('journeymap:fullscreen'), 'journeymap');
  assert.equal(extractModPrefix('tweak_zoom'), 'tweak');
  assert.equal(extractModPrefix('key.unrecognized'), null);
});

test('Conflict detection flags >= 2 keys sharing non-zero keyCode and ignores unbound (0)', () => {
  const keys = createInitialKeyBindings();
  // Unbind two keys -> must never conflict
  keys[0].keyCode = 0;
  keys[1].keyCode = 0;

  const counts = computeKeyCodeCounts(keys);
  assert.equal(isKeyConflicting(0, counts), false);
  // key.btw.zoom and key.optifine.zoom both start on 46 (C)
  assert.equal(isKeyConflicting(46, counts), true);
  assert.equal(isKeyConflicting(29, counts), false);
});

test('buildVisibleRows filters by search query (action, category, key name) and filter mode', () => {
  const keys = createInitialKeyBindings();
  keys[0].keyCode = 0; // Unbind key.forward

  const conflictRows = buildVisibleRows(keys, '', 'conflicts', 'vi');
  const conflictBindings = conflictRows.filter((r) => r.type === 'keybind');
  assert.equal(conflictBindings.length, 2);

  const unboundRows = buildVisibleRows(keys, '', 'unbound', 'vi');
  const unboundBindings = unboundRows.filter((r) => r.type === 'keybind');
  assert.equal(unboundBindings.length, 1);
  assert.equal(unboundBindings[0].type === 'keybind' && unboundBindings[0].binding.keyDescription, 'key.forward');

  const lctrlRows = buildVisibleRows(keys, 'lctrl', 'all', 'vi');
  const lctrlBindings = lctrlRows.filter((r) => r.type === 'keybind');
  assert.equal(lctrlBindings.length, 1);
  assert.equal(lctrlBindings[0].type === 'keybind' && lctrlBindings[0].binding.keyDescription, 'key.sprint');

  const minimapRows = buildVisibleRows(keys, 'minimap', 'all', 'vi');
  assert.ok(minimapRows.some((r) => r.type === 'category' && r.displayName === "Rei's Minimap"));
});

test('BTW CE 3.1.1 Sprint safety never bypasses hunger, fat, leg injury, Gloom, sneaking, or wall collision', () => {
  const base: BtwPlayerState = {
    movingForward: true,
    doubleTapW: false,
    sprintKeyDown: true,
    wasSprintKeyDown: false,
    toggleSprintActive: false,
    sprintMode: 'HOLD',
    sprintKeyCode: 29,
    allowFlying: false,
    foodLevel: 20,
    hasFatPenalty: false,
    hasLegInjury: false,
    inGloomOrBlind: false,
    isSneaking: false,
    isUsingItem: false,
    isCollidedHorizontally: false,
    isRiding: false,
  };

  // Nominal hold sprint
  assert.equal(evaluateBtwSprintTick(base).sprinting, true);
  assert.equal(evaluateBtwSprintTick(base).activatedBy, 'sprint_key');

  // Blocked by BTW CE 3.1.1 survival penalties
  assert.equal(evaluateBtwSprintTick({ ...base, foodLevel: 6 }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, hasFatPenalty: true }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, hasLegInjury: true }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, inGloomOrBlind: true }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, isSneaking: true }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, isUsingItem: true }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, isCollidedHorizontally: true }).sprinting, false);
  assert.equal(evaluateBtwSprintTick({ ...base, movingForward: false }).sprinting, false);

  // Double-tap W still works when Sprint key is not pressed
  const doubleTap = evaluateBtwSprintTick({ ...base, sprintKeyDown: false, doubleTapW: true });
  assert.equal(doubleTap.sprinting, true);
  assert.equal(doubleTap.activatedBy, 'double_tap_w');

  // Toggle mode latches on press and stays active after release while moving forward
  const pressed = evaluateBtwSprintTick({ ...base, sprintMode: 'TOGGLE', sprintKeyDown: true, wasSprintKeyDown: false });
  assert.equal(pressed.sprinting, true);
  assert.equal(pressed.toggleSprintActive, true);

  const released = evaluateBtwSprintTick({
    ...base,
    sprintMode: 'TOGGLE',
    sprintKeyDown: false,
    wasSprintKeyDown: true,
    toggleSprintActive: true,
  });
  assert.equal(released.sprinting, true);
  assert.equal(released.toggleSprintActive, true);
});

test('Hotbar resolver supports keyboard, Mouse 1-5 (button - 100), and safely ignores unbound (0)', () => {
  const keys = createInitialKeyBindings();
  const slot1 = keys.find((k) => k.keyDescription === 'key.hotbar.1')!;
  const slot2 = keys.find((k) => k.keyDescription === 'key.hotbar.2')!;

  slot1.keyCode = mouseButtonToMcKeyCode(3); // Mouse 4 -> -97
  slot2.keyCode = 0; // Unbound

  assert.equal(resolveHotbarSlot(keys, -97), 0);
  assert.equal(resolveHotbarSlot(keys, 0), -1);
  assert.equal(resolveHotbarSlot(keys, 4), 2); // Slot 3 default KEY_3 (4)
  assert.equal(formatKeyCode(-97, 'vi'), 'Chuột 4');
  assert.equal(formatKeyCode(0, 'vi'), 'Không gán');
  assert.equal(formatKeyCode(0, 'en'), 'None');
  assert.equal(isUnbindKey(1), true); // ESC
  assert.equal(isUnbindKey(211), true); // DELETE
  assert.equal(isUnbindKey(14), true); // BACKSPACE
});

test('ZIP archive builder produces valid PKZIP headers and CRC-32 checksum', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);

  const zip = buildZipArchive([
    { path: 'README.md', content: '# Modern Controls UI\n' },
    { path: 'build.gradle', content: 'plugins {}' },
  ]);

  // Local file header signature PK\x03\x04
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);

  // EOCD signature PK\x05\x06 at tail - 22
  const eocdStart = zip.length - 22;
  assert.equal(zip[eocdStart], 0x50);
  assert.equal(zip[eocdStart + 1], 0x4b);
  assert.equal(zip[eocdStart + 2], 0x05);
  assert.equal(zip[eocdStart + 3], 0x06);
});
