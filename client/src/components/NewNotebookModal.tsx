import { useState } from 'react';
import { X } from 'lucide-react';
import type { PaperColor, PaperTemplate } from '../types/notebook';

interface NewNotebookModalProps {
  onClose: () => void;
  onCreate: (opts: {
    name: string;
    coverColor: string;
    defaultTemplate: PaperTemplate;
    defaultPaperColor: PaperColor;
  }) => void;
}

const COVER_COLORS = [
  '#2B4C59', '#7C3A3F', '#3D4F41', '#4A4458', '#6B5843', '#1E3A5F', '#8C5E3C', '#2D3748'
];

const TEMPLATES: Array<{ id: PaperTemplate; label: string }> = [
  { id: 'cornell', label: '코넬 노트' },
  { id: 'lined', label: '줄노트' },
  { id: 'grid', label: '모눈종이' },
  { id: 'dotted', label: '도트 그리드' },
  { id: 'blank', label: '백지' }
];

export default function NewNotebookModal({ onClose, onCreate }: NewNotebookModalProps) {
  const [name, setName] = useState('');
  const [coverColor, setCoverColor] = useState(COVER_COLORS[0]);
  const [defaultTemplate, setDefaultTemplate] = useState<PaperTemplate>('cornell');
  const [defaultPaperColor, setDefaultPaperColor] = useState<PaperColor>('ivory');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      name: name.trim() || '새 공부 노트',
      coverColor,
      defaultTemplate,
      defaultPaperColor
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[#DFDAD0] bg-[#FAF8F3] p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1F1D1A]">새 노트북 만들기</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[#787166] hover:bg-[#EFECE4]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5C564D]">노트북 이름 (과목명)</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 재배학, 작물생리학, 농촌지도론"
              className="w-full rounded-xl border border-[#DFDAD0] bg-white px-3.5 py-2.5 text-sm focus:border-[#1F1D1A] focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['재배학', '작물생리학', '토양학', '식물병리학', '농촌지도론', '농업경영학', '기출 오답노트'].map((subj) => (
                <button
                  type="button"
                  key={subj}
                  onClick={() => setName(subj)}
                  className="rounded-full border border-[#DFDAD0] bg-[#F2EFE8] px-2.5 py-1 text-[11px] font-medium text-[#5C564D] hover:bg-[#E7E1D5] hover:text-[#1F1D1A]"
                >
                  + {subj}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5C564D]">표지 색상</label>
            <div className="flex flex-wrap gap-2">
              {COVER_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCoverColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-8 w-8 rounded-full transition ${
                    coverColor === c ? 'scale-110 ring-2 ring-[#1F1D1A] ring-offset-2 ring-offset-[#FAF8F3]' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5C564D]">기본 속지 템플릿</label>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setDefaultTemplate(t.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    defaultTemplate === t.id
                      ? 'border-[#1F1D1A] bg-[#1F1D1A] text-[#FAF8F3]'
                      : 'border-[#DFDAD0] bg-white text-[#5C564D] hover:bg-[#EFECE4]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#5C564D]">종이 색상</label>
            <div className="flex gap-2">
              {(
                [
                  ['ivory', '아이보리 종이'],
                  ['white', '순백 화이트'],
                  ['dark', '야간 다크']
                ] as const
              ).map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  onClick={() => setDefaultPaperColor(id)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    defaultPaperColor === id
                      ? 'border-[#1F1D1A] bg-[#1F1D1A] text-[#FAF8F3]'
                      : 'border-[#DFDAD0] bg-white text-[#5C564D]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-[#6B6459] hover:bg-[#EFECE4]"
          >
            취소
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#1F1D1A] px-5 py-2 text-sm font-semibold text-[#FAF8F3] hover:opacity-90"
          >
            만들기
          </button>
        </div>
      </form>
    </div>
  );
}
