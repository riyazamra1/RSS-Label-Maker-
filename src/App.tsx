import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  Package,
  Palette,
  Printer,
  Settings as SettingsIcon,
  User,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CompanyProfile,
  LabelTemplate,
  NavPage,
  Product,
  RssAccountSession,
  SheetLayoutSettings,
  TranslationCacheEntry,
} from './types';
import {
  createBlankProduct,
  createDefaultSheetLayout,
  generateId,
  initializeWorkspaceData,
  storage,
} from './services/storage';
import {
  DEFAULT_PRINTER_PROFILES,
  buildPrintSheets,
  calculateSheetLayout,
} from './services/layoutEngine';
import { DashboardPage } from './components/DashboardPage';
import { ProductsPage } from './components/ProductsPage';
import { CompaniesPage } from './components/CompaniesPage';
import { DesignerPage } from './components/DesignerPage';
import { TemplatesPage } from './components/TemplatesPage';
import { PrintManagerPage } from './components/PrintManagerPage';
import { ImportExportPage } from './components/ImportExportPage';
import { SettingsPage } from './components/SettingsPage';
import { AccountModal } from './components/AccountModal';
import { LabelRenderer } from './components/LabelRenderer';

const PAGE_META: Record<NavPage, { title: string; subtitle: string }> = {
  Dashboard: {
    title: 'Dashboard',
    subtitle: 'Your label production workspace',
  },
  Products: {
    title: 'Products',
    subtitle: 'Manage multilingual names, Print on Pack fields, pricing and nutrition values',
  },
  Designer: {
    title: 'Label Designer',
    subtitle: 'Edit label geometry, typography, visibility, nutrition panels and overlays',
  },
  Templates: {
    title: 'Templates',
    subtitle: 'Manage protected built-in templates and reusable custom designs',
  },
  Companies: {
    title: 'Import By & Distributed By',
    subtitle: 'Maintain reusable company and person master records with full addresses',
  },
  Print: {
    title: 'Print Manager',
    subtitle: 'Configure paper, printer margins, partial-sheet start position and 100% scale output',
  },
  Import: {
    title: 'Import / Export',
    subtitle: 'Bulk Excel/CSV column mapping, row-level validation and catalog export',
  },
  Settings: {
    title: 'Settings',
    subtitle: 'Configure appearance, live clock, transliteration cache, backups and updates',
  },
};

function formatClockParts(now: Date, settings: AppSettings) {
  const tzOption =
    settings.timeZoneId && settings.timeZoneId !== 'LOCAL' ? settings.timeZoneId : undefined;

  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tzOption,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: settings.timeFormat !== '24-hour',
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: settings.timeFormat !== '24-hour',
    }).formatToParts(now);
  }

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const dd = get('day');
  const mm = get('month');
  const yyyy = get('year');
  const weekday = get('weekday');
  const hour = get('hour');
  const minute = get('minute');
  const second = get('second');
  const dayPeriod = get('dayPeriod').toUpperCase();

  const monthLong = new Intl.DateTimeFormat('en-GB', {
    timeZone: tzOption,
    month: 'long',
  }).format(now);

  let dateStr = `${dd} ${monthLong} ${yyyy}`;
  if (settings.dateFormat === 'dd/MM/yyyy') dateStr = `${dd}/${mm}/${yyyy}`;
  else if (settings.dateFormat === 'MM/dd/yyyy') dateStr = `${mm}/${dd}/${yyyy}`;
  else if (settings.dateFormat === 'yyyy-MM-dd') dateStr = `${yyyy}-${mm}-${dd}`;

  const timeBase = settings.showSeconds ? `${hour}:${minute}:${second}` : `${hour}:${minute}`;
  const timeStr = settings.timeFormat === '24-hour' ? timeBase : `${timeBase} ${dayPeriod}`;
  const tzLabel = settings.timeZoneId === 'LOCAL' ? 'Local' : settings.timeZoneId;

  return { dateStr, timeStr, dayStr: `${weekday} · ${tzLabel}` };
}

export const App: React.FC = () => {
  const initial = useMemo(() => initializeWorkspaceData(), []);

  const [products, setProducts] = useState<Product[]>(initial.products);
  const [companies, setCompanies] = useState<CompanyProfile[]>(initial.companies);
  const [templates, setTemplates] = useState<LabelTemplate[]>(initial.templates);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [translationCache, setTranslationCache] = useState<TranslationCacheEntry[]>(initial.cache);
  const [accountSession, setAccountSession] = useState<RssAccountSession | null>(initial.account);

  const [activePage, setActivePage] = useState<NavPage>(
    initial.session?.lastPage ?? 'Dashboard'
  );
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    initial.session?.selectedProductId ?? initial.products[0]?.id ?? null
  );
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    initial.session?.selectedTemplateId ??
      initial.templates.find((t) => t.isDefault)?.id ??
      initial.templates[0]?.id ??
      'tpl-food-reference'
  );
  const [selectedPrinterId, setSelectedPrinterId] = useState<string>(
    initial.session?.selectedPrinterId ?? DEFAULT_PRINTER_PROFILES[0].id
  );
  const [sheetLayout, setSheetLayout] = useState<SheetLayoutSettings>(
    initial.session?.sheetLayout ?? createDefaultSheetLayout()
  );
  const [draftProduct, setDraftProduct] = useState<Product>(() => {
    const base = createBlankProduct();
    if (initial.session?.draftProduct) {
      return { ...base, ...initial.session.draftProduct };
    }
    return base;
  });

  const [lastSessionSavedAt, setLastSessionSavedAt] = useState<string | null>(
    initial.session?.savedAt ?? null
  );
  const [clockNow, setClockNow] = useState<Date>(() => new Date());
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [printJob, setPrintJob] = useState<{
    mode: 'labels' | 'calibration';
    items: Array<{ productId: string; copies: number }>;
  } | null>(null);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Live 1-second clock
  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist session recovery checkpoint automatically
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const savedAt = new Date().toISOString();
      storage.saveSession({
        savedAt,
        lastPage: activePage,
        selectedProductId,
        selectedTemplateId: activeTemplateId,
        selectedPrinterId,
        sheetLayout,
        draftProduct,
      });
      setLastSessionSavedAt(savedAt);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [
    activePage,
    selectedProductId,
    activeTemplateId,
    selectedPrinterId,
    sheetLayout,
    draftProduct,
  ]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) ?? templates[0],
    [templates, activeTemplateId]
  );

  const activePrinter = useMemo(
    () =>
      DEFAULT_PRINTER_PROFILES.find((p) => p.id === selectedPrinterId) ??
      DEFAULT_PRINTER_PROFILES[0],
    [selectedPrinterId]
  );

  const printCalc = useMemo(
    () => calculateSheetLayout(sheetLayout, activePrinter),
    [sheetLayout, activePrinter]
  );

  const printSheets = useMemo(() => {
    if (!printJob || printJob.mode !== 'labels') return [];
    return buildPrintSheets(printJob.items, sheetLayout, printCalc);
  }, [printJob, sheetLayout, printCalc]);

  const productMap = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  // Trigger browser print dialog right after print DOM renders
  const handleTriggerPrint = (
    mode: 'labels' | 'calibration',
    items: Array<{ productId: string; copies: number }>
  ) => {
    setPrintJob({ mode, items });
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  // CRUD Handlers
  const handleSaveProduct = (product: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      const next = exists
        ? prev.map((p) => (p.id === product.id ? product : p))
        : [product, ...prev];
      storage.saveProducts(next);
      return next;
    });
    setSelectedProductId(product.id);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== productId);
      storage.saveProducts(next);
      return next;
    });
    if (selectedProductId === productId) {
      setSelectedProductId(null);
    }
  };

  const handleDuplicateProduct = (product: Product) => {
    const now = new Date().toISOString();
    const copy: Product = {
      ...product,
      id: generateId('prod'),
      englishName: `${product.englishName} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    handleSaveProduct(copy);
  };

  const handleImportProducts = (imported: Product[]) => {
    setProducts((prev) => {
      const next = [...imported, ...prev];
      storage.saveProducts(next);
      return next;
    });
    if (imported[0]) setSelectedProductId(imported[0].id);
  };

  const handleSaveCompany = (company: CompanyProfile) => {
    setCompanies((prev) => {
      const exists = prev.some((c) => c.id === company.id);
      const next = exists
        ? prev.map((c) => (c.id === company.id ? company : c))
        : [company, ...prev];
      storage.saveCompanies(next);
      return next;
    });
  };

  const handleDeleteCompany = (companyId: string) => {
    setCompanies((prev) => {
      const next = prev.filter((c) => c.id !== companyId);
      storage.saveCompanies(next);
      return next;
    });
  };

  const handleUpdateTemplate = (updated: LabelTemplate) => {
    setTemplates((prev) => {
      const next = prev.map((t) => (t.id === updated.id ? updated : t));
      storage.saveTemplates(next);
      return next;
    });
  };

  const handleSaveAsNewTemplate = (newTpl: LabelTemplate) => {
    setTemplates((prev) => {
      const next = [...prev, newTpl];
      storage.saveTemplates(next);
      return next;
    });
    setActiveTemplateId(newTpl.id);
  };

  const handleDuplicateTemplate = (tpl: LabelTemplate) => {
    const now = new Date().toISOString();
    const copy: LabelTemplate = {
      ...tpl,
      id: generateId('tpl'),
      name: `${tpl.name} Copy`,
      builtIn: false,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    };
    handleSaveAsNewTemplate(copy);
  };

  const handleDeleteTemplate = (templateId: string) => {
    setTemplates((prev) => {
      const next = prev.filter((t) => t.id !== templateId || t.builtIn);
      storage.saveTemplates(next);
      if (activeTemplateId === templateId && next[0]) {
        setActiveTemplateId(next[0].id);
      }
      return next;
    });
  };

  const handleSetDefaultTemplate = (templateId: string) => {
    setTemplates((prev) => {
      const next = prev.map((t) => ({ ...t, isDefault: t.id === templateId }));
      storage.saveTemplates(next);
      return next;
    });
  };

  const handleSelectTemplate = (templateId: string, openDesigner?: boolean) => {
    const found = templates.find((t) => t.id === templateId);
    setActiveTemplateId(templateId);
    if (found) {
      setSheetLayout((prev) => ({
        ...prev,
        labelWidthMm: found.widthMm,
        labelHeightMm: found.heightMm,
      }));
    }
    if (openDesigner) setActivePage('Designer');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      storage.saveSettings(next);
      return next;
    });
  };

  const handleSaveSettingsFull = (next: AppSettings) => {
    setSettings(next);
    storage.saveSettings(next);
  };

  const handleRecordTransliteration = (
    entry?: TranslationCacheEntry,
    consumedFreeUse?: boolean
  ) => {
    if (entry) {
      setTranslationCache((prev) => {
        const next = [entry, ...prev.filter((c) => c.key !== entry.key)];
        storage.saveCache(next);
        return next;
      });
    }
    if (consumedFreeUse) {
      handleUpdateSettings({
        transliterationFreeUsesUsed: settings.transliterationFreeUsesUsed + 1,
      });
    }
  };

  const handleClearCache = () => {
    setTranslationCache([]);
    storage.saveCache([]);
  };

  const handleRestoreBackup = (rawJson: string) => {
    const restored = storage.restoreFullBackup(rawJson);
    setProducts(restored.products);
    setCompanies(restored.companies);
    setTemplates(restored.templates);
    setSettings(restored.settings);
    setTranslationCache(restored.cache);
    if (restored.products[0]) setSelectedProductId(restored.products[0].id);
  };

  const handleSessionChange = (session: RssAccountSession | null) => {
    setAccountSession(session);
    storage.saveAccount(session);
  };

  const navItems: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Products', label: 'Products', icon: Package },
    { id: 'Designer', label: 'Label Designer', icon: Palette },
    { id: 'Templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'Companies', label: 'Import & Distributed By', icon: Building2 },
    { id: 'Print', label: 'Print Manager', icon: Printer },
    { id: 'Import', label: 'Import / Export', icon: FileSpreadsheet },
  ];

  const clock = formatClockParts(clockNow, settings);
  const pageInfo = PAGE_META[activePage];
  const previewProduct = products.find((p) => p.id === selectedProductId) ?? products[0] ?? null;

  return (
    <>
      {/* Dynamic @page physical size rule for 100% scale print / PDF */}
      <style>{`
        @media print {
          @page {
            size: ${printCalc.paperWidthMm}mm ${printCalc.paperHeightMm}mm;
            margin: 0;
          }
        }
      `}</style>

      {/* MAIN INTERACTIVE WORKSPACE (hidden during print) */}
      <div className="min-h-screen flex bg-[#F5F6F8] dark:bg-[#14171D] text-[#20242B] dark:text-slate-100 no-print">
        {/* Mobile Sidebar Overlay */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        {/* Sidebar (RSS Black & Gold #20242B) */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[244px] shrink-0 bg-[#20242B] text-white flex flex-col justify-between transition-transform duration-200 ${
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex flex-col min-h-0 flex-1 overflow-y-auto">
            {/* Brand Lockup */}
            <div className="px-5 pt-6 pb-6 flex items-start justify-between">
              <div>
                <div className="text-[30px] leading-none font-bold text-[#D5AD5B] tracking-tight">
                  RSS
                </div>
                <div className="text-xs font-semibold tracking-[0.14em] text-white mt-1.5">
                  LABEL MAKER
                </div>
                <div className="text-[9px] tracking-[0.12em] text-[#AEB4BD] mt-1.5">
                  RAZEEN SECURE SOLUTION
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="lg:hidden p-1 text-[#AEB4BD] hover:text-white cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation */}
            <nav className="px-3 flex-1 space-y-1">
              <div className="px-2.5 pb-1.5 text-[10px] font-bold tracking-[0.12em] text-[#777F89]">
                WORKSPACE
              </div>
              {navItems.map(({ id, label, icon: Icon }) => {
                const selected = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActivePage(id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#373D46] text-white'
                        : 'text-[#D4D8DE] hover:bg-[#2B3038] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${selected ? 'text-[#D5AD5B]' : 'text-[#9BA3AF]'}`}
                    />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}

              <div className="px-2.5 pt-5 pb-1.5 text-[10px] font-bold tracking-[0.12em] text-[#777F89]">
                PREFERENCES
              </div>
              <button
                type="button"
                onClick={() => {
                  setActivePage('Settings');
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activePage === 'Settings'
                    ? 'bg-[#373D46] text-white'
                    : 'text-[#D4D8DE] hover:bg-[#2B3038] hover:text-white'
                }`}
              >
                <SettingsIcon
                  className={`w-4 h-4 shrink-0 ${
                    activePage === 'Settings' ? 'text-[#D5AD5B]' : 'text-[#9BA3AF]'
                  }`}
                />
                <span>Settings</span>
              </button>
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="px-5 py-4 border-t border-[#343A43] shrink-0">
            <div className="text-[9px] font-semibold tracking-[0.12em] text-[#AEB4BD]">
              FREE STANDALONE EDITION
            </div>
            <div className="text-[9px] tracking-wider text-[#777F89] mt-1">
              LOCAL WORKSPACE · OFFLINE READY
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Header (72px) */}
          <header className="h-[72px] shrink-0 bg-white dark:bg-[#1A1D24] border-b border-[#E6E8EB] dark:border-[#2A303B] px-4 lg:px-7 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-md hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-[#20242B] dark:text-white truncate">
                  {pageInfo.title}
                </h1>
                <p className="text-[11px] text-[#77808C] dark:text-slate-400 truncate">
                  {pageInfo.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5" />
                {accountSession ? 'My account' : 'Sign in'}
              </button>

              {(settings.showDate || settings.showTime || settings.showDayName) && (
                <div className="hidden sm:flex flex-col items-end leading-tight text-right min-w-[138px]">
                  {settings.showDate && (
                    <span className="text-[10px] text-[#77808C] dark:text-slate-400 tabular-nums">
                      {clock.dateStr}
                    </span>
                  )}
                  {settings.showTime && (
                    <span className="text-sm font-bold font-mono-tabular text-[#20242B] dark:text-white">
                      {clock.timeStr}
                    </span>
                  )}
                  {settings.showDayName && (
                    <span className="text-[9px] text-[#98702B] dark:text-[#D5AD5B] truncate max-w-[175px]">
                      {clock.dayStr}
                    </span>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Content Container */}
          <main className="flex-1 p-4 lg:p-7 max-w-[1480px] w-full mx-auto">
            {activePage === 'Dashboard' && (
              <DashboardPage
                products={products}
                companies={companies}
                templates={templates}
                activeTemplate={activeTemplate}
                sheetLayout={sheetLayout}
                onNavigate={setActivePage}
                onOpenProductInDesigner={(id) => {
                  setSelectedProductId(id);
                  setActivePage('Designer');
                }}
              />
            )}

            {activePage === 'Products' && (
              <ProductsPage
                products={products}
                companies={companies}
                settings={settings}
                translationCache={translationCache}
                draftProduct={draftProduct}
                onDraftChange={setDraftProduct}
                onSaveProduct={handleSaveProduct}
                onDeleteProduct={handleDeleteProduct}
                onDuplicateProduct={handleDuplicateProduct}
                onOpenInDesigner={(id) => {
                  setSelectedProductId(id);
                  setActivePage('Designer');
                }}
                onRecordTransliteration={handleRecordTransliteration}
              />
            )}

            {activePage === 'Companies' && (
              <CompaniesPage
                companies={companies}
                products={products}
                onSaveCompany={handleSaveCompany}
                onDeleteCompany={handleDeleteCompany}
              />
            )}

            {activePage === 'Designer' && (
              <DesignerPage
                products={products}
                selectedProductId={selectedProductId}
                onSelectProduct={setSelectedProductId}
                templates={templates}
                activeTemplate={activeTemplate}
                onSelectTemplate={(id) => handleSelectTemplate(id, false)}
                onUpdateTemplate={handleUpdateTemplate}
                onSaveAsNewTemplate={handleSaveAsNewTemplate}
                sheetLayout={sheetLayout}
                onUpdateSheetLayout={setSheetLayout}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            )}

            {activePage === 'Templates' && (
              <TemplatesPage
                templates={templates}
                activeTemplateId={activeTemplate.id}
                previewProduct={previewProduct}
                onSelectTemplate={handleSelectTemplate}
                onDuplicateTemplate={handleDuplicateTemplate}
                onDeleteTemplate={handleDeleteTemplate}
                onSetDefaultTemplate={handleSetDefaultTemplate}
                onImportTemplate={handleSaveAsNewTemplate}
              />
            )}

            {activePage === 'Print' && (
              <PrintManagerPage
                products={products}
                activeTemplate={activeTemplate}
                sheetLayout={sheetLayout}
                onUpdateSheetLayout={setSheetLayout}
                selectedPrinterId={selectedPrinterId}
                onSelectPrinter={setSelectedPrinterId}
                settings={settings}
                onTriggerPrint={handleTriggerPrint}
              />
            )}

            {activePage === 'Import' && (
              <ImportExportPage products={products} onImportProducts={handleImportProducts} />
            )}

            {activePage === 'Settings' && (
              <SettingsPage
                settings={settings}
                translationCache={translationCache}
                onSaveSettings={handleSaveSettingsFull}
                onClearTranslationCache={handleClearCache}
                onRestoreBackup={handleRestoreBackup}
                lastSessionSavedAt={lastSessionSavedAt}
              />
            )}
          </main>
        </div>
      </div>

      {/* RSS Account Modal */}
      <AccountModal
        isOpen={accountModalOpen}
        session={accountSession}
        onClose={() => setAccountModalOpen(false)}
        onSessionChange={handleSessionChange}
      />

      {/* ACTUAL-SIZE 100% PHYSICAL MILLIMETRE PRINT OUTPUT */}
      <div className="print-only-root">
        {printJob?.mode === 'calibration' ? (
          <div
            className="print-sheet-page relative bg-white text-black"
            style={{
              width: `${printCalc.paperWidthMm}mm`,
              height: `${printCalc.paperHeightMm}mm`,
              padding: '15mm',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontSize: '14pt', fontWeight: 700 }}>
              RSS Label Maker — 100% Scale Calibration Test Page
            </div>
            <div style={{ fontSize: '9pt', marginTop: '2mm', color: '#444' }}>
              Paper: {printCalc.paperWidthMm} × {printCalc.paperHeightMm} mm · Configured Label:{' '}
              {printCalc.effectiveLabelWidthMm} × {printCalc.effectiveLabelHeightMm} mm · Grid:{' '}
              {printCalc.columns} × {printCalc.rows}
            </div>
            <div style={{ fontSize: '8.5pt', marginTop: '2mm', color: '#444' }}>
              Measure the square below with a ruler. It must measure exactly 100 mm × 100 mm. If it
              does not, set your printer driver scale to 100% (Actual Size) and Margins to None.
            </div>
            <div
              style={{
                width: '100mm',
                height: '100mm',
                border: '0.4mm solid #000',
                marginTop: '10mm',
                position: 'relative',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: 0,
                  right: 0,
                  borderTop: '0.25mm dashed #666',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 0,
                  bottom: 0,
                  borderLeft: '0.25mm dashed #666',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: '4mm',
                  left: '4mm',
                  fontSize: '9pt',
                  fontWeight: 700,
                }}
              >
                100 mm × 100 mm Verification Box
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: '4mm',
                  left: '4mm',
                  fontSize: '8pt',
                }}
              >
                Sinhala/Tamil Shaping Check: සිංහල · தமிழ் · සීනි · சர்க்கரை
              </div>
            </div>
          </div>
        ) : (
          printSheets.map((sheet) => (
            <div
              key={sheet.pageNumber}
              className="print-sheet-page relative bg-white"
              style={{
                width: `${printCalc.paperWidthMm}mm`,
                height: `${printCalc.paperHeightMm}mm`,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {sheet.slots.map((slot) => {
                const prod = slot.productId ? productMap.get(slot.productId) ?? null : null;
                if (!prod) return null;
                return (
                  <div
                    key={slot.slotIndex}
                    style={{
                      position: 'absolute',
                      left: `${slot.xMm}mm`,
                      top: `${slot.yMm}mm`,
                      width: `${printCalc.effectiveLabelWidthMm}mm`,
                      height: `${printCalc.effectiveLabelHeightMm}mm`,
                    }}
                  >
                    <LabelRenderer
                      template={activeTemplate}
                      product={prod}
                      mode="print"
                      overrideWidthMm={printCalc.effectiveLabelWidthMm}
                      overrideHeightMm={printCalc.effectiveLabelHeightMm}
                      enableBarcode={settings.barcodeEnabled}
                      enableQr={settings.qrEnabled}
                    />
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </>
  );
};

export default App;
