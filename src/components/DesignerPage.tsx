import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  CopyPlus,
  ImagePlus,
  LayoutGrid,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AppSettings,
  CustomLabelElement,
  DimensionUnit,
  LabelFieldVisibility,
  LabelOrientation,
  LabelTemplate,
  PaperPreset,
  Product,
  SheetLayoutSettings,
} from '../types';
import { LabelRenderer } from './LabelRenderer';
import {
  calculateSheetLayout,
  mmToUnit,
  roundPrecision,
  unitToMm,
} from '../services/layoutEngine';
import { generateId } from '../services/storage';

interface DesignerPageProps {
  products: Product[];
  selectedProductId: string | null;
  onSelectProduct: (id: string) => void;
  templates: LabelTemplate[];
  activeTemplate: LabelTemplate;
  onSelectTemplate: (id: string) => void;
  onUpdateTemplate: (updated: LabelTemplate) => void;
  onSaveAsNewTemplate: (newTemplate: LabelTemplate) => void;
  sheetLayout: SheetLayoutSettings;
  onUpdateSheetLayout: (next: SheetLayoutSettings) => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const VISIBILITY_FIELDS: Array<{ key: keyof LabelFieldVisibility; label: string }> = [
  { key: 'englishName', label: 'English Product Name' },
  { key: 'localNames', label: 'Sinhala & Tamil Names' },
  { key: 'mfd', label: 'M.F.D Row' },
  { key: 'expiry', label: 'EXP.D Row' },
  { key: 'batch', label: 'B.No Row' },
  { key: 'netWeight', label: 'N.Wt Row' },
  { key: 'mrp', label: 'M.R.P. (Rs.) Price' },
  { key: 'perPiecePrice', label: 'Per-Piece Price Line' },
  { key: 'nutritionPanels', label: 'Sugar / Salt / Fat Panels' },
  { key: 'importBy', label: 'Import By Details' },
  { key: 'distributedBy', label: 'Distributed By Details' },
  { key: 'ingredients', label: 'Ingredients' },
  { key: 'warning', label: 'Warning / Storage Notice' },
  { key: 'logo', label: 'Brand Logo Image' },
];

const SECTION_LABELS: Record<string, string> = {
  header: 'Product Title & Logo',
  details: 'Dates, Batch & Net Wt',
  price: 'M.R.P. & Per-Piece Price',
  nutrition: 'Nutrition Panels (Sugar/Salt/Fat)',
  ingredients: 'Ingredients',
  warning: 'Warning Notice',
  companies: 'Import By / Distributed By',
  codes: 'Barcode & QR Code',
};

export const DesignerPage: React.FC<DesignerPageProps> = ({
  products,
  selectedProductId,
  onSelectProduct,
  templates,
  activeTemplate,
  onSelectTemplate,
  onUpdateTemplate,
  onSaveAsNewTemplate,
  sheetLayout,
  onUpdateSheetLayout,
  settings,
  onUpdateSettings,
}) => {
  const [zoomPct, setZoomPct] = useState<number>(125);
  const [selectedSection, setSelectedSection] = useState<string | null>('header');
  const [overflowState, setOverflowState] = useState<{ active: boolean; message: string }>({
    active: false,
    message: '',
  });
  const [historyPast, setHistoryPast] = useState<LabelTemplate[]>([]);
  const [historyFuture, setHistoryFuture] = useState<LabelTemplate[]>([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const activeProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0] ?? null,
    [products, selectedProductId]
  );

  const commitTemplateChange = (next: LabelTemplate) => {
    setHistoryPast((prev) => [...prev.slice(-24), activeTemplate]);
    setHistoryFuture([]);
    onUpdateTemplate({ ...next, updatedAt: new Date().toISOString() });
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [activeTemplate, ...prev]);
    onUpdateTemplate(previous);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((prev) => prev.slice(1));
    setHistoryPast((prev) => [...prev, activeTemplate]);
    onUpdateTemplate(next);
  };

  const handleOverflowChange = useCallback((overflowing: boolean, details: string) => {
    setOverflowState((prev) =>
      prev.active === overflowing && prev.message === details
        ? prev
        : { active: overflowing, message: details }
    );
  }, []);

  const calc = useMemo(() => calculateSheetLayout(sheetLayout), [sheetLayout]);
  const unit: DimensionUnit = sheetLayout.displayUnit;

  // CSS physical px/mm is ~3.7795 px/mm at 96dpi (100% actual size)
  const pxPerMm = 3.7795275591 * (zoomPct / 100);

  const handleLabelDimChange = (axis: 'width' | 'height', rawValue: string) => {
    const parsed = Number.parseFloat(rawValue);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const mm = unitToMm(parsed, unit);
    if (axis === 'width') {
      onUpdateSheetLayout({ ...sheetLayout, labelWidthMm: mm });
      commitTemplateChange({ ...activeTemplate, widthMm: mm });
    } else {
      onUpdateSheetLayout({ ...sheetLayout, labelHeightMm: mm });
      commitTemplateChange({ ...activeTemplate, heightMm: mm });
    }
  };

  /**
   * Automatic Layout Alignment & Reflow (REQUIREMENTS.md §7):
   * Adjusts padding, spacing and proportional font sizes based on current label bounds
   * without dropping below user's configured minimum font size.
   */
  const handleAutoAlignReflow = () => {
    const w = activeTemplate.widthMm;
    const h = activeTemplate.heightMm;
    const minPt = Math.max(4, settings.minimumFontSizePt);
    const maxPt = Math.min(48, settings.maximumFontSizePt);

    const clampPt = (val: number) =>
      roundPrecision(Math.min(maxPt, Math.max(minPt, val)), 1);

    const scale = Math.min(w / 70, h / 52);
    const next: LabelTemplate = {
      ...activeTemplate,
      paddingMm: roundPrecision(Math.max(1.5, Math.min(4, 2.5 * scale)), 1),
      headingSizePt: clampPt(11.5 * scale),
      localNameSizePt: clampPt(7.5 * scale),
      bodySizePt: clampPt(6.5 * scale),
      priceSizePt: clampPt(10 * scale),
      headingAlign: 'center',
    };
    commitTemplateChange(next);
    setStatusMessage(
      `Aligned and reflowed typography for ${w} × ${h} mm bounds (clamped between ${minPt}–${maxPt} pt).`
    );
  };

  const handleToggleVisibility = (key: keyof LabelFieldVisibility) => {
    commitTemplateChange({
      ...activeTemplate,
      visibility: {
        ...activeTemplate.visibility,
        [key]: !activeTemplate.visibility[key],
      },
    });
  };

  const handleMoveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= activeTemplate.sectionOrder.length) return;
    const copy = [...activeTemplate.sectionOrder];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    commitTemplateChange({ ...activeTemplate, sectionOrder: copy });
  };

  const handleMoveNutrition = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= activeTemplate.nutritionOrder.length) return;
    const copy = [...activeTemplate.nutritionOrder];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    commitTemplateChange({ ...activeTemplate, nutritionOrder: copy });
  };

  const handleAddCustomElement = (type: 'text' | 'shape') => {
    const el: CustomLabelElement = {
      id: generateId('el'),
      type,
      content: type === 'text' ? 'Custom Text' : '',
      xMm: 4,
      yMm: 4,
      widthMm: type === 'text' ? 28 : 16,
      heightMm: type === 'text' ? 6 : 8,
      fontSizePt: 7,
      fontWeight: 'semibold',
      color: '#20242B',
      backgroundColor: type === 'shape' ? '#F8F2E6' : 'transparent',
      borderColor: type === 'shape' ? '#C69A43' : 'transparent',
      align: 'left',
    };
    commitTemplateChange({
      ...activeTemplate,
      customElements: [...activeTemplate.customElements, el],
    });
    setSelectedSection(`custom:${el.id}`);
  };

  const selectedCustomEl = selectedSection?.startsWith('custom:')
    ? activeTemplate.customElements.find((c) => `custom:${c.id}` === selectedSection) ?? null
    : null;

  const updateCustomElement = (id: string, patch: Partial<CustomLabelElement>) => {
    commitTemplateChange({
      ...activeTemplate,
      customElements: activeTemplate.customElements.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    });
  };

  const deleteCustomElement = (id: string) => {
    commitTemplateChange({
      ...activeTemplate,
      customElements: activeTemplate.customElements.filter((c) => c.id !== id),
    });
    setSelectedSection(null);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      commitTemplateChange({
        ...activeTemplate,
        logoDataUrl: String(reader.result),
        visibility: { ...activeTemplate.visibility, logo: true },
      });
      setStatusMessage('Logo uploaded and enabled on this template.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmSaveAsTemplate = () => {
    const trimmed = newTplName.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const copy: LabelTemplate = {
      ...activeTemplate,
      id: generateId('tpl'),
      name: trimmed,
      builtIn: false,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveAsNewTemplate(copy);
    setNewTplName('');
    setSaveModalOpen(false);
    setStatusMessage(`Saved reusable template "${copy.name}".`);
  };

  const rulerTicksX = useMemo(() => {
    const ticks: number[] = [];
    for (let m = 0; m <= activeTemplate.widthMm; m += 10) ticks.push(m);
    return ticks;
  }, [activeTemplate.widthMm]);

  const rulerTicksY = useMemo(() => {
    const ticks: number[] = [];
    for (let m = 0; m <= activeTemplate.heightMm; m += 10) ticks.push(m);
    return ticks;
  }, [activeTemplate.heightMm]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* LEFT PANEL: Label & Sheet Settings */}
      <div className="xl:col-span-3 bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
            LABEL &amp; SHEET SETTINGS
          </h3>
          <div className="flex items-center gap-0.5 p-0.5 bg-[#F0F1F3] dark:bg-[#161920] rounded text-[11px]">
            {(['mm', 'cm'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onUpdateSheetLayout({ ...sheetLayout, displayUnit: u })}
                className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                  unit === u
                    ? 'bg-white dark:bg-[#2A303B] text-[#20242B] dark:text-white'
                    : 'text-[#77808C]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {/* Product Preview Switcher */}
        <div>
          <label className="block text-[11px] font-medium text-[#4A525E] dark:text-slate-300 mb-1">
            Preview Product
          </label>
          <select
            value={activeProduct?.id ?? ''}
            onChange={(e) => onSelectProduct(e.target.value)}
            className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs text-[#20242B] dark:text-white"
          >
            {products.length === 0 ? (
              <option value="">Sample Placeholder</option>
            ) : (
              products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.englishName}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Template Selector */}
        <div>
          <label className="block text-[11px] font-medium text-[#4A525E] dark:text-slate-300 mb-1">
            Active Template
          </label>
          <select
            value={activeTemplate.id}
            onChange={(e) => onSelectTemplate(e.target.value)}
            className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs text-[#20242B] dark:text-white"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} {t.builtIn ? '(Built-in)' : '(Custom)'}
              </option>
            ))}
          </select>
        </div>

        {/* Label Dimensions */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-[#4A525E] dark:text-slate-300 mb-1">
              Width ({unit})
            </label>
            <input
              type="number"
              step={unit === 'cm' ? '0.1' : '1'}
              min={unit === 'cm' ? 1 : 10}
              value={mmToUnit(activeTemplate.widthMm, unit)}
              onChange={(e) => handleLabelDimChange('width', e.target.value)}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs font-mono-tabular text-[#20242B] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#4A525E] dark:text-slate-300 mb-1">
              Height ({unit})
            </label>
            <input
              type="number"
              step={unit === 'cm' ? '0.1' : '1'}
              min={unit === 'cm' ? 1 : 10}
              value={mmToUnit(activeTemplate.heightMm, unit)}
              onChange={(e) => handleLabelDimChange('height', e.target.value)}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs font-mono-tabular text-[#20242B] dark:text-white"
            />
          </div>
        </div>

        {/* Paper Profile */}
        <div className="space-y-2 pt-2 border-t border-[#E6E8EB] dark:border-[#2E3440]">
          <div>
            <label className="block text-[11px] text-[#4A525E] dark:text-slate-300 mb-1">
              Paper Size
            </label>
            <select
              value={sheetLayout.paperPreset}
              onChange={(e) =>
                onUpdateSheetLayout({ ...sheetLayout, paperPreset: e.target.value as PaperPreset })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs text-[#20242B] dark:text-white"
            >
              <option value="A4">A4 — 210 × 297 mm</option>
              <option value="A5">A5 — 148 × 210 mm</option>
              <option value="Letter">Letter — 215.9 × 279.4 mm</option>
              <option value="Custom">Custom paper dimensions</option>
            </select>
          </div>

          {sheetLayout.paperPreset === 'Custom' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#77808C]">Paper W ({unit})</label>
                <input
                  type="number"
                  min={10}
                  step={unit === 'cm' ? '0.1' : '1'}
                  value={mmToUnit(sheetLayout.customPaperWidthMm, unit)}
                  onChange={(e) =>
                    onUpdateSheetLayout({
                      ...sheetLayout,
                      customPaperWidthMm: Math.max(
                        10,
                        unitToMm(Number.parseFloat(e.target.value) || 210, unit)
                      ),
                    })
                  }
                  className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#77808C]">Paper H ({unit})</label>
                <input
                  type="number"
                  min={10}
                  step={unit === 'cm' ? '0.1' : '1'}
                  value={mmToUnit(sheetLayout.customPaperHeightMm, unit)}
                  onChange={(e) =>
                    onUpdateSheetLayout({
                      ...sheetLayout,
                      customPaperHeightMm: Math.max(
                        10,
                        unitToMm(Number.parseFloat(e.target.value) || 297, unit)
                      ),
                    })
                  }
                  className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-[#77808C]">H Gap ({unit})</label>
              <input
                type="number"
                min={0}
                step={unit === 'cm' ? '0.1' : '0.5'}
                value={mmToUnit(sheetLayout.gapHorizontalMm, unit)}
                onChange={(e) =>
                  onUpdateSheetLayout({
                    ...sheetLayout,
                    gapHorizontalMm: Math.max(0, unitToMm(Number.parseFloat(e.target.value) || 0, unit)),
                  })
                }
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#77808C]">V Gap ({unit})</label>
              <input
                type="number"
                min={0}
                step={unit === 'cm' ? '0.1' : '0.5'}
                value={mmToUnit(sheetLayout.gapVerticalMm, unit)}
                onChange={(e) =>
                  onUpdateSheetLayout({
                    ...sheetLayout,
                    gapVerticalMm: Math.max(0, unitToMm(Number.parseFloat(e.target.value) || 0, unit)),
                  })
                }
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#4A525E] dark:text-slate-300 mb-1">
              Label Orientation
            </label>
            <select
              value={sheetLayout.labelOrientation}
              onChange={(e) =>
                onUpdateSheetLayout({
                  ...sheetLayout,
                  labelOrientation: e.target.value as LabelOrientation,
                })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs text-[#20242B] dark:text-white"
            >
              <option value="horizontal">Horizontal (standard)</option>
              <option value="vertical">Vertical (rotated 90° on sheet)</option>
            </select>
          </div>

          <div
            className={`p-2.5 rounded-md text-[11px] leading-relaxed tabular-nums ${
              calc.valid
                ? 'bg-[#F9FAFB] dark:bg-[#161920] text-[#4A525E] dark:text-slate-300 border border-[#E6E8EB] dark:border-[#2E3440]'
                : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900'
            }`}
          >
            {calc.valid ? (
              <>
                <div className="font-semibold text-[#20242B] dark:text-white">
                  {calc.columns} cols × {calc.rows} rows · {calc.labelsPerSheet} labels/sheet
                </div>
                <div className="text-[10px] text-[#77808C] mt-0.5">
                  Usable: {roundPrecision(calc.usableWidthMm, 1)} × {roundPrecision(calc.usableHeightMm, 1)} mm
                </div>
              </>
            ) : (
              <div>{calc.errors[0]}</div>
            )}
          </div>
        </div>

        {/* Optional Elements (Barcode & QR — independent, off by default) */}
        <div className="pt-3 border-t border-[#E6E8EB] dark:border-[#2E3440] space-y-2">
          <div className="text-[11px] font-bold tracking-wider text-[#77808C] dark:text-slate-400">
            OPTIONAL ELEMENTS
          </div>
          <label className="flex items-center gap-2 text-xs text-[#20242B] dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.barcodeEnabled}
              onChange={(e) => {
                onUpdateSettings({ barcodeEnabled: e.target.checked });
                commitTemplateChange({
                  ...activeTemplate,
                  visibility: { ...activeTemplate.visibility, barcode: e.target.checked },
                });
              }}
              className="accent-[#C69A43]"
            />
            Enable barcode
          </label>
          <label className="flex items-center gap-2 text-xs text-[#20242B] dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.qrEnabled}
              onChange={(e) => {
                onUpdateSettings({ qrEnabled: e.target.checked });
                commitTemplateChange({
                  ...activeTemplate,
                  visibility: { ...activeTemplate.visibility, qrCode: e.target.checked },
                });
              }}
              className="accent-[#C69A43]"
            />
            Enable QR code
          </label>
          <p className="text-[10px] text-[#77808C] dark:text-slate-400">
            Both start disabled by default. Enable only the elements required by this label.
          </p>

          <div className="pt-2 flex flex-wrap gap-1.5">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#F0F1F3] dark:bg-[#2E3440] text-[11px] font-semibold text-[#20242B] dark:text-slate-200 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Logo
            </button>
            <button
              type="button"
              onClick={() => handleAddCustomElement('text')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#F0F1F3] dark:bg-[#2E3440] text-[11px] font-semibold text-[#20242B] dark:text-slate-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Text Box
            </button>
            <button
              type="button"
              onClick={() => handleAddCustomElement('shape')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#F0F1F3] dark:bg-[#2E3440] text-[11px] font-semibold text-[#20242B] dark:text-slate-200 cursor-pointer"
            >
              <CopyPlus className="w-3.5 h-3.5" />
              Shape
            </button>
          </div>
        </div>
      </div>

      {/* CENTER CANVAS */}
      <div className="xl:col-span-6 space-y-3">
        {/* Canvas Toolbar */}
        <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              title="Undo"
              className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              title="Redo"
              className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <span className="h-4 w-px bg-[#E6E8EB] dark:bg-[#2E3440] mx-1" />
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
              className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPct(100)}
              className="px-2 py-1 rounded text-xs font-mono-tabular font-semibold bg-[#F0F1F3] dark:bg-[#2E3440] cursor-pointer"
              title="Reset to 100% actual physical size"
            >
              {zoomPct}%
            </button>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.min(225, z + 25))}
              className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoAlignReflow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] hover:bg-[#E2E5EA] text-xs font-semibold text-[#20242B] dark:text-white cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Auto-Align &amp; Reflow
            </button>
            <button
              type="button"
              onClick={() => {
                setNewTplName(
                  activeTemplate.builtIn ? `${activeTemplate.name} Copy` : `${activeTemplate.name} v2`
                );
                setSaveModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Save as Template
            </button>
          </div>
        </div>

        {/* Save as Template Inline Bar */}
        {saveModalOpen && (
          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#C69A43] p-3.5 flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder="Enter template name..."
              className="flex-1 min-w-[180px] rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs text-[#20242B] dark:text-white"
            />
            <button
              type="button"
              onClick={handleConfirmSaveAsTemplate}
              className="px-3.5 py-1.5 rounded-md bg-[#C69A43] text-[#20242B] text-xs font-semibold cursor-pointer"
            >
              Confirm Save
            </button>
            <button
              type="button"
              onClick={() => setSaveModalOpen(false)}
              className="px-3 py-1.5 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Overflow Warning Banner */}
        {overflowState.active && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Overflow Detected: </span>
              {overflowState.message}
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="text-xs font-medium text-[#4E7B5C] dark:text-emerald-400 px-1">
            {statusMessage}
          </div>
        )}

        {/* Main Design Canvas with Millimetre Rulers */}
        <div className="rounded-lg bg-[#E9EBEE] dark:bg-[#14171D] border border-[#D9DDE2] dark:border-[#2E3440] p-6 min-h-[480px] flex flex-col items-center justify-center overflow-auto">
          <div className="w-full flex items-center justify-between text-[11px] font-semibold text-[#77808C] dark:text-slate-400 mb-5">
            <span>
              DESIGN CANVAS · {activeTemplate.widthMm} × {activeTemplate.heightMm} mm
            </span>
            <span className="font-mono-tabular">
              {zoomPct === 100 ? '100% Actual Size' : `Zoom ${zoomPct}%`}
            </span>
          </div>

          <div className="inline-flex flex-col items-start">
            {/* Horizontal Ruler */}
            <div
              className="flex items-end relative ml-7 mb-1 border-b border-[#AEB4BD] dark:border-[#414856] select-none"
              style={{ width: `${activeTemplate.widthMm * pxPerMm}px`, height: '18px' }}
            >
              {rulerTicksX.map((m) => (
                <div
                  key={m}
                  style={{ left: `${m * pxPerMm}px` }}
                  className="absolute bottom-0 flex flex-col items-center -translate-x-1/2"
                >
                  <span className="text-[9px] font-mono-tabular text-[#77808C] leading-none mb-0.5">
                    {m}
                  </span>
                  <div className="w-px h-1.5 bg-[#77808C]" />
                </div>
              ))}
            </div>

            <div className="flex items-start">
              {/* Vertical Ruler */}
              <div
                className="relative mr-1 border-r border-[#AEB4BD] dark:border-[#414856] select-none"
                style={{ width: '24px', height: `${activeTemplate.heightMm * pxPerMm}px` }}
              >
                {rulerTicksY.map((m) => (
                  <div
                    key={m}
                    style={{ top: `${m * pxPerMm}px` }}
                    className="absolute right-0 flex items-center -translate-y-1/2"
                  >
                    <span className="text-[9px] font-mono-tabular text-[#77808C] leading-none mr-0.5">
                      {m}
                    </span>
                    <div className="h-px w-1.5 bg-[#77808C]" />
                  </div>
                ))}
              </div>

              {/* Actual Label Renderer */}
              <LabelRenderer
                template={activeTemplate}
                product={activeProduct}
                mode="preview"
                pxPerMm={pxPerMm}
                enableBarcode={settings.barcodeEnabled}
                enableQr={settings.qrEnabled}
                selectedSection={selectedSection}
                onSelectSection={setSelectedSection}
                onOverflowChange={handleOverflowChange}
              />
            </div>
          </div>

          <div className="mt-6 text-[11px] text-[#77808C] dark:text-slate-400 text-center">
            Click any label section to inspect typography, visibility, colours, or layer order.
          </div>
        </div>
      </div>

      {/* RIGHT INSPECTOR: Typography, Visibility, Nutrition & Layers */}
      <div className="xl:col-span-3 bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-4 space-y-4 max-h-[760px] overflow-y-auto">
        <div className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
          STYLE &amp; ELEMENT INSPECTOR
        </div>

        {/* Custom Element Editor if selected */}
        {selectedCustomEl && (
          <div className="p-3 rounded-md bg-[#F8F2E6]/60 dark:bg-[#2A261D] border border-[#C69A43]/50 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#20242B] dark:text-white">
                Custom {selectedCustomEl.type === 'text' ? 'Text' : 'Shape'} Element
              </span>
              <button
                type="button"
                onClick={() => deleteCustomElement(selectedCustomEl.id)}
                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                title="Delete element"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {selectedCustomEl.type === 'text' && (
              <input
                type="text"
                value={selectedCustomEl.content}
                onChange={(e) => updateCustomElement(selectedCustomEl.id, { content: e.target.value })}
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs"
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[#77808C]">X (mm)</label>
                <input
                  type="number"
                  value={selectedCustomEl.xMm}
                  onChange={(e) =>
                    updateCustomElement(selectedCustomEl.id, { xMm: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#77808C]">Y (mm)</label>
                <input
                  type="number"
                  value={selectedCustomEl.yMm}
                  onChange={(e) =>
                    updateCustomElement(selectedCustomEl.id, { yMm: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#77808C]">W (mm)</label>
                <input
                  type="number"
                  value={selectedCustomEl.widthMm}
                  onChange={(e) =>
                    updateCustomElement(selectedCustomEl.id, { widthMm: Math.max(4, Number(e.target.value) || 10) })
                  }
                  className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#77808C]">Font (pt)</label>
                <input
                  type="number"
                  value={selectedCustomEl.fontSizePt}
                  onChange={(e) =>
                    updateCustomElement(selectedCustomEl.id, { fontSizePt: Math.max(4, Number(e.target.value) || 7) })
                  }
                  className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                />
              </div>
            </div>
          </div>
        )}

        {/* Typography & Colors */}
        <div className="space-y-2.5 pb-3 border-b border-[#E6E8EB] dark:border-[#2E3440]">
          <div className="text-[11px] font-semibold text-[#98702B] dark:text-[#D5AD5B]">
            TYPOGRAPHY &amp; COLORS
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-[#77808C]">Heading (pt)</label>
              <input
                type="number"
                step="0.5"
                min={4}
                max={48}
                value={activeTemplate.headingSizePt}
                onChange={(e) =>
                  commitTemplateChange({
                    ...activeTemplate,
                    headingSizePt: Math.max(4, Number(e.target.value) || 10),
                  })
                }
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#77808C]">Heading Color</label>
              <input
                type="color"
                value={activeTemplate.headingColor}
                onChange={(e) =>
                  commitTemplateChange({ ...activeTemplate, headingColor: e.target.value })
                }
                className="w-full h-7 rounded border border-[#D9DDE2] dark:border-[#373E4C] cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-[10px] text-[#77808C]">Sinhala/Tamil (pt)</label>
              <input
                type="number"
                step="0.5"
                min={4}
                max={36}
                value={activeTemplate.localNameSizePt}
                onChange={(e) =>
                  commitTemplateChange({
                    ...activeTemplate,
                    localNameSizePt: Math.max(4, Number(e.target.value) || 7),
                  })
                }
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#77808C]">Body Text (pt)</label>
              <input
                type="number"
                step="0.5"
                min={4}
                max={24}
                value={activeTemplate.bodySizePt}
                onChange={(e) =>
                  commitTemplateChange({
                    ...activeTemplate,
                    bodySizePt: Math.max(4, Number(e.target.value) || 6.5),
                  })
                }
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-[10px] text-[#77808C]">M.R.P. Size (pt)</label>
              <input
                type="number"
                step="0.5"
                min={5}
                max={36}
                value={activeTemplate.priceSizePt}
                onChange={(e) =>
                  commitTemplateChange({
                    ...activeTemplate,
                    priceSizePt: Math.max(5, Number(e.target.value) || 10),
                  })
                }
                className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#77808C]">Border Color</label>
              <input
                type="color"
                value={activeTemplate.borderColor}
                onChange={(e) =>
                  commitTemplateChange({ ...activeTemplate, borderColor: e.target.value })
                }
                className="w-full h-7 rounded border border-[#D9DDE2] dark:border-[#373E4C] cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] text-[#77808C] mb-1">Heading Alignment</label>
            <div className="flex gap-1">
              {(
                [
                  { id: 'left', icon: AlignLeft },
                  { id: 'center', icon: AlignCenter },
                  { id: 'right', icon: AlignRight },
                ] as const
              ).map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => commitTemplateChange({ ...activeTemplate, headingAlign: id })}
                  className={`flex-1 py-1.5 rounded flex items-center justify-center cursor-pointer ${
                    activeTemplate.headingAlign === id
                      ? 'bg-[#20242B] text-white dark:bg-[#C69A43] dark:text-[#20242B]'
                      : 'bg-[#F0F1F3] dark:bg-[#2E3440] text-[#4A525E] dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Nutrition Panels Order & Colours */}
        <div className="space-y-2 pb-3 border-b border-[#E6E8EB] dark:border-[#2E3440]">
          <div className="text-[11px] font-semibold text-[#98702B] dark:text-[#D5AD5B]">
            NUTRITION PANELS
          </div>
          {activeTemplate.nutritionOrder.map((panel, idx) => (
            <div
              key={panel.id}
              className="flex items-center justify-between gap-2 text-xs py-1"
            >
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={panel.visible}
                  onChange={() =>
                    commitTemplateChange({
                      ...activeTemplate,
                      nutritionOrder: activeTemplate.nutritionOrder.map((n) =>
                        n.id === panel.id ? { ...n, visible: !n.visible } : n
                      ),
                    })
                  }
                  className="accent-[#C69A43]"
                />
                <span className="font-medium">{panel.labelEn}</span>
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={panel.color}
                  onChange={(e) =>
                    commitTemplateChange({
                      ...activeTemplate,
                      nutritionOrder: activeTemplate.nutritionOrder.map((n) =>
                        n.id === panel.id ? { ...n, color: e.target.value } : n
                      ),
                    })
                  }
                  className="w-6 h-5 rounded border border-[#D9DDE2] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleMoveNutrition(idx, -1)}
                  disabled={idx === 0}
                  className="p-0.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveNutrition(idx, 1)}
                  disabled={idx === activeTemplate.nutritionOrder.length - 1}
                  className="p-0.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Field Visibility */}
        <div className="space-y-1.5 pb-3 border-b border-[#E6E8EB] dark:border-[#2E3440]">
          <div className="text-[11px] font-semibold text-[#98702B] dark:text-[#D5AD5B] mb-1">
            VISIBLE FIELDS
          </div>
          {VISIBILITY_FIELDS.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center gap-2 text-xs text-[#4A525E] dark:text-slate-300 cursor-pointer py-0.5"
            >
              <input
                type="checkbox"
                checked={activeTemplate.visibility[key]}
                onChange={() => handleToggleVisibility(key)}
                className="accent-[#C69A43]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        {/* Section Layer Order */}
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-[#98702B] dark:text-[#D5AD5B] mb-1">
            SECTION ORDER
          </div>
          {activeTemplate.sectionOrder.map((secId, idx) => (
            <div
              key={secId}
              className={`flex items-center justify-between px-2 py-1 rounded text-xs ${
                selectedSection === secId
                  ? 'bg-[#F8F2E6] dark:bg-[#2A261D] font-semibold'
                  : 'hover:bg-[#F9FAFB] dark:hover:bg-[#252A34]'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedSection(secId)}
                className="text-left flex-1 truncate cursor-pointer"
              >
                {SECTION_LABELS[secId] ?? secId}
              </button>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => handleMoveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-0.5 rounded hover:bg-[#E6E8EB] dark:hover:bg-[#373E4C] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveSection(idx, 1)}
                  disabled={idx === activeTemplate.sectionOrder.length - 1}
                  className="p-0.5 rounded hover:bg-[#E6E8EB] dark:hover:bg-[#373E4C] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
