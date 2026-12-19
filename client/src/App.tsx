import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Plus,
  BookMarked,
  Sparkles,
  Save,
  CloudUpload,
  X,
  Check,
  Wifi,
  WifiOff,
  Download,
  Trash2
} from 'lucide-react';
import StudyTimer from './components/StudyTimer';
import type { PaperColor, PaperTemplate, ShapeKind, StudyNotebook, StudyPage } from './types/notebook';
import { loadLocalNotebooks, saveLocalNotebooks } from './services/offlineStore';
import { renderPdfToStudyPages } from './services/pdfRenderer';
import LibraryView from './components/LibraryView';
import NewNotebookModal from './components/NewNotebookModal';
import PageThumbnailsModal from './components/PageThumbnailsModal';
import GoodNotesToolbar, { type ActiveTool, type EraserConfig, type ToolVariants } from './components/GoodNotesToolbar';
import GoodNotesCanvas from './components/GoodNotesCanvas';
import { QuizReviewPanel } from './components/QuizReviewPanel';

interface PageSnapshot {
  strokes: StudyPage['strokes'];
  textBoxes: StudyPage['textBoxes'];
  stickyNotes: StudyPage['stickyNotes'];
}

export default function App() {
  const [view, setView] = useState<'library' | 'editor'>('library');
  const [notebooks, setNotebooks] = useState<StudyNotebook[]>([]);
  const [openTabIds, setOpenTabIds] = useState<string[]>([]);
  const [activeNbId, setActiveNbId] = useState<string>('');
  const [activePageId, setActivePageId] = useState<string>('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'memo' | 'review'>('memo');

  // GoodNotes tool states
  const [tool, setTool] = useState<ActiveTool>('fountain');
  const [variants, setVariants] = useState<ToolVariants>({
    fountain: 'classic',
    ballpoint: 'gel',
    pencil: '2b',
    highlighter: 'standard'
  });
  const [shapeKind, setShapeKind] = useState<ShapeKind>('line');
  const [eraser, setEraser] = useState<EraserConfig>({
    size: 38,
    strokeMode: true,
    highlighterOnly: false
  });
  const [color, setColor] = useState('#1F1D1A');
  const [lineWidth, setLineWidth] = useState(4);
  const [zoom, setZoom] = useState(1);
  const [palmRejection, setPalmRejection] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Vector Undo/Redo history per session
  const [undoStack, setUndoStack] = useState<PageSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<PageSnapshot[]>([]);

  const [aiLoading, setAiLoading] = useState(false);
  const [toast, setToast] = useState('');
  const saveTimerRef = useRef<number | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const canvasExportRef = useRef<(() => string | null) | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const init = async () => {
      const local = await loadLocalNotebooks();
      if (local && local.length > 0) {
        setNotebooks(local);
        setActiveNbId(local[0].id);
        setActivePageId(local[0].pages[0]?.id ?? '');
        setOpenTabIds([local[0].id]);
      }
      try {
        const res = await fetch('/api/notebooks');
        const data = await res.json();
        if (data.ok && Array.isArray(data.notebooks) && data.notebooks.length > 0) {
          setNotebooks(data.notebooks);
          await saveLocalNotebooks(data.notebooks);
          setActiveNbId((prev) => prev || data.notebooks[0].id);
          setActivePageId((prev) => prev || (data.notebooks[0].pages[0]?.id ?? ''));
          setOpenTabIds((prev) => (prev.length > 0 ? prev : [data.notebooks[0].id]));
        }
      } catch {
        // Offline mode: keep IndexedDB notebooks
      }
    };
    init();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const persistNotebooks = (next: StudyNotebook[]) => {
    setNotebooks(next);
    saveLocalNotebooks(next);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      fetch('/api/notebooks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notebooks: next })
      }).catch(() => {});
    }, 450);
  };

  const activeNb = notebooks.find((n) => n.id === activeNbId) ?? notebooks[0];
  const activePage = activeNb?.pages.find((p) => p.id === activePageId) ?? activeNb?.pages[0];

  const updateActivePage = (patch: Partial<StudyPage>, recordHistory = false) => {
    if (!activeNb || !activePage) return;
    if (recordHistory) {
      setUndoStack((prev) => [
        ...prev.slice(-39),
        {
          strokes: activePage.strokes,
          textBoxes: activePage.textBoxes,
          stickyNotes: activePage.stickyNotes
        }
      ]);
      setRedoStack([]);
    }
    const now = new Date().toISOString();
    const next = notebooks.map((nb) =>
      nb.id !== activeNb.id
        ? nb
        : {
            ...nb,
            updatedAt: now,
            pages: nb.pages.map((pg) => (pg.id !== activePage.id ? pg : { ...pg, ...patch, updatedAt: now }))
          }
    );
    persistNotebooks(next);
  };

  const handleUndo = () => {
    if (!activePage || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [
      ...s,
      { strokes: activePage.strokes, textBoxes: activePage.textBoxes, stickyNotes: activePage.stickyNotes }
    ]);
    updateActivePage(prev, false);
  };

  const handleRedo = () => {
    if (!activePage || redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [
      ...s,
      { strokes: activePage.strokes, textBoxes: activePage.textBoxes, stickyNotes: activePage.stickyNotes }
    ]);
    updateActivePage(nextSnap, false);
  };

  // Keyboard shortcuts for Undo/Redo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleOpenNotebook = (id: string) => {
    const nb = notebooks.find((n) => n.id === id);
    if (!nb) return;
    setActiveNbId(id);
    setActivePageId(nb.pages[0]?.id ?? '');
    setOpenTabIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setUndoStack([]);
    setRedoStack([]);
    setView('editor');
  };

  const handleCreateNotebook = (opts: {
    name: string;
    coverColor: string;
    defaultTemplate: PaperTemplate;
    defaultPaperColor: PaperColor;
  }) => {
    const now = new Date().toISOString();
    const nbId = `nb-${Date.now()}`;
    const pgId = `pg-${Date.now()}`;
    const nb: StudyNotebook = {
      id: nbId,
      name: opts.name,
      coverColor: opts.coverColor,
      coverStyle: 'classic',
      favorite: false,
      defaultTemplate: opts.defaultTemplate,
      defaultPaperColor: opts.defaultPaperColor,
      updatedAt: now,
      pages: [
        {
          id: pgId,
          title: `${opts.name} — 1페이지`,
          template: opts.defaultTemplate,
          paperColor: opts.defaultPaperColor,
          strokes: [],
          textBoxes: [],
          stickyNotes: [],
          noteText: '',
          updatedAt: now
        }
      ]
    };
    persistNotebooks([nb, ...notebooks]);
    setShowNewModal(false);
    setActiveNbId(nbId);
    setActivePageId(pgId);
    setOpenTabIds((prev) => [...prev, nbId]);
    setView('editor');
  };

  const handleAddPage = () => {
    if (!activeNb) return;
    const now = new Date().toISOString();
    const pgId = `pg-${Date.now()}`;
    const newPage: StudyPage = {
      id: pgId,
      title: `${activeNb.name} — ${activeNb.pages.length + 1}페이지`,
      template: activePage?.template ?? activeNb.defaultTemplate,
      paperColor: activePage?.paperColor ?? activeNb.defaultPaperColor,
      strokes: [],
      textBoxes: [],
      stickyNotes: [],
      noteText: '',
      updatedAt: now
    };
    const next = notebooks.map((nb) =>
      nb.id === activeNb.id ? { ...nb, updatedAt: now, pages: [...nb.pages, newPage] } : nb
    );
    persistNotebooks(next);
    setActivePageId(pgId);
    setUndoStack([]);
    setRedoStack([]);
  };

  const handleDeletePage = (pageId: string) => {
    if (!activeNb || activeNb.pages.length <= 1) return;
    const remaining = activeNb.pages.filter((p) => p.id !== pageId);
    const next = notebooks.map((nb) => (nb.id === activeNb.id ? { ...nb, pages: remaining } : nb));
    persistNotebooks(next);
    if (activePageId === pageId) setActivePageId(remaining[0].id);
  };

  const handleGenerateReview = async () => {
    if (!activePage || !activePage.noteText.trim()) {
      showToast('보조 서랍에 텍스트 메모나 PDF 내용을 먼저 넣어주세요.');
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: activePage.title, text: activePage.noteText })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || '생성 실패');
      updateActivePage({ summary: data.summary, quizzes: data.quizzes });
      setDrawerTab('review');
      showToast('복습 요약과 플래시카드가 준비되었습니다.');
    } catch (err) {
      showToast(`오류: ${String(err)}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportLocalMd = () => {
    if (!activePage || !activeNb) return;
    const lines = [
      `# ${activeNb.name} — ${activePage.title}`,
      '',
      activePage.summary ? `## 핵심 요약\n\n${activePage.summary}\n` : '',
      activePage.noteText ? `## 학습 메모\n\n${activePage.noteText}\n` : '',
      ...(activePage.quizzes ?? []).map((q, i) => `### Q${i + 1}. ${q.question}\n- 정답: ${q.answer}\n`)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${activeNb.name}_${activePage.title}.md`;
    a.click();
    showToast('마크다운(.md) 파일로 저장했습니다.');
  };

  const handleExportPng = () => {
    const url = canvasExportRef.current?.();
    if (!url || !activePage) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePage.title || 'study-page'}.png`;
    a.click();
    showToast('필기 이미지를 PNG로 저장했습니다.');
  };

  const handleSaveObsidian = async () => {
    if (!activePage || !activeNb) return;
    try {
      const res = await fetch('/api/obsidian/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${activeNb.name}_${activePage.title}`,
          content: activePage.noteText,
          summary: activePage.summary,
          quizzes: activePage.quizzes,
          tags: [activeNb.name],
          folder: activePage.quizzes?.length ? 'quizzes' : 'notes'
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      showToast(`옵시디언 저장 완료 (${data.fileName})`);
    } catch (err) {
      showToast(`저장 실패: ${String(err)}`);
    }
  };

  const handlePdfUpload = async (file: File | undefined) => {
    if (!file || !activeNb) return;
    showToast(`${file.name} 페이지를 불러오는 중...`);
    try {
      const renderedPages = await renderPdfToStudyPages(file, 20);
      const now = new Date().toISOString();
      const baseName = file.name.replace(/\.pdf$/i, '');
      const newPages: StudyPage[] = renderedPages.map((rp) => ({
        id: `pg-pdf-${Date.now()}-${rp.pageNumber}`,
        title: `${baseName} (${rp.pageNumber}p)`,
        template: 'blank',
        paperColor: 'white',
        strokes: [],
        textBoxes: [],
        stickyNotes: [],
        pdfBgDataUrl: rp.bgDataUrl,
        noteText: rp.text,
        updatedAt: now
      }));

      if (newPages.length > 0) {
        const next = notebooks.map((nb) =>
          nb.id === activeNb.id
            ? { ...nb, updatedAt: now, pages: [...nb.pages, ...newPages] }
            : nb
        );
        persistNotebooks(next);
        setActivePageId(newPages[0].id);
        setDrawerOpen(false);
      }

      // Background Google Drive backup if online
      const form = new FormData();
      form.append('file', file);
      fetch('/api/gdrive/upload', { method: 'POST', body: form }).catch(() => {});

      showToast(`${file.name} (${newPages.length}페이지) 직접 필기 준비 완료!`);
    } catch (err) {
      showToast(`PDF 처리 오류: ${String(err)}`);
    }
  };

  if (view === 'library') {
    return (
      <>
        <LibraryView
          notebooks={notebooks}
          onOpenNotebook={handleOpenNotebook}
          onCreateNotebook={() => setShowNewModal(true)}
          onToggleFavorite={(id) =>
            persistNotebooks(notebooks.map((n) => (n.id === id ? { ...n, favorite: !n.favorite } : n)))
          }
          onDeleteNotebook={(id) => {
            const next = notebooks.filter((n) => n.id !== id);
            persistNotebooks(next);
            setOpenTabIds((prev) => prev.filter((t) => t !== id));
          }}
        />
        {showNewModal && (
          <NewNotebookModal onClose={() => setShowNewModal(false)} onCreate={handleCreateNotebook} />
        )}
      </>
    );
  }

  const pageIdx = activeNb && activePage ? activeNb.pages.findIndex((p) => p.id === activePage.id) : 0;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#ECEAE4] text-[#1F1D1A]">
      {/* GoodNotes Top Navigation & Multi-Tab Bar (iPad Safe Area) */}
      <header
        style={{ paddingTop: 'max(0.45rem, env(safe-area-inset-top))' }}
        className="flex items-center justify-between gap-2 border-b border-[#DFDAD0] bg-[#F4F1EA] px-3 pb-1.5"
      >
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setView('library')}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#5C564D] hover:bg-[#E7E2D7]"
          >
            <ChevronLeft className="h-4 w-4" /> 서재
          </button>
          <button
            onClick={() => setShowThumbnails(true)}
            title="페이지 모아보기"
            className="rounded-lg p-1.5 text-[#5C564D] hover:bg-[#E7E2D7]"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>

        {/* Open Notebook Tabs */}
        <div className="flex flex-1 items-center gap-1 overflow-x-auto px-2">
          {openTabIds.map((tabId) => {
            const nb = notebooks.find((n) => n.id === tabId);
            if (!nb) return null;
            const active = nb.id === activeNb?.id;
            return (
              <div
                key={nb.id}
                onClick={() => {
                  setActiveNbId(nb.id);
                  setActivePageId(nb.pages[0]?.id ?? '');
                  setUndoStack([]);
                  setRedoStack([]);
                }}
                className={`flex max-w-[180px] cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#FAF8F3] font-semibold text-[#1F1D1A] shadow-2xs ring-1 ring-[#DFDAD0]'
                    : 'text-[#6B6459] hover:bg-[#EAE5DA]'
                }`}
              >
                <span className="h-2.5 w-2 shrink-0 rounded-[2px]" style={{ backgroundColor: nb.coverColor }} />
                <span className="truncate">{nb.name}</span>
                {openTabIds.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextTabs = openTabIds.filter((t) => t !== nb.id);
                      setOpenTabIds(nextTabs);
                      if (active && nextTabs[0]) {
                        const fallback = notebooks.find((n) => n.id === nextTabs[0]);
                        if (fallback) {
                          setActiveNbId(fallback.id);
                          setActivePageId(fallback.pages[0]?.id ?? '');
                        }
                      }
                    }}
                    className="rounded-full p-0.5 hover:bg-black/10"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={() => setShowNewModal(true)}
            title="새 노트북"
            className="rounded-lg p-1.5 text-[#787166] hover:bg-[#E7E2D7]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <StudyTimer />
          <span
            title={isOnline ? '온라인 (로컬 + 서버 동기화)' : '오프라인 (기기 내부 IndexedDB 저장)'}
            className={`hidden items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium sm:flex ${
              isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? '동기화' : '오프라인'}
          </span>
          <button
            onClick={handleAddPage}
            className="flex items-center gap-1 rounded-lg border border-[#DFDAD0] bg-[#FAF8F3] px-2.5 py-1.5 text-xs font-semibold text-[#1F1D1A] hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" /> 페이지
          </button>
          <button
            onClick={() => setDrawerOpen((o) => !o)}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              drawerOpen ? 'bg-[#1F1D1A] text-[#FAF8F3]' : 'text-[#5C564D] hover:bg-[#E7E2D7]'
            }`}
          >
            <BookMarked className="h-3.5 w-3.5" /> 메모 · 복습
          </button>
        </div>
      </header>

      {/* Secondary GoodNotes Tool Strip */}
      <GoodNotesToolbar
        tool={tool}
        setTool={setTool}
        variants={variants}
        setVariants={setVariants}
        shapeKind={shapeKind}
        setShapeKind={setShapeKind}
        eraser={eraser}
        setEraser={setEraser}
        color={color}
        setColor={setColor}
        lineWidth={lineWidth}
        setLineWidth={setLineWidth}
        zoom={zoom}
        setZoom={setZoom}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearPage={() => updateActivePage({ strokes: [], textBoxes: [], stickyNotes: [] }, true)}
        openMenu={openMenu}
        setOpenMenu={setOpenMenu}
        palmRejection={palmRejection}
        setPalmRejection={setPalmRejection}
      />

      {/* Main Vector Canvas */}
      <main className="relative flex-1 overflow-hidden">
        {activePage && (
          <GoodNotesCanvas
            page={activePage}
            tool={tool}
            variants={variants}
            shapeKind={shapeKind}
            eraser={eraser}
            color={color}
            lineWidth={lineWidth}
            zoom={zoom}
            setZoom={setZoom}
            palmRejection={palmRejection}
            onUpdatePage={updateActivePage}
            onAddPage={handleAddPage}
            onCloseMenus={() => setOpenMenu(null)}
            canvasExportRef={canvasExportRef}
          />
        )}

        {/* Bottom Floating Page Navigator */}
        {activeNb && activePage && (
          <div className="fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#DDD6C8] bg-[#FAF8F3]/95 px-2.5 py-1.5 text-xs font-medium text-[#5C564D] shadow-sm backdrop-blur-md">
            <button
              onClick={() => pageIdx > 0 && setActivePageId(activeNb.pages[pageIdx - 1].id)}
              disabled={pageIdx <= 0}
              className="rounded-full p-1.5 hover:bg-[#ECE7DC] disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowThumbnails(true)}
              className="min-w-[52px] rounded-full px-2 py-0.5 text-center font-semibold text-[#1F1D1A] hover:bg-[#ECE7DC]"
            >
              {pageIdx + 1} / {activeNb.pages.length}
            </button>
            <button
              onClick={() => pageIdx < activeNb.pages.length - 1 && setActivePageId(activeNb.pages[pageIdx + 1].id)}
              disabled={pageIdx >= activeNb.pages.length - 1}
              className="rounded-full p-1.5 hover:bg-[#ECE7DC] disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="mx-1 h-4 w-px bg-[#DDD6C8]" />
            {activeNb.pages.length > 1 && (
              <button
                onClick={() => {
                  if (window.confirm('현재 페이지를 삭제할까요?')) {
                    handleDeletePage(activePage.id);
                  }
                }}
                title="현재 페이지 삭제"
                className="rounded-full p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={handleAddPage}
              className="flex items-center gap-1 rounded-full bg-[#1F1D1A] px-3 py-1.5 text-xs font-semibold text-[#FAF8F3] hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" /> 새 페이지
            </button>
          </div>
        )}
      </main>

      {/* Slide-Over Study Drawer */}
      {drawerOpen && activePage && (
        <aside className="fixed top-0 right-0 z-40 flex h-full w-full max-w-[400px] flex-col border-l border-[#DFDAD0] bg-[#FAF8F3] shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#DFDAD0] px-4 py-3">
            <div className="flex gap-1 rounded-lg bg-[#EFECE4] p-0.5 text-xs font-semibold">
              <button
                onClick={() => setDrawerTab('memo')}
                className={`rounded-md px-3 py-1.5 ${
                  drawerTab === 'memo' ? 'bg-[#FAF8F3] text-[#1F1D1A] shadow-2xs' : 'text-[#787166]'
                }`}
              >
                텍스트 · PDF
              </button>
              <button
                onClick={() => setDrawerTab('review')}
                className={`rounded-md px-3 py-1.5 ${
                  drawerTab === 'review' ? 'bg-[#FAF8F3] text-[#1F1D1A] shadow-2xs' : 'text-[#787166]'
                }`}
              >
                복습 카드 ({activePage.quizzes?.length ?? 0})
              </button>
            </div>
            <button onClick={() => setDrawerOpen(false)} className="rounded-lg p-1.5 text-[#787166] hover:bg-[#EFECE4]">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4">
            {drawerTab === 'memo' ? (
              <div className="flex h-full flex-col gap-3">
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => handlePdfUpload(e.target.files?.[0])}
                />
                <button
                  onClick={() => pdfInputRef.current?.click()}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-[#F4F0E8] px-3 py-2 text-xs font-medium text-[#3E3A34] hover:bg-[#EAE4D8]"
                >
                  <CloudUpload className="h-3.5 w-3.5" /> PDF 가져오기 + 구글 드라이브 백업
                </button>
                <textarea
                  value={activePage.noteText}
                  onChange={(e) => updateActivePage({ noteText: e.target.value })}
                  placeholder="교재 내용이나 텍스트 메모를 입력하세요..."
                  className="min-h-[260px] flex-1 resize-none rounded-xl border border-[#DFDAD0] bg-white/75 p-3.5 text-sm leading-relaxed focus:border-[#8C8478] focus:outline-none"
                />
                {activePage.summary && (
                  <div className="rounded-xl border border-[#DFDAD0] bg-[#F4F0E8] p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
                    <div className="mb-1.5 font-semibold">핵심 요약</div>
                    {activePage.summary}
                  </div>
                )}
              </div>
            ) : (
              <QuizReviewPanel
                quizzes={activePage.quizzes ?? []}
                onGenerate={handleGenerateReview}
                isLoading={aiLoading}
              />
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-[#DFDAD0] bg-[#F4F1EA] p-3">
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportPng}
                className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-2 text-xs font-medium text-[#5C564D] hover:bg-[#EFECE4]"
              >
                <Download className="h-3.5 w-3.5" /> 필기 PNG
              </button>
              <button
                onClick={handleExportLocalMd}
                className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-2 text-xs font-medium text-[#5C564D] hover:bg-[#EFECE4]"
              >
                <Download className="h-3.5 w-3.5" /> 마크다운(.md)
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleGenerateReview}
                disabled={aiLoading}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DDD6C8] bg-[#FAF8F3] px-3 py-2.5 text-xs font-semibold hover:bg-[#EFECE4] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {aiLoading ? '정리 중...' : '요약·퀴즈 만들기'}
              </button>
              <button
                onClick={handleSaveObsidian}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F1D1A] px-3 py-2.5 text-xs font-semibold text-[#FAF8F3] hover:opacity-90"
              >
                <Save className="h-3.5 w-3.5" /> 옵시디언 저장
              </button>
            </div>
          </div>
        </aside>
      )}

      {showNewModal && (
        <NewNotebookModal onClose={() => setShowNewModal(false)} onCreate={handleCreateNotebook} />
      )}
      {showThumbnails && activeNb && activePage && (
        <PageThumbnailsModal
          notebook={activeNb}
          activePageId={activePage.id}
          onSelectPage={(id) => {
            setActivePageId(id);
            setUndoStack([]);
            setRedoStack([]);
          }}
          onAddPage={handleAddPage}
          onDeletePage={handleDeletePage}
          onClose={() => setShowThumbnails(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#1F1D1A] px-4 py-2 text-xs font-medium text-[#FAF8F3] shadow-lg">
          <Check className="h-3.5 w-3.5 text-[#A3C9A8]" />
          {toast}
        </div>
      )}
    </div>
  );
}
