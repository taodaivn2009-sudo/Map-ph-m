import { formatKeyCode, type Language } from './lwjglKeys';

export type FilterMode = 'all' | 'conflicts' | 'unbound';
export type SprintMode = 'HOLD' | 'TOGGLE';

export interface KeyBindingEntry {
  id: string;
  keyDescription: string;
  keyCode: number;
  defaultKeyCode: number;
  customLabelVi?: string;
  customLabelEn?: string;
}

export interface LoadedModInfo {
  id: string;
  name: string;
}

export interface CategoryInfo {
  id: string;
  tier: number;
  langKey: string;
  fallbackName: string;
}

export type ControlsRow =
  | { type: 'category'; category: CategoryInfo; displayName: string; count: number }
  | {
      type: 'keybind';
      binding: KeyBindingEntry;
      category: CategoryInfo;
      actionLabel: string;
      keyLabel: string;
      isConflict: boolean;
      isDefault: boolean;
    };

export interface BtwPlayerState {
  movingForward: boolean;
  doubleTapW: boolean;
  sprintKeyDown: boolean;
  wasSprintKeyDown: boolean;
  toggleSprintActive: boolean;
  sprintMode: SprintMode;
  sprintKeyCode: number;
  allowFlying: boolean;
  foodLevel: number; // 0..20 (vanilla/BTW requires > 6)
  hasFatPenalty: boolean;
  hasLegInjury: boolean;
  inGloomOrBlind: boolean;
  isSneaking: boolean;
  isUsingItem: boolean;
  isCollidedHorizontally: boolean;
  isRiding: boolean;
}

export interface BtwSprintEvaluation {
  sprinting: boolean;
  toggleSprintActive: boolean;
  activatedBy: 'none' | 'sprint_key' | 'double_tap_w';
  blockedReasons: string[];
}

export const TIER_MOVEMENT = 0;
export const TIER_GAMEPLAY = 1;
export const TIER_INVENTORY = 2;
export const TIER_MULTIPLAYER = 3;
export const TIER_BTW = 4;
export const TIER_MOD = 5;
export const TIER_MISC = 6;

const MOVEMENT_KEYS = new Set([
  'key.forward',
  'key.back',
  'key.left',
  'key.right',
  'key.jump',
  'key.sneak',
  'key.sprint',
]);

const GAMEPLAY_KEYS = new Set(['key.attack', 'key.use', 'key.pickItem', 'key.drop']);

const INVENTORY_KEYS = new Set([
  'key.inventory',
  'key.hotbar.1',
  'key.hotbar.2',
  'key.hotbar.3',
  'key.hotbar.4',
  'key.hotbar.5',
  'key.hotbar.6',
  'key.hotbar.7',
  'key.hotbar.8',
  'key.hotbar.9',
]);

const MULTIPLAYER_KEYS = new Set(['key.chat', 'key.command', 'key.playerlist']);
const MISC_VANILLA_KEYS = new Set(['key.fog', 'key.achievements']);
const BTW_EXACT_KEYS = new Set(['key.special', 'key.zoom', 'key.btw.zoom', 'key.btw.special', 'key.fc.special']);
const BTW_PREFIXES = new Set(['btw', 'fc', 'betterthanwolves', 'btwce']);

export const LANG_DICTIONARY: Record<Language, Record<string, string>> = {
  vi: {
    'controls.title': 'Điều khiển',
    'gui.done': 'Xong',
    'key.categories.movement': 'Di chuyển',
    'key.categories.gameplay': 'Chiến đấu & Tương tác',
    'key.categories.inventory': 'Túi đồ & Hotbar',
    'key.categories.multiplayer': 'Nhiều người chơi',
    'key.categories.btw': 'Better Than Wolves',
    'key.categories.misc': 'Khác',
    'key.forward': 'Đi tới',
    'key.back': 'Đi lùi',
    'key.left': 'Sang trái',
    'key.right': 'Sang phải',
    'key.jump': 'Nhảy',
    'key.sneak': 'Đi rón rén',
    'key.sprint': 'Chạy nhanh',
    'key.attack': 'Tấn công / Phá khối',
    'key.use': 'Sử dụng / Đặt khối',
    'key.pickItem': 'Chọn khối',
    'key.drop': 'Vứt vật phẩm',
    'key.inventory': 'Mở túi đồ',
    'key.hotbar.1': 'Ô thanh công cụ 1',
    'key.hotbar.2': 'Ô thanh công cụ 2',
    'key.hotbar.3': 'Ô thanh công cụ 3',
    'key.hotbar.4': 'Ô thanh công cụ 4',
    'key.hotbar.5': 'Ô thanh công cụ 5',
    'key.hotbar.6': 'Ô thanh công cụ 6',
    'key.hotbar.7': 'Ô thanh công cụ 7',
    'key.hotbar.8': 'Ô thanh công cụ 8',
    'key.hotbar.9': 'Ô thanh công cụ 9',
    'key.chat': 'Mở trò chuyện',
    'key.command': 'Nhập lệnh',
    'key.playerlist': 'Danh sách người chơi',
    'key.fog': 'Đổi khoảng cách sương mù',
    'key.achievements': 'Thành tựu',
    'key.btw.zoom': 'Thu phóng ống nhòm (BTW)',
    'key.fc.special': 'Hành động đặc biệt (BTW)',
    'key.minimap.toggle': 'Bật/tắt bản đồ nhỏ',
    'key.minimap.waypoint': 'Tạo điểm đánh dấu',
    'nei.key.recipe': 'Xem công thức chế tạo',
    'nei.key.usage': 'Xem công dụng vật phẩm',
    'key.optifine.zoom': 'Thu phóng góc nhìn',
    'moderncontrols.search.placeholder': 'Tìm phím, nhóm mod, tên phím...',
    'moderncontrols.filter.all': 'Tất cả',
    'moderncontrols.filter.conflicts': 'Trùng phím',
    'moderncontrols.filter.unbound': 'Chưa gán',
    'moderncontrols.sprint.hold': 'Chạy: Giữ',
    'moderncontrols.sprint.toggle': 'Chạy: Bật-Tắt',
    'moderncontrols.reset': 'Đặt lại',
    'moderncontrols.resetAll': 'Đặt lại tất cả',
    'moderncontrols.key.none': 'Không gán',
  },
  en: {
    'controls.title': 'Controls',
    'gui.done': 'Done',
    'key.categories.movement': 'Movement',
    'key.categories.gameplay': 'Gameplay',
    'key.categories.inventory': 'Inventory',
    'key.categories.multiplayer': 'Multiplayer',
    'key.categories.btw': 'Better Than Wolves',
    'key.categories.misc': 'Misc',
    'key.forward': 'Walk Forwards',
    'key.back': 'Walk Backwards',
    'key.left': 'Strafe Left',
    'key.right': 'Strafe Right',
    'key.jump': 'Jump',
    'key.sneak': 'Sneak',
    'key.sprint': 'Sprint',
    'key.attack': 'Attack / Destroy',
    'key.use': 'Use Item / Place Block',
    'key.pickItem': 'Pick Block',
    'key.drop': 'Drop Selected Item',
    'key.inventory': 'Open Inventory',
    'key.hotbar.1': 'Hotbar Slot 1',
    'key.hotbar.2': 'Hotbar Slot 2',
    'key.hotbar.3': 'Hotbar Slot 3',
    'key.hotbar.4': 'Hotbar Slot 4',
    'key.hotbar.5': 'Hotbar Slot 5',
    'key.hotbar.6': 'Hotbar Slot 6',
    'key.hotbar.7': 'Hotbar Slot 7',
    'key.hotbar.8': 'Hotbar Slot 8',
    'key.hotbar.9': 'Hotbar Slot 9',
    'key.chat': 'Open Chat',
    'key.command': 'Open Command',
    'key.playerlist': 'List Players',
    'key.fog': 'Toggle Fog',
    'key.achievements': 'Achievements',
    'key.btw.zoom': 'Spyglass Zoom (BTW)',
    'key.fc.special': 'Special Action (BTW)',
    'key.minimap.toggle': 'Toggle Minimap',
    'key.minimap.waypoint': 'Create Waypoint',
    'nei.key.recipe': 'Show Recipe',
    'nei.key.usage': 'Show Uses',
    'key.optifine.zoom': 'OptiFine Zoom',
    'moderncontrols.search.placeholder': 'Search actions, mods, keys...',
    'moderncontrols.filter.all': 'All',
    'moderncontrols.filter.conflicts': 'Conflicts',
    'moderncontrols.filter.unbound': 'Unbound',
    'moderncontrols.sprint.hold': 'Sprint: Hold',
    'moderncontrols.sprint.toggle': 'Sprint: Toggle',
    'moderncontrols.reset': 'Reset',
    'moderncontrols.resetAll': 'Reset All',
    'moderncontrols.key.none': 'None',
  },
};

export const DEFAULT_LOADED_MODS: LoadedModInfo[] = [
  { id: 'btw', name: 'Better Than Wolves' },
  { id: 'moderncontrols', name: 'Modern Controls UI' },
  { id: 'minimap', name: "Rei's Minimap" },
  { id: 'nei', name: 'Not Enough Items' },
  { id: 'optifine', name: 'OptiFine 1.6.4' },
  { id: 'waystones', name: 'Waystones Legacy' },
];

export function createInitialKeyBindings(): KeyBindingEntry[] {
  const defs: Array<[string, number]> = [
    // Vanilla Movement
    ['key.forward', 17],
    ['key.back', 31],
    ['key.left', 30],
    ['key.right', 32],
    ['key.jump', 57],
    ['key.sneak', 42],
    ['key.sprint', 29], // Added by Modern Controls (LCTRL)
    // Vanilla Gameplay
    ['key.attack', -100],
    ['key.use', -99],
    ['key.pickItem', -98],
    ['key.drop', 16],
    // Vanilla Inventory + Hotbar 1..9
    ['key.inventory', 18],
    ['key.hotbar.1', 2],
    ['key.hotbar.2', 3],
    ['key.hotbar.3', 4],
    ['key.hotbar.4', 5],
    ['key.hotbar.5', 6],
    ['key.hotbar.6', 7],
    ['key.hotbar.7', 8],
    ['key.hotbar.8', 9],
    ['key.hotbar.9', 10],
    // Vanilla Multiplayer
    ['key.chat', 20],
    ['key.command', 53],
    ['key.playerlist', 15],
    // BTW CE 3.1.1
    ['key.btw.zoom', 46], // C
    ['key.fc.special', 33], // F
    // 3rd-party Mods (including intentional conflict on M / C to demonstrate conflict detection? Keep clean defaults!)
    ['key.minimap.toggle', 50], // M
    ['key.minimap.waypoint', 48], // B
    ['nei.key.recipe', 19], // R
    ['nei.key.usage', 22], // U
    ['key.optifine.zoom', 46], // Intentional conflict with key.btw.zoom on C so conflict warning is visible immediately!
    // Misc
    ['key.fog', 33], // Shares F with BTW special or set to 35 (H)? Let's set to 35 (H) so only C conflicts initially
    ['key.achievements', 38], // L
  ];

  // Ensure key.fog defaults to 33 in vanilla 1.6.4, while key.fc.special defaults to 34 (G) so only OptiFine Zoom & BTW Zoom conflict on C
  return defs.map(([desc, code], idx) => {
    const adjustedCode = desc === 'key.fc.special' ? 34 : code;
    return {
      id: `kb-${idx}-${desc}`,
      keyDescription: desc,
      keyCode: adjustedCode,
      defaultKeyCode: adjustedCode,
    };
  });
}

export function normalizeModId(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function formatTitleCase(input: string): string {
  const cleaned = input.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Misc';
  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function extractModPrefix(keyDescription: string): string | null {
  const trimmed = keyDescription.trim();
  if (!trimmed) return null;

  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 0) {
    const left = trimmed.slice(0, colonIdx);
    if (left.toLowerCase() !== 'key' && left.toLowerCase() !== 'minecraft') {
      return left;
    }
  }

  const dotParts = trimmed.split('.');
  if (dotParts.length >= 3) {
    const first = dotParts[0].toLowerCase();
    const second = dotParts[1].toLowerCase();
    if (first === 'key' || first === 'keys') {
      return dotParts[1];
    }
    if (second === 'key' || second === 'keys') {
      return dotParts[0];
    }
    return dotParts[0];
  }

  if (dotParts.length === 2) {
    const first = dotParts[0].toLowerCase();
    if (first === 'key' || first === 'keys') {
      const under = dotParts[1].indexOf('_');
      if (under > 1) {
        return dotParts[1].slice(0, under);
      }
      return null;
    }
    return dotParts[0];
  }

  const underIdx = trimmed.indexOf('_');
  if (underIdx > 1) {
    return trimmed.slice(0, underIdx);
  }

  return null;
}

export function categorizeKeyBinding(
  keyDescription: string,
  loadedMods: LoadedModInfo[] = DEFAULT_LOADED_MODS,
): CategoryInfo {
  const raw = keyDescription.trim();
  const lower = raw.toLowerCase();

  if (MOVEMENT_KEYS.has(raw)) {
    return { id: 'vanilla:movement', tier: TIER_MOVEMENT, langKey: 'key.categories.movement', fallbackName: 'Movement' };
  }
  if (GAMEPLAY_KEYS.has(raw)) {
    return { id: 'vanilla:gameplay', tier: TIER_GAMEPLAY, langKey: 'key.categories.gameplay', fallbackName: 'Gameplay' };
  }
  if (INVENTORY_KEYS.has(raw)) {
    return { id: 'vanilla:inventory', tier: TIER_INVENTORY, langKey: 'key.categories.inventory', fallbackName: 'Inventory' };
  }
  if (MULTIPLAYER_KEYS.has(raw)) {
    return { id: 'vanilla:multiplayer', tier: TIER_MULTIPLAYER, langKey: 'key.categories.multiplayer', fallbackName: 'Multiplayer' };
  }
  if (MISC_VANILLA_KEYS.has(raw)) {
    return { id: 'vanilla:misc', tier: TIER_MISC, langKey: 'key.categories.misc', fallbackName: 'Misc' };
  }

  if (
    BTW_EXACT_KEYS.has(lower) ||
    lower.startsWith('key.btw.') ||
    lower.startsWith('btw.') ||
    lower.startsWith('key.fc.') ||
    lower.startsWith('fc.')
  ) {
    return { id: 'mod:btw', tier: TIER_BTW, langKey: 'key.categories.btw', fallbackName: 'Better Than Wolves' };
  }

  const prefix = extractModPrefix(raw);
  if (prefix) {
    const norm = normalizeModId(prefix);
    if (BTW_PREFIXES.has(norm)) {
      return { id: 'mod:btw', tier: TIER_BTW, langKey: 'key.categories.btw', fallbackName: 'Better Than Wolves' };
    }

    const matchedMod = loadedMods.find(
      (m) => m.id.toLowerCase() === prefix.toLowerCase() || normalizeModId(m.id) === norm,
    );
    if (matchedMod) {
      return {
        id: `mod:${matchedMod.id}`,
        tier: TIER_MOD,
        langKey: `key.categories.${matchedMod.id}`,
        fallbackName: matchedMod.name || formatTitleCase(matchedMod.id),
      };
    }

    const cleanId = prefix.toLowerCase();
    return {
      id: `mod:${cleanId}`,
      tier: TIER_MOD,
      langKey: `key.categories.${cleanId}`,
      fallbackName: formatTitleCase(prefix),
    };
  }

  return { id: 'vanilla:misc', tier: TIER_MISC, langKey: 'key.categories.misc', fallbackName: 'Misc' };
}

export function translateKey(
  key: string,
  lang: Language,
  fallback?: string,
  extraLang?: Record<string, string>,
): string {
  if (extraLang && key in extraLang) {
    return extraLang[key];
  }
  const dict = LANG_DICTIONARY[lang];
  if (key in dict) {
    return dict[key];
  }
  return fallback ?? key;
}

export function resolveCategoryDisplayName(
  cat: CategoryInfo,
  lang: Language,
  extraLang?: Record<string, string>,
): string {
  return translateKey(cat.langKey, lang, cat.fallbackName, extraLang);
}

export function resolveActionDisplayName(
  binding: KeyBindingEntry,
  lang: Language,
  extraLang?: Record<string, string>,
): string {
  if (lang === 'vi' && binding.customLabelVi) return binding.customLabelVi;
  if (lang === 'en' && binding.customLabelEn) return binding.customLabelEn;
  return translateKey(binding.keyDescription, lang, binding.keyDescription, extraLang);
}

export function computeKeyCodeCounts(bindings: KeyBindingEntry[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const b of bindings) {
    if (b.keyCode !== 0) {
      counts.set(b.keyCode, (counts.get(b.keyCode) ?? 0) + 1);
    }
  }
  return counts;
}

export function isKeyConflicting(keyCode: number, counts: Map<number, number>): boolean {
  if (keyCode === 0) return false;
  return (counts.get(keyCode) ?? 0) >= 2;
}

export function buildVisibleRows(
  bindings: KeyBindingEntry[],
  query: string,
  filterMode: FilterMode,
  lang: Language,
  loadedMods: LoadedModInfo[] = DEFAULT_LOADED_MODS,
  extraLang?: Record<string, string>,
): ControlsRow[] {
  const counts = computeKeyCodeCounts(bindings);
  const lowerQuery = query.trim().toLowerCase();

  const groups = new Map<string, { category: CategoryInfo; displayName: string; items: ControlsRow[] }>();

  for (const binding of bindings) {
    const conflict = isKeyConflicting(binding.keyCode, counts);
    if (filterMode === 'conflicts' && !conflict) continue;
    if (filterMode === 'unbound' && binding.keyCode !== 0) continue;

    const category = categorizeKeyBinding(binding.keyDescription, loadedMods);
    const catName = resolveCategoryDisplayName(category, lang, extraLang);
    const actionLabel = resolveActionDisplayName(binding, lang, extraLang);
    const keyLabel = formatKeyCode(binding.keyCode, lang);

    if (lowerQuery) {
      const matches =
        actionLabel.toLowerCase().includes(lowerQuery) ||
        binding.keyDescription.toLowerCase().includes(lowerQuery) ||
        catName.toLowerCase().includes(lowerQuery) ||
        keyLabel.toLowerCase().includes(lowerQuery);
      if (!matches) continue;
    }

    let bucket = groups.get(category.id);
    if (!bucket) {
      bucket = { category, displayName: catName, items: [] };
      groups.set(category.id, bucket);
    }
    bucket.items.push({
      type: 'keybind',
      binding,
      category,
      actionLabel,
      keyLabel,
      isConflict: conflict,
      isDefault: binding.keyCode === binding.defaultKeyCode,
    });
  }

  const sortedGroups = Array.from(groups.values()).sort((a, b) => {
    if (a.category.tier !== b.category.tier) {
      return a.category.tier - b.category.tier;
    }
    return a.displayName.localeCompare(b.displayName, lang);
  });

  const rows: ControlsRow[] = [];
  for (const group of sortedGroups) {
    if (group.category.tier === TIER_MOD) {
      group.items.sort((a, b) => {
        if (a.type !== 'keybind' || b.type !== 'keybind') return 0;
        return a.actionLabel.localeCompare(b.actionLabel, lang);
      });
    }
    rows.push({
      type: 'category',
      category: group.category,
      displayName: group.displayName,
      count: group.items.length,
    });
    rows.push(...group.items);
  }

  return rows;
}

export function resolveHotbarSlot(bindings: KeyBindingEntry[], keyCode: number): number {
  if (keyCode === 0) return -1;
  for (let i = 0; i < 9; i++) {
    const desc = `key.hotbar.${i + 1}`;
    const entry = bindings.find((b) => b.keyDescription === desc);
    if (entry && entry.keyCode !== 0 && entry.keyCode === keyCode) {
      return i;
    }
  }
  return -1;
}

export function evaluateBtwSprintTick(state: BtwPlayerState): BtwSprintEvaluation {
  const blockedReasons: string[] = [];

  if (!state.movingForward) blockedReasons.push('not_moving_forward');
  if (state.isSneaking) blockedReasons.push('sneaking');
  if (state.isUsingItem) blockedReasons.push('using_item');
  if (state.isCollidedHorizontally) blockedReasons.push('collided_wall');
  if (state.isRiding) blockedReasons.push('riding');
  if (state.inGloomOrBlind) blockedReasons.push('gloom_or_blindness');
  if (!state.allowFlying && state.foodLevel <= 6) blockedReasons.push('low_food_starving');
  if (!state.allowFlying && state.hasFatPenalty) blockedReasons.push('btw_fat_penalty');
  if (!state.allowFlying && state.hasLegInjury) blockedReasons.push('btw_leg_injury');

  const keyDown = state.sprintKeyCode !== 0 && state.sprintKeyDown;
  let nextToggle = state.toggleSprintActive;

  let wantsSprintFromKey = false;
  if (state.sprintMode === 'TOGGLE') {
    if (keyDown && !state.wasSprintKeyDown) {
      nextToggle = !nextToggle;
    }
    if (
      !state.movingForward ||
      state.isSneaking ||
      state.isCollidedHorizontally ||
      state.isUsingItem ||
      state.isRiding
    ) {
      nextToggle = false;
    }
    wantsSprintFromKey = nextToggle;
  } else {
    nextToggle = false;
    wantsSprintFromKey = keyDown;
  }

  const canSprint = blockedReasons.length === 0;
  if (!canSprint) {
    return {
      sprinting: false,
      toggleSprintActive: state.sprintMode === 'TOGGLE' ? false : nextToggle,
      activatedBy: 'none',
      blockedReasons,
    };
  }

  if (wantsSprintFromKey) {
    return {
      sprinting: true,
      toggleSprintActive: nextToggle,
      activatedBy: 'sprint_key',
      blockedReasons: [],
    };
  }

  if (state.doubleTapW) {
    return {
      sprinting: true,
      toggleSprintActive: nextToggle,
      activatedBy: 'double_tap_w',
      blockedReasons: [],
    };
  }

  return {
    sprinting: false,
    toggleSprintActive: nextToggle,
    activatedBy: 'none',
    blockedReasons: [],
  };
}

export function serializeOptionsTxt(bindings: KeyBindingEntry[]): string {
  const header = [
    '# .minecraft/options.txt (KeyBinding section)',
    'invertYMouse:false',
    'mouseSensitivity:0.5',
  ];
  const lines = bindings.map((b) => `key_${b.keyDescription}:${b.keyCode}`);
  return [...header, ...lines].join('\n');
}

export function serializeModConfig(sprintMode: SprintMode): string {
  return [
    '# .minecraft/config/moderncontrols.properties',
    '# Modern Controls UI Configuration (Minecraft 1.6.4 / BTW CE 3.1.1)',
    `sprintMode=${sprintMode}`,
  ].join('\n');
}
