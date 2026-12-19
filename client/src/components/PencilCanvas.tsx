import { useEffect, useRef, useState } from 'react';
import { Pen, Highlighter, Eraser, Undo2, Trash2, Download } from 'lucide-react';

type Tool = 'pen' | 'highlighter' | 'eraser';

interface PencilCanvasProps {
  onExportPng?: (dataUrl: string) => void;
}

const COLORS = [
  { name: '검정', value: '#0f172a' },
  { name: '파랑', value: '#2563eb' },
  { name: '빨강', value: '#dc2626' },
  { name: '초록', value: '#16a34a' },
  { name: '노랑', value: '#eab308' }
];

export default function PencilCanvas({ onExportPng }: PencilCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState<string>(COLORS[0].value);
  const [lineWidth, setLineWidth] = useState<number>(4);
  const [canUndo, setCanUndo] = useState(false);

  const saveSnapshot = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current = [...historyRef.current.slice(-29), snap];
    setCanUndo(historyRef.current.length > 0);
  };

  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const prev = canvas.width > 0 && canvas.height > 0
        ? canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height)
        : null;

      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (prev) {
          ctx.putImageData(prev, 0, 0);
        }
      }
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    saveSnapshot();
    drawingRef.current = true;
    lastPointRef.current = getPoint(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pt = getPoint(e);
    const pressure = e.pressure && e.pressure > 0 ? e.pressure : 0.5;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = Math.max(8, lineWidth * 3);
    } else if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(10, lineWidth * 3 * (0.6 + pressure));
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, lineWidth * (0.5 + pressure));
    }

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;
  };

  const stopDrawing = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const prev = historyRef.current.pop();
    if (canvas && ctx && prev) {
      ctx.putImageData(prev, 0, 0);
    }
    setCanUndo(historyRef.current.length > 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    saveSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    if (onExportPng) {
      onExportPng(dataUrl);
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'ipad-study-note.png';
      a.click();
    }
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex items-center gap-1.5">
          {(
            [
              ['pen', Pen, '펜'],
              ['highlighter', Highlighter, '형광펜'],
              ['eraser', Eraser, '지우개']
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => setTool(id)}
              title={label}
              className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                tool === id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c.value}
                onClick={() => {
                  setColor(c.value);
                  if (tool === 'eraser') setTool('pen');
                }}
                title={c.name}
                style={{ backgroundColor: c.value }}
                className={`h-6 w-6 rounded-full border-2 transition ${
                  color === c.value && tool !== 'eraser'
                    ? 'scale-110 border-indigo-500 ring-2 ring-indigo-200'
                    : 'border-white shadow-xs'
                }`}
              />
            ))}
          </div>

          <input
            type="range"
            min={1}
            max={20}
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            aria-label="선 굵기"
            className="w-20 accent-indigo-600"
          />

          <button
            onClick={handleUndo}
            disabled={!canUndo}
            title="실행 취소"
            className="rounded-xl bg-white p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleClear}
            title="전체 지우기"
            className="rounded-xl bg-white p-2 text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleExport}
            title="PNG 내보내기"
            className="rounded-xl bg-white p-2 text-indigo-600 hover:bg-indigo-50"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative flex-1 overflow-hidden bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px]"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
          style={{ touchAction: 'none' }}
          className="block h-full w-full cursor-crosshair"
        />
      </div>
    </div>
  );
}
