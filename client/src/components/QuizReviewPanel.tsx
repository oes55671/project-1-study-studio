import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, CheckCircle2, Sparkles } from 'lucide-react';

export interface QuizItem {
  question: string;
  answer: string;
}

interface QuizReviewPanelProps {
  quizzes: QuizItem[];
  onGenerate?: () => void;
  isLoading?: boolean;
}

export function QuizReviewPanel({ quizzes, onGenerate, isLoading }: QuizReviewPanelProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastered, setMastered] = useState<Record<number, boolean>>({});

  if (quizzes.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-slate-500">
        <Sparkles className="h-10 w-10 text-indigo-400" />
        <div>
          <p className="font-semibold text-slate-700">아직 생성된 복습 퀴즈가 없습니다</p>
          <p className="mt-1 text-sm">노트를 작성하거나 PDF를 업로드한 뒤 AI 요약/퀴즈 생성을 눌러주세요.</p>
        </div>
        {onGenerate && (
          <button
            onClick={onGenerate}
            disabled={isLoading}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {isLoading ? '로컬 Qwen 생성 중...' : 'AI 복습 퀴즈 생성'}
          </button>
        )}
      </div>
    );
  }

  const safeIndex = Math.min(index, quizzes.length - 1);
  const current = quizzes[safeIndex];
  const masteredCount = Object.values(mastered).filter(Boolean).length;

  const go = (next: number) => {
    setIndex((next + quizzes.length) % quizzes.length);
    setFlipped(false);
  };

  return (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>카드 {safeIndex + 1} / {quizzes.length}</span>
        <span className="text-emerald-600">완료 {masteredCount} / {quizzes.length}</span>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition active:scale-[0.99]"
      >
        <span className="mb-3 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
          {flipped ? '정답' : '질문 (탭하여 뒤집기)'}
        </span>
        <p className="text-lg font-medium leading-relaxed text-slate-800 whitespace-pre-wrap">
          {flipped ? current.answer : current.question}
        </p>
        <RotateCw className="mt-5 h-4 w-4 text-slate-400" />
      </button>

      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => go(safeIndex - 1)}
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ChevronLeft className="h-4 w-4" /> 이전
        </button>

        <button
          onClick={() => setMastered((m) => ({ ...m, [safeIndex]: !m[safeIndex] }))}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
            mastered[safeIndex]
              ? 'bg-emerald-600 text-white'
              : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {mastered[safeIndex] ? '암기 완료' : '암기 체크'}
        </button>

        <button
          onClick={() => go(safeIndex + 1)}
          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          다음 <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
