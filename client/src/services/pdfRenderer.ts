import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface RenderedPdfPage {
  pageNumber: number;
  bgDataUrl: string;
  text: string;
}

export async function renderPdfToStudyPages(
  file: File,
  maxPages = 20
): Promise<RenderedPdfPage[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const count = Math.min(pdf.numPages, maxPages);
  const results: RenderedPdfPage[] = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetWidth = 860;
    const scale = (targetWidth / baseViewport.width) * 1.5;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    }

    const textContent = await page.getTextContent();
    const text = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    results.push({
      pageNumber: i,
      bgDataUrl: canvas.toDataURL('image/jpeg', 0.85),
      text
    });
  }

  return results;
}
