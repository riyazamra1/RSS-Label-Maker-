import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  DatabaseBackup,
  Download,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, TranslationCacheEntry } from '../types';
import { storage } from '../services/storage';

interface SettingsPageProps {
  settings: AppSettings;
  translationCache: TranslationCacheEntry[];
  onSaveSettings: (next: AppSettings) => void;
  onClearTranslationCache: () => void;
  onRestoreBackup: (rawJson: string) => void;
  lastSessionSavedAt: string | null;
}

const TIME_ZONES = [
  { label: 'Sri Lanka — Asia/Colombo', value: 'Asia/Colombo' },
  { label: 'Use browser local time zone', value: 'LOCAL' },
  { label: 'India — Asia/Kolkata', value: 'Asia/Kolkata' },
  { label: 'UTC', value: 'UTC' },
  { label: 'United Kingdom — Europe/London', value: 'Europe/London' },
  { label: 'United States — America/New_York', value: 'America/New_York' },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  translationCache,
  onSaveSettings,
  onClearTranslationCache,
  onRestoreBackup,
  lastSessionSavedAt,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string>('Current release: v1.0.0');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (draft.minimumFontSizePt <= 0 || draft.maximumFontSizePt < draft.minimumFontSizePt) {
      setErrorMessage(
        'Maximum font size must be greater than or equal to the positive minimum font size.'
      );
      return;
    }
    onSaveSettings(draft);
    setSaveMessage('Settings saved locally in this workspace.');
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    setUpdateStatus('Checking the RSS Label Maker GitHub Releases channel…');
    try {
      if (draft.simulateOffline || !navigator.onLine) {
        throw new Error('Offline mode active. Offline label-making remains fully available.');
      }
      const res = await fetch(
        'https://api.github.com/repos/riyazamra1/RSS-Label-Maker-/releases/latest'
      );
      if (res.status === 404) {
        setUpdateStatus('You are using v1.0.0. No newer published release is available yet.');
      } else if (!res.ok) {
        throw new Error(`Release check returned HTTP ${res.status}.`);
      } else {
        const data = (await res.json()) as { tag_name?: string; name?: string };
        setUpdateStatus(
          `Latest GitHub release: ${data.tag_name ?? data.name ?? 'v1.0.0'} · Local workspace v1.0.0`
        );
      }
    } catch (err) {
      setUpdateStatus(
        err instanceof Error ? err.message : 'Update check could not reach GitHub Releases.'
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleExportBackup = () => {
    const json = storage.exportFullBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rss-label-maker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSaveMessage('Downloaded complete local database backup JSON.');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onRestoreBackup(String(reader.result));
        setSaveMessage('Workspace backup restored successfully.');
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to restore backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
      <div>
        <h3 className="text-lg font-bold text-[#20242B] dark:text-white">APPLICATION SETTINGS</h3>
        <p className="text-xs text-[#77808C] dark:text-slate-400 mt-0.5">
          Changes are stored locally in this workspace. Core label-making works completely offline.
        </p>
      </div>

      {/* Appearance */}
      <section className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-3">
        <div className="text-xs font-bold tracking-wider text-[#98702B] dark:text-[#D5AD5B]">
          APPEARANCE
        </div>
        <div className="flex items-center gap-2">
          {(['light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                const next = { ...draft, theme: mode };
                setDraft(next);
                onSaveSettings(next);
              }}
              className={`px-4 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                draft.theme === mode
                  ? 'bg-[#20242B] text-white border-[#20242B] dark:bg-[#C69A43] dark:text-[#20242B] dark:border-[#C69A43]'
                  : 'bg-[#F9FAFB] dark:bg-[#161920] text-[#4A525E] dark:text-slate-300 border-[#D9DDE2] dark:border-[#373E4C]'
              }`}
            >
              {mode === 'light' ? 'Clean Light Workspace (Default)' : 'Dark Appearance'}
            </button>
          ))}
        </div>
      </section>

      {/* Date & Time */}
      <section className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-3">
        <div className="text-xs font-bold tracking-wider text-[#98702B] dark:text-[#D5AD5B]">
          DATE &amp; TIME (TOP-RIGHT LIVE CLOCK)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#77808C] mb-1">Date format</label>
            <select
              value={draft.dateFormat}
              onChange={(e) =>
                setDraft({ ...draft, dateFormat: e.target.value as AppSettings['dateFormat'] })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-xs"
            >
              <option value="dd MMMM yyyy">dd MMMM yyyy</option>
              <option value="dd/MM/yyyy">dd/MM/yyyy</option>
              <option value="MM/dd/yyyy">MM/dd/yyyy</option>
              <option value="yyyy-MM-dd">yyyy-MM-dd</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#77808C] mb-1">Time format</label>
            <select
              value={draft.timeFormat}
              onChange={(e) =>
                setDraft({ ...draft, timeFormat: e.target.value as AppSettings['timeFormat'] })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-xs"
            >
              <option value="12-hour (AM/PM)">12-hour (AM/PM)</option>
              <option value="24-hour">24-hour</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#77808C] mb-1">Time zone</label>
            <select
              value={draft.timeZoneId}
              onChange={(e) => setDraft({ ...draft, timeZoneId: e.target.value })}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-xs"
            >
              {TIME_ZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          {(
            [
              { k: 'showDate', l: 'Show date in top-right corner' },
              { k: 'showTime', l: 'Show time in top-right corner' },
              { k: 'showSeconds', l: 'Show seconds' },
              { k: 'showDayName', l: 'Show day name' },
            ] as const
          ).map(({ k, l }) => (
            <label key={k} className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={draft[k]}
                onChange={(e) => setDraft({ ...draft, [k]: e.target.checked })}
                className="accent-[#C69A43]"
              />
              {l}
            </label>
          ))}
        </div>
      </section>

      {/* Text Size & Auto-Fit */}
      <section className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-3">
        <div className="text-xs font-bold tracking-wider text-[#98702B] dark:text-[#D5AD5B]">
          TEXT SIZE &amp; AUTO-FIT
        </div>
        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={draft.autoFitText}
            onChange={(e) => setDraft({ ...draft, autoFitText: e.target.checked })}
            className="accent-[#C69A43]"
          />
          Auto-fit text to label (default)
        </label>
        <p className="text-xs text-[#77808C] dark:text-slate-400">
          Manual sizing remains available per element. If text cannot fit at the minimum font size,
          the designer displays an explicit overflow warning instead of silently clipping.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
          <div>
            <label className="block text-xs text-[#77808C] mb-1">Minimum font size (pt)</label>
            <input
              type="number"
              min={1}
              max={48}
              value={draft.minimumFontSizePt}
              onChange={(e) =>
                setDraft({ ...draft, minimumFontSizePt: Number.parseInt(e.target.value || '6', 10) })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs text-[#77808C] mb-1">Maximum font size (pt)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={draft.maximumFontSizePt}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  maximumFontSizePt: Number.parseInt(e.target.value || '48', 10),
                })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs font-mono-tabular"
            />
          </div>
        </div>
      </section>

      {/* Automatic Transliteration & Cache */}
      <section className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-3">
        <div className="text-xs font-bold tracking-wider text-[#98702B] dark:text-[#D5AD5B]">
          AUTOMATIC TRANSLITERATION &amp; CACHE
        </div>
        <div className="text-xs text-[#4A525E] dark:text-slate-300 space-y-1">
          <div className="tabular-nums">
            Free allowance used: <strong>{draft.transliterationFreeUsesUsed}</strong> /{' '}
            {draft.transliterationFreeLimit} · Cached entries:{' '}
            <strong>{translationCache.length}</strong>
          </div>
          <p className="text-[#77808C] dark:text-slate-400">
            Manual Sinhala &amp; Tamil typing is always free and offline. Cached transliterations do
            not consume additional allowance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isPremiumActive}
              onChange={(e) => setDraft({ ...draft, isPremiumActive: e.target.checked })}
              className="accent-[#C69A43]"
            />
            Premium transliteration entitlement active
          </label>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={draft.simulateOffline}
              onChange={(e) => setDraft({ ...draft, simulateOffline: e.target.checked })}
              className="accent-[#C69A43]"
            />
            Simulate offline mode (verify offline capability)
          </label>
          <button
            type="button"
            onClick={onClearTranslationCache}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Cache
          </button>
        </div>
      </section>

      {/* Database Backup, Session Recovery & Updates */}
      <section className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-4">
        <div className="text-xs font-bold tracking-wider text-[#98702B] dark:text-[#D5AD5B] flex items-center gap-1.5">
          <DatabaseBackup className="w-4 h-4" />
          DATABASE BACKUP, RESTORE &amp; UPDATES
        </div>
        <div className="text-xs text-[#77808C] dark:text-slate-400">
          Session recovery autosaves your active page, product draft, and layout dimensions locally.
          {lastSessionSavedAt && (
            <span className="ml-1 font-mono-tabular">
              Last checkpoint: {new Date(lastSessionSavedAt).toLocaleTimeString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#20242B] dark:bg-[#C69A43] text-white dark:text-[#20242B] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Backup Local Database (.json)
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore Backup (.json)
          </button>
        </div>

        <div className="pt-3 border-t border-[#E6E8EB] dark:border-[#2E3440] space-y-2">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={draft.automaticUpdatesEnabled}
              onChange={(e) => setDraft({ ...draft, automaticUpdatesEnabled: e.target.checked })}
              className="accent-[#C69A43]"
            />
            Automatically check for updates at startup when online
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={checkingUpdate}
              onClick={handleCheckUpdates}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
              Check for updates now
            </button>
            <span className="text-xs text-[#77808C] dark:text-slate-400">{updateStatus}</span>
          </div>
        </div>
      </section>

      {/* Save Button */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="px-6 py-2.5 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] text-sm font-semibold cursor-pointer"
        >
          Save Settings
        </button>
        {saveMessage && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E7B5C] dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            {saveMessage}
          </span>
        )}
        {errorMessage && (
          <span className="text-xs font-medium text-red-600 dark:text-red-400">{errorMessage}</span>
        )}
      </div>
    </form>
  );
};
