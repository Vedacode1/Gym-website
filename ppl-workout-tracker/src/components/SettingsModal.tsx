import React, { useRef, useState } from 'react';
import { X, Settings, Download, Upload, Volume2, VolumeX, Smartphone, Trash2, Check } from 'lucide-react';
import { StoredAppData } from '../types/workout';
import { getInitialStorage, saveStorage } from '../utils/storage';

interface SettingsModalProps {
  data: StoredAppData;
  onClose: () => void;
  onUpdateData: (newData: StoredAppData) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  data,
  onClose,
  onUpdateData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleExport = () => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ppl-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && typeof parsed === 'object' && parsed.dailyLogs) {
          onUpdateData(parsed);
          saveStorage(parsed);
          setImportStatus('Backup successfully restored!');
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          setImportStatus('Invalid backup file format.');
        }
      } catch {
        setImportStatus('Failed to read JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all workout history? This cannot be undone.')) {
      const resetState = getInitialStorage();
      onUpdateData(resetState);
      saveStorage(resetState);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-zinc-800 text-zinc-300 rounded-2xl">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">App Settings & Data</h3>
              <p className="text-xs text-zinc-400">Manage audio, haptics and data backup</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Audio & Haptic Toggles */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Sound & Feedback</div>
            
            <div className="flex items-center justify-between p-3.5 bg-zinc-950/60 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-3">
                {data.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
                <div>
                  <div className="text-xs font-bold text-zinc-200">Rest Timer Audio</div>
                  <div className="text-[10px] text-zinc-500">Audio cues for countdown & completion</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={data.soundEnabled}
                onChange={(e) => onUpdateData({ ...data, soundEnabled: e.target.checked })}
                className="w-5 h-5 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 bg-zinc-950/60 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-bold text-zinc-200">Vibration Feedback</div>
                  <div className="text-[10px] text-zinc-500">Haptic buzz when timer reaches zero</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={data.vibrationEnabled}
                onChange={(e) => onUpdateData({ ...data, vibrationEnabled: e.target.checked })}
                className="w-5 h-5 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Backup and Restore */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Data Backup</div>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleExport}
                className="p-3.5 bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800 rounded-2xl text-left transition-colors flex flex-col gap-1"
              >
                <Download className="w-4 h-4 text-emerald-400 mb-1" />
                <span className="text-xs font-bold text-zinc-200">Export Backup</span>
                <span className="text-[10px] text-zinc-500">Download JSON logs</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-3.5 bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800 rounded-2xl text-left transition-colors flex flex-col gap-1"
              >
                <Upload className="w-4 h-4 text-blue-400 mb-1" />
                <span className="text-xs font-bold text-zinc-200">Import Backup</span>
                <span className="text-[10px] text-zinc-500">Restore from JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {importStatus && (
              <div className="p-3 rounded-xl bg-zinc-800 border border-zinc-700 text-xs font-medium text-emerald-400 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{importStatus}</span>
              </div>
            )}
          </div>

          {/* Danger Zone */}
          <div className="pt-2 border-t border-zinc-800/80">
            <button
              onClick={handleClearHistory}
              className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-bold rounded-2xl flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Workout Logs</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
