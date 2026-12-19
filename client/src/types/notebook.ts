export type PaperTemplate = 'cornell' | 'lined' | 'grid' | 'dotted' | 'blank';
export type PaperColor = 'ivory' | 'white' | 'dark';

export type StrokeTool =
  | 'fountain'
  | 'ballpoint'
  | 'pencil'
  | 'highlighter'
  | 'tape'
  | 'shape';

export type ShapeKind = 'line' | 'rect' | 'ellipse' | 'arrow';

export interface StrokePoint {
  x: number;
  y: number;
  p: number; // pressure 0..1
}

export interface VectorStroke {
  id: string;
  tool: StrokeTool;
  variant: string;
  color: string;
  width: number;
  points: StrokePoint[];
  shapeKind?: ShapeKind;
  revealed?: boolean; // for Study Tape tap-to-reveal
}

export interface TextBoxItem {
  id: string;
  x: number;
  y: number;
  width: number;
  text: string;
  color: string;
  fontSize: number;
}

export interface StickyNoteItem {
  id: string;
  x: number;
  y: number;
  text: string;
  bgColor: string;
}

export interface QuizItem {
  question: string;
  answer: string;
}

export interface StudyPage {
  id: string;
  title: string;
  template: PaperTemplate;
  paperColor: PaperColor;
  strokes: VectorStroke[];
  textBoxes: TextBoxItem[];
  stickyNotes: StickyNoteItem[];
  pdfBgDataUrl?: string;
  inkDataUrl?: string; // legacy fallback
  noteText: string;
  summary?: string;
  quizzes?: QuizItem[];
  updatedAt: string;
}

export interface StudyNotebook {
  id: string;
  name: string;
  coverColor: string;
  coverStyle: 'classic' | 'minimal' | 'stripe' | 'leather';
  favorite?: boolean;
  defaultTemplate: PaperTemplate;
  defaultPaperColor: PaperColor;
  pages: StudyPage[];
  updatedAt: string;
}
