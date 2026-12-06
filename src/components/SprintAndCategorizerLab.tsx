import React, { useMemo, useState } from 'react';
import { ShieldCheck, ShieldAlert, Plus, Keyboard } from 'lucide-react';
import {
  categorizeKeyBinding,
  evaluateBtwSprintTick,
  extractModPrefix,
  resolveCategoryDisplayName,
  resolveHotbarSlot,
  type BtwPlayerState,
  type KeyBindingEntry,
  type LoadedModInfo,
  type SprintMode,
} from '../logic/controlsEngine';
import { formatKeyCode, type Language } from '../logic/lwjglKeys';

interface Props {
  bindings: KeyBindingEntry[];
  loadedMods: LoadedModInfo[];
  extraLang: Record<string, string>;
  sprintMode: SprintMode;
  lang: Language;
  onSprintModeToggle: () => void;
  onAddCustomBinding: (
    keyDescription: string,
    keyCode: number,
    modId?: string,
    modDisplayName?: string,
    langCategoryOverride?: string,
  ) => void;
}

const REASON_LABELS: Record<string, string> = {
  not_moving_forward: 'Chưa giữ phím đi tới (moveForward < 0.8F)',
  sneaking: 'Đang đi rón rén (isSneaking)',
  using_item: 'Đang dùng vật phẩm (ăn / kéo cung)',
  collided_wall: 'Đang đâm vào tường (isCollidedHorizontally)',
  riding: 'Đang cưỡi thực thể (isRiding)',
  gloom_or_blindness: 'Đang bị mù hoặc Gloom (BTW CE 3.1.1)',
  low_food_starving: 'Độ no ≤ 6 / Đói (BTW FoodStats)',
  btw_fat_penalty: 'Hạn chế béo phì Fat Penalty (BTW CE 3.1.1)',
  btw_leg_injury: 'Chấn thương chân / HP thấp (BTW CE 3.1.1)',
};

const TIER_NAMES: Record<number, string> = {
  0: 'Tầng 1 · Vanilla (Di chuyển)',
  1: 'Tầng 1 · Vanilla (Chiến đấu)',
  2: 'Tầng 1 · Vanilla (Túi đồ & Hotbar)',
  3: 'Tầng 1 · Vanilla (Nhiều người chơi)',
  4: 'Tầng 2 · Better Than Wolves',
  5: 'Tầng 3 · Mod bên thứ ba',
  6: 'Tầng 4 · Khác (Dự phòng)',
};

export const SprintAndCategorizerLab: React.FC<Props> = ({
  bindings,
  loadedMods,
  extraLang,
  sprintMode,
  lang,
  onSprintModeToggle,
  onAddCustomBinding,
}) => {
  const sprintEntry = bindings.find((b) => b.keyDescription === 'key.sprint');
  const sprintKeyCode = sprintEntry?.keyCode ?? 29;

  // BTW CE 3.1.1 Survival Simulation State
  const [movingForward, setMovingForward] = useState(true);
  const [doubleTapW, setDoubleTapW] = useState(false);
  const [sprintKeyDown, setSprintKeyDown] = useState(false);
  const [toggleLatch, setToggleLatch] = useState(false);
  const [foodLevel, setFoodLevel] = useState(18);
  const [hasFatPenalty, setHasFatPenalty] = useState(false);
  const [hasLegInjury, setHasLegInjury] = useState(false);
  const [inGloomOrBlind, setInGloomOrBlind] = useState(false);
  const [isSneaking, setIsSneaking] = useState(false);
  const [isUsingItem, setIsUsingItem] = useState(false);
  const [isCollidedHorizontally, setIsCollidedHorizontally] = useState(false);

  // Hotbar test state
  const [selectedHotbarSlot, setSelectedHotbarSlot] = useState(0);
  const [containerOpen, setContainerOpen] = useState(false);
  const [hotbarLog, setHotbarLog] = useState<string>('Nhấn thử một ô hoặc mã phím bên dưới để kiểm tra.');

  // Custom key categorizer form
  const [customKeyDesc, setCustomKeyDesc] = useState('key.waystones.teleport');
  const [customModId, setCustomModId] = useState('waystones');
  const [customModName, setCustomModName] = useState('Waystones Legacy');
  const [customLangCat, setCustomLangCat] = useState('');
  const [customKeyCode, setCustomKeyCode] = useState(47); // V
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  const playerState: BtwPlayerState = {
    movingForward,
    doubleTapW,
    sprintKeyDown,
    wasSprintKeyDown: false,
    toggleSprintActive: toggleLatch,
    sprintMode,
    sprintKeyCode,
    allowFlying: false,
    foodLevel,
    hasFatPenalty,
    hasLegInjury,
    inGloomOrBlind,
    isSneaking,
    isUsingItem,
    isCollidedHorizontally,
    isRiding: false,
  };

  const sprintEval = useMemo(() => evaluateBtwSprintTick(playerState), [playerState]);

  const handleSprintTrigger = () => {
    if (sprintMode === 'TOGGLE') {
      const next = evaluateBtwSprintTick({
        ...playerState,
        sprintKeyDown: true,
        wasSprintKeyDown: false,
      });
      setToggleLatch(next.toggleSprintActive);
    } else {
      setSprintKeyDown((v) => !v);
    }
  };

  const hotbarKeys = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const desc = `key.hotbar.${i + 1}`;
        const found = bindings.find((b) => b.keyDescription === desc);
        return {
          index: i,
          keyCode: found?.keyCode ?? 0,
          label: formatKeyCode(found?.keyCode ?? 0, lang),
        };
      }),
    [bindings, lang],
  );

  const simulateHotbarInput = (keyCode: number) => {
    const resolved = resolveHotbarSlot(bindings, keyCode);
    if (resolved < 0) {
      setHotbarLog(
        keyCode === 0
          ? 'keyCode = 0 (Không gán): Bỏ qua an toàn, không kích hoạt nhầm.'
          : `keyCode = ${keyCode} (${formatKeyCode(keyCode, lang)}): Không khớp ô hotbar nào.`,
      );
      return;
    }
    setSelectedHotbarSlot(resolved);
    setHotbarLog(
      containerOpen
        ? `GuiContainer.checkHotbarKeys(${keyCode}) -> Tráo nhanh vật phẩm vào Ô ${resolved + 1}`
        : `Minecraft.runTick() -> Chuyển vật phẩm đang cầm sang Ô ${resolved + 1} (${formatKeyCode(keyCode, lang)})`,
    );
  };

  // Live preview of SmartCategorizer for current form inputs
  const previewMods = useMemo(() => {
    if (!customModId.trim()) return loadedMods;
    const exists = loadedMods.some((m) => m.id.toLowerCase() === customModId.trim().toLowerCase());
    return exists
      ? loadedMods
      : [...loadedMods, { id: customModId.trim().toLowerCase(), name: customModName.trim() || customModId.trim() }];
  }, [loadedMods, customModId, customModName]);

  const previewExtraLang = useMemo(() => {
    if (!customLangCat.trim() || !customModId.trim()) return extraLang;
    return { ...extraLang, [`key.categories.${customModId.trim().toLowerCase()}`]: customLangCat.trim() };
  }, [extraLang, customLangCat, customModId]);

  const previewCategory = useMemo(
    () => categorizeKeyBinding(customKeyDesc || 'key.misc.sample', previewMods),
    [customKeyDesc, previewMods],
  );
  const previewPrefix = useMemo(() => extractModPrefix(customKeyDesc || ''), [customKeyDesc]);
  const previewDisplayName = useMemo(
    () => resolveCategoryDisplayName(previewCategory, lang, previewExtraLang),
    [previewCategory, lang, previewExtraLang],
  );

  const handleSubmitCustomKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customKeyDesc.trim();
    if (!cleaned) return;
    onAddCustomBinding(
      cleaned,
      customKeyCode,
      customModId.trim() || undefined,
      customModName.trim() || undefined,
      customLangCat.trim() || undefined,
    );
    setAddedNotice(`Đã thêm "${cleaned}" vào nhóm "${previewDisplayName}" trong màn hình Controls.`);
    window.setTimeout(() => setAddedNotice(null), 3200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Column: BTW CE 3.1.1 Sprint & Hotbar Safety Tester */}
      <section className="lg:col-span-6 bg-[#111827] border border-slate-800 rounded-lg p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-slate-100">
              Kiểm thử an toàn Sprint — BTW CE 3.1.1
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Tiêm trước cổng dừng chạy trong EntityPlayerSP.onLivingUpdate(), không bao giờ ép chạy vượt điều kiện sinh tồn.
            </p>
          </div>
          <button
            type="button"
            onClick={onSprintModeToggle}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Chế độ: {sprintMode === 'TOGGLE' ? 'Bật-Tắt (Toggle)' : 'Giữ (Hold)'}
          </button>
        </div>

        {/* Verdict Banner */}
        <div
          data-testid="sprint-verdict"
          className={`rounded-lg border p-4 flex items-start justify-between gap-4 ${
            sprintEval.sprinting
              ? 'bg-emerald-950/30 border-emerald-500/40'
              : 'bg-[#0B1120] border-slate-800'
          }`}
        >
          <div className="flex items-start gap-3">
            {sprintEval.sprinting ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <div className="text-sm font-semibold text-slate-100">
                {sprintEval.sprinting ? 'Đang chạy nhanh (setSprinting = true)' : 'Không chạy (An toàn BTW CE 3.1.1)'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {sprintEval.sprinting
                  ? sprintEval.activatedBy === 'double_tap_w'
                    ? 'Kích hoạt bởi nhấn đúp W (Vanilla nguyên bản)'
                    : `Kích hoạt bởi phím Chạy (${formatKeyCode(sprintKeyCode, lang)})`
                  : sprintEval.blockedReasons.length > 0
                    ? `Bị chặn bởi ${sprintEval.blockedReasons.length} điều kiện gốc/BTW:`
                    : sprintKeyCode === 0
                      ? 'Phím Chạy (key.sprint) đang gỡ (keyCode = 0) — chỉ có thể chạy bằng nhấn đúp W.'
                      : `Đang chờ nhấn phím Chạy (${formatKeyCode(sprintKeyCode, lang)}) hoặc nhấn đúp W.`}
              </div>
              {sprintEval.blockedReasons.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-amber-300">
                  {sprintEval.blockedReasons.map((reason) => (
                    <li key={reason}>• {REASON_LABELS[reason] ?? reason}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSprintTrigger}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
              (sprintMode === 'HOLD' ? sprintKeyDown : toggleLatch)
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
            }`}
          >
            {sprintMode === 'TOGGLE'
              ? toggleLatch
                ? `Tắt Toggle (${formatKeyCode(sprintKeyCode, lang)})`
                : `Bật Toggle (${formatKeyCode(sprintKeyCode, lang)})`
              : sprintKeyDown
                ? `Đang giữ ${formatKeyCode(sprintKeyCode, lang)}`
                : `Giữ phím ${formatKeyCode(sprintKeyCode, lang)}`}
          </button>
        </div>

        {/* BTW & Movement Condition Controls */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="food-slider" className="text-slate-300 font-medium">
                Độ no (Food Level — yêu cầu &gt; 6)
              </label>
              <span className="font-mono tabular-nums text-slate-200">{foodLevel} / 20</span>
            </div>
            <input
              id="food-slider"
              type="range"
              min={0}
              max={20}
              value={foodLevel}
              onChange={(e) => setFoodLevel(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              { id: 'cond-forward', label: 'Đang bấm đi tới (W)', checked: movingForward, set: setMovingForward },
              { id: 'cond-dblw', label: 'Nhấn đúp W (Vanilla)', checked: doubleTapW, set: setDoubleTapW },
              { id: 'cond-injury', label: 'Chấn thương chân (BTW)', checked: hasLegInjury, set: setHasLegInjury },
              { id: 'cond-fat', label: 'Béo phì / Fat Penalty (BTW)', checked: hasFatPenalty, set: setHasFatPenalty },
              { id: 'cond-gloom', label: 'Gloom / Bị mù (BTW)', checked: inGloomOrBlind, set: setInGloomOrBlind },
              { id: 'cond-sneak', label: 'Đang đi rón rén (Sneak)', checked: isSneaking, set: setIsSneaking },
              { id: 'cond-item', label: 'Đang dùng vật phẩm', checked: isUsingItem, set: setIsUsingItem },
              { id: 'cond-wall', label: 'Đang đâm vào tường', checked: isCollidedHorizontally, set: setIsCollidedHorizontally },
            ].map((item) => (
              <label
                key={item.id}
                htmlFor={item.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-md bg-[#0B1120] border border-slate-800 hover:border-slate-700 cursor-pointer select-none"
              >
                <input
                  id={item.id}
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="accent-emerald-500 w-3.5 h-3.5"
                />
                <span className="text-slate-200">{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Hotbar 1-9 Live Tester */}
        <div className="pt-4 border-t border-slate-800 space-y-3 mt-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">Kiểm thử 9 ô Hotbar (1–9 &amp; Chuột 1–5)</h3>
            <button
              type="button"
              onClick={() => setContainerOpen((v) => !v)}
              className="px-2.5 py-1 text-xs font-medium rounded border border-slate-700 bg-[#0B1120] text-slate-300 hover:text-white whitespace-nowrap"
            >
              Ngữ cảnh: {containerOpen ? 'Đang mở túi đồ (GuiContainer)' : 'Đang chơi (runTick)'}
            </button>
          </div>

          <div className="grid grid-cols-9 gap-1.5">
            {hotbarKeys.map((slot) => {
              const active = selectedHotbarSlot === slot.index;
              return (
                <button
                  key={slot.index}
                  type="button"
                  onClick={() => simulateHotbarInput(slot.keyCode)}
                  aria-label={`Kiểm thử ô hotbar ${slot.index + 1} (${slot.label})`}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded border text-center transition-colors ${
                    active
                      ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200'
                      : 'bg-[#0B1120] border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <span className="text-[11px] font-mono font-semibold tabular-nums">{slot.index + 1}</span>
                  <span className="text-[10px] font-mono text-slate-400 truncate max-w-full mt-0.5">
                    {slot.keyCode === 0 ? '—' : slot.label}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs font-mono text-slate-400 bg-[#070B14] border border-slate-800 rounded px-3 py-2">
            {hotbarLog}
          </p>
        </div>
      </section>

      {/* Right Column: Smart Categorizer 4-Tier Tester */}
      <section className="lg:col-span-6 bg-[#111827] border border-slate-800 rounded-lg p-6 flex flex-col gap-5">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Bộ kiểm thử Smart Categorizer (Tự động chia nhóm theo Mod)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Thử thêm khóa KeyBinding mới để xem thứ tự ưu tiên phân tầng và đưa trực tiếp vào danh sách GuiModernControls.
          </p>
        </div>

        {/* Preset Quick Tests */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'key.waystones.teleport', desc: 'key.waystones.teleport', modId: 'waystones', modName: 'Waystones Legacy', cat: '' },
            { label: 'journeymap:fullscreen', desc: 'journeymap:fullscreen', modId: 'journeymap', modName: 'JourneyMap', cat: 'Bản đồ Hành Trình' },
            { label: 'key.btw.climb', desc: 'key.btw.climb', modId: 'btw', modName: 'Better Than Wolves', cat: '' },
            { label: 'key.random_action', desc: 'key.random_action', modId: '', modName: '', cat: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setCustomKeyDesc(preset.desc);
                setCustomModId(preset.modId);
                setCustomModName(preset.modName);
                setCustomLangCat(preset.cat);
              }}
              className="px-2.5 py-1.5 text-xs font-mono bg-[#0B1120] hover:bg-slate-800 border border-slate-800 hover:border-slate-600 text-slate-300 rounded-md transition-colors whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmitCustomKey} className="space-y-3.5">
          <div>
            <label htmlFor="custom-key-desc" className="block text-xs font-medium text-slate-300 mb-1">
              keyDescription (chuỗi đăng ký KeyBinding)
            </label>
            <input
              id="custom-key-desc"
              type="text"
              required
              value={customKeyDesc}
              onChange={(e) => setCustomKeyDesc(e.target.value)}
              placeholder="Ví dụ: key.minimap.toggle hoặc nei.key.recipe"
              className="w-full h-9 px-3 rounded-md bg-[#0B1120] border border-slate-700 text-xs font-mono text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="custom-mod-id" className="block text-xs font-medium text-slate-300 mb-1">
                Mod ID trong FabricLoader (tùy chọn)
              </label>
              <input
                id="custom-mod-id"
                type="text"
                value={customModId}
                onChange={(e) => setCustomModId(e.target.value)}
                placeholder="waystones"
                className="w-full h-9 px-3 rounded-md bg-[#0B1120] border border-slate-700 text-xs font-mono text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="custom-mod-name" className="block text-xs font-medium text-slate-300 mb-1">
                Tên hiển thị Mod (fabric.mod.json)
              </label>
              <input
                id="custom-mod-name"
                type="text"
                value={customModName}
                onChange={(e) => setCustomModName(e.target.value)}
                placeholder="Waystones Legacy"
                className="w-full h-9 px-3 rounded-md bg-[#0B1120] border border-slate-700 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="custom-lang-cat" className="block text-xs font-medium text-slate-300 mb-1">
                Ghi đè .lang (key.categories.&lt;modid&gt;)
              </label>
              <input
                id="custom-lang-cat"
                type="text"
                value={customLangCat}
                onChange={(e) => setCustomLangCat(e.target.value)}
                placeholder="Bỏ trống để dùng tên FabricLoader"
                className="w-full h-9 px-3 rounded-md bg-[#0B1120] border border-slate-700 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="custom-key-code" className="block text-xs font-medium text-slate-300 mb-1">
                Phím mặc định (LWJGL keyCode)
              </label>
              <select
                id="custom-key-code"
                value={customKeyCode}
                onChange={(e) => setCustomKeyCode(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-md bg-[#0B1120] border border-slate-700 text-xs font-mono text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value={47}>47 — V</option>
                <option value={36}>36 — J</option>
                <option value={37}>37 — K</option>
                <option value={49}>49 — N</option>
                <option value={-97}>-97 — Chuột 4 (Mouse 4)</option>
                <option value={0}>0 — Không gán (None)</option>
              </select>
            </div>
          </div>

          {/* Live Classification Breakdown */}
          <div className="bg-[#070B14] border border-slate-800 rounded-md p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Kết quả phân tầng</span>
              <span className="font-medium text-emerald-400">{TIER_NAMES[previewCategory.tier]}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Tiền tố tách được</span>
              <span className="font-mono text-slate-200">{previewPrefix ?? '(không có -> Khác)'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Khóa dịch động (.lang)</span>
              <span className="font-mono text-slate-200">{previewCategory.langKey}</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-400">Tên nhóm hiển thị</span>
              <span className="font-semibold text-white">{previewDisplayName}</span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-10 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Thêm vào danh sách GuiModernControls
          </button>

          {addedNotice && (
            <p role="status" className="text-xs text-emerald-400 font-medium">
              {addedNotice}
            </p>
          )}
        </form>

        {/* Registered FabricLoader Mods Table */}
        <div className="pt-4 border-t border-slate-800 mt-auto">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2">
            <Keyboard className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            Mod giả lập đang nạp trong FabricLoader ({loadedMods.length})
          </div>
          <div className="text-xs text-slate-400 leading-relaxed">
            {loadedMods.map((m, idx) => (
              <span key={m.id}>
                <span className="text-slate-200 font-medium">{m.name}</span>{' '}
                <span className="font-mono text-slate-500">({m.id})</span>
                {idx < loadedMods.length - 1 ? <span className="mx-1.5 text-slate-600">·</span> : null}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
