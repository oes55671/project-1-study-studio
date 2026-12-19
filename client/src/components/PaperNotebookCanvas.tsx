import { useEffect, useRef, useState } from 'react';
import {
  Feather,
  PenLine,
  Pencil,
  Highlighter,
  Eraser,
  Undo2,
  Trash2,
  Plus,
  Palette,
  ChevronDown
} from 'lucide-react';

export type PaperTemplate = 'lined' | 'grid' | 'cornell' | 'blank';
type Tool = 'fountain' | 'ballpoint' | 'pencil' | 'highlighter' | 'eraser';

type FountainVariant = 'classic' | 'calligraphy' | 'brush';
type BallpointVariant = 'gel' | 'fine' | 'marker';
type PencilVariant = 'hb' | '2b' | '4b';
type HighlighterVariant = 'standard' | 'underline' | 'tape';

interface PaperNotebookCanvasProps {
  pageId: string;
  pageTitle: string;
  template: PaperTemplate;
  initialInkDataUrl?: string;
  onTitleChange: (title: string) => void;
  onTemplateChange: (template: PaperTemplate) => void;
  onInkChange: (dataUrl: string) => void;
  onAddPage: () => void;
}

const QUICK_INKS = [
  { name: '차콜', value: '#1F1D1A' },
  { name: '네이비', value: '#1E3A5F' },
  { name: '버건디', value: '#8C2D38' },
  { name: '포레스트', value: '#2D5A3D' },
  { name: '앰버', value: '#C98A2B' },
  { name: '바이올렛', value: '#5B4B8A' }
];

const ALL_INKS = [
  { name: '차콜 블랙', value: '#1F1D1A' },
  { name: '슬레이트 그레이', value: '#52525B' },
  { name: '네이비 잉크', value: '#1E3A5F' },
  { name: '코발트 블루', value: '#2563EB' },
  { name: '스카이 블루', value: '#0284C7' },
  { name: '버건디 레드', value: '#8C2D38' },
  { name: '크림슨', value: '#DC2626' },
  { name: '코랄 피치', value: '#EA580C' },
  { name: '포레스트 그린', value: '#2D5A3D' },
  { name: '올리브 그린', value: '#65A30D' },
  { name: '웜 앰버', value: '#C98A2B' },
  { name: '바이올렛', value: '#5B4B8A' }
];

const TOOL_VARIANTS: Record<
  Exclude<Tool, 'eraser'>,
  Array<{ id: string; label: string; desc: string }>
> = {
  fountain: [
    { id: 'classic', label: '클래식 만년필', desc: '부드러운 필압·속도 강약' },
    { id: 'calligraphy', label: '캘리그라피 닙', desc: '납작한 사선 펜촉 느낌' },
    { id: 'brush', label: '붓펜', desc: '강한 굵기 변화와 부드러운 끝' }
  ],
  ballpoint: [
    { id: 'gel', label: '젤펜 (0.5)', desc: '진하고 부드러운 기본 필기' },
    { id: 'fine', label: '세필 볼펜 (0.3)', desc: '얇고 정밀한 필기용' },
    { id: 'marker', label: '유성 마커', desc: '굵고 선명한 강조선' }
  ],
  pencil: [
    { id: 'hb', label: 'HB 샤프', desc: '얇고 단단한 연필선' },
    { id: '2b', label: '2B 연필', desc: '부드러운 사각 질감' },
    { id: '4b', label: '4B 스케치', desc: '넓고 진한 목탄 드로잉' }
  ],
  highlighter: [
    { id: 'standard', label: '형광 마커', desc: '글씨를 가리지 않는 반투명 강조' },
    { id: 'underline', label: '밑줄 형광', desc: '얇고 깔끔한 형광 밑줄' },
    { id: 'tape', label: '암기 테이프', desc: '단어/정답을 가리는 불투명 테이프' }
  ]
};

const PEN_WIDTHS = [2, 4, 7];
const ERASER_SIZES = [
  { label: '소', size: 20 },
  { label: '중', size: 40 },
  { label: '대', size: 72 }
];

const TEMPLATES: Array<{ id: PaperTemplate; label: string }> = [
  { id: 'cornell', label: '코넬' },
  { id: 'lined', label: '줄노트' },
  { id: 'grid', label: '모눈' },
  { id: 'blank', label: '백지' }
];

export default function PaperNotebookCanvas({
  pageId,
  pageTitle,
  template,
  initialInkDataUrl,
  onTitleChange,
  onTemplateChange,
  onInkChange,
  onAddPage
}: PaperNotebookCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const [tool, setTool] = useState<Tool>('fountain');
  const [variants, setVariants] = useState<{
    fountain: FountainVariant;
    ballpoint: BallpointVariant;
    pencil: PencilVariant;
    highlighter: HighlighterVariant;
  }>({
    fountain: 'classic',
    ballpoint: 'gel',
    pencil: '2b',
    highlighter: 'standard'
  });
  const [openMenu, setOpenMenu] = useState<Exclude<Tool, 'eraser'> | 'palette' | null>(null);

  const [color, setColor] = useState<string>(QUICK_INKS[0].value);
  const [lineWidth, setLineWidth] = useState<number>(PEN_WIDTHS[1]);
  const [eraserSize, setEraserSize] = useState<number>(ERASER_SIZES[1].size);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  const saveSnapshot = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) return;
    historyRef.current = [
      ...historyRef.current.slice(-24),
      ctx.getImageData(0, 0, canvas.width, canvas.height)
    ];
    setCanUndo(true);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const sheet = sheetRef.current;
    if (!canvas || !sheet) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = sheet.getBoundingClientRect();
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    historyRef.current = [];
    setCanUndo(false);

    if (initialInkDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = initialInkDataUrl;
    }
  }, [pageId]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, time: performance.now() };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (openMenu) setOpenMenu(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    saveSnapshot();
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPointRef.current = pt;
    if (tool === 'eraser') setCursorPos({ x: pt.x, y: pt.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getPoint(e);
    if (tool === 'eraser') {
      setCursorPos({ x: pt.x, y: pt.y });
    } else if (cursorPos) {
      setCursorPos(null);
    }

    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const prev = lastPointRef.current;
    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const dt = Math.max(1, pt.time - prev.time);
    const velocity = dist / dt;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = eraserSize;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (tool === 'highlighter') {
      const hv = variants.highlighter;
      if (hv === 'tape') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.94;
        ctx.strokeStyle = color;
        ctx.lineCap = 'butt';
        ctx.lineWidth = Math.max(18, lineWidth * 4.5);
      } else if (hv === 'underline') {
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(6, lineWidth * 1.8);
      } else {
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(16, lineWidth * 4);
      }
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (tool === 'ballpoint') {
      const bv = variants.ballpoint;
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      if (bv === 'fine') {
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = Math.max(1, lineWidth * 0.5);
      } else if (bv === 'marker') {
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = Math.max(5, lineWidth * 2.1);
      } else {
        ctx.globalAlpha = 0.98;
        ctx.lineWidth = Math.max(1.5, lineWidth * 0.9);
      }
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (tool === 'pencil') {
      const pv = variants.pencil;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = color;
      const steps = Math.max(1, Math.ceil(dist / 1.4));
      const grainCount = pv === '4b' ? 6 : pv === '2b' ? 3 : 2;
      const spread = pv === '4b' ? lineWidth * 1.4 : pv === '2b' ? lineWidth * 0.75 : lineWidth * 0.35;
      const baseAlpha =
        pv === '4b'
          ? Math.min(0.75, 0.35 + pressure * 0.45)
          : pv === '2b'
          ? Math.min(0.65, 0.25 + pressure * 0.4)
          : Math.min(0.55, 0.28 + pressure * 0.3);

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = prev.x + (pt.x - prev.x) * t;
        const y = prev.y + (pt.y - prev.y) * t;
        for (let g = 0; g < grainCount; g++) {
          const ox = (Math.random() - 0.5) * spread * 1.6;
          const oy = (Math.random() - 0.5) * spread * 1.6;
          ctx.globalAlpha = baseAlpha * (0.45 + Math.random() * 0.55);
          const dot = pv === '4b' ? Math.max(1.4, lineWidth * 0.42) : Math.max(1, lineWidth * 0.28);
          ctx.fillRect(x + ox, y + oy, dot, dot);
        }
      }
    } else {
      const fv = variants.fountain;
      const speedFactor = Math.max(0.55, Math.min(1.25, 1.15 - velocity * 0.22));
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.96;
      ctx.strokeStyle = color;

      if (fv === 'calligraphy') {
        const angle = Math.atan2(pt.y - prev.y, pt.x - prev.x);
        const nibFactor = 0.45 + Math.abs(Math.sin(angle - Math.PI / 4)) * 1.25;
        ctx.lineCap = 'butt';
        ctx.lineWidth = Math.max(1.5, lineWidth * nibFactor * (0.7 + pressure * 0.5));
      } else if (fv === 'brush') {
        ctx.lineWidth = Math.max(1.5, lineWidth * (0.35 + pressure * 1.85) * speedFactor);
      } else {
        ctx.lineWidth = Math.max(1.2, lineWidth * (0.55 + pressure * 0.85) * speedFactor);
      }
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }

    ctx.restore();
    lastPointRef.current = pt;
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      onInkChange(canvas.toDataURL('image/png'));
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const prev = historyRef.current.pop();
    if (canvas && ctx && prev) {
      ctx.putImageData(prev, 0, 0);
      onInkChange(canvas.toDataURL('image/png'));
    }
    setCanUndo(historyRef.current.length > 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    saveSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onInkChange('');
  };

  const handleToolClick = (id: Tool) => {
    if (id === 'eraser') {
      setTool('eraser');
      setOpenMenu(null);
      return;
    }
    if (tool === id) {
      setOpenMenu((prev) => (prev === id ? null : id));
    } else {
      setTool(id);
      setOpenMenu(id);
    }
  };

  const templateClass =
    template === 'cornell'
      ? 'paper-cornell'
      : template === 'lined'
      ? 'paper-lined'
      : template === 'grid'
      ? 'paper-grid'
      : '';

  return (
    <div className="relative flex h-full flex-col items-center overflow-auto px-4 pb-24 pt-20 sm:px-8">
      {/* Floating Minimal Pen Toolbar */}
      <div className="fixed top-3 left-1/2 z-30 flex max-w-[96vw] -translate-x-1/2 flex-col items-center">
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#DDD6C8] bg-[#FAF8F3]/95 px-3 py-1.5 shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-0.5">
            {(
              [
                ['fountain', Feather, '만년필'],
                ['ballpoint', PenLine, '볼펜'],
                ['pencil', Pencil, '연필'],
                ['highlighter', Highlighter, '형광펜'],
                ['eraser', Eraser, '지우개']
              ] as const
            ).map(([id, Icon, label]) => (
              <button
                key={id}
                onClick={() => handleToolClick(id)}
                title={`${label}${id !== 'eraser' ? ' (클릭하여 유형 선택)' : ''}`}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
                  tool === id
                    ? 'bg-[#1F1D1A] text-[#FAF8F3]'
                    : 'text-[#5C564D] hover:bg-[#ECE7DC]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{label}</span>
                {id !== 'eraser' && tool === id && (
                  <ChevronDown className="h-3 w-3 opacity-75" />
                )}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-[#DDD6C8]" />

          {tool === 'eraser' ? (
            <div className="flex items-center gap-1">
              {ERASER_SIZES.map((es) => (
                <button
                  key={es.size}
                  onClick={() => setEraserSize(es.size)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                    eraserSize === es.size
                      ? 'bg-[#1F1D1A] text-[#FAF8F3]'
                      : 'bg-[#EFECE4] text-[#5C564D] hover:bg-[#E5DFD3]'
                  }`}
                >
                  {es.label}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                {QUICK_INKS.map((ink) => (
                  <button
                    key={ink.value}
                    onClick={() => setColor(ink.value)}
                    title={ink.name}
                    style={{ backgroundColor: ink.value }}
                    className={`h-5 w-5 rounded-full transition ${
                      color.toLowerCase() === ink.value.toLowerCase()
                        ? 'scale-115 ring-2 ring-[#1F1D1A] ring-offset-2 ring-offset-[#FAF8F3]'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                  />
                ))}
                <button
                  onClick={() => setOpenMenu((m) => (m === 'palette' ? null : 'palette'))}
                  title="더 많은 색상"
                  className={`flex h-6 w-6 items-center justify-center rounded-full border border-[#DDD6C8] transition ${
                    openMenu === 'palette'
                      ? 'bg-[#1F1D1A] text-[#FAF8F3]'
                      : 'bg-[#EFECE4] text-[#5C564D] hover:bg-[#E5DFD3]'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="h-4 w-px bg-[#DDD6C8]" />

              <div className="flex items-center gap-1">
                {PEN_WIDTHS.map((w) => (
                  <button
                    key={w}
                    onClick={() => setLineWidth(w)}
                    title={`굵기 ${w}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                      lineWidth === w ? 'bg-[#E5DFD3]' : 'hover:bg-[#EFECE4]'
                    }`}
                  >
                    <span
                      className="rounded-full bg-[#1F1D1A]"
                      style={{ width: w + 3, height: w + 3 }}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="h-4 w-px bg-[#DDD6C8]" />

          <button
            onClick={handleUndo}
            disabled={!canUndo}
            title="실행 취소"
            className="rounded-full p-2 text-[#5C564D] hover:bg-[#ECE7DC] disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleClear}
            title="페이지 필기 지우기"
            className="rounded-full p-2 text-[#8C2D38] hover:bg-[#F5E6E7]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-tool Variant Popover */}
        {openMenu && openMenu !== 'palette' && (
          <div className="mt-2 flex items-center gap-1.5 rounded-2xl border border-[#DDD6C8] bg-[#FAF8F3]/98 p-2 shadow-md backdrop-blur-md">
            {TOOL_VARIANTS[openMenu].map((item) => {
              const active = variants[openMenu] === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setVariants((prev) => ({ ...prev, [openMenu]: item.id }));
                    setOpenMenu(null);
                  }}
                  className={`flex flex-col items-start rounded-xl px-3 py-2 text-left transition ${
                    active
                      ? 'bg-[#1F1D1A] text-[#FAF8F3]'
                      : 'bg-[#F2EFE8] text-[#1F1D1A] hover:bg-[#E7E1D5]'
                  }`}
                >
                  <span className="text-xs font-semibold">{item.label}</span>
                  <span className={`text-[10px] ${active ? 'text-[#D6CFC3]' : 'text-[#787166]'}`}>
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Extended Color Palette Popover */}
        {openMenu === 'palette' && (
          <div className="mt-2 flex flex-col gap-2.5 rounded-2xl border border-[#DDD6C8] bg-[#FAF8F3]/98 p-3 shadow-md backdrop-blur-md">
            <div className="grid grid-cols-6 gap-2">
              {ALL_INKS.map((ink) => (
                <button
                  key={ink.value}
                  onClick={() => {
                    setColor(ink.value);
                    setOpenMenu(null);
                  }}
                  title={ink.name}
                  style={{ backgroundColor: ink.value }}
                  className={`h-7 w-7 rounded-full transition ${
                    color.toLowerCase() === ink.value.toLowerCase()
                      ? 'scale-110 ring-2 ring-[#1F1D1A] ring-offset-2 ring-offset-[#FAF8F3]'
                      : 'hover:scale-105'
                  }`}
                />
              ))}
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F2EFE8] px-3 py-1.5 text-xs font-medium text-[#5C564D] hover:bg-[#E7E1D5]">
              <span>직접 색상 선택</span>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-5 w-8 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>
        )}
      </div>

      {/* Paper Sheet */}
      <div
        ref={sheetRef}
        className={`paper-sheet relative w-full max-w-[860px] min-h-[1080px] rounded-[4px] border border-[#E2DDD2] ${templateClass}`}
      >
        <div className="relative z-10 flex items-center justify-between px-7 pt-3.5 pb-2">
          <input
            value={pageTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="페이지 제목..."
            className="w-2/3 bg-transparent text-lg font-semibold tracking-tight text-[#1F1D1A] placeholder:text-[#A39B8F] focus:outline-none"
          />
          <div className="flex items-center gap-1 rounded-full bg-[#EFECE4]/80 p-0.5 text-[11px] font-medium text-[#6B6459]">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => onTemplateChange(t.id)}
                className={`rounded-full px-2.5 py-1 transition ${
                  template === t.id
                    ? 'bg-[#FAF8F3] text-[#1F1D1A] shadow-2xs'
                    : 'hover:text-[#1F1D1A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {template === 'cornell' && (
          <div className="pointer-events-none flex justify-between px-7 pt-2 text-[10px] font-semibold uppercase tracking-widest text-[#9B9284]">
            <span>Cue / 핵심 키워드</span>
            <span className="w-[70%] pl-4">Notes / 본문 필기</span>
          </div>
        )}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          onPointerLeave={() => {
            finishStroke();
            setCursorPos(null);
          }}
          style={{ touchAction: 'none' }}
          className={`absolute inset-0 h-full w-full ${
            tool === 'eraser' ? 'cursor-none' : 'cursor-crosshair'
          }`}
        />

        {tool === 'eraser' && cursorPos && (
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1F1D1A]/60 bg-[#FAF8F3]/40"
            style={{
              left: cursorPos.x,
              top: cursorPos.y,
              width: eraserSize,
              height: eraserSize
            }}
          />
        )}
      </div>

      <button
        onClick={onAddPage}
        className="mt-5 flex items-center gap-2 rounded-full border border-dashed border-[#C7BFAE] bg-[#FAF8F3]/80 px-6 py-2.5 text-sm font-medium text-[#5C564D] transition hover:border-[#1F1D1A] hover:bg-[#FAF8F3] hover:text-[#1F1D1A]"
      >
        <Plus className="h-4 w-4" /> 새 페이지 추가
      </button>
    </div>
  );
}
