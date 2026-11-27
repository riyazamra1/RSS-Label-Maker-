import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Printer,
  RefreshCw,
  Ruler,
} from 'lucide-react';
import {
  AppSettings,
  LabelTemplate,
  PageOrientation,
  PaperPreset,
  Product,
  SheetLayoutSettings,
} from '../types';
import {
  DEFAULT_PRINTER_PROFILES,
  buildPrintSheets,
  calculateSheetLayout,
  getPaperDimensions,
  roundPrecision,
} from '../services/layoutEngine';
import { LabelRenderer } from './LabelRenderer';

interface PrintManagerPageProps {
  products: Product[];
  activeTemplate: LabelTemplate;
  sheetLayout: SheetLayoutSettings;
  onUpdateSheetLayout: (next: SheetLayoutSettings) => void;
  selectedPrinterId: string;
  onSelectPrinter: (id: string) => void;
  settings: AppSettings;
  onTriggerPrint: (
    mode: 'labels' | 'calibration',
    items: Array<{ productId: string; copies: number }>
  ) => void;
}

export const PrintManagerPage: React.FC<PrintManagerPageProps> = ({
  products,
  activeTemplate,
  sheetLayout,
  onUpdateSheetLayout,
  selectedPrinterId,
  onSelectPrinter,
  settings,
  onTriggerPrint,
}) => {
  const [selectedCopies, setSelectedCopies] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (products.length > 0) {
      map[products[0].id] = products[0].copies || 1;
    }
    return map;
  });
  const [previewPageIdx, setPreviewPageIdx] = useState(0);
  const [statusMessage, setStatusMessage] = useState(
    'Ready for 100% actual-size printing or vector PDF export.'
  );

  const printer = useMemo(
    () =>
      DEFAULT_PRINTER_PROFILES.find((p) => p.id === selectedPrinterId) ??
      DEFAULT_PRINTER_PROFILES[0],
    [selectedPrinterId]
  );

  const calc = useMemo(
    () => calculateSheetLayout(sheetLayout, printer),
    [sheetLayout, printer]
  );
  const paper = useMemo(() => getPaperDimensions(sheetLayout), [sheetLayout]);

  const printItems = useMemo(() => {
    return products
      .filter((p) => (selectedCopies[p.id] ?? 0) > 0)
      .map((p) => ({ productId: p.id, copies: selectedCopies[p.id] }));
  }, [products, selectedCopies]);

  const sheets = useMemo(
    () => buildPrintSheets(printItems, sheetLayout, calc),
    [printItems, sheetLayout, calc]
  );

  const currentSheet = sheets[Math.min(previewPageIdx, Math.max(0, sheets.length - 1))] ?? null;
  const totalLabelsQueued = printItems.reduce((sum, item) => sum + item.copies, 0);

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  // Scale A4/sheet preview neatly inside ~460px width
  const previewScalePxPerMm = useMemo(() => {
    const maxW = 460;
    const maxH = 620;
    return Math.min(maxW / Math.max(1, calc.paperWidthMm), maxH / Math.max(1, calc.paperHeightMm));
  }, [calc.paperWidthMm, calc.paperHeightMm]);

  const toggleProductSelection = (p: Product) => {
    setSelectedCopies((prev) => {
      const next = { ...prev };
      if ((next[p.id] ?? 0) > 0) delete next[p.id];
      else next[p.id] = Math.max(1, p.copies || 1);
      return next;
    });
  };

  const updateProductCopyQty = (id: string, qty: number) => {
    setSelectedCopies((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.floor(qty) || 0),
    }));
  };

  const handleRefreshPrinters = () => {
    setStatusMessage(
      `${DEFAULT_PRINTER_PROFILES.length} printer profiles available. In your browser print dialog, verify Scale is set to 100% (Default) and Margins to None.`
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT: Print Setup & Product Queue */}
      <div className="xl:col-span-5 space-y-4">
        <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
              PRINT &amp; PAGE SETUP
            </h3>
            <button
              type="button"
              onClick={handleRefreshPrinters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#98702B] dark:text-[#D5AD5B] hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh printers
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1">
              Printer Profile &amp; Hardware Margins
            </label>
            <select
              value={printer.id}
              onChange={(e) => onSelectPrinter(e.target.value)}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-xs text-[#20242B] dark:text-white"
            >
              {DEFAULT_PRINTER_PROFILES.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#77808C] dark:text-slate-400 mt-1">
              {printer.driverNote}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1">
                Paper Size
              </label>
              <select
                value={sheetLayout.paperPreset}
                onChange={(e) =>
                  onUpdateSheetLayout({ ...sheetLayout, paperPreset: e.target.value as PaperPreset })
                }
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs"
              >
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="A5">A5 (148 × 210 mm)</option>
                <option value="Letter">Letter (215.9 × 279.4 mm)</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1">
                Orientation
              </label>
              <select
                value={sheetLayout.pageOrientation}
                onChange={(e) =>
                  onUpdateSheetLayout({
                    ...sheetLayout,
                    pageOrientation: e.target.value as PageOrientation,
                  })
                }
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
          </div>

          {/* Independent Page Margins (mm) */}
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1">
              Page Margins (mm) — Top / Bottom / Left / Right
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { k: 'marginTopMm', l: 'Top' },
                  { k: 'marginBottomMm', l: 'Bot' },
                  { k: 'marginLeftMm', l: 'Left' },
                  { k: 'marginRightMm', l: 'Right' },
                ] as const
              ).map(({ k, l }) => (
                <div key={k}>
                  <span className="text-[10px] text-[#77808C]">{l}</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={sheetLayout[k]}
                    onChange={(e) =>
                      onUpdateSheetLayout({
                        ...sheetLayout,
                        [k]: Math.max(0, Number.parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Grid Mode & Starting Slot */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1">
                Starting Label Slot (Partial Sheet)
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, calc.labelsPerSheet)}
                value={sheetLayout.startPosition}
                onChange={(e) =>
                  onUpdateSheetLayout({
                    ...sheetLayout,
                    startPosition: Math.max(1, Number.parseInt(e.target.value || '1', 10)),
                  })
                }
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1">
                Print Scale
              </label>
              <select
                value={sheetLayout.scaleMode}
                onChange={(e) =>
                  onUpdateSheetLayout({
                    ...sheetLayout,
                    scaleMode: e.target.value as 'actual' | 'fit',
                  })
                }
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs"
              >
                <option value="actual">Actual size (100%)</option>
                <option value="fit">Fit to page (not recommended)</option>
              </select>
            </div>
          </div>

          {/* Grid Override */}
          <div className="space-y-2 pt-2 border-t border-[#E6E8EB] dark:border-[#2E3440]">
            <label className="inline-flex items-center gap-2 text-xs text-[#20242B] dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={!sheetLayout.autoGrid}
                onChange={(e) =>
                  onUpdateSheetLayout({
                    ...sheetLayout,
                    autoGrid: !e.target.checked,
                    manualColumns: Math.max(1, calc.autoColumns || 1),
                    manualRows: Math.max(1, calc.autoRows || 1),
                  })
                }
                className="accent-[#C69A43]"
              />
              Manual rows &amp; columns override
            </label>
            {!sheetLayout.autoGrid && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[#77808C]">Columns</label>
                  <input
                    type="number"
                    min={1}
                    value={sheetLayout.manualColumns}
                    onChange={(e) =>
                      onUpdateSheetLayout({
                        ...sheetLayout,
                        manualColumns: Math.max(1, Number.parseInt(e.target.value || '1', 10)),
                      })
                    }
                    className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#77808C]">Rows</label>
                  <input
                    type="number"
                    min={1}
                    value={sheetLayout.manualRows}
                    onChange={(e) =>
                      onUpdateSheetLayout({
                        ...sheetLayout,
                        manualRows: Math.max(1, Number.parseInt(e.target.value || '1', 10)),
                      })
                    }
                    className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Errors & Hardware Margin Warnings */}
          {calc.errors.map((err, i) => (
            <div
              key={i}
              className="p-2.5 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{err}</span>
            </div>
          ))}
          {calc.warnings.map((warn, i) => (
            <div
              key={i}
              className="p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{warn}</span>
            </div>
          ))}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={!calc.valid || printItems.length === 0}
              onClick={() => {
                setStatusMessage(
                  `Printing ${totalLabelsQueued} label(s) across ${sheets.length} sheet(s) at 100% scale. Select "Save as PDF" in your printer dialog for vector PDF output.`
                );
                onTriggerPrint('labels', printItems);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#C69A43] hover:bg-[#b58b38] disabled:opacity-45 text-[#20242B] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print Labels / Save PDF
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusMessage(
                  'Opened 100 mm × 100 mm Calibration Test Page. Measure printed rule with a physical ruler to confirm 100% scale.'
                );
                onTriggerPrint('calibration', printItems);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] hover:bg-[#E2E5EA] text-[#20242B] dark:text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Ruler className="w-3.5 h-3.5" />
              Calibration Test Page
            </button>
          </div>
          <p className="text-[11px] text-[#77808C] dark:text-slate-400">{statusMessage}</p>
        </div>

        {/* Select Products & Copies */}
        <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
              PRINT QUEUE ({totalLabelsQueued} LABELS)
            </h4>
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const allSelected = products.every((p) => (selectedCopies[p.id] ?? 0) > 0);
                  if (allSelected) {
                    setSelectedCopies({});
                  } else {
                    const next: Record<string, number> = {};
                    products.forEach((p) => {
                      next[p.id] = Math.max(1, p.copies || 1);
                    });
                    setSelectedCopies(next);
                  }
                }}
                className="text-xs font-semibold text-[#98702B] dark:text-[#D5AD5B] cursor-pointer"
              >
                Toggle all
              </button>
            )}
          </div>

          {products.length === 0 ? (
            <div className="text-xs text-[#77808C] py-3">
              Save at least one product in the Products tab to queue labels for printing.
            </div>
          ) : (
            <div className="divide-y divide-[#E6E8EB] dark:divide-[#2E3440] max-h-64 overflow-y-auto">
              {products.map((p) => {
                const qty = selectedCopies[p.id] ?? 0;
                const checked = qty > 0;
                return (
                  <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProductSelection(p)}
                        className="accent-[#C69A43]"
                      />
                      <span className="truncate font-medium text-[#20242B] dark:text-white">
                        {p.englishName}
                      </span>
                    </label>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-[#77808C]">Copies</span>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={qty}
                        onChange={(e) => updateProductCopyQty(p.id, Number(e.target.value))}
                        className="w-16 rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-1 text-xs font-mono-tabular text-right"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Live Multi-Sheet Physical Preview & Summary */}
      <div className="xl:col-span-7 space-y-4">
        <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[#20242B] dark:text-white tabular-nums">
              {paper.label} · {calc.valid ? `${calc.columns} × ${calc.rows} (${calc.labelsPerSheet}/sheet)` : 'Layout error'}
            </div>
            <div className="text-xs text-[#77808C] dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                {calc.printableAreaValid ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4E7B5C]" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                )}
                {calc.printableAreaValid ? 'Hardware margins verified' : 'Check hardware margins'}
              </span>
              <span>·</span>
              <span className="font-semibold text-[#4E7B5C] dark:text-emerald-400">
                Scale: {sheetLayout.scaleMode === 'actual' ? '100% Actual Size' : 'Fit (Warning)'}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <FileDown className="w-3.5 h-3.5" />
                Sinhala/Tamil vector PDF ready
              </span>
            </div>
          </div>

          {sheets.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={previewPageIdx <= 0}
                onClick={() => setPreviewPageIdx((i) => Math.max(0, i - 1))}
                className="p-1.5 rounded bg-[#F0F1F3] dark:bg-[#2E3440] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-tabular font-semibold">
                Sheet {Math.min(previewPageIdx + 1, sheets.length)} / {sheets.length}
              </span>
              <button
                type="button"
                disabled={previewPageIdx >= sheets.length - 1}
                onClick={() => setPreviewPageIdx((i) => Math.min(sheets.length - 1, i + 1))}
                className="p-1.5 rounded bg-[#F0F1F3] dark:bg-[#2E3440] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Sheet Canvas */}
        <div className="rounded-lg bg-[#E9EBEE] dark:bg-[#14171D] border border-[#D9DDE2] dark:border-[#2E3440] p-6 flex flex-col items-center justify-center min-h-[540px] overflow-auto">
          <div
            style={{
              width: `${roundPrecision(calc.paperWidthMm * previewScalePxPerMm, 1)}px`,
              height: `${roundPrecision(calc.paperHeightMm * previewScalePxPerMm, 1)}px`,
            }}
            className="bg-white relative shadow-md border border-[#C6CBD2] shrink-0"
          >
            {/* Printer Hardware Printable Boundary */}
            <div
              style={{
                top: `${printer.minMarginTopMm * previewScalePxPerMm}px`,
                bottom: `${printer.minMarginBottomMm * previewScalePxPerMm}px`,
                left: `${printer.minMarginLeftMm * previewScalePxPerMm}px`,
                right: `${printer.minMarginRightMm * previewScalePxPerMm}px`,
              }}
              className="absolute border border-dashed border-sky-400/70 pointer-events-none"
              title="Printer hardware printable area"
            />

            {currentSheet ? (
              currentSheet.slots.map((slot) => {
                const prod = slot.productId ? productMap.get(slot.productId) ?? null : null;
                return (
                  <div
                    key={slot.slotIndex}
                    style={{
                      position: 'absolute',
                      left: `${slot.xMm * previewScalePxPerMm}px`,
                      top: `${slot.yMm * previewScalePxPerMm}px`,
                      width: `${calc.effectiveLabelWidthMm * previewScalePxPerMm}px`,
                      height: `${calc.effectiveLabelHeightMm * previewScalePxPerMm}px`,
                    }}
                  >
                    {prod ? (
                      <LabelRenderer
                        template={activeTemplate}
                        product={prod}
                        mode="preview"
                        pxPerMm={previewScalePxPerMm}
                        overrideWidthMm={calc.effectiveLabelWidthMm}
                        overrideHeightMm={calc.effectiveLabelHeightMm}
                        enableBarcode={settings.barcodeEnabled}
                        enableQr={settings.qrEnabled}
                      />
                    ) : (
                      <div className="w-full h-full border border-dashed border-neutral-300 bg-neutral-50/70 flex items-center justify-center text-[10px] font-mono-tabular text-neutral-400">
                        {currentSheet.pageNumber === 1 && slot.slotIndex < sheetLayout.startPosition
                          ? `Skip #${slot.slotIndex}`
                          : `#${slot.slotIndex}`}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs text-neutral-500">
                Select products and copies on the left to preview the sheet layout.
              </div>
            )}
          </div>
          <div className="mt-3 text-[11px] text-[#77808C] dark:text-slate-400 text-center">
            Dashed blue boundary marks hardware printable area · Partial-sheet start slot #{sheetLayout.startPosition}
          </div>
        </div>
      </div>
    </div>
  );
};
