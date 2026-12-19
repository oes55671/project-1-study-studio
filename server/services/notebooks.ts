import fs from 'node:fs/promises';
import path from 'node:path';

export type PaperTemplate = 'cornell' | 'lined' | 'grid' | 'dotted' | 'blank';
export type PaperColor = 'ivory' | 'white' | 'dark';

export interface StudyPage {
  id: string;
  title: string;
  template: PaperTemplate;
  paperColor: PaperColor;
  strokes: unknown[];
  textBoxes: unknown[];
  stickyNotes: unknown[];
  pdfBgDataUrl?: string;
  inkDataUrl?: string;
  noteText: string;
  summary?: string;
  quizzes?: Array<{ question: string; answer: string }>;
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

const DATA_DIR = path.resolve('C:\\Users\\P\\project-1\\data');
const DATA_FILE = path.join(DATA_DIR, 'notebooks.json');

const now = () => new Date().toISOString();

const DEFAULT_NOTEBOOKS: StudyNotebook[] = [
  {
    id: 'nb-default',
    name: '전공 핵심 노트',
    coverColor: '#2B4C59',
    coverStyle: 'classic',
    favorite: true,
    defaultTemplate: 'cornell',
    defaultPaperColor: 'ivory',
    updatedAt: now(),
    pages: [
      {
        id: 'pg-1',
        title: '1강 핵심 개념 정리',
        template: 'cornell',
        paperColor: 'ivory',
        strokes: [],
        textBoxes: [],
        stickyNotes: [],
        noteText: '',
        updatedAt: now()
      }
    ]
  },
  {
    id: 'nb-review',
    name: '오답 & 암기 노트',
    coverColor: '#7C3A3F',
    coverStyle: 'leather',
    favorite: false,
    defaultTemplate: 'lined',
    defaultPaperColor: 'ivory',
    updatedAt: now(),
    pages: [
      {
        id: 'pg-2',
        title: '자주 틀리는 문제 모음',
        template: 'lined',
        paperColor: 'ivory',
        strokes: [],
        textBoxes: [],
        stickyNotes: [],
        noteText: '',
        updatedAt: now()
      }
    ]
  }
];

function normalizeNotebook(raw: Partial<StudyNotebook>): StudyNotebook {
  const defaultTemplate: PaperTemplate = raw.defaultTemplate || 'cornell';
  const defaultPaperColor: PaperColor = raw.defaultPaperColor || 'ivory';
  const pages = Array.isArray(raw.pages)
    ? raw.pages.map((p: Partial<StudyPage>, i) => ({
        id: p.id || `pg-${Date.now()}-${i}`,
        title: p.title || `페이지 ${i + 1}`,
        template: p.template || defaultTemplate,
        paperColor: p.paperColor || defaultPaperColor,
        strokes: Array.isArray(p.strokes) ? p.strokes : [],
        textBoxes: Array.isArray(p.textBoxes) ? p.textBoxes : [],
        stickyNotes: Array.isArray(p.stickyNotes) ? p.stickyNotes : [],
        pdfBgDataUrl: p.pdfBgDataUrl,
        inkDataUrl: p.inkDataUrl,
        noteText: typeof p.noteText === 'string' ? p.noteText : '',
        summary: p.summary,
        quizzes: Array.isArray(p.quizzes) ? p.quizzes : [],
        updatedAt: p.updatedAt || now()
      }))
    : [];

  return {
    id: raw.id || `nb-${Date.now()}`,
    name: raw.name || '새 노트북',
    coverColor: raw.coverColor || '#2B4C59',
    coverStyle: raw.coverStyle || 'classic',
    favorite: Boolean(raw.favorite),
    defaultTemplate,
    defaultPaperColor,
    pages:
      pages.length > 0
        ? pages
        : [
            {
              id: `pg-${Date.now()}`,
              title: '1페이지',
              template: defaultTemplate,
              paperColor: defaultPaperColor,
              strokes: [],
              textBoxes: [],
              stickyNotes: [],
              noteText: '',
              updatedAt: now()
            }
          ],
    updatedAt: raw.updatedAt || now()
  };
}

export async function loadNotebooks(): Promise<StudyNotebook[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(normalizeNotebook);
    }
  } catch {
    // First run
  }
  await saveNotebooks(DEFAULT_NOTEBOOKS);
  return DEFAULT_NOTEBOOKS;
}

export async function saveNotebooks(notebooks: StudyNotebook[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(notebooks, null, 2), 'utf8');
}
