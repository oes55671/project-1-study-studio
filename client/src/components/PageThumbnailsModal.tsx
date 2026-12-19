import { Plus, Trash2, X } from 'lucide-react';
import type { StudyNotebook } from '../types/notebook';

interface PageThumbnailsModalProps {
  notebook: StudyNotebook;
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  onClose: () => void;
}

export default function PageThumbnailsModal({
  notebook,
  activePageId,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onClose
}: PageThumbnailsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl border border-[#DFDAD0] bg-[#FAF8F3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DFDAD0] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-[#1F1D1A]">{notebook.name} — 페이지 모아보기</h2>
            <p className="text-xs text-[#787166]">총 {notebook.pages.length}페이지</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onAddPage}
              className="flex items-center gap-1 rounded-xl bg-[#1F1D1A] px-3 py-1.5 text-xs font-semibold text-[#FAF8F3]"
            >
              <Plus className="h-3.5 w-3.5" /> 새 페이지
            </button>
            <button onClick={onClose} className="rounded-lg p-1.5 text-[#787166] hover:bg-[#EFECE4]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-4 overflow-auto p-5 sm:grid-cols-3 md:grid-cols-4">
          {notebook.pages.map((pg, idx) => {
            const active = pg.id === activePageId;
            return (
              <div
                key={pg.id}
                onClick={() => {
                  onSelectPage(pg.id);
                  onClose();
                }}
                className={`group relative flex aspect-[3/4] cursor-pointer flex-col justify-between rounded-xl border p-3 transition ${
                  active
                    ? 'border-[#1F1D1A] bg-white ring-2 ring-[#1F1D1A]'
                    : 'border-[#DFDAD0] bg-white/80 hover:border-[#8C8478]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-[#787166]">
                  <span className="font-semibold">{idx + 1}p</span>
                  {notebook.pages.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePage(pg.id);
                      }}
                      title="페이지 삭제"
                      className="rounded-md bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="my-auto text-center">
                  <p className="line-clamp-2 text-xs font-semibold text-[#1F1D1A]">{pg.title}</p>
                  <p className="mt-1 text-[10px] text-[#8C8478]">
                    획 {pg.strokes.length} · 텍스트 {pg.textBoxes.length}
                  </p>
                </div>

                <div className="text-center text-[10px] text-[#9B9284]">
                  {pg.template}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
