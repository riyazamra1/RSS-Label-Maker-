import React, { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';

interface BarcodeProps {
  value: string;
  heightPx?: number;
  className?: string;
}

export const BarcodeSvg: React.FC<BarcodeProps> = ({ value, heightPx = 26, className = '' }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const safeVal = value.trim() || 'RSS-000001';

  useEffect(() => {
    if (!svgRef.current) return;
    try {
      JsBarcode(svgRef.current, safeVal, {
        format: 'CODE128',
        width: 1.2,
        height: heightPx,
        displayValue: true,
        fontSize: 9,
        margin: 1,
        background: 'transparent',
        lineColor: '#111827',
      });
    } catch {
      // Fallback if invalid characters are typed
      try {
        JsBarcode(svgRef.current, 'RSS-LABEL', {
          format: 'CODE128',
          width: 1.2,
          height: heightPx,
          displayValue: true,
          fontSize: 9,
          margin: 1,
          background: 'transparent',
          lineColor: '#111827',
        });
      } catch {
        // Ignore
      }
    }
  }, [safeVal, heightPx]);

  return <svg ref={svgRef} className={`max-w-full block ${className}`} />;
};

interface QrProps {
  value: string;
  sizePx?: number;
  className?: string;
}

export const QrCodeImg: React.FC<QrProps> = ({ value, sizePx = 42, className = '' }) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const safeVal = value.trim() || 'RSS Label Maker';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(safeVal, {
      width: Math.max(64, Math.round(sizePx * 2)),
      margin: 1,
      color: { dark: '#111827', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [safeVal, sizePx]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: sizePx, height: sizePx }}
        className={`border border-neutral-300 bg-neutral-100 flex items-center justify-center text-[8px] text-neutral-500 ${className}`}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code for ${safeVal}`}
      style={{ width: sizePx, height: sizePx }}
      className={`block shrink-0 ${className}`}
    />
  );
};
