import {
  AppSettings,
  CompanyProfile,
  LabelTemplate,
  NutritionPanelConfig,
  Product,
  RssAccountSession,
  SessionSnapshot,
  SheetLayoutSettings,
  TranslationCacheEntry,
} from '../types';

const KEYS = {
  products: 'rss_lm_products_v1',
  companies: 'rss_lm_companies_v1',
  templates: 'rss_lm_templates_v1',
  settings: 'rss_lm_settings_v1',
  cache: 'rss_lm_translation_cache_v1',
  session: 'rss_lm_session_recovery_v1',
  account: 'rss_lm_account_session_v1',
  seeded: 'rss_lm_seeded_v1',
} as const;

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultNutritionPanels(): NutritionPanelConfig[] {
  return [
    {
      id: 'sugar',
      labelEn: 'SUGAR',
      labelSi: 'සීනි',
      labelTa: 'சர்க்கரை',
      color: '#C94343',
      visible: true,
    },
    {
      id: 'salt',
      labelEn: 'SALT',
      labelSi: 'ලුණු',
      labelTa: 'உப்பு',
      color: '#458A58',
      visible: true,
    },
    {
      id: 'fat',
      labelEn: 'FAT',
      labelSi: 'මේදය',
      labelTa: 'கொழுப்பு',
      color: '#D99B37',
      visible: true,
    },
  ];
}

export function createBuiltInTemplates(): LabelTemplate[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'tpl-food-reference',
      name: 'Food Product Label',
      description:
        'Reference-style Sri Lankan food label with English/Sinhala/Tamil names, independent Print on Pack rows, M.R.P., Sugar/Salt/Fat nutrition panels, and Import By details.',
      kind: 'food',
      builtIn: true,
      isDefault: true,
      widthMm: 70,
      heightMm: 52,
      paddingMm: 2.5,
      borderWidthMm: 0.35,
      borderColor: '#20242B',
      backgroundColor: '#FFFFFF',
      fontFamily: "'Plus Jakarta Sans', 'Noto Sans Sinhala', 'Noto Sans Tamil', sans-serif",
      headingColor: '#C83232',
      headingSizePt: 11.5,
      headingAlign: 'center',
      localNameColor: '#C83232',
      localNameSizePt: 7.5,
      bodyColor: '#1F2329',
      bodySizePt: 6.5,
      priceSizePt: 10,
      priceColor: '#1F2329',
      visibility: {
        englishName: true,
        localNames: true,
        mfd: true,
        expiry: true,
        batch: true,
        netWeight: true,
        mrp: true,
        perPiecePrice: true,
        nutritionPanels: true,
        importBy: true,
        distributedBy: false,
        ingredients: false,
        warning: false,
        barcode: false,
        qrCode: false,
        logo: false,
      },
      nutritionOrder: createDefaultNutritionPanels(),
      sectionOrder: [
        'header',
        'details',
        'price',
        'nutrition',
        'ingredients',
        'warning',
        'companies',
        'codes',
      ],
      customElements: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl-general-product',
      name: 'General Product Label',
      description:
        'Flexible commercial product label featuring multilingual headings, dates, net weight, ingredients, safety warning, and importer/distributor block.',
      kind: 'general',
      builtIn: true,
      isDefault: false,
      widthMm: 75,
      heightMm: 50,
      paddingMm: 3,
      borderWidthMm: 0.35,
      borderColor: '#20242B',
      backgroundColor: '#FFFFFF',
      fontFamily: "'Plus Jakarta Sans', 'Noto Sans Sinhala', 'Noto Sans Tamil', sans-serif",
      headingColor: '#20242B',
      headingSizePt: 11,
      headingAlign: 'left',
      localNameColor: '#4A525E',
      localNameSizePt: 7.5,
      bodyColor: '#20242B',
      bodySizePt: 6.5,
      priceSizePt: 9.5,
      priceColor: '#20242B',
      visibility: {
        englishName: true,
        localNames: true,
        mfd: true,
        expiry: true,
        batch: true,
        netWeight: true,
        mrp: true,
        perPiecePrice: true,
        nutritionPanels: false,
        importBy: true,
        distributedBy: true,
        ingredients: true,
        warning: true,
        barcode: false,
        qrCode: false,
        logo: false,
      },
      nutritionOrder: createDefaultNutritionPanels(),
      sectionOrder: [
        'header',
        'details',
        'ingredients',
        'warning',
        'price',
        'companies',
        'codes',
      ],
      customElements: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl-barcode-price',
      name: 'Barcode & Price Label',
      description:
        'Compact retail shelf and pack identification label emphasizing English/local title, net weight, M.R.P., batch, and optional barcode/QR codes.',
      kind: 'barcode',
      builtIn: true,
      isDefault: false,
      widthMm: 50,
      heightMm: 32,
      paddingMm: 2,
      borderWidthMm: 0.3,
      borderColor: '#20242B',
      backgroundColor: '#FFFFFF',
      fontFamily: "'Plus Jakarta Sans', 'Noto Sans Sinhala', 'Noto Sans Tamil', sans-serif",
      headingColor: '#20242B',
      headingSizePt: 9,
      headingAlign: 'center',
      localNameColor: '#525A66',
      localNameSizePt: 6.5,
      bodyColor: '#20242B',
      bodySizePt: 6,
      priceSizePt: 10.5,
      priceColor: '#C83232',
      visibility: {
        englishName: true,
        localNames: true,
        mfd: false,
        expiry: true,
        batch: true,
        netWeight: true,
        mrp: true,
        perPiecePrice: true,
        nutritionPanels: false,
        importBy: false,
        distributedBy: false,
        ingredients: false,
        warning: false,
        barcode: true,
        qrCode: false,
        logo: false,
      },
      nutritionOrder: createDefaultNutritionPanels(),
      sectionOrder: ['header', 'price', 'details', 'codes'],
      customElements: [],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createDefaultSettings(): AppSettings {
  return {
    theme: 'light',
    showDate: true,
    showTime: true,
    showSeconds: true,
    showDayName: true,
    dateFormat: 'dd MMMM yyyy',
    timeFormat: '12-hour (AM/PM)',
    timeZoneId: 'Asia/Colombo',
    autoFitText: true,
    minimumFontSizePt: 6,
    maximumFontSizePt: 48,
    barcodeEnabled: false,
    qrEnabled: false,
    automaticUpdatesEnabled: true,
    transliterationFreeUsesUsed: 0,
    transliterationFreeLimit: 5,
    isPremiumActive: false,
    transliterationProvider: 'rss-phonetic-v1',
    simulateOffline: false,
  };
}

export function createDefaultSheetLayout(): SheetLayoutSettings {
  return {
    paperPreset: 'A4',
    customPaperWidthMm: 210,
    customPaperHeightMm: 297,
    pageOrientation: 'portrait',
    marginTopMm: 8,
    marginBottomMm: 8,
    marginLeftMm: 8,
    marginRightMm: 8,
    labelWidthMm: 70,
    labelHeightMm: 52,
    gapHorizontalMm: 3,
    gapVerticalMm: 3,
    labelOrientation: 'horizontal',
    autoGrid: true,
    manualColumns: 2,
    manualRows: 5,
    startPosition: 1,
    scaleMode: 'actual',
    displayUnit: 'mm',
  };
}

/**
 * Brand new products strictly have blank nutrition values per REQUIREMENTS.md §4.
 */
export function createBlankProduct(): Product {
  const now = new Date().toISOString();
  return {
    id: generateId('prod'),
    category: 'Food & Beverage',
    englishName: '',
    sinhalaName: '',
    tamilName: '',
    sinhalaManuallyEdited: false,
    tamilManuallyEdited: false,
    mfd: '',
    printMfdOnPack: false,
    expiry: '',
    printExpiryOnPack: false,
    batch: '',
    printBatchOnPack: false,
    netWeightValue: '',
    netWeightUnit: 'g',
    printNetWeightOnPack: false,
    ingredients: '',
    warning: '',
    importByCompanyId: '',
    importByName: '',
    importByAddress: '',
    distributedByCompanyId: '',
    distributedByName: '',
    distributedByAddress: '',
    piecesPerBox: 1,
    boxPrice: '',
    showPerPiecePrice: false,
    perPiecePricingMode: 'auto',
    manualPerPiecePrice: '',
    sugar: { value: '', unit: 'g/100g' },
    salt: { value: '', unit: 'g/100g' },
    fat: { value: '', unit: 'g/100g' },
    barcodeValue: '',
    qrValue: '',
    copies: 1,
    createdAt: now,
    updatedAt: now,
  };
}

function createInitialSeedData(): { companies: CompanyProfile[]; products: Product[] } {
  const now = new Date().toISOString();
  const compImport: CompanyProfile = {
    id: 'comp_rss_imp_1',
    role: 'import',
    name: 'Razeen Trading & Imports (Pvt) Ltd',
    address: 'No. 142, Main Street, Pettah, Colombo 11, Sri Lanka',
    phone: '+94 11 234 5678',
    createdAt: now,
    updatedAt: now,
  };
  const compDist: CompanyProfile = {
    id: 'comp_rss_dist_1',
    role: 'distribute',
    name: 'Lanka Premier Distributors',
    address: 'No. 48, Kandy Road, Kadawatha, Sri Lanka',
    phone: '+94 11 292 4410',
    createdAt: now,
    updatedAt: now,
  };

  const sampleFood: Product = {
    id: 'prod_sample_choco',
    category: 'Food & Beverage',
    englishName: 'Choco Shop Milk Chocolate',
    sinhalaName: 'චොකෝ ෂොප් මිල්ක් චොකලට්',
    tamilName: 'சோக்கோ ஷாப் மில்க் சாக்லேட்',
    sinhalaManuallyEdited: false,
    tamilManuallyEdited: false,
    mfd: '2026-10-15',
    printMfdOnPack: false,
    expiry: '2027-10-15',
    printExpiryOnPack: false,
    batch: 'CS-2610-A',
    printBatchOnPack: false,
    netWeightValue: '100',
    netWeightUnit: 'g',
    printNetWeightOnPack: false,
    ingredients: 'Sugar, Cocoa Butter, Full Cream Milk Powder, Cocoa Mass, Emulsifier (Soy Lecithin), Natural Vanilla.',
    warning: 'Contains milk and soy. May contain traces of tree nuts. Store in a cool, dry place.',
    importByCompanyId: compImport.id,
    importByName: compImport.name,
    importByAddress: compImport.address,
    distributedByCompanyId: compDist.id,
    distributedByName: compDist.name,
    distributedByAddress: compDist.address,
    piecesPerBox: 12,
    boxPrice: '4200.00',
    showPerPiecePrice: true,
    perPiecePricingMode: 'auto',
    manualPerPiecePrice: '',
    sugar: { value: '49', unit: 'g/100g' },
    salt: { value: '0.24', unit: 'g/100g' },
    fat: { value: '26', unit: 'g/100g' },
    barcodeValue: '4792026001045',
    qrValue: 'https://rsscore.cv/p/CS-2610-A',
    copies: 4,
    createdAt: now,
    updatedAt: now,
  };

  return {
    companies: [compImport, compDist],
    products: [sampleFood],
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function initializeWorkspaceData(): {
  products: Product[];
  companies: CompanyProfile[];
  templates: LabelTemplate[];
  settings: AppSettings;
  cache: TranslationCacheEntry[];
  session: SessionSnapshot | null;
  account: RssAccountSession | null;
} {
  const alreadySeeded = localStorage.getItem(KEYS.seeded) === '1';
  if (!alreadySeeded) {
    const seed = createInitialSeedData();
    writeJson(KEYS.companies, seed.companies);
    writeJson(KEYS.products, seed.products);
    writeJson(KEYS.templates, createBuiltInTemplates());
    writeJson(KEYS.settings, createDefaultSettings());
    localStorage.setItem(KEYS.seeded, '1');
  }

  const builtIns = createBuiltInTemplates();
  const storedTemplates = readJson<LabelTemplate[]>(KEYS.templates, builtIns);
  // Ensure protected built-in templates always exist
  const mergedTemplates: LabelTemplate[] = [...storedTemplates];
  for (const bi of builtIns) {
    if (!mergedTemplates.some((t) => t.id === bi.id)) {
      mergedTemplates.unshift(bi);
    }
  }

  const storedSettings = {
    ...createDefaultSettings(),
    ...readJson<Partial<AppSettings>>(KEYS.settings, {}),
  };

  return {
    products: readJson<Product[]>(KEYS.products, []),
    companies: readJson<CompanyProfile[]>(KEYS.companies, []),
    templates: mergedTemplates,
    settings: storedSettings,
    cache: readJson<TranslationCacheEntry[]>(KEYS.cache, []),
    session: readJson<SessionSnapshot | null>(KEYS.session, null),
    account: readJson<RssAccountSession | null>(KEYS.account, null),
  };
}

export const storage = {
  saveProducts: (products: Product[]) => writeJson(KEYS.products, products),
  saveCompanies: (companies: CompanyProfile[]) => writeJson(KEYS.companies, companies),
  saveTemplates: (templates: LabelTemplate[]) => writeJson(KEYS.templates, templates),
  saveSettings: (settings: AppSettings) => writeJson(KEYS.settings, settings),
  saveCache: (cache: TranslationCacheEntry[]) => writeJson(KEYS.cache, cache),
  saveSession: (session: SessionSnapshot) => writeJson(KEYS.session, session),
  clearSession: () => localStorage.removeItem(KEYS.session),
  saveAccount: (account: RssAccountSession | null) => {
    if (account) writeJson(KEYS.account, account);
    else localStorage.removeItem(KEYS.account);
  },

  exportFullBackup(): string {
    const data = {
      schema: 'rss-label-maker-backup-v1',
      exportedAt: new Date().toISOString(),
      products: readJson<Product[]>(KEYS.products, []),
      companies: readJson<CompanyProfile[]>(KEYS.companies, []),
      templates: readJson<LabelTemplate[]>(KEYS.templates, createBuiltInTemplates()),
      settings: readJson<AppSettings>(KEYS.settings, createDefaultSettings()),
      cache: readJson<TranslationCacheEntry[]>(KEYS.cache, []),
    };
    return JSON.stringify(data, null, 2);
  },

  restoreFullBackup(rawJson: string): {
    products: Product[];
    companies: CompanyProfile[];
    templates: LabelTemplate[];
    settings: AppSettings;
    cache: TranslationCacheEntry[];
  } {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (parsed.schema !== 'rss-label-maker-backup-v1') {
      throw new Error('Invalid backup file format. Expected an RSS Label Maker backup JSON.');
    }
    const products = Array.isArray(parsed.products) ? (parsed.products as Product[]) : [];
    const companies = Array.isArray(parsed.companies) ? (parsed.companies as CompanyProfile[]) : [];
    const templates = Array.isArray(parsed.templates)
      ? (parsed.templates as LabelTemplate[])
      : createBuiltInTemplates();
    const settings = {
      ...createDefaultSettings(),
      ...(typeof parsed.settings === 'object' && parsed.settings ? (parsed.settings as Partial<AppSettings>) : {}),
    };
    const cache = Array.isArray(parsed.cache) ? (parsed.cache as TranslationCacheEntry[]) : [];

    storage.saveProducts(products);
    storage.saveCompanies(companies);
    storage.saveTemplates(templates);
    storage.saveSettings(settings);
    storage.saveCache(cache);
    localStorage.setItem(KEYS.seeded, '1');

    return { products, companies, templates, settings, cache };
  },
};
