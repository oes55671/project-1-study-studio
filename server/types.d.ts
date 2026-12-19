declare module 'pdf-parse' {
  interface PdfResult {
    numpages: number;
    text: string;
  }
  export default function pdfParse(dataBuffer: Buffer): Promise<PdfResult>;
}
