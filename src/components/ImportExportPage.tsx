import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { PRODUCT_CATEGORIES, Product, WEIGHT_UNITS, WeightUnit } from '../types';
import { createBlankProduct, generateId } from '../services/storage';

interface ImportExportPageProps {
  products: Product[];
  onImportProducts: (newProducts: Product[]) => void;
}

type MappableField =
  | 'ignore'
  | 'category'
  | 'englishName'
  | 'sinhalaName'
  | 'tamilName'
  | 'mfd'
  | 'expiry'
  | 'batch'
  | 'netWeightValue'
  | 'netWeightUnit'
  | 'boxPrice'
  | 'piecesPerBox'
  | 'sugar'
  | 'salt'
  | 'fat'
  | 'importByName'
  | 'importByAddress'
  | 'distributedByName'
  | 'ingredients'
  | 'warning'
  | 'copies';

const FIELD_OPTIONS: Array<{ value: MappableField; label: string }> = [
  { value: 'ignore', label: '— Ignore column —' },
  { value: 'englishName', label: 'Product Name (English) *' },
  { value: 'sinhalaName', label: 'Product Name (Sinhala)' },
  { value: 'tamilName', label: 'Product Name (Tamil)' },
  { value: 'category', label: 'Category' },
  { value: 'mfd', label: 'M.F.D' },
  { value: 'expiry', label: 'EXP.D' },
  { value: 'batch', label: 'B.No (Batch)' },
  { value: 'netWeightValue', label: 'N.Wt Value' },
  { value: 'netWeightUnit', label: 'N.Wt Unit (kg/g/mg/L/ml)' },
  { value: 'boxPrice', label: 'Box Price / M.R.P. (Rs.)' },
  { value: 'piecesPerBox', label: 'Pieces per Box' },
  { value: 'sugar', label: 'Sugar (g/100g)' },
  { value: 'salt', label: 'Salt (g/100g)' },
  { value: 'fat', label: 'Fat (g/100g)' },
  { value: 'importByName', label: 'Import By Name' },
  { value: 'importByAddress', label: 'Import By Address' },
  { value: 'distributedByName', label: 'Distributed By Name' },
  { value: 'ingredients', label: 'Ingredients' },
  { value: 'warning', label: 'Warning' },
  { value: 'copies', label: 'Copy Quantity' },
];

function autoDetectField(header: string): MappableField {
  const h = header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (h.includes('english') || h === 'product' || h === 'productname' || h === 'name')
    return 'englishName';
  if (h.includes('sinhala')) return 'sinhalaName';
  if (h.includes('tamil')) return 'tamilName';
  if (h.includes('category')) return 'category';
  if (h === 'mfd' || h.includes('manufacture')) return 'mfd';
  if (h.includes('exp')) return 'expiry';
  if (h.includes('batch') || h === 'bno') return 'batch';
  if (h.includes('unit') && h.includes('weight')) return 'netWeightUnit';
  if (h.includes('weight') || h === 'nwt') return 'netWeightValue';
  if (h.includes('mrp') || h.includes('price')) return 'boxPrice';
  if (h.includes('piece')) return 'piecesPerBox';
  if (h.includes('sugar')) return 'sugar';
  if (h.includes('salt')) return 'salt';
  if (h.includes('fat')) return 'fat';
  if (h.includes('import') && h.includes('address')) return 'importByAddress';
  if (h.includes('import')) return 'importByName';
  if (h.includes('distribut')) return 'distributedByName';
  if (h.includes('ingredient')) return 'ingredients';
  if (h.includes('warn')) return 'warning';
  if (h.includes('cop') || h === 'qty') return 'copies';
  return 'ignore';
}

export const ImportExportPage: React.FC<ImportExportPageProps> = ({
  products,
  onImportProducts,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Array<Record<string, unknown>>>([]);
  const [mapping, setMapping] = useState<Record<string, MappableField>>({});
  const [status, setStatus] = useState<{ text: string; isError?: boolean } | null>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus(null);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

      if (rows.length === 0) {
        setStatus({ text: 'The uploaded file contains no data rows.', isError: true });
        return;
      }

      const detectedHeaders = Object.keys(rows[0]);
      const autoMap: Record<string, MappableField> = {};
      detectedHeaders.forEach((h) => {
        autoMap[h] = autoDetectField(h);
      });

      setFileName(file.name);
      setHeaders(detectedHeaders);
      setRawRows(rows);
      setMapping(autoMap);
      setStatus({
        text: `Loaded ${rows.length} rows from "${file.name}". Review column mapping and validation below before importing.`,
      });
    } catch (err) {
      setStatus({
        text: err instanceof Error ? err.message : 'Could not parse spreadsheet file.',
        isError: true,
      });
    }
    e.target.value = '';
  };

  const validatedRows = useMemo(() => {
    return rawRows.map((row, index) => {
      const base = createBlankProduct();
      const errors: string[] = [];

      for (const col of headers) {
        const field = mapping[col];
        if (!field || field === 'ignore') continue;
        const val = String(row[col] ?? '').trim();
        if (!val) continue;

        switch (field) {
          case 'englishName':
            base.englishName = val;
            break;
          case 'sinhalaName':
            base.sinhalaName = val;
            break;
          case 'tamilName':
            base.tamilName = val;
            break;
          case 'category':
            base.category = (PRODUCT_CATEGORIES as readonly string[]).includes(val)
              ? val
              : 'Other';
            break;
          case 'mfd':
            base.mfd = val;
            break;
          case 'expiry':
            base.expiry = val;
            break;
          case 'batch':
            base.batch = val;
            break;
          case 'netWeightValue':
            base.netWeightValue = val;
            break;
          case 'netWeightUnit':
            if ((WEIGHT_UNITS as string[]).includes(val)) {
              base.netWeightUnit = val as WeightUnit;
            } else {
              errors.push(`Invalid N.Wt unit "${val}" (allowed: kg, g, mg, L, ml)`);
            }
            break;
          case 'boxPrice':
            if (Number.isNaN(Number.parseFloat(val.replace(/,/g, '')))) {
              errors.push(`Invalid price "${val}"`);
            } else {
              base.boxPrice = val;
            }
            break;
          case 'piecesPerBox': {
            const n = Number.parseInt(val, 10);
            if (!Number.isFinite(n) || n <= 0) {
              errors.push(`Pieces per box must be > 0 (got "${val}")`);
            } else {
              base.piecesPerBox = n;
            }
            break;
          }
          case 'sugar':
            base.sugar = { value: val, unit: 'g/100g' };
            break;
          case 'salt':
            base.salt = { value: val, unit: 'g/100g' };
            break;
          case 'fat':
            base.fat = { value: val, unit: 'g/100g' };
            break;
          case 'importByName':
            base.importByName = val;
            break;
          case 'importByAddress':
            base.importByAddress = val;
            break;
          case 'distributedByName':
            base.distributedByName = val;
            break;
          case 'ingredients':
            base.ingredients = val;
            break;
          case 'warning':
            base.warning = val;
            break;
          case 'copies': {
            const c = Number.parseInt(val, 10);
            if (!Number.isFinite(c) || c <= 0) {
              errors.push(`Copies must be a positive integer (got "${val}")`);
            } else {
              base.copies = c;
            }
            break;
          }
        }
      }

      if (!base.englishName.trim()) {
        errors.push('Missing required Product Name (English)');
      }

      return {
        rowNumber: index + 2,
        product: base,
        errors,
        valid: errors.length === 0,
      };
    });
  }, [rawRows, headers, mapping]);

  const validCount = validatedRows.filter((r) => r.valid).length;
  const invalidCount = validatedRows.length - validCount;

  const handleCommitImport = () => {
    const validProducts = validatedRows
      .filter((r) => r.valid)
      .map((r) => ({ ...r.product, id: generateId('prod') }));
    if (validProducts.length === 0) {
      setStatus({ text: 'No valid rows available to import.', isError: true });
      return;
    }
    onImportProducts(validProducts);
    setStatus({
      text: `Imported ${validProducts.length} product(s). ${
        invalidCount > 0 ? `${invalidCount} invalid row(s) were reported and not imported.` : ''
      }`,
    });
    setRawRows([]);
    setHeaders([]);
    setFileName('');
  };

  const handleExportSpreadsheet = (format: 'xlsx' | 'csv') => {
    const exportRows = products.map((p) => ({
      Category: p.category,
      'Product Name (English)': p.englishName,
      'Product Name (Sinhala)': p.sinhalaName,
      'Product Name (Tamil)': p.tamilName,
      'M.F.D': p.printMfdOnPack ? 'Printed on Pack' : p.mfd,
      'EXP.D': p.printExpiryOnPack ? 'Printed on Pack' : p.expiry,
      'B.No': p.printBatchOnPack ? 'Printed on Pack' : p.batch,
      'N.Wt': p.printNetWeightOnPack ? 'Printed on Pack' : p.netWeightValue,
      'N.Wt Unit': p.netWeightUnit,
      'M.R.P. (Rs.)': p.boxPrice,
      'Pieces per Box': p.piecesPerBox,
      'Sugar (g/100g)': p.sugar.value,
      'Salt (g/100g)': p.salt.value,
      'Fat (g/100g)': p.fat.value,
      'Import By': p.importByName,
      'Import By Address': p.importByAddress,
      'Distributed By': p.distributedByName,
      Copies: p.copies,
    }));

    const ws = XLSX.utils.json_to_sheet(
      exportRows.length > 0
        ? exportRows
        : [
            {
              Category: 'Food & Beverage',
              'Product Name (English)': 'Ceylon Ginger Biscuit',
              'Product Name (Sinhala)': 'සිලෝන් ජින්ජර් බිස්කට්',
              'Product Name (Tamil)': 'சிலோன் ஜிஞ்சர் பிஸ்கட்',
              'M.F.D': '2026-11-01',
              'EXP.D': '2027-11-01',
              'B.No': 'GB-2026-09',
              'N.Wt': '200',
              'N.Wt Unit': 'g',
              'M.R.P. (Rs.)': '450.00',
              'Pieces per Box': 12,
              'Sugar (g/100g)': '22',
              'Salt (g/100g)': '0.45',
              'Fat (g/100g)': '14',
              'Import By': 'Razeen Trading & Imports (Pvt) Ltd',
              'Import By Address': 'No. 142, Main Street, Colombo 11',
              'Distributed By': 'Lanka Premier Distributors',
              Copies: 5,
            },
          ]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(
      wb,
      exportRows.length > 0
        ? `rss-label-maker-products.${format}`
        : `rss-label-maker-sample-import.${format}`
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-3">
          <div className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
            BULK EXCEL &amp; CSV IMPORT
          </div>
          <p className="text-xs text-[#4A525E] dark:text-slate-300 leading-relaxed">
            Upload an Excel (.xlsx, .xls) or CSV file. Map columns to RSS Label Maker fields,
            inspect row-level validation errors, and confirm before importing.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] text-xs font-semibold cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Select Excel / CSV File
            </button>
            <button
              type="button"
              onClick={() => handleExportSpreadsheet('xlsx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-xs font-semibold text-[#20242B] dark:text-white cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {products.length > 0 ? 'Export Products (.xlsx)' : 'Download Sample (.xlsx)'}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-3">
          <div className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
            EXPORT PRODUCT CATALOG
          </div>
          <p className="text-xs text-[#4A525E] dark:text-slate-300 leading-relaxed">
            Export all {products.length} saved product(s) with multilingual names, Print on Pack
            states, nutrition data, and copy quantities for spreadsheet sharing or archiving.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleExportSpreadsheet('csv')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#20242B] dark:bg-[#C69A43] text-white dark:text-[#20242B] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportSpreadsheet('xlsx')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#F0F1F3] dark:bg-[#2E3440] text-[#20242B] dark:text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>

      {status && (
        <div
          className={`flex items-center gap-2 text-xs font-medium px-1 ${
            status.isError ? 'text-red-600 dark:text-red-400' : 'text-[#4E7B5C] dark:text-emerald-400'
          }`}
        >
          {status.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{status.text}</span>
        </div>
      )}

      {/* Column Mapping & Validation Preview */}
      {rawRows.length > 0 && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold tracking-wider text-[#77808C] dark:text-slate-400">
                  COLUMN-TO-FIELD MAPPING · {fileName}
                </h3>
                <p className="text-xs text-[#77808C] mt-0.5">
                  Verify each spreadsheet column maps to the intended product field.
                </p>
              </div>
              <button
                type="button"
                disabled={validCount === 0}
                onClick={handleCommitImport}
                className="px-4 py-2 rounded-md bg-[#C69A43] hover:bg-[#b58b38] disabled:opacity-45 text-[#20242B] text-xs font-semibold cursor-pointer"
              >
                Import {validCount} Valid Row(s)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {headers.map((col) => (
                <div
                  key={col}
                  className="p-2.5 rounded border border-[#E6E8EB] dark:border-[#2E3440] bg-[#F9FAFB] dark:bg-[#161920]"
                >
                  <div className="text-[11px] font-semibold text-[#20242B] dark:text-white truncate mb-1">
                    Column: {col}
                  </div>
                  <select
                    value={mapping[col] ?? 'ignore'}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [col]: e.target.value as MappableField }))
                    }
                    className="w-full rounded border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#1E222A] px-2 py-1 text-xs"
                  >
                    {FIELD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Row-level Validation Table */}
          <div className="bg-white dark:bg-[#1E222A] rounded-lg border border-[#E6E8EB] dark:border-[#2E3440] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E6E8EB] dark:border-[#2E3440] flex items-center justify-between text-xs">
              <span className="font-bold tracking-wider text-[#77808C]">
                VALIDATION PREVIEW ({rawRows.length} ROWS)
              </span>
              <div className="flex items-center gap-3 font-medium">
                <span className="text-[#4E7B5C] dark:text-emerald-400">{validCount} valid</span>
                <span className="text-red-600 dark:text-red-400">{invalidCount} invalid</span>
              </div>
            </div>
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E6E8EB] dark:border-[#2E3440] bg-[#F9FAFB] dark:bg-[#252A34] text-[#77808C]">
                    <th className="py-2 px-3">Row</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">English Name</th>
                    <th className="py-2 px-3">Sinhala / Tamil</th>
                    <th className="py-2 px-3">M.R.P.</th>
                    <th className="py-2 px-3">Copies</th>
                    <th className="py-2 px-3">Validation Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E8EB] dark:divide-[#2E3440]">
                  {validatedRows.map((item) => (
                    <tr key={item.rowNumber}>
                      <td className="py-2 px-3 font-mono-tabular">#{item.rowNumber}</td>
                      <td className="py-2 px-3 font-semibold">
                        {item.valid ? (
                          <span className="text-[#4E7B5C] dark:text-emerald-400">Valid</span>
                        ) : (
                          <span className="text-red-600 dark:text-red-400">Error</span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-medium">{item.product.englishName || '—'}</td>
                      <td className="py-2 px-3">
                        {[item.product.sinhalaName, item.product.tamilName]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                      <td className="py-2 px-3 font-mono-tabular">{item.product.boxPrice || '—'}</td>
                      <td className="py-2 px-3 font-mono-tabular">{item.product.copies}</td>
                      <td className="py-2 px-3 text-red-600 dark:text-red-400">
                        {item.valid ? 'Ready to import' : item.errors.join('; ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
