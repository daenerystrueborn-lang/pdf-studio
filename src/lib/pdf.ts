import { jsPDF } from 'jspdf';
import type { StudioDoc, Page, PageSize, Orientation } from '../types';
import { PAGE_DIMENSIONS } from '../types';
import { pdfFontName } from './fonts';

function pxToMm(px: number): number {
  return px * 0.264583;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return [r, g, b];
}

function getPageFormat(size: PageSize, orientation: Orientation): [number, number] {
  const dim = PAGE_DIMENSIONS[size];
  const wMm = pxToMm(dim.w);
  const hMm = pxToMm(dim.h);
  return orientation === 'landscape' ? [hMm, wMm] : [wMm, hMm];
}

function renderPage(pdf: jsPDF, page: Page, pageMm: [number, number]): void {
  const [W, H] = pageMm;

  // Background
  const [br, bg, bb] = hexToRgb(page.bgColor || '#ffffff');
  pdf.setFillColor(br, bg, bb);
  pdf.rect(0, 0, W, H, 'F');

  // Border
  if (page.borderWidth > 0 && page.borderStyle !== 'none') {
    const [dr, dg, db] = hexToRgb(page.borderColor || '#000000');
    pdf.setDrawColor(dr, dg, db);
    pdf.setLineWidth(pxToMm(page.borderWidth));
    if (page.borderStyle === 'dashed') pdf.setLineDashPattern([3, 2], 0);
    else if (page.borderStyle === 'dotted') pdf.setLineDashPattern([1, 2], 0);
    else pdf.setLineDashPattern([], 0);
    const inset = pxToMm(page.borderWidth / 2);
    pdf.rect(inset, inset, W - inset * 2, H - inset * 2, 'S');
    pdf.setLineDashPattern([], 0);
  }

  const mTop = pxToMm(page.marginTop ?? 60);
  const mBottom = pxToMm(page.marginBottom ?? 60);
  const mLeft = pxToMm(page.marginLeft ?? 72);
  const mRight = pxToMm(page.marginRight ?? 72);
  const textW = W - mLeft - mRight;

  const fontBase = pdfFontName(page.fontFamily || 'helvetica');
  const fontStyle = page.bold && page.italic ? 'bolditalic' : page.bold ? 'bold' : page.italic ? 'italic' : 'normal';
  pdf.setFont(fontBase, fontStyle);
  pdf.setFontSize(page.fontSize ?? 13);
  const [tr, tg, tb] = hexToRgb(page.textColor || '#1a1a1a');
  pdf.setTextColor(tr, tg, tb);

  if (page.isCover) {
    // Centered cover layout
    const titleSize = (page.fontSize ?? 13) * 2.2;
    const subtitleSize = (page.fontSize ?? 13) * 1.2;
    const authorSize = page.fontSize ?? 13;
    const midY = H / 2;

    pdf.setFont(fontBase, 'bold');
    pdf.setFontSize(titleSize);
    const titleLines = pdf.splitTextToSize(page.coverTitle || 'Document Title', textW);
    const titleH = titleLines.length * titleSize * 0.352778 * 1.3;
    pdf.text(titleLines, W / 2, midY - titleH / 2, { align: 'center' });

    if (page.coverSubtitle) {
      pdf.setFont(fontBase, 'normal');
      pdf.setFontSize(subtitleSize);
      pdf.text(page.coverSubtitle, W / 2, midY + titleH / 2 + 6, { align: 'center' });
    }

    if (page.coverAuthor) {
      pdf.setFont(fontBase, 'italic');
      pdf.setFontSize(authorSize);
      pdf.text(page.coverAuthor, W / 2, H - mBottom - 10, { align: 'center' });
    }
  } else {
    const lines = pdf.splitTextToSize(page.content || '', textW);
    const lineHeightMm = (page.fontSize ?? 13) * 0.352778 * (page.lineHeight ?? 1.7);
    let curY = mTop;

    for (const line of lines) {
      if (curY + lineHeightMm > H - mBottom) break;
      pdf.text(line, page.textAlign === 'right' ? mLeft + textW : page.textAlign === 'center' ? mLeft + textW / 2 : mLeft, curY, {
        align: page.textAlign === 'justify' ? 'left' : (page.textAlign || 'left'),
        maxWidth: textW,
      });
      curY += lineHeightMm;
    }
  }

  // Images
  for (const img of page.images) {
    try {
      const ext = img.src.startsWith('data:image/png') ? 'PNG' : img.src.startsWith('data:image/gif') ? 'GIF' : 'JPEG';
      pdf.addImage(img.src, ext, pxToMm(img.x), pxToMm(img.y), pxToMm(img.width), pxToMm(img.height));
    } catch {
      // skip unembeddable image
    }
  }
}

export function generateAndDownloadPDF(doc: StudioDoc): void {
  const { settings, pages } = doc;
  const pageMm = getPageFormat(settings.pageSize, settings.orientation);

  const pdf = new jsPDF({
    orientation: settings.orientation,
    unit: 'mm',
    format: pageMm,
  });

  pages.forEach((page, i) => {
    if (i > 0) pdf.addPage(pageMm, settings.orientation);
    renderPage(pdf, page, pageMm);
  });

  pdf.save(`${settings.title || 'document'}.pdf`);
}
