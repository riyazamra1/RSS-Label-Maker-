export type NavPage =
  | 'Dashboard'
  | 'Products'
  | 'Designer'
  | 'Templates'
  | 'Companies'
  | 'Print'
  | 'Import'
  | 'Settings';

export type WeightUnit = 'kg' | 'g' | 'mg' | 'L' | 'ml';
export type PricingMode = 'auto' | 'manual';
export type CompanyRole = 'import' | 'distribute' | 'both';
export type DimensionUnit = 'mm' | 'cm';
export type PaperPreset = 'A4' | 'A5' | 'Letter' | 'Custom';
export type PageOrientation = 'portrait' | 'landscape';
export type LabelOrientation = 'horizontal' | 'vertical';
export type TemplateKind = 'food' | 'general' | 'barcode';
export type TextAlign = 'left' | 'center' | 'right';

export interface NutritionValue {
  value: string;
  unit: string;
}

export interface Product {
  id: string;
  category: string;
  englishName: string;
  sinhalaName: string;
  tamilName: string;
  sinhalaManuallyEdited: boolean;
  tamilManuallyEdited: boolean;
  mfd: string;
  printMfdOnPack: boolean;
  expiry: string;
  printExpiryOnPack: boolean;
  batch: string;
  printBatchOnPack: boolean;
  netWeightValue: string;
  netWeightUnit: WeightUnit;
  printNetWeightOnPack: boolean;
  ingredients: string;
  warning: string;
  importByCompanyId: string;
  importByName: string;
  importByAddress: string;
  distributedByCompanyId: string;
  distributedByName: string;
  distributedByAddress: string;
  piecesPerBox: number;
  boxPrice: string;
  showPerPiecePrice: boolean;
  perPiecePricingMode: PricingMode;
  manualPerPiecePrice: string;
  sugar: NutritionValue;
  salt: NutritionValue;
  fat: NutritionValue;
  barcodeValue: string;
  qrValue: string;
  copies: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyProfile {
  id: string;
  role: CompanyRole;
  name: string;
  address: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NutritionPanelConfig {
  id: 'sugar' | 'salt' | 'fat';
  labelEn: string;
  labelSi: string;
  labelTa: string;
  color: string;
  visible: boolean;
}

export interface CustomLabelElement {
  id: string;
  type: 'text' | 'shape';
  content: string;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  fontSizePt: number;
  fontWeight: 'normal' | 'semibold' | 'bold';
  color: string;
  backgroundColor: string;
  borderColor: string;
  align: TextAlign;
}

export interface LabelFieldVisibility {
  englishName: boolean;
  localNames: boolean;
  mfd: boolean;
  expiry: boolean;
  batch: boolean;
  netWeight: boolean;
  mrp: boolean;
  perPiecePrice: boolean;
  nutritionPanels: boolean;
  importBy: boolean;
  distributedBy: boolean;
  ingredients: boolean;
  warning: boolean;
  barcode: boolean;
  qrCode: boolean;
  logo: boolean;
}

export interface LabelTemplate {
  id: string;
  name: string;
  description: string;
  kind: TemplateKind;
  builtIn: boolean;
  isDefault: boolean;
  widthMm: number;
  heightMm: number;
  paddingMm: number;
  borderWidthMm: number;
  borderColor: string;
  backgroundColor: string;
  fontFamily: string;
  headingColor: string;
  headingSizePt: number;
  headingAlign: TextAlign;
  localNameColor: string;
  localNameSizePt: number;
  bodyColor: string;
  bodySizePt: number;
  priceSizePt: number;
  priceColor: string;
  logoDataUrl?: string;
  visibility: LabelFieldVisibility;
  nutritionOrder: NutritionPanelConfig[];
  sectionOrder: string[];
  customElements: CustomLabelElement[];
  createdAt: string;
  updatedAt: string;
}

export interface SheetLayoutSettings {
  paperPreset: PaperPreset;
  customPaperWidthMm: number;
  customPaperHeightMm: number;
  pageOrientation: PageOrientation;
  marginTopMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  labelWidthMm: number;
  labelHeightMm: number;
  gapHorizontalMm: number;
  gapVerticalMm: number;
  labelOrientation: LabelOrientation;
  autoGrid: boolean;
  manualColumns: number;
  manualRows: number;
  startPosition: number;
  scaleMode: 'actual' | 'fit';
  displayUnit: DimensionUnit;
}

export interface PrinterProfile {
  id: string;
  name: string;
  driverNote: string;
  minMarginTopMm: number;
  minMarginBottomMm: number;
  minMarginLeftMm: number;
  minMarginRightMm: number;
  maxPaperWidthMm: number;
  maxPaperHeightMm: number;
  supportsCustomSize: boolean;
}

export interface TranslationCacheEntry {
  key: string;
  sourceText: string;
  sinhala: string;
  tamil: string;
  provider: string;
  cachedAt: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  showDate: boolean;
  showTime: boolean;
  showSeconds: boolean;
  showDayName: boolean;
  dateFormat: 'dd MMMM yyyy' | 'dd/MM/yyyy' | 'MM/dd/yyyy' | 'yyyy-MM-dd';
  timeFormat: '12-hour (AM/PM)' | '24-hour';
  timeZoneId: string;
  autoFitText: boolean;
  minimumFontSizePt: number;
  maximumFontSizePt: number;
  barcodeEnabled: boolean;
  qrEnabled: boolean;
  automaticUpdatesEnabled: boolean;
  transliterationFreeUsesUsed: number;
  transliterationFreeLimit: number;
  isPremiumActive: boolean;
  transliterationProvider: string;
  simulateOffline: boolean;
}

export interface RssAccountSession {
  id: string;
  email: string;
  name: string;
  appKey: string;
  plan: string;
  licenseStatus: string;
  expiresAt: string | null;
}

export interface SessionSnapshot {
  savedAt: string;
  lastPage: NavPage;
  selectedProductId: string | null;
  selectedTemplateId: string;
  selectedPrinterId: string;
  sheetLayout: SheetLayoutSettings;
  draftProduct: Partial<Product> | null;
}

export const PRODUCT_CATEGORIES = [
  'Food & Beverage',
  'Grocery & Staples',
  'Health & Pharmaceuticals',
  'Beauty & Personal Care',
  'Household & Cleaning',
  'Electronics',
  'Clothing & Textiles',
  'Stationery & Office',
  'Other',
] as const;

export const WEIGHT_UNITS: WeightUnit[] = ['kg', 'g', 'mg', 'L', 'ml'];
