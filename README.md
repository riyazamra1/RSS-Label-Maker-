# RSS Label Maker

Multilingual product label design, management, and 100% scale print-layout workspace by **Razeen Secure Solution**, built with React, TypeScript, Vite, and Tailwind CSS.

## Implemented Features

- **RSS Workspace & Navigation**: Black-and-gold RSS identity with clean light workspace and optional dark appearance, live configurable top-right clock, and RSS Core account modal.
- **Product Management**: English, Sinhala, and Tamil product names; explicit English-to-Sinhala/Tamil transliteration with local caching, 5 free uses allowance, Premium gate, and confirmation before overwriting manual edits; manual Sinhala/Tamil entry always free and offline.
- **Independent Print on Pack Controls**: Four independent checkboxes beside `M.F.D`, `EXP.D`, `B.No`, and `N.Wt` (`kg`, `g`, `mg`, `L`, `ml`) that independently substitute `"Printed on Pack"` in preview, saved records, and print output.
- **Pricing & Nutrition Panels**: Box Price (`M.R.P. Rs.`), Pieces per Box, optional Per-Piece Price checkbox with Automatic (`Box Price ÷ Pieces per Box`) and preserved Manual mode; Sugar, Salt, and Fat nutrition values with localized red/green/orange panels.
- **Import By & Distributed By**: Dedicated master records tab with name and full address auto-population plus product-level overrides.
- **Interactive Label Designer**: Millimetre rulers, zoom (50%–225% + 100% actual size), field visibility toggles, typography & color controls, nutrition panel ordering, custom text/shape/logo overlays, optional Barcode (Code128) & QR Code toggles, Auto-Align & Reflow, Undo/Redo, and real overflow warnings.
- **Template Management**: Three protected built-in templates (`Food Product Label`, `General Product Label`, `Barcode & Price Label`), custom template creation, duplication, default selection, and JSON import/export.
- **Print Manager & Calibration**: Arbitrary mm/cm paper and label dimensions (`A4`, `A5`, `Letter`, `Custom`), exact sheet grid math, hardware printable-area validation, partial-sheet starting label slot, multi-sheet visual preview, 100% scale printing / vector PDF export with Sinhala & Tamil shaping, and a `100 mm × 100 mm` calibration test page.
- **Bulk Import / Export & Backups**: Excel (`.xlsx`, `.xls`) and CSV upload with column-to-field mapping and row-level validation preview, catalog export, automatic session recovery, and full JSON local database backup/restore.

## Run Locally

```bash
npm install
npm run dev
```

The development server runs on `http://0.0.0.0:3000`. See [REQUIREMENTS.md](REQUIREMENTS.md) for the complete product specification.
