import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, FileCode2, Search, Terminal } from 'lucide-react';
import { MOD_PROJECT_FILES, type ModSourceFile } from '../data/modProjectFiles';

interface Props {
  onDownloadZip: () => void;
}

const GROUPS: ModSourceFile['group'][] = [
  'Gradle & CI',
  'Mixins',
  'Core & Keybinds',
  'GUI (GL4ES Safe)',
  'Resources & Docs',
];

export const ModSourceExplorer: React.FC<Props> = ({ onDownloadZip }) => {
  const [selectedPath, setSelectedPath] = useState<string>(MOD_PROJECT_FILES[0].path);
  const [fileFilter, setFileFilter] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = fileFilter.trim().toLowerCase();
    if (!q) return MOD_PROJECT_FILES;
    return MOD_PROJECT_FILES.filter(
      (f) => f.path.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q),
    );
  }, [fileFilter]);

  const activeFile = useMemo(
    () => MOD_PROJECT_FILES.find((f) => f.path === selectedPath) ?? MOD_PROJECT_FILES[0],
    [selectedPath],
  );

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile.content]);

  return (
    <div className="space-y-5">
      {/* Honest Build & GitHub Actions Environment Guide */}
      <div className="bg-[#111827] border border-slate-800 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Terminal className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            Dự án Gradle + Legacy Fabric Loom hoàn chỉnh (JDK 17 · BTW CE 3.1.1)
          </div>
          <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
            Gói mã nguồn gồm đủ <span className="font-mono text-slate-200">{MOD_PROJECT_FILES.length} tệp</span> trong thư mục <span className="font-mono text-slate-200">/mod</span>: cấu hình Gradle 8.10.2, 5 Mixin chuẩn MCP <span className="font-mono text-slate-200">net.minecraft.src.*</span>, task <span className="font-mono text-slate-200">inspectBytecode</span> kiểm tra descriptor bằng <span className="font-mono text-slate-200">javap</span>, cổng <span className="font-mono text-slate-200">verifyRefmap</span> xác minh <span className="font-mono text-slate-200">moderncontrols.refmap.json</span> và workflow <span className="font-mono text-slate-200">.github/workflows/build.yml</span> tự động tạo GitHub Release.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Tải gói .zip sẵn sàng push GitHub
        </button>
      </div>

      {/* File Tree + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-lg p-4 flex flex-col gap-3">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={fileFilter}
              onChange={(e) => setFileFilter(e.target.value)}
              aria-label="Tìm tệp trong dự án mod"
              placeholder="Lọc tệp Java, Mixin, Gradle..."
              className="w-full h-9 pl-8 pr-3 bg-[#0B1120] border border-slate-800 rounded-md text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="max-h-[580px] overflow-y-auto space-y-4 pr-1">
            {GROUPS.map((group) => {
              const items = filteredFiles.filter((f) => f.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <div className="text-[11px] font-semibold text-slate-400 px-2 mb-1.5">
                    {group}
                  </div>
                  <div className="space-y-0.5">
                    {items.map((file) => {
                      const active = file.path === activeFile.path;
                      const fileName = file.path.split('/').pop() ?? file.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedPath(file.path)}
                          className={`w-full text-left px-2.5 py-2 rounded-md transition-colors flex items-start gap-2 ${
                            active
                              ? 'bg-slate-800 text-white'
                              : 'text-slate-300 hover:bg-slate-800/50 hover:text-slate-100'
                          }`}
                        >
                          <FileCode2
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              active ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-mono truncate">{fileName}</div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {file.summary}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <section className="lg:col-span-8 bg-[#111827] border border-slate-800 rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-[#0E1525]">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-slate-100 truncate">
                {activeFile.path}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {activeFile.summary} <span aria-hidden="true">·</span>{' '}
                <span className="font-mono tabular-nums">{lines.length} dòng</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyFile}
              className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  Đã sao chép
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Sao chép tệp
                </>
              )}
            </button>
          </div>

          <div className="bg-[#070B14] overflow-auto max-h-[600px] p-4">
            <pre className="text-xs leading-6 font-mono text-slate-200">
              {lines.map((line, index) => (
                <div key={index} className="flex">
                  <span className="select-none w-10 pr-4 text-right text-slate-600 tabular-nums shrink-0">
                    {index + 1}
                  </span>
                  <span className="whitespace-pre">{line || ' '}</span>
                </div>
              ))}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
};
