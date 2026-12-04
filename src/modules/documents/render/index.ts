import type { Belge, Bicim } from '../model';

/** Çiziciler ağır kütüphaneler kullandığı için yalnızca ihtiyaç anında yüklenir. */
export async function belgeUret(belge: Belge, bicim: Bicim): Promise<Blob> {
  if (bicim === 'docx') return (await import('./docx')).docxUret(belge);
  if (bicim === 'pdf') return (await import('./pdf')).pdfUret(belge);
  return (await import('./xlsx')).xlsxUret(belge);
}
