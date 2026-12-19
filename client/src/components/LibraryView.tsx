import { useState } from 'react';
import { Plus, Search, Star, Trash2, BookOpen } from 'lucide-react';
import type { StudyNotebook } from '../types/notebook';

interface LibraryViewProps {
  notebooks: StudyNotebook[];
  onOpenNotebook: (id: string) => void;
  onCreateNotebook: () => void;
  onToggleFavorite: (id: string) => void;
  onDeleteNotebook: (id: string) => void;
}

export default function LibraryView({
  notebooks,
  onOpenNotebook,
  onCreateNotebook,
  onToggleFavorite,
  onDeleteNotebook
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [examDate, setExamDate] = useState<string>(
    () => localStorage.getItem('study-exam-date') || ''
  );

  const dDayLabel = (() => {
    if (!examDate) return '시험일 설정';
    const diff = Math.ceil((new Date(examDate).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
    if (diff > 0) return `D-${diff}`;
    if (diff === 0) return 'D-Day';
    return `D+${Math.abs(diff)}`;
  })();

  const filtered = notebooks.filter((nb) => {
    if (filter === 'favorites' && !nb.favorite) return false;
    if (query.trim() && !nb.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex h-screen flex-col bg-[#EFECE6] text-[#1F1D1A]">
      {/* Library Header (iPad Safe Area top padding) */}
      <header
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
        className="border-b border-[#DFDAD0] bg-[#FAF8F3]/90 px-6 pb-4 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1F1D1A] text-[#FAF8F3]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">내 공부 서재</h1>
              <p className="text-xs text-[#787166]">GoodNotes 스타일 아날로그 스터디 노트</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DFDAD0] bg-[#F4F0E8] px-3 py-1.5 text-xs font-bold text-[#8C2D38]">
              <span>농촌지도사 {dDayLabel}</span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  localStorage.setItem('study-exam-date', e.target.value);
                }}
                className="w-4 cursor-pointer opacity-60"
              />
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8478]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="노트북 검색..."
                className="w-52 rounded-full border border-[#DFDAD0] bg-white/80 py-1.5 pr-3 pl-9 text-sm focus:border-[#787166] focus:outline-none"
              />
            </div>

            <div className="flex rounded-full bg-[#E8E3D8] p-0.5 text-xs font-semibold">
              <button
                onClick={() => setFilter('all')}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  filter === 'all' ? 'bg-[#FAF8F3] text-[#1F1D1A] shadow-2xs' : 'text-[#6B6459]'
                }`}
              >
                전체 ({notebooks.length})
              </button>
              <button
                onClick={() => setFilter('favorites')}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  filter === 'favorites' ? 'bg-[#FAF8F3] text-[#1F1D1A] shadow-2xs' : 'text-[#6B6459]'
                }`}
              >
                즐겨찾기
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Bookshelf Grid */}
      <main className="flex-1 overflow-auto px-6 py-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {/* New Notebook Card */}
          <button
            onClick={onCreateNotebook}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#C9C1B2] bg-[#FAF8F3]/60 text-[#6B6459] transition hover:border-[#1F1D1A] hover:bg-[#FAF8F3] hover:text-[#1F1D1A]"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAE5DA]">
              <Plus className="h-6 w-6" />
            </div>
            <span className="text-sm font-semibold">새 노트북</span>
          </button>

          {/* Notebook Covers */}
          {filtered.map((nb) => (
            <div key={nb.id} className="group flex flex-col">
              <div
                onClick={() => onOpenNotebook(nb.id)}
                style={{ backgroundColor: nb.coverColor }}
                className="gn-book-cover relative flex aspect-[3/4] cursor-pointer flex-col justify-between rounded-r-2xl rounded-l-md p-4 text-[#FAF8F3] transition duration-200 hover:-translate-y-1"
              >
                {/* Top actions */}
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-medium backdrop-blur-xs">
                    {nb.defaultTemplate === 'cornell'
                      ? '코넬'
                      : nb.defaultTemplate === 'lined'
                      ? '줄노트'
                      : nb.defaultTemplate === 'grid'
                      ? '모눈'
                      : nb.defaultTemplate === 'dotted'
                      ? '도트'
                      : '백지'}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(nb.id);
                    }}
                    className="rounded-full p-1 hover:bg-black/20"
                    title="즐겨찾기"
                  >
                    <Star
                      className={`h-4 w-4 ${nb.favorite ? 'fill-[#FBBF24] text-[#FBBF24]' : 'text-white/70'}`}
                    />
                  </button>
                </div>

                {/* Cover Title Band */}
                <div className="rounded-lg bg-[#FAF8F3]/95 px-3 py-2.5 text-[#1F1D1A] shadow-xs">
                  <p className="line-clamp-2 text-sm font-bold leading-snug">{nb.name}</p>
                </div>

                {/* Bottom info */}
                <div className="flex items-center justify-between text-[11px] text-white/80">
                  <span>{nb.pages.length}페이지</span>
                  {notebooks.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`"${nb.name}" 노트북을 삭제할까요?`)) {
                          onDeleteNotebook(nb.id);
                        }
                      }}
                      className="rounded-full bg-black/20 p-1.5 hover:bg-black/35"
                      title="노트북 삭제"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 px-1">
                <p className="truncate text-sm font-semibold text-[#1F1D1A]">{nb.name}</p>
                <p className="text-[11px] text-[#8C8478]">
                  {new Date(nb.updatedAt).toLocaleDateString('ko-KR')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
