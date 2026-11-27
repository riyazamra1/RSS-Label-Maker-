import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Edit3,
  Languages,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AppSettings,
  CompanyProfile,
  PRODUCT_CATEGORIES,
  Product,
  TranslationCacheEntry,
  WEIGHT_UNITS,
  WeightUnit,
} from '../types';
import { createBlankProduct, generateId } from '../services/storage';
import { computePerPiecePrice } from '../services/layoutEngine';
import { requestProductNameTransliteration } from '../services/transliteration';

interface ProductsPageProps {
  products: Product[];
  companies: CompanyProfile[];
  settings: AppSettings;
  translationCache: TranslationCacheEntry[];
  draftProduct: Product;
  onDraftChange: (draft: Product) => void;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onDuplicateProduct: (product: Product) => void;
  onOpenInDesigner: (productId: string) => void;
  onRecordTransliteration: (entry?: TranslationCacheEntry, consumedFreeUse?: boolean) => void;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({
  products,
  companies,
  settings,
  translationCache,
  draftProduct,
  onDraftChange,
  onSaveProduct,
  onDeleteProduct,
  onDuplicateProduct,
  onOpenInDesigner,
  onRecordTransliteration,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [status, setStatus] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );
  const [isTransliterating, setIsTransliterating] = useState(false);
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    sinhala: string;
    tamil: string;
    fromCache: boolean;
  } | null>(null);

  const importCompanies = useMemo(
    () => companies.filter((c) => c.role === 'import' || c.role === 'both'),
    [companies]
  );
  const distributeCompanies = useMemo(
    () => companies.filter((c) => c.role === 'distribute' || c.role === 'both'),
    [companies]
  );

  const updateDraft = (patch: Partial<Product>) => {
    onDraftChange({ ...draftProduct, ...patch });
  };

  const handleSelectImportCompany = (companyId: string) => {
    const found = companies.find((c) => c.id === companyId);
    if (!found) {
      updateDraft({ importByCompanyId: '' });
      return;
    }
    updateDraft({
      importByCompanyId: found.id,
      importByName: found.name,
      importByAddress: found.address,
    });
  };

  const handleSelectDistributeCompany = (companyId: string) => {
    const found = companies.find((c) => c.id === companyId);
    if (!found) {
      updateDraft({ distributedByCompanyId: '' });
      return;
    }
    updateDraft({
      distributedByCompanyId: found.id,
      distributedByName: found.name,
      distributedByAddress: found.address,
    });
  };

  const handleTransliterate = async () => {
    setStatus(null);
    if (!draftProduct.englishName.trim()) {
      setStatus({
        text: 'Enter an English product name before requesting automatic transliteration.',
        type: 'error',
      });
      return;
    }

    setIsTransliterating(true);
    try {
      const { result, newCacheEntry } = await requestProductNameTransliteration({
        englishText: draftProduct.englishName,
        cache: translationCache,
        settings,
      });

      if (newCacheEntry || result.consumedFreeUse) {
        onRecordTransliteration(newCacheEntry, result.consumedFreeUse);
      }

      const hasManualEdits =
        (draftProduct.sinhalaManuallyEdited && draftProduct.sinhalaName.trim() !== '') ||
        (draftProduct.tamilManuallyEdited && draftProduct.tamilName.trim() !== '');

      if (hasManualEdits) {
        setPendingOverwrite({
          sinhala: result.sinhala,
          tamil: result.tamil,
          fromCache: result.fromCache,
        });
        return;
      }

      updateDraft({
        sinhalaName: result.sinhala,
        tamilName: result.tamil,
        sinhalaManuallyEdited: false,
        tamilManuallyEdited: false,
      });
      setStatus({
        text: result.fromCache
          ? 'Loaded Sinhala & Tamil transliteration from local cache (0 free uses consumed).'
          : settings.isPremiumActive
          ? 'Generated Sinhala & Tamil transliteration (Premium) and cached locally.'
          : 'Generated Sinhala & Tamil transliteration and cached locally.',
        type: 'success',
      });
    } catch (err) {
      setStatus({
        text: err instanceof Error ? err.message : 'Transliteration request failed.',
        type: 'error',
      });
    } finally {
      setIsTransliterating(false);
    }
  };

  const confirmOverwriteManualNames = () => {
    if (!pendingOverwrite) return;
    updateDraft({
      sinhalaName: pendingOverwrite.sinhala,
      tamilName: pendingOverwrite.tamil,
      sinhalaManuallyEdited: false,
      tamilManuallyEdited: false,
    });
    setStatus({
      text: pendingOverwrite.fromCache
        ? 'Applied cached Sinhala & Tamil transliteration.'
        : 'Replaced manual edits with transliterated Sinhala & Tamil names.',
      type: 'success',
    });
    setPendingOverwrite(null);
  };

  const perPieceCalc = computePerPiecePrice(
    draftProduct.boxPrice,
    draftProduct.piecesPerBox,
    draftProduct.perPiecePricingMode,
    draftProduct.manualPerPiecePrice
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftProduct.englishName.trim()) {
      setStatus({ text: 'Enter an English product name before saving.', type: 'error' });
      return;
    }
    if (
      draftProduct.showPerPiecePrice &&
      draftProduct.perPiecePricingMode === 'auto' &&
      (!Number.isFinite(draftProduct.piecesPerBox) || draftProduct.piecesPerBox <= 0)
    ) {
      setStatus({
        text: 'Pieces per Box must be a positive whole number (> 0) for automatic per-piece pricing.',
        type: 'error',
      });
      return;
    }

    const now = new Date().toISOString();
    const record: Product = {
      ...draftProduct,
      id: editingId ?? generateId('prod'),
      englishName: draftProduct.englishName.trim(),
      sinhalaName: draftProduct.sinhalaName.trim(),
      tamilName: draftProduct.tamilName.trim(),
      copies: Math.max(1, Math.floor(Number(draftProduct.copies) || 1)),
      piecesPerBox: Math.max(1, Math.floor(Number(draftProduct.piecesPerBox) || 1)),
      createdAt: editingId ? draftProduct.createdAt : now,
      updatedAt: now,
    };

    onSaveProduct(record);
    setStatus({
      text: editingId
        ? `Updated "${record.englishName}" and synced to live preview.`
        : `Saved "${record.englishName}" to local product database.`,
      type: 'success',
    });
    setEditingId(null);
    onDraftChange(createBlankProduct());
  };

  const handleEditExisting = (p: Product) => {
    setEditingId(p.id);
    onDraftChange({ ...p });
    setStatus({ text: `Editing "${p.englishName}".`, type: 'info' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetForm = () => {
    setEditingId(null);
    onDraftChange(createBlankProduct());
    setStatus(null);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.englishName.toLowerCase().includes(q) ||
        p.sinhalaName.toLowerCase().includes(q) ||
        p.tamilName.toLowerCase().includes(q) ||
        p.batch.toLowerCase().includes(q) ||
        p.importByName.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const freeRemaining = Math.max(
    0,
    settings.transliterationFreeLimit - settings.transliterationFreeUsesUsed
  );

  return (
    <div className="space-y-5">
      {/* Product Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EB] dark:border-[#2E3440] pb-3">
          <div>
            <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
              {editingId ? 'EDIT PRODUCT DETAILS' : 'NEW PRODUCT DETAILS'}
            </h3>
            <p className="text-xs text-[#77808C] dark:text-slate-400 mt-0.5">
              Manual Sinhala &amp; Tamil entry is always free and works offline.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-medium text-[#20242B] dark:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {editingId ? 'Cancel edit' : 'Clear form'}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {editingId ? 'Update Product' : 'Save Product'}
            </button>
          </div>
        </div>

        {/* Row 1: Category & Multilingual Product Names */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Category (required)
            </label>
            <select
              value={draftProduct.category}
              onChange={(e) => updateDraft({ category: e.target.value })}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Product Name — English <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={draftProduct.englishName}
              onChange={(e) => updateDraft({ englishName: e.target.value })}
              placeholder="e.g. Milk Chocolate Bar"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#4A525E] dark:text-slate-300">
                Product Name — Sinhala
              </label>
              {draftProduct.sinhalaManuallyEdited && (
                <span className="text-[10px] text-[#98702B] dark:text-[#D5AD5B]">Manual edit</span>
              )}
            </div>
            <input
              type="text"
              value={draftProduct.sinhalaName}
              onChange={(e) =>
                updateDraft({ sinhalaName: e.target.value, sinhalaManuallyEdited: true })
              }
              placeholder="සිංහල නම (editable offline)"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#4A525E] dark:text-slate-300">
                Product Name — Tamil
              </label>
              {draftProduct.tamilManuallyEdited && (
                <span className="text-[10px] text-[#98702B] dark:text-[#D5AD5B]">Manual edit</span>
              )}
            </div>
            <input
              type="text"
              value={draftProduct.tamilName}
              onChange={(e) =>
                updateDraft({ tamilName: e.target.value, tamilManuallyEdited: true })
              }
              placeholder="தமிழ் பெயர் (editable offline)"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
        </div>

        {/* Explicit Transliterate Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-3.5 rounded-md bg-[#F9FAFB] dark:bg-[#161920] border border-[#E6E8EB] dark:border-[#2E3440]">
          <div className="text-xs text-[#4A525E] dark:text-slate-300">
            <span className="font-semibold">Automatic Script Transliteration</span>
            <span className="mx-2 text-[#AEB4BD]">·</span>
            {settings.isPremiumActive ? (
              <span className="text-[#4E7B5C] dark:text-emerald-400 font-medium">
                Premium Active (Unlimited)
              </span>
            ) : (
              <span className="tabular-nums">
                {freeRemaining} of {settings.transliterationFreeLimit} free uses remaining
              </span>
            )}
            <span className="mx-2 text-[#AEB4BD]">·</span>
            <span className="tabular-nums text-[#77808C] dark:text-slate-400">
              {translationCache.length} cached
            </span>
          </div>
          <button
            type="button"
            disabled={isTransliterating}
            onClick={handleTransliterate}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#20242B] dark:bg-[#C69A43] text-white dark:text-[#20242B] hover:opacity-90 text-xs font-semibold transition-opacity cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5" />
            {isTransliterating ? 'Transliterating…' : 'Transliterate to Sinhala & Tamil'}
          </button>
        </div>

        {/* Manual Overwrite Confirmation */}
        {pendingOverwrite && (
          <div className="p-3.5 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-900 dark:text-amber-200">
              <div className="font-semibold">Confirm overwriting manually edited names</div>
              <div className="mt-1">
                New suggestion: <strong>{pendingOverwrite.sinhala}</strong> ·{' '}
                <strong>{pendingOverwrite.tamil}</strong>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPendingOverwrite(null)}
                className="px-3 py-1.5 rounded-md bg-white dark:bg-[#252A34] border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-900 dark:text-amber-200 cursor-pointer"
              >
                Keep manual edits
              </button>
              <button
                type="button"
                onClick={confirmOverwriteManualNames}
                className="px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs font-semibold cursor-pointer"
              >
                Replace values
              </button>
            </div>
          </div>
        )}

        {/* Row 2: M.F.D, EXP.D, B.No, N.Wt — Four Independent Print on Pack checkboxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              M.F.D (Manufacture Date)
            </label>
            <input
              type="text"
              value={draftProduct.mfd}
              onChange={(e) => updateDraft({ mfd: e.target.value })}
              placeholder="YYYY-MM-DD"
              disabled={draftProduct.printMfdOnPack}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] disabled:bg-[#F0F1F3] dark:disabled:bg-[#252A34] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#4A525E] dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draftProduct.printMfdOnPack}
                onChange={(e) => updateDraft({ printMfdOnPack: e.target.checked })}
                className="accent-[#C69A43] rounded"
              />
              Print on Pack
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              EXP.D (Expiry Date)
            </label>
            <input
              type="text"
              value={draftProduct.expiry}
              onChange={(e) => updateDraft({ expiry: e.target.value })}
              placeholder="YYYY-MM-DD"
              disabled={draftProduct.printExpiryOnPack}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] disabled:bg-[#F0F1F3] dark:disabled:bg-[#252A34] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#4A525E] dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draftProduct.printExpiryOnPack}
                onChange={(e) => updateDraft({ printExpiryOnPack: e.target.checked })}
                className="accent-[#C69A43] rounded"
              />
              Print on Pack
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              B.No (Batch Number)
            </label>
            <input
              type="text"
              value={draftProduct.batch}
              onChange={(e) => updateDraft({ batch: e.target.value })}
              placeholder="e.g. BT-2026-01"
              disabled={draftProduct.printBatchOnPack}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] disabled:bg-[#F0F1F3] dark:disabled:bg-[#252A34] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
            <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#4A525E] dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draftProduct.printBatchOnPack}
                onChange={(e) => updateDraft({ printBatchOnPack: e.target.checked })}
                className="accent-[#C69A43] rounded"
              />
              Print on Pack
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              N.Wt (Net Weight / Volume)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={draftProduct.netWeightValue}
                onChange={(e) => updateDraft({ netWeightValue: e.target.value })}
                placeholder="e.g. 250"
                disabled={draftProduct.printNetWeightOnPack}
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] disabled:bg-[#F0F1F3] dark:disabled:bg-[#252A34] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
              />
              <select
                value={draftProduct.netWeightUnit}
                disabled={draftProduct.printNetWeightOnPack}
                onChange={(e) => updateDraft({ netWeightUnit: e.target.value as WeightUnit })}
                className="w-20 shrink-0 rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
              >
                {WEIGHT_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#4A525E] dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draftProduct.printNetWeightOnPack}
                onChange={(e) => updateDraft({ printNetWeightOnPack: e.target.checked })}
                className="accent-[#C69A43] rounded"
              />
              Print on Pack
            </label>
          </div>
        </div>

        {/* Row 3: Nutrition Values (Sugar, Salt, Fat) */}
        <div>
          <div className="text-[11px] font-bold tracking-wider text-[#77808C] dark:text-slate-400 mb-2.5">
            NUTRITION VALUES PER 100G (OPTIONAL — NO PRE-FILLED DEFAULTS)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#C94343] mb-1">
                  Sugar (සීනි · சர்க்கரை)
                </label>
                <input
                  type="text"
                  value={draftProduct.sugar.value}
                  onChange={(e) =>
                    updateDraft({ sugar: { ...draftProduct.sugar, value: e.target.value } })
                  }
                  placeholder="Numeric value"
                  className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#C94343]"
                />
              </div>
              <input
                type="text"
                value={draftProduct.sugar.unit}
                onChange={(e) =>
                  updateDraft({ sugar: { ...draftProduct.sugar, unit: e.target.value } })
                }
                aria-label="Sugar unit"
                className="w-24 rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-[#F9FAFB] dark:bg-[#161920] px-2.5 py-2 text-xs text-[#4A525E] dark:text-slate-300"
              />
            </div>

            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#458A58] mb-1">
                  Salt (ලුණු · உப்பு)
                </label>
                <input
                  type="text"
                  value={draftProduct.salt.value}
                  onChange={(e) =>
                    updateDraft({ salt: { ...draftProduct.salt, value: e.target.value } })
                  }
                  placeholder="Numeric value"
                  className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#458A58]"
                />
              </div>
              <input
                type="text"
                value={draftProduct.salt.unit}
                onChange={(e) =>
                  updateDraft({ salt: { ...draftProduct.salt, unit: e.target.value } })
                }
                aria-label="Salt unit"
                className="w-24 rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-[#F9FAFB] dark:bg-[#161920] px-2.5 py-2 text-xs text-[#4A525E] dark:text-slate-300"
              />
            </div>

            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-[#B97E1B] mb-1">
                  Fat (මේදය · கொழுப்பு)
                </label>
                <input
                  type="text"
                  value={draftProduct.fat.value}
                  onChange={(e) =>
                    updateDraft({ fat: { ...draftProduct.fat, value: e.target.value } })
                  }
                  placeholder="Numeric value"
                  className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#D99B37]"
                />
              </div>
              <input
                type="text"
                value={draftProduct.fat.unit}
                onChange={(e) =>
                  updateDraft({ fat: { ...draftProduct.fat, unit: e.target.value } })
                }
                aria-label="Fat unit"
                className="w-24 rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-[#F9FAFB] dark:bg-[#161920] px-2.5 py-2 text-xs text-[#4A525E] dark:text-slate-300"
              />
            </div>
          </div>
        </div>

        {/* Row 4: Pricing (Box Price, Pieces per Box, Optional Per-Piece Price Auto/Manual) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-[#E6E8EB] dark:border-[#2E3440]">
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Box Price / M.R.P. (LKR / Rs.)
            </label>
            <input
              type="text"
              value={draftProduct.boxPrice}
              onChange={(e) => updateDraft({ boxPrice: e.target.value })}
              placeholder="e.g. 4200.00"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Pieces per Box
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={draftProduct.piecesPerBox}
              onChange={(e) =>
                updateDraft({ piecesPerBox: Math.max(0, Number.parseInt(e.target.value || '0', 10)) })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Default Print Copies
            </label>
            <input
              type="number"
              min={1}
              step={1}
              value={draftProduct.copies}
              onChange={(e) =>
                updateDraft({ copies: Math.max(1, Number.parseInt(e.target.value || '1', 10)) })
              }
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div className="flex flex-col justify-center">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#20242B] dark:text-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draftProduct.showPerPiecePrice}
                onChange={(e) => updateDraft({ showPerPiecePrice: e.target.checked })}
                className="accent-[#C69A43] rounded"
              />
              Display Per-Piece Price on Label
            </label>
            <p className="text-[11px] text-[#77808C] dark:text-slate-400 mt-1">
              Unchecked omits per-piece price from form and printed label.
            </p>
          </div>
        </div>

        {draftProduct.showPerPiecePrice && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3.5 rounded-md bg-[#F9FAFB] dark:bg-[#161920] border border-[#E6E8EB] dark:border-[#2E3440]">
            <div>
              <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
                Per-Piece Pricing Mode
              </label>
              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1E222A] rounded-md border border-[#D9DDE2] dark:border-[#373E4C]">
                <button
                  type="button"
                  onClick={() => updateDraft({ perPiecePricingMode: 'auto' })}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded cursor-pointer transition-colors ${
                    draftProduct.perPiecePricingMode === 'auto'
                      ? 'bg-[#20242B] text-white dark:bg-[#C69A43] dark:text-[#20242B]'
                      : 'text-[#77808C] dark:text-slate-400'
                  }`}
                >
                  Automatic (Box ÷ Pcs)
                </button>
                <button
                  type="button"
                  onClick={() => updateDraft({ perPiecePricingMode: 'manual' })}
                  className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded cursor-pointer transition-colors ${
                    draftProduct.perPiecePricingMode === 'manual'
                      ? 'bg-[#20242B] text-white dark:bg-[#C69A43] dark:text-[#20242B]'
                      : 'text-[#77808C] dark:text-slate-400'
                  }`}
                >
                  Manual Entry
                </button>
              </div>
            </div>

            {draftProduct.perPiecePricingMode === 'auto' ? (
              <div className="md:col-span-2 flex flex-col justify-center">
                <div className="text-xs font-medium text-[#4A525E] dark:text-slate-300">
                  Calculated Per-Piece Price (Rs.)
                </div>
                {perPieceCalc.error ? (
                  <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {perPieceCalc.error}
                  </div>
                ) : (
                  <div className="text-lg font-bold font-mono-tabular text-[#20242B] dark:text-white mt-0.5">
                    {perPieceCalc.display ? `Rs. ${perPieceCalc.display}` : 'Enter Box Price & Pieces'}
                  </div>
                )}
              </div>
            ) : (
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
                  Manual Per-Piece Price (Rs.)
                </label>
                <input
                  type="text"
                  value={draftProduct.manualPerPiecePrice}
                  onChange={(e) => updateDraft({ manualPerPiecePrice: e.target.value })}
                  placeholder="e.g. 375.00"
                  className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#1E222A] px-3 py-2 text-sm tabular-nums text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
                />
              </div>
            )}
          </div>
        )}

        {/* Row 5: Import By & Distributed By (Saved Master Records + Product Overrides) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#E6E8EB] dark:border-[#2E3440]">
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#20242B] dark:text-white">
              Import By (Saved Master Record + Product Override)
            </label>
            <select
              value={draftProduct.importByCompanyId}
              onChange={(e) => handleSelectImportCompany(e.target.value)}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            >
              <option value="">— Select saved Import By record —</option>
              {importCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={draftProduct.importByName}
              onChange={(e) => updateDraft({ importByName: e.target.value })}
              placeholder="Importer name (override for this product)"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
            <input
              type="text"
              value={draftProduct.importByAddress}
              onChange={(e) => updateDraft({ importByAddress: e.target.value })}
              placeholder="Importer full address (override for this product)"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#20242B] dark:text-white">
              Distributed By (Saved Master Record + Product Override)
            </label>
            <select
              value={draftProduct.distributedByCompanyId}
              onChange={(e) => handleSelectDistributeCompany(e.target.value)}
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            >
              <option value="">— Select saved Distributed By record —</option>
              {distributeCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={draftProduct.distributedByName}
              onChange={(e) => updateDraft({ distributedByName: e.target.value })}
              placeholder="Distributor name (override for this product)"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
            <input
              type="text"
              value={draftProduct.distributedByAddress}
              onChange={(e) => updateDraft({ distributedByAddress: e.target.value })}
              placeholder="Distributor full address (override for this product)"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
        </div>

        {/* Row 6: Ingredients, Warning & Optional Barcode/QR Data */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Ingredients (multiline)
            </label>
            <textarea
              rows={2}
              value={draftProduct.ingredients}
              onChange={(e) => updateDraft({ ingredients: e.target.value })}
              placeholder="List ingredients separated by commas..."
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Warning / Storage Notice (multiline)
            </label>
            <textarea
              rows={2}
              value={draftProduct.warning}
              onChange={(e) => updateDraft({ warning: e.target.value })}
              placeholder="Allergen advice or storage instructions..."
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              Barcode Value (optional, used if Barcode is enabled in Designer)
            </label>
            <input
              type="text"
              value={draftProduct.barcodeValue}
              onChange={(e) => updateDraft({ barcodeValue: e.target.value })}
              placeholder="e.g. 4792026001045"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs font-mono-tabular text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A525E] dark:text-slate-300 mb-1.5">
              QR Code Data / URL (optional, used if QR is enabled in Designer)
            </label>
            <input
              type="text"
              value={draftProduct.qrValue}
              onChange={(e) => updateDraft({ qrValue: e.target.value })}
              placeholder="e.g. https://example.com/product/batch-01"
              className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-1.5 text-xs font-mono-tabular text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
            />
          </div>
        </div>

        {status && (
          <div
            className={`flex items-center gap-2 text-xs font-medium ${
              status.type === 'error'
                ? 'text-red-600 dark:text-red-400'
                : status.type === 'success'
                ? 'text-[#4E7B5C] dark:text-emerald-400'
                : 'text-[#98702B] dark:text-[#D5AD5B]'
            }`}
          >
            {status.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{status.text}</span>
          </div>
        )}
      </form>

      {/* Saved Product List */}
      <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] overflow-hidden">
        <div className="p-4 border-b border-[#E6E8EB] dark:border-[#2E3440] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
            PRODUCT LIST ({filteredProducts.length} / {products.length})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-2.5 py-1.5 text-xs text-[#20242B] dark:text-white"
            >
              <option value="ALL">All Categories</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#77808C] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="pl-8 pr-3 py-1.5 rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] text-xs text-[#20242B] dark:text-white focus:outline-none focus:border-[#C69A43]"
              />
            </div>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#77808C] dark:text-slate-400">
            No products found. Save a product using the form above or adjust your search filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E8EB] dark:border-[#2E3440] text-[11px] font-semibold text-[#77808C] dark:text-slate-400 bg-[#F9FAFB] dark:bg-[#252A34]">
                  <th className="py-2.5 px-4">Product Name</th>
                  <th className="py-2.5 px-4">Sinhala &amp; Tamil</th>
                  <th className="py-2.5 px-4">Dates / Batch / Wt</th>
                  <th className="py-2.5 px-4">Nutrition (S / Na / F)</th>
                  <th className="py-2.5 px-4 text-right">M.R.P. (Rs.)</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E8EB] dark:divide-[#2E3440] text-xs">
                {filteredProducts.map((p) => {
                  const perPc = p.showPerPiecePrice
                    ? computePerPiecePrice(
                        p.boxPrice,
                        p.piecesPerBox,
                        p.perPiecePricingMode,
                        p.manualPerPiecePrice
                      ).display
                    : '';
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[#F9FAFB] dark:hover:bg-[#252A34]/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="text-sm font-semibold text-[#20242B] dark:text-white">
                          {p.englishName}
                        </div>
                        <div className="text-[11px] text-[#77808C] dark:text-slate-400">
                          {p.category} · {p.copies} {p.copies === 1 ? 'copy' : 'copies'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#4A525E] dark:text-slate-300">
                        <div>{p.sinhalaName || '—'}</div>
                        <div className="text-[#77808C] dark:text-slate-400">
                          {p.tamilName || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-[#4A525E] dark:text-slate-300 space-y-0.5">
                        <div>
                          M.F.D: {p.printMfdOnPack ? 'Printed on Pack' : p.mfd || '—'} · EXP:{' '}
                          {p.printExpiryOnPack ? 'Printed on Pack' : p.expiry || '—'}
                        </div>
                        <div>
                          B.No: {p.printBatchOnPack ? 'Printed on Pack' : p.batch || '—'} · N.Wt:{' '}
                          {p.printNetWeightOnPack
                            ? 'Printed on Pack'
                            : p.netWeightValue
                            ? `${p.netWeightValue} ${p.netWeightUnit}`
                            : '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-[#4A525E] dark:text-slate-300">
                        {p.sugar.value || '—'} / {p.salt.value || '—'} / {p.fat.value || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular">
                        <div className="text-sm font-semibold text-[#20242B] dark:text-white">
                          {p.boxPrice || '—'}
                        </div>
                        {perPc && (
                          <div className="text-[11px] text-[#77808C] dark:text-slate-400">
                            Rs. {perPc}/pc
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenInDesigner(p.id)}
                            className="p-1.5 rounded hover:bg-[#F8F2E6] dark:hover:bg-[#2A261D] text-[#98702B] dark:text-[#D5AD5B] cursor-pointer"
                            title="Preview in Label Designer"
                          >
                            <Palette className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditExisting(p)}
                            className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] text-[#4A525E] dark:text-slate-300 cursor-pointer"
                            title="Edit product"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProduct(p)}
                            className="p-1.5 rounded hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] text-[#4A525E] dark:text-slate-300 cursor-pointer"
                            title="Duplicate product"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(p.id)}
                            className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
