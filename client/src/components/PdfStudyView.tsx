import { useRef, useState } from 'react';
import { FileUp, CloudUpload, FileText } from 'lucide-react';

interface PdfStudyViewProps {
  onPdfExtracted: (fileName: string, text: string) => void;
  onUploadGDrive: (file: File) => Promise<void>;
}

export function PdfStudyView({ onPdfExtracted, onUploadGDrive }: PdfStudyViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setCurrentFile(file);
    setPdfUrl(URL.createObjectURL(file));
    setBusy(true);
    setStatus('PDF 텍스트 추출 중...');

    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/pdf/extract', { method: 'POST', body: form });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || '추출 실패');
      onPdfExtracted(file.name, data.text || '');
      setStatus(`${file.name} (${data.numPages ?? '?'}페이지) 텍스트 추출 완료`);
    } catch (err) {
      setStatus(`추출 오류: ${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDriveSync = async () => {
    if (!currentFile) return;
    setBusy(true);
    setStatus('구글 드라이브 업로드 중...');
    try {
      await onUploadGDrive(currentFile);
      setStatus('구글 드라이브(project 1/docs) 업로드 완료');
    } catch (err) {
      setStatus(`업로드 오류: ${String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <FileUp className="h-4 w-4" /> PDF 열기
          </button>
          {currentFile && (
            <button
              onClick={handleDriveSync}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <CloudUpload className="h-4 w-4 text-sky-600" /> 드라이브 백업
            </button>
          )}
        </div>
        {status && <span className="text-xs font-medium text-slate-500">{status}</span>}
      </div>

      {pdfUrl ? (
        <iframe
          src={pdfUrl}
          title="PDF Viewer"
          className="h-full w-full flex-1 border-0 bg-white"
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-slate-500">
          <FileText className="h-12 w-12 text-slate-300" />
          <p className="font-medium text-slate-700">굿노트/교재 PDF를 열어 공부하세요</p>
          <p className="text-sm">PDF를 열면 텍스트가 자동 추출되어 오른쪽 패널에서 바로 AI 요약과 퀴즈를 만들 수 있습니다.</p>
        </div>
      )}
    </div>
  );
}
