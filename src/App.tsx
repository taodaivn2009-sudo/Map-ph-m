import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import {
  createInitialKeyBindings,
  DEFAULT_LOADED_MODS,
  type KeyBindingEntry,
  type LoadedModInfo,
  type SprintMode,
} from './logic/controlsEngine';
import type { Language } from './logic/lwjglKeys';
import { buildZipArchive } from './logic/zipBuilder';
import { MOD_PROJECT_FILES } from './data/modProjectFiles';
import { GuiModernControlsSimulator } from './components/GuiModernControlsSimulator';
import { SprintAndCategorizerLab } from './components/SprintAndCategorizerLab';
import { ModSourceExplorer } from './components/ModSourceExplorer';

type ActiveTab = 'simulator' | 'lab' | 'source';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [bindings, setBindings] = useState<KeyBindingEntry[]>(() => createInitialKeyBindings());
  const [loadedMods, setLoadedMods] = useState<LoadedModInfo[]>(() => DEFAULT_LOADED_MODS);
  const [extraLang, setExtraLang] = useState<Record<string, string>>({});
  const [sprintMode, setSprintMode] = useState<SprintMode>('HOLD');
  const [lang, setLang] = useState<Language>('vi');
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const handleUpdateKeyCode = useCallback((id: string, keyCode: number) => {
    setBindings((prev) => prev.map((b) => (b.id === id ? { ...b, keyCode } : b)));
  }, []);

  const handleResetKey = useCallback((id: string) => {
    setBindings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, keyCode: b.defaultKeyCode } : b)),
    );
  }, []);

  const handleResetAll = useCallback(() => {
    setBindings((prev) => prev.map((b) => ({ ...b, keyCode: b.defaultKeyCode })));
  }, []);

  const handleToggleSprintMode = useCallback(() => {
    setSprintMode((prev) => (prev === 'HOLD' ? 'TOGGLE' : 'HOLD'));
  }, []);

  const handleAddCustomBinding = useCallback(
    (
      keyDescription: string,
      keyCode: number,
      modId?: string,
      modDisplayName?: string,
      langCategoryOverride?: string,
    ) => {
      if (modId) {
        const cleanId = modId.toLowerCase();
        setLoadedMods((prev) =>
          prev.some((m) => m.id.toLowerCase() === cleanId)
            ? prev
            : [...prev, { id: cleanId, name: modDisplayName || modId }],
        );
        if (langCategoryOverride) {
          setExtraLang((prev) => ({
            ...prev,
            [`key.categories.${cleanId}`]: langCategoryOverride,
          }));
        }
      }

      setBindings((prev) => {
        if (prev.some((b) => b.keyDescription === keyDescription)) {
          return prev.map((b) =>
            b.keyDescription === keyDescription ? { ...b, keyCode } : b,
          );
        }
        return [
          ...prev,
          {
            id: `kb-custom-${Date.now()}-${keyDescription}`,
            keyDescription,
            keyCode,
            defaultKeyCode: keyCode,
          },
        ];
      });
    },
    [],
  );

  const handleDownloadZip = useCallback(() => {
    const zipBytes = buildZipArchive(
      MOD_PROJECT_FILES.map((f) => ({
        path: `modern-controls-1.6.4-btw/${f.path}`,
        content: f.content,
      })),
    );
    const blob = new Blob([zipBytes], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modern-controls-1.6.4-btw.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadStatus('Đã xuất modern-controls-1.6.4-btw.zip');
    window.setTimeout(() => setDownloadStatus(null), 2600);
  }, []);

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-800/90 bg-[#0B1120]/95 sticky top-0 z-30 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('simulator');
            }}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Modern Controls UI
          </a>

          <nav aria-label="Điều hướng chính" className="flex items-center gap-6 overflow-x-auto">
            {(
              [
                { id: 'simulator', label: 'Mô phỏng Controls' },
                { id: 'lab', label: 'Kiểm thử Sprint & Phân nhóm' },
                { id: 'source', label: 'Mã nguồn & Build' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`h-14 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-emerald-500 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tải dự án (.zip)</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Clean Page Intro Strip */}
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white text-balance">
              Mod Modern Controls UI cho Minecraft 1.6.4 (BTW CE 3.1.1)
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Legacy Fabric Client-Only <span aria-hidden="true">·</span> GL4ES OpenGL 1.5/2.1 <span aria-hidden="true">·</span> Sprint an toàn BTW &amp; Hotbar 1–9
            </p>
          </div>
          {downloadStatus && (
            <p role="status" className="text-xs font-medium text-emerald-400">
              {downloadStatus}
            </p>
          )}
        </div>

        {activeTab === 'simulator' && (
          <GuiModernControlsSimulator
            bindings={bindings}
            loadedMods={loadedMods}
            extraLang={extraLang}
            sprintMode={sprintMode}
            lang={lang}
            onLangChange={setLang}
            onSprintModeToggle={handleToggleSprintMode}
            onUpdateKeyCode={handleUpdateKeyCode}
            onResetKey={handleResetKey}
            onResetAll={handleResetAll}
          />
        )}

        {activeTab === 'lab' && (
          <SprintAndCategorizerLab
            bindings={bindings}
            loadedMods={loadedMods}
            extraLang={extraLang}
            sprintMode={sprintMode}
            lang={lang}
            onSprintModeToggle={handleToggleSprintMode}
            onAddCustomBinding={handleAddCustomBinding}
          />
        )}

        {activeTab === 'source' && <ModSourceExplorer onDownloadZip={handleDownloadZip} />}
      </main>
    </div>
  );
}
