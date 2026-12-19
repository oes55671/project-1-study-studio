import {
  Feather,
  PenLine,
  Pencil,
  Highlighter,
  EyeOff,
  Eraser,
  Shapes,
  Lasso,
  Type,
  StickyNote,
  Sparkles,
  Undo2,
  Redo2,
  Palette,
  ChevronDown,
  Trash2,
  Plus,
  Hand
} from 'lucide-react';
import type { ShapeKind } from '../types/notebook';

export type ActiveTool =
  | 'fountain'
  | 'ballpoint'
  | 'pencil'
  | 'highlighter'
  | 'tape'
  | 'eraser'
  | 'shape'
  | 'lasso'
  | 'text'
  | 'sticky'
  | 'laser';

export interface ToolVariants {
  fountain: 'classic' | 'calligraphy' | 'brush';
  ballpoint: 'gel' | 'fine' | 'marker';
  pencil: 'hb' | '2b' | '4b';
  highlighter: 'standard' | 'underline';
}

export interface EraserConfig {
  size: number;
  strokeMode: boolean;
  highlighterOnly: boolean;
}

interface GoodNotesToolbarProps {
  tool: ActiveTool;
  setTool: (t: ActiveTool) => void;
  variants: ToolVariants;
  setVariants: (v: ToolVariants) => void;
  shapeKind: ShapeKind;
  setShapeKind: (s: ShapeKind) => void;
  eraser: EraserConfig;
  setEraser: (e: EraserConfig) => void;
  color: string;
  setColor: (c: string) => void;
  lineWidth: number;
  setLineWidth: (w: number) => void;
  zoom: number;
  setZoom: (z: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearPage: () => void;
  openMenu: string | null;
  setOpenMenu: (m: string | null) => void;
  palmRejection: boolean;
  setPalmRejection: (v: boolean) => void;
}

const QUICK_INKS = ['#1F1D1A', '#1E3A5F', '#8C2D38', '#2D5A3D'];

const ALL_INKS = [
  '#1F1D1A', '#52525B', '#1E3A5F', '#2563EB', '#0284C7', '#0D9488',
  '#8C2D38', '#DC2626', '#EA580C', '#2D5A3D', '#C98A2B', '#5B4B8A'
];

const PEN_WIDTHS = [2, 4, 7];

const VARIANT_OPTIONS: Record<keyof ToolVariants, Array<{ id: string; label: string; desc: string }>> = {
  fountain: [
    { id: 'classic', label: '클래식 만년필', desc: '부드러운 필압·속도 강약' },
    { id: 'calligraphy', label: '캘리그라피 닙', desc: '사선 펜촉 각도 표현' },
    { id: 'brush', label: '붓펜', desc: '강한 굵기 변화' }
  ],
  ballpoint: [
    { id: 'gel', label: '젤펜 (0.5)', desc: '진하고 균일한 기본선' },
    { id: 'fine', label: '세필 (0.3)', desc: '얇고 정밀한 필기' },
    { id: 'marker', label: '유성 마커', desc: '굵고 또렷한 강조' }
  ],
  pencil: [
    { id: 'hb', label: 'HB 샤프', desc: '얇고 단단한 연필선' },
    { id: '2b', label: '2B 연필', desc: '부드러운 사각 질감' },
    { id: '4b', label: '4B 스케치', desc: '넓고 진한 목탄 느낌' }
  ],
  highlighter: [
    { id: 'standard', label: '형광 마커', desc: '글씨를 가리지 않는 반투명' },
    { id: 'underline', label: '밑줄 형광', desc: '얇고 깔끔한 밑줄' }
  ]
};

const SHAPE_OPTIONS: Array<{ id: ShapeKind; label: string }> = [
  { id: 'line', label: '직선' },
  { id: 'arrow', label: '화살표' },
  { id: 'rect', label: '사각형' },
  { id: 'ellipse', label: '원/타원' }
];

const ERASER_SIZES = [
  { label: '소', size: 18 },
  { label: '중', size: 38 },
  { label: '대', size: 68 }
];

const EXTRA_TOOLS: Array<{ id: ActiveTool; icon: typeof Shapes; label: string; desc: string }> = [
  { id: 'tape', icon: EyeOff, label: '암기 테이프', desc: '더블탭으로 가리기/공개' },
  { id: 'shape', icon: Shapes, label: '도형 그리기', desc: '직선·화살표·사각형·원' },
  { id: 'text', icon: Type, label: '텍스트 상자', desc: '종이 위에 타자 입력' },
  { id: 'sticky', icon: StickyNote, label: '포스트잇', desc: '붙이는 암기 메모지' },
  { id: 'laser', icon: Sparkles, label: '레이저 포인터', desc: '사라지는 빨간 포인터' }
];

export default function GoodNotesToolbar(props: GoodNotesToolbarProps) {
  const {
    tool, setTool, variants, setVariants, shapeKind, setShapeKind,
    eraser, setEraser, color, setColor, lineWidth, setLineWidth,
    canUndo, canRedo, onUndo, onRedo, onClearPage,
    openMenu, setOpenMenu, palmRejection, setPalmRejection
  } = props;

  const primaryTools: Array<{ id: ActiveTool; icon: typeof Feather; label: string; hasMenu?: boolean }> = [
    { id: 'fountain', icon: Feather, label: '만년필', hasMenu: true },
    { id: 'ballpoint', icon: PenLine, label: '볼펜', hasMenu: true },
    { id: 'pencil', icon: Pencil, label: '연필', hasMenu: true },
    { id: 'highlighter', icon: Highlighter, label: '형광펜', hasMenu: true },
    { id: 'eraser', icon: Eraser, label: '지우개', hasMenu: true },
    { id: 'lasso', icon: Lasso, label: '올가미' }
  ];

  const isExtraActive = EXTRA_TOOLS.some((et) => et.id === tool);

  const handleToolClick = (id: ActiveTool, hasMenu?: boolean) => {
    if (tool === id && hasMenu) {
      setOpenMenu(openMenu === id ? null : id);
    } else {
      setTool(id);
      setOpenMenu(hasMenu ? id : null);
    }
  };

  return (
    <div className="relative z-30 border-b border-[#DFDAD0] bg-[#FAF8F3]/95 px-4 py-1.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="실행 취소"
            className="rounded-lg p-1.5 text-[#5C564D] hover:bg-[#ECE7DC] disabled:opacity-30"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="다시 실행"
            className="rounded-lg p-1.5 text-[#5C564D] hover:bg-[#ECE7DC] disabled:opacity-30"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        {/* Clean 6 Primary Tools + More (+) */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {primaryTools.map(({ id, icon: Icon, label, hasMenu }) => (
            <button
              key={id}
              onClick={() => handleToolClick(id, hasMenu)}
              title={label}
              className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${
                tool === id
                  ? 'bg-[#1F1D1A] text-[#FAF8F3] shadow-2xs'
                  : 'text-[#5C564D] hover:bg-[#ECE7DC]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{label}</span>
              {hasMenu && tool === id && <ChevronDown className="h-3 w-3 shrink-0 opacity-75" />}
            </button>
          ))}

          <button
            onClick={() => setOpenMenu(openMenu === 'extra' ? null : 'extra')}
            title="추가 도구 (암기테이프·도형·텍스트·포스트잇·레이저)"
            className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
              isExtraActive || openMenu === 'extra'
                ? 'bg-[#1F1D1A] text-[#FAF8F3]'
                : 'bg-[#EFECE4] text-[#5C564D] hover:bg-[#E5DFD3]'
            }`}
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">도구</span>
          </button>
        </div>

        {/* Compact Colors & Width */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            {QUICK_INKS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`h-5 w-5 rounded-full transition ${
                  color.toLowerCase() === c.toLowerCase()
                    ? 'scale-115 ring-2 ring-[#1F1D1A] ring-offset-2 ring-offset-[#FAF8F3]'
                    : 'opacity-85 hover:opacity-100'
                }`}
              />
            ))}
            <button
              onClick={() => setOpenMenu(openMenu === 'palette' ? null : 'palette')}
              title="12색 + 직접 선택"
              className={`flex h-6 w-6 items-center justify-center rounded-full border border-[#DDD6C8] ${
                openMenu === 'palette' ? 'bg-[#1F1D1A] text-[#FAF8F3]' : 'bg-[#EFECE4] text-[#5C564D]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-4 w-px bg-[#DFDAD0]" />

          <div className="flex items-center gap-0.5">
            {PEN_WIDTHS.map((w) => (
              <button
                key={w}
                onClick={() => setLineWidth(w)}
                className={`flex h-7 w-7 items-center justify-center rounded-full ${
                  lineWidth === w ? 'bg-[#E5DFD3]' : 'hover:bg-[#EFECE4]'
                }`}
              >
                <span className="rounded-full bg-[#1F1D1A]" style={{ width: w + 3, height: w + 3 }} />
              </button>
            ))}
          </div>
          <button
            onClick={() => setPalmRejection(!palmRejection)}
            title={palmRejection ? '손가락=스크롤 / Apple Pencil=필기 (ON)' : '손가락으로도 필기 가능 (스크롤 OFF)'}
            className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition ${
              palmRejection
                ? 'bg-[#2D5A3D] text-[#FAF8F3]'
                : 'bg-[#EFECE4] text-[#5C564D] hover:bg-[#E5DFD3]'
            }`}
          >
            <Hand className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{palmRejection ? '손가락 스크롤' : '터치 필기'}</span>
          </button>
        </div>
      </div>

      {/* Popover Panel */}
      {openMenu && (
        <div className="absolute top-full left-1/2 z-40 mt-2 -translate-x-1/2 rounded-2xl border border-[#DDD6C8] bg-[#FAF8F3]/98 p-3 shadow-lg backdrop-blur-md">
          {(openMenu === 'fountain' || openMenu === 'ballpoint' || openMenu === 'pencil' || openMenu === 'highlighter') && (
            <div className="flex gap-2">
              {VARIANT_OPTIONS[openMenu].map((opt) => {
                const active = variants[openMenu] === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setVariants({ ...variants, [openMenu]: opt.id } as ToolVariants);
                      setOpenMenu(null);
                    }}
                    className={`flex flex-col items-start rounded-xl px-3 py-2 text-left transition ${
                      active ? 'bg-[#1F1D1A] text-[#FAF8F3]' : 'bg-[#F2EFE8] text-[#1F1D1A] hover:bg-[#E7E1D5]'
                    }`}
                  >
                    <span className="text-xs font-semibold">{opt.label}</span>
                    <span className={`text-[10px] ${active ? 'text-[#D6CFC3]' : 'text-[#787166]'}`}>{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          )}

          {openMenu === 'extra' && (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {EXTRA_TOOLS.map(({ id, icon: Icon, label, desc }) => (
                  <button
                    key={id}
                    onClick={() => {
                      setTool(id);
                      if (id !== 'shape') setOpenMenu(null);
                    }}
                    className={`flex flex-col items-start rounded-xl px-3 py-2 text-left transition ${
                      tool === id ? 'bg-[#1F1D1A] text-[#FAF8F3]' : 'bg-[#F2EFE8] text-[#1F1D1A] hover:bg-[#E7E1D5]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <Icon className="h-3.5 w-3.5" /> {label}
                    </span>
                    <span className={`mt-0.5 text-[10px] ${tool === id ? 'text-[#D6CFC3]' : 'text-[#787166]'}`}>
                      {desc}
                    </span>
                  </button>
                ))}
              </div>
              {tool === 'shape' && (
                <div className="flex items-center gap-1.5 border-t border-[#E2DDD2] pt-2">
                  <span className="text-[11px] font-semibold text-[#787166]">도형 선택:</span>
                  {SHAPE_OPTIONS.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setShapeKind(s.id);
                        setOpenMenu(null);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        shapeKind === s.id ? 'bg-[#1F1D1A] text-[#FAF8F3]' : 'bg-[#EFECE4] text-[#5C564D]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {openMenu === 'eraser' && (
            <div className="flex min-w-[260px] flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#5C564D]">지우개 크기</span>
                <div className="flex gap-1">
                  {ERASER_SIZES.map((es) => (
                    <button
                      key={es.size}
                      onClick={() => setEraser({ ...eraser, size: es.size })}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        eraser.size === es.size ? 'bg-[#1F1D1A] text-[#FAF8F3]' : 'bg-[#EFECE4] text-[#5C564D]'
                      }`}
                    >
                      {es.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex cursor-pointer items-center justify-between text-xs text-[#3E3A34]">
                <span>전체 획 지우개</span>
                <input
                  type="checkbox"
                  checked={eraser.strokeMode}
                  onChange={(e) => setEraser({ ...eraser, strokeMode: e.target.checked })}
                  className="accent-[#1F1D1A]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between text-xs text-[#3E3A34]">
                <span>형광펜만 지우기</span>
                <input
                  type="checkbox"
                  checked={eraser.highlighterOnly}
                  onChange={(e) => setEraser({ ...eraser, highlighterOnly: e.target.checked })}
                  className="accent-[#1F1D1A]"
                />
              </label>
              <button
                onClick={() => {
                  onClearPage();
                  setOpenMenu(null);
                }}
                className="mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#F5E6E7] px-3 py-1.5 text-xs font-semibold text-[#8C2D38] hover:bg-[#EED6D8]"
              >
                <Trash2 className="h-3.5 w-3.5" /> 현재 페이지 필기 전체 지우기
              </button>
            </div>
          )}

          {openMenu === 'palette' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-6 gap-2">
                {ALL_INKS.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setOpenMenu(null);
                    }}
                    style={{ backgroundColor: c }}
                    className={`h-7 w-7 rounded-full ${
                      color.toLowerCase() === c.toLowerCase()
                        ? 'scale-110 ring-2 ring-[#1F1D1A] ring-offset-2 ring-offset-[#FAF8F3]'
                        : 'hover:scale-105'
                    }`}
                  />
                ))}
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F2EFE8] px-3 py-1.5 text-xs font-medium text-[#5C564D]">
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
      )}
    </div>
  );
}
