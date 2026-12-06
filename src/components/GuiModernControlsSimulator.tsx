import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Check, RotateCcw, Search, AlertTriangle } from 'lucide-react';
import {
  buildVisibleRows,
  computeKeyCodeCounts,
  isKeyConflicting,
  serializeModConfig,
  serializeOptionsTxt,
  translateKey,
  type FilterMode,
  type KeyBindingEntry,
  type LoadedModInfo,
  type SprintMode,
} from '../logic/controlsEngine';
import {
  browserCodeToLwjgl,
  formatKeyCode,
  isUnbindKey,
  mouseButtonToMcKeyCode,
  type Language,
} from '../logic/lwjglKeys';

interface Props {
  bindings: KeyBindingEntry[];
  loadedMods: LoadedModInfo[];
  extraLang: Record<string, string>;
  sprintMode: SprintMode;
  lang: Language;
  onLangChange: (lang: Language) => void;
  onSprintModeToggle: () => void;
  onUpdateKeyCode: (id: string, keyCode: number) => void;
  onResetKey: (id: string) => void;
  onResetAll: () => void;
}

const FILTER_CYCLE: FilterMode[] = ['all', 'conflicts', 'unbound'];

export const GuiModernControlsSimulator: React.FC<Props> = ({
  bindings,
  loadedMods,
  extraLang,
  sprintMode,
  lang,
  onLangChange,
  onSprintModeToggle,
  onUpdateKeyCode,
  onResetKey,
  onResetAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [activeBindId, setActiveBindId] = useState<string | null>(null);
  const [narrowPreview, setNarrowPreview] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedOptions, setCopiedOptions] = useState(false);

  const counts = useMemo(() => computeKeyCodeCounts(bindings), [bindings]);

  const rows = useMemo(
    () => buildVisibleRows(bindings, searchQuery, filterMode, lang, loadedMods, extraLang),
    [bindings, searchQuery, filterMode, lang, loadedMods, extraLang],
  );

  const stats = useMemo(() => {
    let modified = 0;
    let conflicts = 0;
    let unbound = 0;
    for (const b of bindings) {
      if (b.keyCode !== b.defaultKeyCode) modified++;
      if (isKeyConflicting(b.keyCode, counts)) conflicts++;
      if (b.keyCode === 0) unbound++;
    }
    return { total: bindings.length, modified, conflicts, unbound };
  }, [bindings, counts]);

  const hasAnyModified = stats.modified > 0;

  useEffect(() => {
    if (!activeBindId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const lwjgl = browserCodeToLwjgl(e.code);
      if (lwjgl === null) return;
      if (isUnbindKey(lwjgl)) {
        onUpdateKeyCode(activeBindId, 0);
      } else {
        onUpdateKeyCode(activeBindId, lwjgl);
      }
      setActiveBindId(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [activeBindId, onUpdateKeyCode]);

  const cycleFilter = () => {
    setActiveBindId(null);
    const idx = FILTER_CYCLE.indexOf(filterMode);
    setFilterMode(FILTER_CYCLE[(idx + 1) % FILTER_CYCLE.length]);
  };

  const handleBindMouse = (mouseButtonIndex: number) => {
    if (!activeBindId) return;
    onUpdateKeyCode(activeBindId, mouseButtonToMcKeyCode(mouseButtonIndex));
    setActiveBindId(null);
  };

  const handleDone = () => {
    setActiveBindId(null);
    setSavedNotice(
      lang === 'vi'
        ? 'Đã lưu options.txt & config/moderncontrols.properties.'
        : 'Saved options.txt & config/moderncontrols.properties.',
    );
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const optionsPreview = useMemo(() => serializeOptionsTxt(bindings), [bindings]);
  const configPreview = useMemo(() => serializeModConfig(sprintMode), [sprintMode]);

  const handleCopyOptions = async () => {
    try {
      await navigator.clipboard.writeText(`${optionsPreview}\n\n${configPreview}`);
      setCopiedOptions(true);
      window.setTimeout(() => setCopiedOptions(false), 1800);
    } catch {
      setCopiedOptions(false);
    }
  };

  const filterLabel =
    filterMode === 'conflicts'
      ? translateKey('moderncontrols.filter.conflicts', lang)
      : filterMode === 'unbound'
        ? translateKey('moderncontrols.filter.unbound', lang)
        : translateKey('moderncontrols.filter.all', lang);

  const sprintLabel =
    sprintMode === 'TOGGLE'
      ? translateKey('moderncontrols.sprint.toggle', lang)
      : translateKey('moderncontrols.sprint.hold', lang);

  const activeEntry = activeBindId ? bindings.find((b) => b.id === activeBindId) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Focal Anchor: Authentic GuiModernControls Interactive Frame */}
      <section className="lg:col-span-8 flex flex-col gap-4">
        {/* Toolbar directly above simulator */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-slate-800 rounded-lg px-4 py-3">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <span className="font-semibold text-slate-100">GuiModernControls</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">GL4ES OpenGL 1.5/2.1 Safe</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-0.5 bg-[#0B1120] border border-slate-800 rounded-md" role="group" aria-label="Ngôn ngữ mô phỏng">
              <button
                type="button"
                onClick={() => onLangChange('vi')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  lang === 'vi' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Tiếng Việt (vi_VN)
              </button>
              <button
                type="button"
                onClick={() => onLangChange('en')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  lang === 'en' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                English (en_US)
              </button>
            </div>

            <button
              type="button"
              onClick={() => setNarrowPreview((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-[#0B1120] text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              {narrowPreview ? 'Khung rộng (854px)' : 'Khung hẹp (480px)'}
            </button>
          </div>
        </div>

        {/* Active Capture Helper Strip (Keyboard + Mouse 1-5 + Unbind) */}
        {activeEntry && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 bg-[#1E1B14] border border-amber-500/40 rounded-lg px-4 py-2.5 text-xs text-amber-200"
          >
            <span>
              {lang === 'vi'
                ? `Đang chờ gán phím cho "${translateKey(activeEntry.keyDescription, lang)}": nhấn bàn phím, chọn nút chuột bên phải, hoặc bấm ESC / DELETE / BACKSPACE để gỡ phím.`
                : `Listening for "${translateKey(activeEntry.keyDescription, lang)}": press any key, pick a mouse button, or press ESC / DELETE / BACKSPACE to unbind.`}
            </span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((btn) => (
                <button
                  key={btn}
                  type="button"
                  onClick={() => handleBindMouse(btn)}
                  className="px-2.5 py-1 bg-amber-950/70 hover:bg-amber-900 border border-amber-500/40 text-amber-100 rounded text-xs font-mono whitespace-nowrap shrink-0"
                >
                  {lang === 'vi' ? `Chuột ${btn + 1}` : `Mouse ${btn + 1}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onUpdateKeyCode(activeEntry.id, 0);
                  setActiveBindId(null);
                }}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-600 text-slate-200 rounded text-xs whitespace-nowrap shrink-0"
              >
                {lang === 'vi' ? 'Gỡ (ESC)' : 'Unbind (ESC)'}
              </button>
            </div>
          </div>
        )}

        {/* Minecraft 1.6.4 GuiModernControls Canvas */}
        <div className="flex justify-center bg-[#060911] border border-slate-800 rounded-lg p-3 sm:p-5 overflow-x-auto">
          <div
            data-testid="mc-controls-frame"
            className={`mc-dirt-bg border-2 border-[#120e0b] shadow-2xl flex flex-col transition-all duration-200 ${
              narrowPreview ? 'w-[480px]' : 'w-full max-w-[854px]'
            }`}
          >
            {/* Header Zone */}
            <div className="px-4 pt-3 pb-3 border-b-2 border-[#0e0b09]">
              <h2 className="text-center text-base font-bold tracking-wide text-white drop-shadow-[1px_1px_0_#1a1a1a] mb-3">
                {translateKey('controls.title', lang)}
              </h2>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 max-w-[680px] mx-auto">
                <div className="relative flex-1 min-w-[160px]">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label={lang === 'vi' ? 'Tìm kiếm phím' : 'Search controls'}
                    placeholder={translateKey('moderncontrols.search.placeholder', lang)}
                    className="mc-input w-full h-9 pl-8 pr-3 text-xs font-mono placeholder:text-slate-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={cycleFilter}
                  aria-label={lang === 'vi' ? 'Chuyển chế độ lọc phím' : 'Cycle key filter mode'}
                  className="mc-btn h-9 px-3 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {lang === 'vi' ? `Lọc: ${filterLabel}` : `Filter: ${filterLabel}`}
                </button>

                <button
                  type="button"
                  onClick={onSprintModeToggle}
                  aria-label={lang === 'vi' ? 'Đổi chế độ chạy nhanh' : 'Toggle sprint mode'}
                  className="mc-btn h-9 px-3 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {sprintLabel}
                </button>
              </div>
            </div>

            {/* Scrollable GuiControlsListSlot Area */}
            <div
              data-testid="mc-controls-slot-list"
              className="mc-slot-bg h-[460px] overflow-y-auto px-3 sm:px-6 py-2 divide-y divide-white/[0.04]"
            >
              {rows.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6">
                  <p className="text-sm text-slate-300">
                    {lang === 'vi'
                      ? 'Không tìm thấy phím phù hợp với từ khóa hoặc bộ lọc hiện tại.'
                      : 'No keybindings match your current search query or filter.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilterMode('all');
                    }}
                    className="mc-btn px-4 py-1.5 text-xs font-medium"
                  >
                    {lang === 'vi' ? 'Hiển thị tất cả phím' : 'Show all keys'}
                  </button>
                </div>
              ) : (
                <div className="max-w-[680px] mx-auto">
                  {rows.map((row) => {
                    if (row.type === 'category') {
                      return (
                        <div
                          key={`cat-${row.category.id}`}
                          className="pt-4 pb-2 text-center select-none"
                        >
                          <span className="text-sm font-bold text-white tracking-wide drop-shadow-[1px_1px_0_#1a1a1a]">
                            {row.displayName}
                          </span>
                        </div>
                      );
                    }

                    const { binding, actionLabel, keyLabel, isConflict, isDefault } = row;
                    const isWaiting = activeBindId === binding.id;

                    return (
                      <div
                        key={binding.id}
                        className="flex items-center justify-between gap-2 py-1.5 hover:bg-white/[0.04] px-1.5 transition-colors"
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div
                            title={`${actionLabel} (${binding.keyDescription})`}
                            className="text-[13px] text-slate-100 truncate drop-shadow-[1px_1px_0_#181818]"
                          >
                            {actionLabel}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setActiveBindId(isWaiting ? null : binding.id)}
                            onContextMenu={(e) => {
                              if (isWaiting) {
                                e.preventDefault();
                                handleBindMouse(1);
                              }
                            }}
                            aria-label={`${actionLabel} — ${isWaiting ? 'Listening' : keyLabel}`}
                            className={`mc-btn h-8 ${
                              narrowPreview ? 'w-[104px]' : 'w-[136px]'
                            } px-2 text-xs font-mono truncate whitespace-nowrap flex items-center justify-center gap-1`}
                            style={
                              isWaiting
                                ? { color: '#FFFF55' }
                                : isConflict
                                  ? { color: '#FF5555' }
                                  : undefined
                            }
                          >
                            {isWaiting ? (
                              '> ... <'
                            ) : (
                              <>
                                {isConflict && (
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span className="truncate">{keyLabel}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isDefault}
                            onClick={() => {
                              setActiveBindId(null);
                              onResetKey(binding.id);
                            }}
                            aria-label={`${translateKey('moderncontrols.reset', lang)} ${actionLabel}`}
                            className="mc-btn h-8 w-[74px] px-2 text-xs font-medium whitespace-nowrap shrink-0"
                          >
                            {translateKey('moderncontrols.reset', lang)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Zone */}
            <div className="px-4 py-3 border-t-2 border-[#0e0b09] flex flex-col gap-2">
              <div className="flex items-center justify-center gap-3 max-w-[680px] w-full mx-auto">
                <button
                  type="button"
                  disabled={!hasAnyModified}
                  onClick={() => {
                    setActiveBindId(null);
                    onResetAll();
                  }}
                  className="mc-btn h-9 flex-1 max-w-[220px] px-4 text-xs font-medium whitespace-nowrap"
                >
                  {translateKey('moderncontrols.resetAll', lang)}
                </button>
                <button
                  type="button"
                  onClick={handleDone}
                  className="mc-btn h-9 flex-1 max-w-[220px] px-4 text-xs font-medium whitespace-nowrap"
                >
                  {translateKey('gui.done', lang)}
                </button>
              </div>
              {savedNotice && (
                <p role="status" className="text-center text-xs text-emerald-300 font-medium">
                  {savedNotice}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Right Side Inspector: Live Persistence & Key Stats */}
      <aside className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-[#111827] border border-slate-800 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-100 mb-4">Tổng quan cấu hình phím</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="border-b border-slate-800 pb-3">
              <div className="text-xs text-slate-400">Tổng số phím</div>
              <div className="text-2xl font-semibold text-slate-100 font-mono tabular-nums mt-1">
                {stats.total}
              </div>
            </div>
            <div className="border-b border-slate-800 pb-3">
              <div className="text-xs text-slate-400">Đã thay đổi</div>
              <div className="text-2xl font-semibold text-emerald-400 font-mono tabular-nums mt-1">
                {stats.modified}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Trùng phím (≠ 0)</div>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                  stats.conflicts > 0 ? 'text-[#FF5555]' : 'text-slate-100'
                }`}
              >
                {stats.conflicts}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Chưa gán (= 0)</div>
              <div className="text-2xl font-semibold text-amber-400 font-mono tabular-nums mt-1">
                {stats.unbound}
              </div>
            </div>
          </div>

          {hasAnyModified && (
            <button
              type="button"
              onClick={onResetAll}
              className="mt-4 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 rounded-md transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Khôi phục toàn bộ về mặc định
            </button>
          )}
        </div>

        {/* Live options.txt + moderncontrols.properties */}
        <div className="bg-[#111827] border border-slate-800 rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Lưu trữ trực tiếp options.txt</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                key.sprint &amp; key.hotbar.1..9 chèn trước loadOptions()
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyOptions}
              aria-label="Sao chép nội dung options.txt"
              className="px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 border border-slate-700 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {copiedOptions ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  Đã chép
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Sao chép
                </>
              )}
            </button>
          </div>

          <pre className="bg-[#070B14] border border-slate-800 rounded-md p-3 text-[11px] leading-relaxed font-mono text-slate-300 overflow-x-auto max-h-[260px] overflow-y-auto">
            {`${optionsPreview}\n\n${configPreview}`}
          </pre>
        </div>
      </aside>
    </div>
  );
};
