import React, { useRef, useState } from 'react';
import {
  Copy,
  Download,
  Lock,
  Palette,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { LabelTemplate, Product } from '../types';
import { LabelRenderer } from './LabelRenderer';
import { generateId } from '../services/storage';

interface TemplatesPageProps {
  templates: LabelTemplate[];
  activeTemplateId: string;
  previewProduct: Product | null;
  onSelectTemplate: (templateId: string, openDesigner?: boolean) => void;
  onDuplicateTemplate: (template: LabelTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
  onSetDefaultTemplate: (templateId: string) => void;
  onImportTemplate: (template: LabelTemplate) => void;
}

export const TemplatesPage: React.FC<TemplatesPageProps> = ({
  templates,
  activeTemplateId,
  previewProduct,
  onSelectTemplate,
  onDuplicateTemplate,
  onDeleteTemplate,
  onSetDefaultTemplate,
  onImportTemplate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const builtInTemplates = templates.filter((t) => t.builtIn);
  const userTemplates = templates.filter((t) => !t.builtIn);

  const handleExportTemplate = (tpl: LabelTemplate) => {
    const blob = new Blob([JSON.stringify(tpl, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tpl.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.rss-template.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus(`Exported template "${tpl.name}".`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<LabelTemplate>;
        if (!parsed.name || !parsed.widthMm || !parsed.heightMm || !parsed.visibility) {
          throw new Error('File does not contain a valid RSS Label Maker template schema.');
        }
        const now = new Date().toISOString();
        const imported: LabelTemplate = {
          ...(parsed as LabelTemplate),
          id: generateId('tpl'),
          builtIn: false,
          isDefault: false,
          name: `${parsed.name} (Imported)`,
          createdAt: now,
          updatedAt: now,
        };
        onImportTemplate(imported);
        setStatus(`Imported template "${imported.name}" into your saved templates.`);
      } catch (err) {
        setStatus(err instanceof Error ? err.message : 'Could not import template file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderCard = (tpl: LabelTemplate) => {
    const isActive = tpl.id === activeTemplateId;
    return (
      <div
        key={tpl.id}
        className={`bg-white dark:bg-[#1E222A] rounded-lg border p-5 flex flex-col justify-between transition-colors ${
          isActive
            ? 'border-[#C69A43]'
            : 'border-[#E6E8EB] dark:border-[#2E3440]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#20242B] dark:text-white flex items-center gap-1.5">
                {tpl.name}
                {tpl.builtIn && (
                  <Lock
                    className="w-3.5 h-3.5 text-[#77808C]"
                    aria-label="Protected built-in template"
                  />
                )}
              </div>
              <div className="text-[11px] text-[#77808C] dark:text-slate-400 mt-0.5 tabular-nums">
                {tpl.widthMm} × {tpl.heightMm} mm
                {tpl.isDefault ? ' · Default' : ''}
                {isActive ? ' · Active' : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSetDefaultTemplate(tpl.id)}
              title="Set as default template"
              className={`p-1.5 rounded cursor-pointer ${
                tpl.isDefault
                  ? 'text-[#C69A43]'
                  : 'text-[#AEB4BD] hover:text-[#C69A43]'
              }`}
            >
              <Star className={`w-4 h-4 ${tpl.isDefault ? 'fill-[#C69A43]' : ''}`} />
            </button>
          </div>

          <p className="text-xs text-[#77808C] dark:text-slate-400 mt-2 leading-relaxed">
            {tpl.description}
          </p>

          {/* Scaled mini live preview */}
          <div className="mt-4 p-3 rounded-md bg-[#E9EBEE] dark:bg-[#14171D] flex items-center justify-center overflow-hidden min-h-[155px]">
            <div className="transform origin-center scale-[0.75]">
              <LabelRenderer template={tpl} product={previewProduct} mode="preview" pxPerMm={3.2} />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E6E8EB] dark:border-[#2E3440] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectTemplate(tpl.id, true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#F8F2E6] dark:bg-[#2A261D] hover:bg-[#C69A43] text-[#20242B] dark:text-[#D5AD5B] dark:hover:text-[#20242B] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            Open in Designer
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicateTemplate(tpl)}
              title="Save a customizable copy"
              className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] text-[#4A525E] dark:text-slate-300 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleExportTemplate(tpl)}
              title="Export template JSON"
              className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] text-[#4A525E] dark:text-slate-300 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
            {!tpl.builtIn && (
              <button
                type="button"
                onClick={() => onDeleteTemplate(tpl.id)}
                title="Delete user template"
                className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
            BUILT-IN TEMPLATES (PROTECTED)
          </h3>
          <p className="text-xs text-[#77808C] dark:text-slate-400 mt-0.5">
            Built-in templates remain protected from accidental overwrites. Duplicate or save as a new template in the Designer to customize permanently.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white dark:bg-[#1E222A] border border-[#D9DDE2] dark:border-[#373E4C] hover:border-[#C69A43] text-xs font-semibold text-[#20242B] dark:text-white cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Template (.json)
          </button>
        </div>
      </div>

      {status && (
        <div className="text-xs font-medium text-[#4E7B5C] dark:text-emerald-400">{status}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {builtInTemplates.map(renderCard)}
      </div>

      <div>
        <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400 mb-3">
          SAVED USER TEMPLATES ({userTemplates.length})
        </h3>
        {userTemplates.length === 0 ? (
          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-7 text-center text-xs text-[#77808C] dark:text-slate-400">
            No custom user templates saved yet. Duplicate any built-in template or click{' '}
            <strong>Save as Template</strong> inside the Label Designer.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {userTemplates.map(renderCard)}
          </div>
        )}
      </div>
    </div>
  );
};
