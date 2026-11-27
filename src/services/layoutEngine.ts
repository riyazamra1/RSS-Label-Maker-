import {
  DimensionUnit,
  PaperPreset,
  PrinterProfile,
  SheetLayoutSettings,
} from '../types';

export interface PaperDimensions {
  widthMm: number;
  heightMm: number;
  label: string;
}

export interface LayoutCalculationResult {
  valid: boolean;
  paperWidthMm: number;
  paperHeightMm: number;
  usableWidthMm: number;
  usableHeightMm: number;
  effectiveLabelWidthMm: number;
  effectiveLabelHeightMm: number;
  autoColumns: number;
  autoRows: number;
  columns: number;
  rows: number;
  labelsPerSheet: number;
  errors: string[];
  warnings: string[];
  printableAreaValid: boolean;
}

export interface SheetSlot {
  slotIndex: number; // 1-based slot on sheet
  row: number; // 0-based
  col: number; // 0-based
  xMm: number;
  yMm: number;
  productId: string | null;
  copyNumber?: number;
  totalCopies?: number;
}

export interface PrintSheetPage {
  pageNumber: number;
  slots: SheetSlot[];
}

export const PAPER_PRESETS: Record<
  Exclude<PaperPreset, 'Custom'>,
  { widthMm: number; heightMm: number; label: string }
> = {
  A4: { widthMm: 210, heightMm: 297, label: 'A4 — 210 × 297 mm' },
  A5: { widthMm: 148, heightMm: 210, label: 'A5 — 148 × 210 mm' },
  Letter: { widthMm: 215.9, heightMm: 279.4, label: 'Letter — 215.9 × 279.4 mm' },
};

export const DEFAULT_PRINTER_PROFILES: PrinterProfile[] = [
  {
    id: 'system-a4-laser',
    name: 'System Default Printer (A4 Laser / Inkjet)',
    driverNote: 'Standard 4.2 mm hardware non-printable margin on all edges.',
    minMarginTopMm: 4.2,
    minMarginBottomMm: 4.2,
    minMarginLeftMm: 4.2,
    minMarginRightMm: 4.2,
    maxPaperWidthMm: 216,
    maxPaperHeightMm: 356,
    supportsCustomSize: true,
  },
  {
    id: 'borderless-photo',
    name: 'Inkjet Borderless Sheet Printer',
    driverNote: 'Supports full-bleed 0 mm margins up to A4 / Letter.',
    minMarginTopMm: 0,
    minMarginBottomMm: 0,
    minMarginLeftMm: 0,
    minMarginRightMm: 0,
    maxPaperWidthMm: 216,
    maxPaperHeightMm: 297,
    supportsCustomSize: true,
  },
  {
    id: 'thermal-label-4x6',
    name: 'Direct Thermal Label Printer (104 mm max width)',
    driverNote: '2 mm minimum side/vertical margin; maximum roll width 104 mm.',
    minMarginTopMm: 2,
    minMarginBottomMm: 2,
    minMarginLeftMm: 2,
    minMarginRightMm: 2,
    maxPaperWidthMm: 104,
    maxPaperHeightMm: 300,
    supportsCustomSize: true,
  },
  {
    id: 'pdf-virtual',
    name: 'Save as PDF (Browser Vector PDF)',
    driverNote: 'Vector PDF output preserving Sinhala & Tamil shaping at 100% scale.',
    minMarginTopMm: 0,
    minMarginBottomMm: 0,
    minMarginLeftMm: 0,
    minMarginRightMm: 0,
    maxPaperWidthMm: 420,
    maxPaperHeightMm: 594,
    supportsCustomSize: true,
  },
];

export function mmToUnit(mm: number, unit: DimensionUnit): number {
  return unit === 'cm' ? roundPrecision(mm / 10, 3) : roundPrecision(mm, 2);
}

export function unitToMm(val: number, unit: DimensionUnit): number {
  return unit === 'cm' ? roundPrecision(val * 10, 2) : roundPrecision(val, 2);
}

export function roundPrecision(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function getPaperDimensions(settings: SheetLayoutSettings): PaperDimensions {
  let baseWidth: number;
  let baseHeight: number;
  let label: string;

  if (settings.paperPreset === 'Custom') {
    baseWidth = settings.customPaperWidthMm;
    baseHeight = settings.customPaperHeightMm;
    label = `Custom — ${roundPrecision(baseWidth, 1)} × ${roundPrecision(baseHeight, 1)} mm`;
  } else {
    const preset = PAPER_PRESETS[settings.paperPreset];
    baseWidth = preset.widthMm;
    baseHeight = preset.heightMm;
    label = preset.label;
  }

  if (settings.pageOrientation === 'landscape') {
    return {
      widthMm: baseHeight,
      heightMm: baseWidth,
      label: `${settings.paperPreset} Landscape (${roundPrecision(baseHeight, 1)} × ${roundPrecision(baseWidth, 1)} mm)`,
    };
  }

  return {
    widthMm: baseWidth,
    heightMm: baseHeight,
    label,
  };
}

/**
 * Pure physical geometry engine per REQUIREMENTS.md §6:
 * columns = floor((W - L - R + gx) / (w + gx))
 * rows    = floor((H - T - B + gy) / (h + gy))
 * Plus validation against printer hardware margins and paper capabilities.
 */
export function calculateSheetLayout(
  settings: SheetLayoutSettings,
  printer?: PrinterProfile
): LayoutCalculationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const paper = getPaperDimensions(settings);
  const W = paper.widthMm;
  const H = paper.heightMm;
  const L = settings.marginLeftMm;
  const R = settings.marginRightMm;
  const T = settings.marginTopMm;
  const B = settings.marginBottomMm;
  const gx = settings.gapHorizontalMm;
  const gy = settings.gapVerticalMm;

  const effectiveLabelWidthMm =
    settings.labelOrientation === 'vertical'
      ? settings.labelHeightMm
      : settings.labelWidthMm;
  const effectiveLabelHeightMm =
    settings.labelOrientation === 'vertical'
      ? settings.labelWidthMm
      : settings.labelHeightMm;

  if (!Number.isFinite(W) || W <= 0 || !Number.isFinite(H) || H <= 0) {
    errors.push('Paper width and height must be positive numbers.');
  }
  if (
    !Number.isFinite(effectiveLabelWidthMm) ||
    effectiveLabelWidthMm <= 0 ||
    !Number.isFinite(effectiveLabelHeightMm) ||
    effectiveLabelHeightMm <= 0
  ) {
    errors.push('Label width and height must be positive dimensions in millimetres.');
  }
  if (L < 0 || R < 0 || T < 0 || B < 0) {
    errors.push('Page margins cannot be negative.');
  }
  if (gx < 0 || gy < 0) {
    errors.push('Horizontal and vertical gaps cannot be negative.');
  }

  const usableWidthMm = roundPrecision(W - L - R, 3);
  const usableHeightMm = roundPrecision(H - T - B, 3);

  if (usableWidthMm <= 0 || usableHeightMm <= 0) {
    errors.push('Margins exceed the configured paper dimensions.');
  }

  let autoColumns = 0;
  let autoRows = 0;

  if (errors.length === 0) {
    autoColumns = Math.floor((W - L - R + gx) / (effectiveLabelWidthMm + gx));
    autoRows = Math.floor((H - T - B + gy) / (effectiveLabelHeightMm + gy));
  }

  let columns = autoColumns;
  let rows = autoRows;

  if (!settings.autoGrid && errors.length === 0) {
    const reqCols = Math.floor(settings.manualColumns);
    const reqRows = Math.floor(settings.manualRows);

    if (reqCols < 1 || reqRows < 1) {
      errors.push('Manual rows and columns must be at least 1.');
    } else {
      const neededWidth = reqCols * effectiveLabelWidthMm + (reqCols - 1) * gx;
      const neededHeight = reqRows * effectiveLabelHeightMm + (reqRows - 1) * gy;

      if (neededWidth > usableWidthMm + 0.001) {
        errors.push(
          `Manual columns (${reqCols}) require ${roundPrecision(neededWidth, 1)} mm, exceeding usable page width (${roundPrecision(usableWidthMm, 1)} mm).`
        );
      }
      if (neededHeight > usableHeightMm + 0.001) {
        errors.push(
          `Manual rows (${reqRows}) require ${roundPrecision(neededHeight, 1)} mm, exceeding usable page height (${roundPrecision(usableHeightMm, 1)} mm).`
        );
      }

      if (errors.length === 0) {
        columns = reqCols;
        rows = reqRows;
      }
    }
  }

  if (errors.length === 0 && (columns < 1 || rows < 1)) {
    errors.push(
      `A ${roundPrecision(effectiveLabelWidthMm, 1)} × ${roundPrecision(effectiveLabelHeightMm, 1)} mm label does not fit inside the usable sheet area (${roundPrecision(usableWidthMm, 1)} × ${roundPrecision(usableHeightMm, 1)} mm).`
    );
  }

  let printableAreaValid = true;
  if (printer) {
    if (W > printer.maxPaperWidthMm + 0.1 || H > printer.maxPaperHeightMm + 0.1) {
      printableAreaValid = false;
      warnings.push(
        `${printer.name} supports up to ${printer.maxPaperWidthMm} × ${printer.maxPaperHeightMm} mm. Configured paper (${roundPrecision(W, 1)} × ${roundPrecision(H, 1)} mm) exceeds printer capability.`
      );
    }
    if (
      L < printer.minMarginLeftMm ||
      R < printer.minMarginRightMm ||
      T < printer.minMarginTopMm ||
      B < printer.minMarginBottomMm
    ) {
      printableAreaValid = false;
      warnings.push(
        `Configured margins are smaller than ${printer.name}'s minimum hardware margins (T:${printer.minMarginTopMm}, B:${printer.minMarginBottomMm}, L:${printer.minMarginLeftMm}, R:${printer.minMarginRightMm} mm). Edge content may be clipped by hardware.`
      );
    }
  }

  if (settings.scaleMode === 'fit') {
    warnings.push(
      'Fit-to-page scaling is selected. Physical label dimensions will NOT print at 100% actual size. Use Actual size (100%) for pre-cut label sheets.'
    );
  }

  const labelsPerSheet = errors.length === 0 ? columns * rows : 0;

  if (labelsPerSheet > 0 && settings.startPosition > labelsPerSheet) {
    warnings.push(
      `Starting position (${settings.startPosition}) exceeds labels per sheet (${labelsPerSheet}); it will be clamped to slot ${labelsPerSheet}.`
    );
  }

  return {
    valid: errors.length === 0 && labelsPerSheet > 0,
    paperWidthMm: W,
    paperHeightMm: H,
    usableWidthMm,
    usableHeightMm,
    effectiveLabelWidthMm,
    effectiveLabelHeightMm,
    autoColumns,
    autoRows,
    columns,
    rows,
    labelsPerSheet,
    errors,
    warnings,
    printableAreaValid,
  };
}

export function buildPrintSheets(
  items: Array<{ productId: string; copies: number }>,
  settings: SheetLayoutSettings,
  calc: LayoutCalculationResult
): PrintSheetPage[] {
  if (!calc.valid || calc.labelsPerSheet <= 0) return [];

  const queue: Array<{ productId: string; copyNumber: number; totalCopies: number }> = [];
  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.copies));
    for (let i = 1; i <= qty; i++) {
      queue.push({ productId: item.productId, copyNumber: i, totalCopies: qty });
    }
  }

  if (queue.length === 0) return [];

  const startSlot = Math.min(Math.max(1, Math.floor(settings.startPosition)), calc.labelsPerSheet);
  const pages: PrintSheetPage[] = [];
  let queueIdx = 0;
  let pageNumber = 1;

  while (queueIdx < queue.length) {
    const slots: SheetSlot[] = [];
    for (let row = 0; row < calc.rows; row++) {
      for (let col = 0; col < calc.columns; col++) {
        const slotIndex = row * calc.columns + col + 1;
        const xMm = roundPrecision(
          settings.marginLeftMm + col * (calc.effectiveLabelWidthMm + settings.gapHorizontalMm),
          3
        );
        const yMm = roundPrecision(
          settings.marginTopMm + row * (calc.effectiveLabelHeightMm + settings.gapVerticalMm),
          3
        );

        const isSkippedOnFirstPage = pageNumber === 1 && slotIndex < startSlot;
        if (isSkippedOnFirstPage || queueIdx >= queue.length) {
          slots.push({
            slotIndex,
            row,
            col,
            xMm,
            yMm,
            productId: null,
          });
        } else {
          const entry = queue[queueIdx++];
          slots.push({
            slotIndex,
            row,
            col,
            xMm,
            yMm,
            productId: entry.productId,
            copyNumber: entry.copyNumber,
            totalCopies: entry.totalCopies,
          });
        }
      }
    }
    pages.push({ pageNumber, slots });
    pageNumber++;
  }

  return pages;
}

export function computePerPiecePrice(
  boxPrice: string,
  piecesPerBox: number,
  mode: 'auto' | 'manual',
  manualValue: string
): { display: string; error?: string } {
  if (mode === 'manual') {
    return { display: manualValue.trim() };
  }
  const numericBox = Number.parseFloat(boxPrice.replace(/,/g, ''));
  if (!Number.isFinite(piecesPerBox) || piecesPerBox <= 0) {
    return { display: '', error: 'Pieces per Box must be greater than 0 for automatic calculation.' };
  }
  if (!Number.isFinite(numericBox) || numericBox < 0) {
    return { display: '' };
  }
  const perPiece = numericBox / piecesPerBox;
  return { display: perPiece.toFixed(2) };
}
