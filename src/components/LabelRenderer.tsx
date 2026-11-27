import React, { useEffect, useRef } from 'react';
import { LabelTemplate, Product } from '../types';
import { computePerPiecePrice } from '../services/layoutEngine';
import { BarcodeSvg, QrCodeImg } from './BarcodeQr';

interface LabelRendererProps {
  template: LabelTemplate;
  product: Product | null;
  /** Render in CSS physical mm units (for print) or scaled pixels (for canvas preview) */
  mode?: 'preview' | 'print';
  pxPerMm?: number;
  overrideWidthMm?: number;
  overrideHeightMm?: number;
  enableBarcode?: boolean;
  enableQr?: boolean;
  selectedSection?: string | null;
  onSelectSection?: (sectionId: string) => void;
  onOverflowChange?: (overflowing: boolean, details: string) => void;
}

function packFieldValue(actual: string, printOnPack: boolean): string {
  if (printOnPack) return 'Printed on Pack';
  return actual.trim() ? actual.trim() : '—';
}

export const LabelRenderer: React.FC<LabelRendererProps> = ({
  template,
  product,
  mode = 'preview',
  pxPerMm = 5,
  overrideWidthMm,
  overrideHeightMm,
  enableBarcode,
  enableQr,
  selectedSection,
  onSelectSection,
  onOverflowChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const widthMm = overrideWidthMm ?? template.widthMm;
  const heightMm = overrideHeightMm ?? template.heightMm;

  const scaleFactor = mode === 'print' ? 1 : pxPerMm / 3.7795275591;

  const showBarcode = enableBarcode ?? template.visibility.barcode;
  const showQr = enableQr ?? template.visibility.qrCode;

  useEffect(() => {
    if (!onOverflowChange || !containerRef.current || !contentRef.current) return;
    const frame = requestAnimationFrame(() => {
      if (!containerRef.current || !contentRef.current) return;
      const box = containerRef.current;
      const inner = contentRef.current;
      const vOverflow = inner.scrollHeight > box.clientHeight + 2;
      const hOverflow = inner.scrollWidth > box.clientWidth + 2;
      if (vOverflow || hOverflow) {
        const extraV = Math.max(0, Math.round((inner.scrollHeight - box.clientHeight) / (pxPerMm || 3.78)));
        const extraH = Math.max(0, Math.round((inner.scrollWidth - box.clientWidth) / (pxPerMm || 3.78)));
        const parts: string[] = [];
        if (vOverflow) parts.push(`vertical overflow (~${Math.max(1, extraV)} mm)`);
        if (hOverflow) parts.push(`horizontal overflow (~${Math.max(1, extraH)} mm)`);
        onOverflowChange(
          true,
          `Content exceeds label bounds (${parts.join(', ')}). Increase label dimensions, reduce font size, or hide optional fields.`
        );
      } else {
        onOverflowChange(false, '');
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [template, product, widthMm, heightMm, pxPerMm, showBarcode, showQr, onOverflowChange]);

  const englishTitle = product?.englishName.trim()
    ? product.englishName.trim().toUpperCase()
    : 'PRODUCT NAME';

  const localNamesLine = product
    ? [product.sinhalaName.trim(), product.tamilName.trim()].filter(Boolean).join('  •  ')
    : 'සිංහල නම  •  தமிழ் பெயர்';

  const netWeightActual =
    product && product.netWeightValue.trim()
      ? `${product.netWeightValue.trim()} ${product.netWeightUnit}`
      : '';

  const mfdText = product ? packFieldValue(product.mfd, product.printMfdOnPack) : '—';
  const expText = product ? packFieldValue(product.expiry, product.printExpiryOnPack) : '—';
  const batchText = product ? packFieldValue(product.batch, product.printBatchOnPack) : '—';
  const netWtText = product ? packFieldValue(netWeightActual, product.printNetWeightOnPack) : '—';

  const boxPriceText = product?.boxPrice.trim() ? product.boxPrice.trim() : '—';
  const perPieceInfo =
    product && product.showPerPiecePrice
      ? computePerPiecePrice(
          product.boxPrice,
          product.piecesPerBox,
          product.perPiecePricingMode,
          product.manualPerPiecePrice
        )
      : null;

  const fontUnit = (pt: number) =>
    mode === 'print' ? `${pt}pt` : `${(pt * 1.3333 * scaleFactor).toFixed(2)}px`;
  const mmUnit = (mm: number) =>
    mode === 'print' ? `${mm}mm` : `${(mm * pxPerMm).toFixed(2)}px`;

  const sectionHighlight = (id: string) =>
    onSelectSection && selectedSection === id
      ? 'outline-1 outline-dashed outline-[#C69A43] bg-[#C69A43]/5 rounded-xs'
      : onSelectSection
      ? 'hover:outline-1 hover:outline-dashed hover:outline-[#C69A43]/60 cursor-pointer rounded-xs'
      : '';

  const visibleNutrition = template.nutritionOrder.filter((n) => n.visible);

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'header':
        if (!template.visibility.englishName && !template.visibility.localNames && !template.visibility.logo) {
          return null;
        }
        return (
          <div
            key="header"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('header');
              }
            }}
            className={`w-full ${sectionHighlight('header')}`}
            style={{ textAlign: template.headingAlign }}
          >
            {template.visibility.logo && template.logoDataUrl && (
              <img
                src={template.logoDataUrl}
                alt="Brand logo"
                style={{
                  height: mmUnit(7),
                  margin:
                    template.headingAlign === 'center'
                      ? '0 auto 2px'
                      : template.headingAlign === 'right'
                      ? '0 0 2px auto'
                      : '0 auto 2px 0',
                }}
                className="object-contain block"
              />
            )}
            {template.visibility.englishName && (
              <div
                style={{
                  color: template.headingColor,
                  fontSize: fontUnit(template.headingSizePt),
                  lineHeight: 1.15,
                  fontWeight: 700,
                }}
                className="break-words"
              >
                {englishTitle}
              </div>
            )}
            {template.visibility.localNames && localNamesLine && (
              <div
                style={{
                  color: template.localNameColor,
                  fontSize: fontUnit(template.localNameSizePt),
                  lineHeight: 1.25,
                  marginTop: mmUnit(0.4),
                }}
                className="break-words"
              >
                {localNamesLine}
              </div>
            )}
          </div>
        );

      case 'details': {
        const rows: Array<{ label: string; value: string; isPack: boolean }> = [];
        if (template.visibility.mfd)
          rows.push({ label: 'M.F.D', value: mfdText, isPack: Boolean(product?.printMfdOnPack) });
        if (template.visibility.expiry)
          rows.push({ label: 'EXP.D', value: expText, isPack: Boolean(product?.printExpiryOnPack) });
        if (template.visibility.batch)
          rows.push({ label: 'B.No', value: batchText, isPack: Boolean(product?.printBatchOnPack) });
        if (template.visibility.netWeight)
          rows.push({
            label: 'N.Wt',
            value: netWtText,
            isPack: Boolean(product?.printNetWeightOnPack),
          });
        if (rows.length === 0) return null;

        return (
          <div
            key="details"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('details');
              }
            }}
            className={`w-full ${sectionHighlight('details')}`}
            style={{
              marginTop: mmUnit(1.2),
              color: template.bodyColor,
              fontSize: fontUnit(template.bodySizePt),
              lineHeight: 1.32,
            }}
          >
            <div className="grid grid-cols-1 gap-0">
              {rows.map((r) => (
                <div key={r.label} className="flex items-baseline gap-1 tabular-nums">
                  <span className="font-semibold shrink-0" style={{ minWidth: mmUnit(11) }}>
                    {r.label}
                  </span>
                  <span>:</span>
                  <span className={r.isPack ? 'italic font-medium' : ''}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'price':
        if (!template.visibility.mrp && !(template.visibility.perPiecePrice && perPieceInfo)) {
          return null;
        }
        return (
          <div
            key="price"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('price');
              }
            }}
            className={`w-full text-center ${sectionHighlight('price')}`}
            style={{ marginTop: mmUnit(1.2), marginBottom: mmUnit(1.2) }}
          >
            {template.visibility.mrp && (
              <div
                style={{
                  color: template.priceColor,
                  fontSize: fontUnit(template.priceSizePt),
                  fontWeight: 700,
                  lineHeight: 1.15,
                }}
                className="tabular-nums"
              >
                M.R.P. (Rs.) {boxPriceText}
              </div>
            )}
            {template.visibility.perPiecePrice && product?.showPerPiecePrice && perPieceInfo?.display && (
              <div
                style={{
                  color: template.bodyColor,
                  fontSize: fontUnit(Math.max(5.5, template.bodySizePt * 0.92)),
                  lineHeight: 1.2,
                  marginTop: mmUnit(0.3),
                }}
                className="tabular-nums font-medium"
              >
                Per Piece: Rs. {perPieceInfo.display} ({product.piecesPerBox} pcs/box)
              </div>
            )}
          </div>
        );

      case 'nutrition':
        if (!template.visibility.nutritionPanels || visibleNutrition.length === 0) return null;
        return (
          <div
            key="nutrition"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('nutrition');
              }
            }}
            className={`w-full grid ${sectionHighlight('nutrition')}`}
            style={{
              gridTemplateColumns: `repeat(${visibleNutrition.length}, minmax(0, 1fr))`,
              gap: mmUnit(0.8),
              marginTop: mmUnit(0.8),
            }}
          >
            {visibleNutrition.map((panel) => {
              const nut = product ? product[panel.id] : null;
              const valText =
                nut && nut.value.trim()
                  ? `${nut.value.trim()} ${nut.unit || 'g/100g'}`
                  : `— ${nut?.unit || 'g/100g'}`;
              return (
                <div
                  key={panel.id}
                  style={{
                    backgroundColor: panel.color,
                    padding: mmUnit(0.9),
                  }}
                  className="flex flex-col items-center justify-between text-center"
                >
                  <div
                    style={{
                      color: '#FFFFFF',
                      fontSize: fontUnit(Math.max(5.2, template.bodySizePt * 0.95)),
                      fontWeight: 700,
                      lineHeight: 1.1,
                    }}
                  >
                    {panel.labelEn}
                  </div>
                  <div
                    style={{
                      color: '#FFFFFF',
                      fontSize: fontUnit(Math.max(4.4, template.bodySizePt * 0.72)),
                      lineHeight: 1.2,
                      marginBottom: mmUnit(0.5),
                    }}
                  >
                    {panel.labelSi} · {panel.labelTa}
                  </div>
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#1F2329',
                      fontSize: fontUnit(Math.max(5, template.bodySizePt * 0.88)),
                      fontWeight: 600,
                      padding: `${mmUnit(0.35)} ${mmUnit(0.5)}`,
                      lineHeight: 1.15,
                    }}
                    className="w-full tabular-nums"
                  >
                    {valText}
                  </div>
                </div>
              );
            })}
          </div>
        );

      case 'ingredients':
        if (!template.visibility.ingredients || !product?.ingredients.trim()) return null;
        return (
          <div
            key="ingredients"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('ingredients');
              }
            }}
            className={`w-full ${sectionHighlight('ingredients')}`}
            style={{
              marginTop: mmUnit(1),
              color: template.bodyColor,
              fontSize: fontUnit(Math.max(5, template.bodySizePt * 0.82)),
              lineHeight: 1.25,
            }}
          >
            <span className="font-bold">Ingredients: </span>
            <span>{product.ingredients.trim()}</span>
          </div>
        );

      case 'warning':
        if (!template.visibility.warning || !product?.warning.trim()) return null;
        return (
          <div
            key="warning"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('warning');
              }
            }}
            className={`w-full ${sectionHighlight('warning')}`}
            style={{
              marginTop: mmUnit(0.8),
              color: '#991B1B',
              fontSize: fontUnit(Math.max(5, template.bodySizePt * 0.8)),
              lineHeight: 1.25,
            }}
          >
            <span className="font-bold">Warning: </span>
            <span>{product.warning.trim()}</span>
          </div>
        );

      case 'companies': {
        const showImp = template.visibility.importBy && (product?.importByName.trim() || product?.importByAddress.trim());
        const showDist =
          template.visibility.distributedBy &&
          (product?.distributedByName.trim() || product?.distributedByAddress.trim());
        if (!showImp && !showDist) {
          if (template.visibility.importBy && !product) {
            return (
              <div
                key="companies"
                onClick={(e) => {
                  if (onSelectSection) {
                    e.stopPropagation();
                    onSelectSection('companies');
                  }
                }}
                className={`w-full ${sectionHighlight('companies')}`}
                style={{
                  marginTop: mmUnit(1.2),
                  paddingTop: mmUnit(0.8),
                  borderTop: '0.5px solid #D1D5DB',
                  color: template.bodyColor,
                  fontSize: fontUnit(Math.max(5, template.bodySizePt * 0.85)),
                  lineHeight: 1.25,
                }}
              >
                <div className="font-bold">Import By:</div>
                <div>Importer Company Name &amp; Full Address</div>
              </div>
            );
          }
          return null;
        }
        return (
          <div
            key="companies"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('companies');
              }
            }}
            className={`w-full ${sectionHighlight('companies')}`}
            style={{
              marginTop: mmUnit(1.1),
              paddingTop: mmUnit(0.7),
              borderTop: '0.5px solid #D1D5DB',
              color: template.bodyColor,
              fontSize: fontUnit(Math.max(4.8, template.bodySizePt * 0.82)),
              lineHeight: 1.25,
            }}
          >
            {showImp && (
              <div>
                <span className="font-bold">Import By: </span>
                <span className="font-semibold">{product?.importByName}</span>
                {product?.importByAddress ? ` — ${product.importByAddress}` : ''}
              </div>
            )}
            {showDist && (
              <div style={{ marginTop: showImp ? mmUnit(0.4) : 0 }}>
                <span className="font-bold">Distributed By: </span>
                <span className="font-semibold">{product?.distributedByName}</span>
                {product?.distributedByAddress ? ` — ${product.distributedByAddress}` : ''}
              </div>
            )}
          </div>
        );
      }

      case 'codes':
        if (!showBarcode && !showQr) return null;
        return (
          <div
            key="codes"
            onClick={(e) => {
              if (onSelectSection) {
                e.stopPropagation();
                onSelectSection('codes');
              }
            }}
            className={`w-full flex items-center justify-between gap-2 ${sectionHighlight('codes')}`}
            style={{ marginTop: mmUnit(1) }}
          >
            {showBarcode && (
              <div className="flex-1 flex justify-center overflow-hidden">
                <BarcodeSvg
                  value={product?.barcodeValue || product?.batch || 'RSS-1001'}
                  heightPx={mode === 'print' ? 20 : Math.max(18, Math.round(5.5 * pxPerMm))}
                />
              </div>
            )}
            {showQr && (
              <QrCodeImg
                value={
                  product?.qrValue ||
                  `${product?.englishName || 'RSS Label'} | Batch: ${product?.batch || 'N/A'}`
                }
                sizePx={mode === 'print' ? 32 : Math.max(28, Math.round(9 * pxPerMm))}
              />
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: mmUnit(widthMm),
        height: mmUnit(heightMm),
        padding: mmUnit(template.paddingMm),
        backgroundColor: template.backgroundColor,
        border: `${mmUnit(template.borderWidthMm)} solid ${template.borderColor}`,
        fontFamily: template.fontFamily,
        boxSizing: 'border-box',
        position: 'relative',
        overflow: 'visible',
      }}
      className="select-none shadow-xs"
    >
      <div ref={contentRef} className="w-full h-full flex flex-col justify-between">
        {template.sectionOrder.map((sec) => renderSection(sec))}
      </div>

      {/* Custom positioned overlay elements */}
      {template.customElements.map((el) => (
        <div
          key={el.id}
          onClick={(e) => {
            if (onSelectSection) {
              e.stopPropagation();
              onSelectSection(`custom:${el.id}`);
            }
          }}
          style={{
            position: 'absolute',
            left: mmUnit(el.xMm),
            top: mmUnit(el.yMm),
            width: mmUnit(el.widthMm),
            minHeight: mmUnit(el.heightMm),
            fontSize: fontUnit(el.fontSizePt),
            fontWeight: el.fontWeight === 'bold' ? 700 : el.fontWeight === 'semibold' ? 600 : 400,
            color: el.color,
            backgroundColor: el.backgroundColor,
            border: el.borderColor !== 'transparent' ? `1px solid ${el.borderColor}` : 'none',
            textAlign: el.align,
            padding: mmUnit(0.5),
            boxSizing: 'border-box',
          }}
          className={sectionHighlight(`custom:${el.id}`)}
        >
          {el.type === 'text' ? el.content : null}
        </div>
      ))}
    </div>
  );
};
