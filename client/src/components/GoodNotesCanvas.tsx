import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, GripHorizontal } from 'lucide-react';
import type {
  PaperColor,
  PaperTemplate,
  ShapeKind,
  StickyNoteItem,
  StrokePoint,
  StudyPage,
  TextBoxItem,
  VectorStroke
} from '../types/notebook';
import type { ActiveTool, EraserConfig, ToolVariants } from './GoodNotesToolbar';

const PAGE_W = 860;
const PAGE_H = 1120;

interface GoodNotesCanvasProps {
  page: StudyPage;
  tool: ActiveTool;
  variants: ToolVariants;
  shapeKind: ShapeKind;
  eraser: EraserConfig;
  color: string;
  lineWidth: number;
  zoom: number;
  setZoom: (z: number) => void;
  palmRejection: boolean;
  onUpdatePage: (patch: Partial<StudyPage>, recordHistory?: boolean) => void;
  onAddPage: () => void;
  onCloseMenus: () => void;
  canvasExportRef?: React.MutableRefObject<(() => string | null) | null>;
}

function drawSingleStroke(ctx: CanvasRenderingContext2D, s: VectorStroke, selected: boolean) {
  if (s.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (s.tool === 'shape' && s.points.length >= 2) {
    const a = s.points[0];
    const b = s.points[s.points.length - 1];
    ctx.strokeStyle = selected ? '#2563EB' : s.color;
    ctx.lineWidth = s.width;
    ctx.beginPath();
    if (s.shapeKind === 'rect') {
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    } else if (s.shapeKind === 'ellipse') {
      ctx.ellipse(
        (a.x + b.x) / 2,
        (a.y + b.y) / 2,
        Math.abs(b.x - a.x) / 2,
        Math.abs(b.y - a.y) / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    } else if (s.shapeKind === 'arrow') {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const head = Math.max(12, s.width * 3.2);
      ctx.lineTo(b.x - head * Math.cos(angle - Math.PI / 6), b.y - head * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - head * Math.cos(angle + Math.PI / 6), b.y - head * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    } else {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (s.tool === 'tape') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = s.revealed ? 0.16 : 0.96;
    ctx.strokeStyle = s.color;
    ctx.lineCap = 'butt';
    ctx.lineWidth = Math.max(22, s.width * 5);
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x, s.points[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (s.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = s.variant === 'underline' ? 0.35 : 0.28;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.variant === 'underline' ? Math.max(6, s.width * 1.8) : Math.max(16, s.width * 4);
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    if (s.points.length === 2) {
      ctx.lineTo(s.points[1].x, s.points[1].y);
    } else {
      for (let i = 1; i < s.points.length - 1; i++) {
        const midX = (s.points[i].x + s.points[i + 1].x) / 2;
        const midY = (s.points[i].y + s.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, midX, midY);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (s.tool === 'pencil') {
    ctx.fillStyle = selected ? '#2563EB' : s.color;
    const is4b = s.variant === '4b';
    const isHb = s.variant === 'hb';
    ctx.globalAlpha = is4b ? 0.62 : isHb ? 0.45 : 0.54;
    const dot = is4b ? Math.max(2, s.width * 0.55) : isHb ? Math.max(1.2, s.width * 0.3) : Math.max(1.5, s.width * 0.4);
    for (let i = 1; i < s.points.length; i++) {
      const p0 = s.points[i - 1];
      const p1 = s.points[i];
      const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const steps = Math.max(1, Math.ceil(d / 2));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = p0.x + (p1.x - p0.x) * t;
        const y = p0.y + (p1.y - p0.y) * t;
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }
    }
    ctx.restore();
    return;
  }

  // Fountain or Ballpoint (Quadratic Bezier smoothed)
  ctx.strokeStyle = selected ? '#2563EB' : s.color;
  ctx.globalAlpha = 0.97;
  if (s.points.length === 2) {
    ctx.lineWidth = s.width;
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    ctx.lineTo(s.points[1].x, s.points[1].y);
    ctx.stroke();
    ctx.restore();
    return;
  }
  for (let i = 1; i < s.points.length; i++) {
    const p0 = s.points[i - 1];
    const p1 = s.points[i];
    const pPrev = i > 1 ? s.points[i - 2] : p0;
    const startX = (pPrev.x + p0.x) / 2;
    const startY = (pPrev.y + p0.y) / 2;
    const endX = (p0.x + p1.x) / 2;
    const endY = (p0.y + p1.y) / 2;

    let w = s.width;
    if (s.tool === 'ballpoint') {
      w = s.variant === 'fine' ? Math.max(1, s.width * 0.5) : s.variant === 'marker' ? Math.max(5, s.width * 2) : Math.max(1.5, s.width * 0.9);
    } else if (s.variant === 'calligraphy') {
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      w = Math.max(1.5, s.width * (0.45 + Math.abs(Math.sin(ang - Math.PI / 4)) * 1.25));
      ctx.lineCap = 'butt';
    } else if (s.variant === 'brush') {
      w = Math.max(1.5, s.width * (0.35 + p1.p * 1.8));
    } else {
      w = Math.max(1.2, s.width * (0.55 + p1.p * 0.85));
    }
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(p0.x, p0.y, endX, endY);
    ctx.stroke();
  }
  ctx.restore();
}

function pointNearStroke(pt: { x: number; y: number }, s: VectorStroke, radius: number): boolean {
  const r = radius + s.width;
  for (let i = 0; i < s.points.length; i++) {
    if (Math.hypot(s.points[i].x - pt.x, s.points[i].y - pt.y) <= r) return true;
  }
  return false;
}

function splitStrokeByEraser(s: VectorStroke, pt: { x: number; y: number }, radius: number): VectorStroke[] {
  if (s.tool === 'shape') {
    return pointNearStroke(pt, s, radius) ? [] : [s];
  }
  const r = radius + s.width * 0.5;
  const segments: StrokePoint[][] = [];
  let current: StrokePoint[] = [];

  for (const p of s.points) {
    if (Math.hypot(p.x - pt.x, p.y - pt.y) > r) {
      current.push(p);
    } else {
      if (current.length >= 2) segments.push(current);
      current = [];
    }
  }
  if (current.length >= 2) segments.push(current);

  if (segments.length === 1 && segments[0].length === s.points.length) {
    return [s];
  }

  return segments.map((pts, idx) => ({
    ...s,
    id: `${s.id}-p${idx}-${Math.random().toString(36).slice(2, 5)}`,
    points: pts
  }));
}

export default function GoodNotesCanvas(props: GoodNotesCanvasProps) {
  const {
    page, tool, variants, shapeKind, eraser, color, lineWidth, zoom, setZoom,
    palmRejection, onUpdatePage, onAddPage, onCloseMenus, canvasExportRef
  } = props;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<VectorStroke | null>(null);
  const lassoPathRef = useRef<Array<{ x: number; y: number }>>([]);
  const lassoDragStartRef = useRef<{ x: number; y: number } | null>(null);
  const laserTrailRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const dragObjRef = useRef<{ kind: 'text' | 'sticky'; id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [snappedBadge, setSnappedBadge] = useState(false);
  const [, setRenderTick] = useState(0);

  useEffect(() => {
    if (!canvasExportRef) return;
    canvasExportRef.current = () => canvasRef.current?.toDataURL('image/png') ?? null;
  }, [canvasExportRef]);

  // Redraw vector canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== PAGE_W * dpr || canvas.height !== PAGE_H * dpr) {
      canvas.width = PAGE_W * dpr;
      canvas.height = PAGE_H * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, PAGE_W, PAGE_H);

    for (const s of page.strokes) {
      drawSingleStroke(ctx, s, selectedIds.includes(s.id));
    }
    if (activeStrokeRef.current) {
      drawSingleStroke(ctx, activeStrokeRef.current, false);
    }

    if (lassoPathRef.current.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(lassoPathRef.current[0].x, lassoPathRef.current[0].y);
      for (let i = 1; i < lassoPathRef.current.length; i++) {
        ctx.lineTo(lassoPathRef.current[i].x, lassoPathRef.current[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    const now = performance.now();
    laserTrailRef.current = laserTrailRef.current.filter((p) => now - p.t < 700);
    if (laserTrailRef.current.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < laserTrailRef.current.length; i++) {
        const a = laserTrailRef.current[i - 1];
        const b = laserTrailRef.current[i];
        const alpha = Math.max(0, 1 - (now - b.t) / 700);
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
        ctx.lineWidth = 5 * alpha + 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  useEffect(() => {
    if (tool !== 'laser') return;
    const id = window.setInterval(() => {
      if (laserTrailRef.current.length > 0) setRenderTick((t) => t + 1);
    }, 50);
    return () => window.clearInterval(id);
  }, [tool]);

  const clearSnapTimer = () => {
    if (snapTimerRef.current) {
      window.clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  };

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * PAGE_W,
      y: ((e.clientY - rect.top) / rect.height) * PAGE_H,
      p: e.pressure && e.pressure > 0 ? e.pressure : 0.5
    };
  };

  const applyErase = (pt: StrokePoint, recordHistory: boolean) => {
    const r = eraser.size / 2;
    let changed = false;
    const nextStrokes: VectorStroke[] = [];

    for (const s of page.strokes) {
      if (eraser.highlighterOnly && s.tool !== 'highlighter' && s.tool !== 'tape') {
        nextStrokes.push(s);
        continue;
      }
      if (eraser.strokeMode) {
        if (pointNearStroke(pt, s, r)) {
          changed = true;
        } else {
          nextStrokes.push(s);
        }
      } else {
        const parts = splitStrokeByEraser(s, pt, r);
        if (parts.length !== 1 || parts[0] !== s) changed = true;
        nextStrokes.push(...parts);
      }
    }
    if (changed) {
      onUpdatePage({ strokes: nextStrokes }, recordHistory);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (palmRejection && e.pointerType === 'touch') return;
    onCloseMenus();
    const pt = getPt(e);

    if (tool === 'text') {
      const box: TextBoxItem = {
        id: `tb-${Date.now()}`,
        x: Math.max(20, Math.min(PAGE_W - 220, pt.x)),
        y: Math.max(60, Math.min(PAGE_H - 80, pt.y)),
        width: 220,
        text: '',
        color,
        fontSize: 15
      };
      onUpdatePage({ textBoxes: [...page.textBoxes, box] }, true);
      return;
    }

    if (tool === 'sticky') {
      const note: StickyNoteItem = {
        id: `sn-${Date.now()}`,
        x: Math.max(20, Math.min(PAGE_W - 180, pt.x)),
        y: Math.max(60, Math.min(PAGE_H - 150, pt.y)),
        text: '',
        bgColor: '#FEF3C7'
      };
      onUpdatePage({ stickyNotes: [...page.stickyNotes, note] }, true);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      setRenderTick((t) => t + 1);
      return;
    }

    if (tool === 'lasso') {
      if (selectedIds.length > 0) {
        lassoDragStartRef.current = { x: pt.x, y: pt.y };
        return;
      }
      lassoPathRef.current = [{ x: pt.x, y: pt.y }];
      setRenderTick((t) => t + 1);
      return;
    }

    if (tool === 'eraser') {
      setCursorPos({ x: pt.x, y: pt.y });
      applyErase(pt, true);
      return;
    }

    const variant =
      tool === 'fountain'
        ? variants.fountain
        : tool === 'ballpoint'
        ? variants.ballpoint
        : tool === 'pencil'
        ? variants.pencil
        : tool === 'highlighter'
        ? variants.highlighter
        : 'default';

    activeStrokeRef.current = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool,
      variant,
      color,
      width: lineWidth,
      points: [pt],
      shapeKind: tool === 'shape' ? shapeKind : undefined
    };
    setRenderTick((t) => t + 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (palmRejection && e.pointerType === 'touch') return;
    const pt = getPt(e);
    if (tool === 'eraser') setCursorPos({ x: pt.x, y: pt.y });
    else if (cursorPos) setCursorPos(null);

    if (e.buttons === 0) return;

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      setRenderTick((t) => t + 1);
      return;
    }

    if (tool === 'lasso') {
      if (lassoDragStartRef.current && selectedIds.length > 0) {
        const dx = pt.x - lassoDragStartRef.current.x;
        const dy = pt.y - lassoDragStartRef.current.y;
        lassoDragStartRef.current = { x: pt.x, y: pt.y };
        onUpdatePage({
          strokes: page.strokes.map((s) =>
            selectedIds.includes(s.id)
              ? { ...s, points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) }
              : s
          )
        });
        return;
      }
      lassoPathRef.current.push({ x: pt.x, y: pt.y });
      setRenderTick((t) => t + 1);
      return;
    }

    if (tool === 'eraser') {
      applyErase(pt, false);
      return;
    }

    if (activeStrokeRef.current) {
      const s = activeStrokeRef.current;
      if (s.tool === 'shape') {
        s.points = [s.points[0], pt];
      } else {
        const coalesced = e.nativeEvent.getCoalescedEvents?.();
        if (coalesced && coalesced.length > 0) {
          const rect = e.currentTarget.getBoundingClientRect();
          for (const ce of coalesced) {
            s.points.push({
              x: ((ce.clientX - rect.left) / rect.width) * PAGE_W,
              y: ((ce.clientY - rect.top) / rect.height) * PAGE_H,
              p: ce.pressure && ce.pressure > 0 ? ce.pressure : 0.5
            });
          }
        } else {
          s.points.push(pt);
        }

        // Hold-to-Snap straight line for highlighter, tape, fountain, ballpoint
        if (s.tool === 'highlighter' || s.tool === 'tape' || s.tool === 'fountain' || s.tool === 'ballpoint') {
          clearSnapTimer();
          snapTimerRef.current = window.setTimeout(() => {
            if (activeStrokeRef.current && activeStrokeRef.current.points.length >= 6) {
              const first = activeStrokeRef.current.points[0];
              const last = activeStrokeRef.current.points[activeStrokeRef.current.points.length - 1];
              if (Math.hypot(last.x - first.x, last.y - first.y) > 30) {
                activeStrokeRef.current.points = [first, last];
                setSnappedBadge(true);
                window.setTimeout(() => setSnappedBadge(false), 900);
                setRenderTick((t) => t + 1);
              }
            }
          }, 420);
        }
      }
      setRenderTick((t) => t + 1);
    }
  };

  const handlePointerUp = () => {
    clearSnapTimer();
    if (tool === 'lasso') {
      if (lassoDragStartRef.current) {
        lassoDragStartRef.current = null;
        return;
      }
      if (lassoPathRef.current.length > 3) {
        const xs = lassoPathRef.current.map((p) => p.x);
        const ys = lassoPathRef.current.map((p) => p.y);
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        const minY = Math.min(...ys), maxY = Math.max(...ys);
        const hit = page.strokes
          .filter((s) => s.points.some((p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY))
          .map((s) => s.id);
        setSelectedIds(hit);
      }
      lassoPathRef.current = [];
      setRenderTick((t) => t + 1);
      return;
    }

    if (activeStrokeRef.current) {
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      const first = finished.points[0];
      const last = finished.points[finished.points.length - 1];
      const travel = first && last ? Math.hypot(last.x - first.x, last.y - first.y) : 0;

      // Single short tap on Study Tape toggles reveal/hide cleanly
      if (travel < 6 && first) {
        const hitTape = [...page.strokes].reverse().find((s) => s.tool === 'tape' && pointNearStroke(first, s, 14));
        if (hitTape) {
          onUpdatePage({
            strokes: page.strokes.map((s) => (s.id === hitTape.id ? { ...s, revealed: !s.revealed } : s))
          });
          setRenderTick((t) => t + 1);
          return;
        }
      }

      if (finished.points.length >= 2 && travel >= 2) {
        onUpdatePage({ strokes: [...page.strokes, finished] }, true);
      }
      setRenderTick((t) => t + 1);
    }
  };

  // Dragging TextBoxes and StickyNotes
  const startDragObj = (kind: 'text' | 'sticky', id: string, origX: number, origY: number, e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragObjRef.current = { kind, id, startX: e.clientX, startY: e.clientY, origX, origY };
  };

  const moveDragObj = (e: React.PointerEvent) => {
    const d = dragObjRef.current;
    if (!d) return;
    e.stopPropagation();
    const nx = Math.max(8, Math.min(PAGE_W - 140, d.origX + (e.clientX - d.startX) / zoom));
    const ny = Math.max(50, Math.min(PAGE_H - 80, d.origY + (e.clientY - d.startY) / zoom));
    if (d.kind === 'text') {
      onUpdatePage({
        textBoxes: page.textBoxes.map((x) => (x.id === d.id ? { ...x, x: nx, y: ny } : x))
      });
    } else {
      onUpdatePage({
        stickyNotes: page.stickyNotes.map((x) => (x.id === d.id ? { ...x, x: nx, y: ny } : x))
      });
    }
  };

  const endDragObj = () => {
    dragObjRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy), zoom };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextZoom = Math.max(0.6, Math.min(2.0, pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist)));
      setZoom(Number(nextZoom.toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
  };

  const paperColorClass: Record<PaperColor, string> = {
    ivory: 'gn-paper-ivory',
    white: 'gn-paper-white',
    dark: 'gn-paper-dark'
  };

  const templateClass: Record<PaperTemplate, string> = {
    cornell: 'gn-tpl-cornell',
    lined: 'gn-tpl-lined',
    grid: 'gn-tpl-grid',
    dotted: 'gn-tpl-dotted',
    blank: ''
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="flex h-full flex-col items-center overflow-auto px-4 pb-24 pt-6 sm:px-8"
    >
      {snappedBadge && (
        <div className="fixed top-28 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#1F1D1A]/85 px-3 py-1 text-[11px] font-medium text-[#FAF8F3]">
          직선 자동 보정됨
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="mb-3 flex items-center gap-2 rounded-full border border-[#2563EB]/30 bg-white px-4 py-1.5 text-xs font-medium shadow-sm">
          <span className="text-[#2563EB]">{selectedIds.length}개 획 선택됨 (드래그하여 이동)</span>
          <button
            onClick={() => {
              onUpdatePage({ strokes: page.strokes.filter((s) => !selectedIds.includes(s.id)) }, true);
              setSelectedIds([]);
            }}
            className="flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-rose-600 hover:bg-rose-100"
          >
            <Trash2 className="h-3 w-3" /> 삭제
          </button>
          <button onClick={() => setSelectedIds([])} className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            해제
          </button>
        </div>
      )}

      <div style={{ width: PAGE_W * zoom, height: PAGE_H * zoom }} className="relative shrink-0 transition-[width,height] duration-150">
        <div
          style={{ width: PAGE_W, height: PAGE_H, transform: `scale(${zoom})`, transformOrigin: 'top left' }}
          className={`gn-paper relative rounded-[4px] border border-[#DFDAD0] ${paperColorClass[page.paperColor]} ${templateClass[page.template]}`}
        >
          <div className="relative z-10 flex items-center justify-between px-7 pt-3.5 pb-2">
            <input
              value={page.title}
              onChange={(e) => onUpdatePage({ title: e.target.value })}
              placeholder="페이지 제목..."
              className="w-1/2 bg-transparent text-lg font-semibold tracking-tight focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-full bg-black/5 p-0.5 text-[11px] font-medium">
                {(['cornell', 'lined', 'grid', 'dotted', 'blank'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => onUpdatePage({ template: t })}
                    className={`rounded-full px-2 py-0.5 transition ${
                      page.template === t ? 'bg-white text-[#1F1D1A] shadow-2xs' : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    {t === 'cornell' ? '코넬' : t === 'lined' ? '줄' : t === 'grid' ? '모눈' : t === 'dotted' ? '도트' : '백지'}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {(['ivory', 'white', 'dark'] as const).map((pc) => (
                  <button
                    key={pc}
                    onClick={() => onUpdatePage({ paperColor: pc })}
                    title={pc}
                    className={`h-4 w-4 rounded-full border ${
                      pc === 'ivory' ? 'bg-[#FAF8F3]' : pc === 'white' ? 'bg-white' : 'bg-[#1E1F22]'
                    } ${page.paperColor === pc ? 'ring-2 ring-[#1F1D1A]' : 'border-[#CFC8BC]'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {page.template === 'cornell' && (
            <div className="pointer-events-none flex justify-between px-7 pt-2 text-[10px] font-semibold uppercase tracking-widest opacity-50">
              <span>Cue / 키워드</span>
              <span className="w-[70%] pl-4">Notes / 본문 필기</span>
            </div>
          )}

          {page.pdfBgDataUrl && (
            <img
              src={page.pdfBgDataUrl}
              alt="PDF Page"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
            />
          )}

          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => setCursorPos(null)}
            style={{ touchAction: palmRejection ? 'pan-x pan-y pinch-zoom' : 'none' }}
            className={`absolute inset-0 h-full w-full ${
              tool === 'eraser' ? 'cursor-none' : tool === 'text' ? 'cursor-text' : 'cursor-crosshair'
            }`}
          />

          {/* Draggable Text Boxes */}
          {page.textBoxes.map((tb) => (
            <div
              key={tb.id}
              style={{ left: tb.x, top: tb.y, width: tb.width }}
              className="group absolute z-20 rounded-lg border border-transparent hover:border-[#2563EB]/40"
            >
              <div
                onPointerDown={(e) => startDragObj('text', tb.id, tb.x, tb.y, e)}
                onPointerMove={moveDragObj}
                onPointerUp={endDragObj}
                className="flex cursor-grab items-center justify-between rounded-t-md bg-black/5 px-1.5 py-0.5 opacity-0 transition group-hover:opacity-100 active:cursor-grabbing"
              >
                <GripHorizontal className="h-3 w-3 text-[#787166]" />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdatePage({ textBoxes: page.textBoxes.filter((x) => x.id !== tb.id) }, true);
                  }}
                  className="text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <textarea
                value={tb.text}
                onChange={(e) =>
                  onUpdatePage({
                    textBoxes: page.textBoxes.map((x) => (x.id === tb.id ? { ...x, text: e.target.value } : x))
                  })
                }
                placeholder="텍스트 입력..."
                style={{ color: tb.color, fontSize: tb.fontSize }}
                className="w-full resize bg-transparent p-1.5 font-medium focus:bg-white/60 focus:outline-none"
                rows={2}
              />
            </div>
          ))}

          {/* Draggable Sticky Notes */}
          {page.stickyNotes.map((sn) => (
            <div
              key={sn.id}
              style={{ left: sn.x, top: sn.y, backgroundColor: sn.bgColor }}
              className="group absolute z-20 w-44 rounded-md shadow-md"
            >
              <div
                onPointerDown={(e) => startDragObj('sticky', sn.id, sn.x, sn.y, e)}
                onPointerMove={moveDragObj}
                onPointerUp={endDragObj}
                className="flex cursor-grab items-center justify-between rounded-t-md bg-black/5 px-2 py-1 active:cursor-grabbing"
              >
                <GripHorizontal className="h-3 w-3 text-[#787166]" />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdatePage({ stickyNotes: page.stickyNotes.filter((x) => x.id !== sn.id) }, true);
                  }}
                  className="text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <textarea
                value={sn.text}
                onChange={(e) =>
                  onUpdatePage({
                    stickyNotes: page.stickyNotes.map((x) => (x.id === sn.id ? { ...x, text: e.target.value } : x))
                  })
                }
                placeholder="포스트잇 메모..."
                className="w-full resize-none bg-transparent p-2.5 text-xs leading-relaxed text-[#3E3A34] focus:outline-none"
                rows={4}
              />
            </div>
          ))}

          {tool === 'eraser' && cursorPos && (
            <div
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1F1D1A]/60 bg-[#FAF8F3]/40"
              style={{ left: cursorPos.x, top: cursorPos.y, width: eraser.size, height: eraser.size }}
            />
          )}
        </div>
      </div>

      <button
        onClick={onAddPage}
        className="mt-6 flex items-center gap-2 rounded-full border border-dashed border-[#C7BFAE] bg-[#FAF8F3]/85 px-6 py-2.5 text-sm font-medium text-[#5C564D] transition hover:border-[#1F1D1A] hover:bg-[#FAF8F3] hover:text-[#1F1D1A]"
      >
        <Plus className="h-4 w-4" /> 새 페이지 추가
      </button>
    </div>
  );
}
