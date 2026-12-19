import fs from 'node:fs/promises';
import path from 'node:path';

export const OBSIDIAN_VAULT_PATH = 'C:\\Users\\P\\Obsidian\\project 1';
const NOTES_DIR = path.join(OBSIDIAN_VAULT_PATH, '02_DevLogs');
const QUIZZES_DIR = path.join(OBSIDIAN_VAULT_PATH, '03_References');

export interface StudyNoteInput {
  title: string;
  content: string;
  summary?: string;
  tags?: string[];
  quizzes?: Array<{ question: string; answer: string }>;
  folder?: 'notes' | 'quizzes';
}

function sanitizeFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*]+/g, '_').trim() || `study-note-${Date.now()}`;
}

export async function saveStudyNoteToObsidian(input: StudyNoteInput) {
  const targetDir = input.folder === 'quizzes' ? QUIZZES_DIR : NOTES_DIR;
  await fs.mkdir(targetDir, { recursive: true });

  const dateStr = new Date().toISOString().slice(0, 10);
  const safeTitle = sanitizeFileName(input.title);
  const fileName = `${dateStr}_${safeTitle}.md`;
  const fullPath = path.join(targetDir, fileName);

  const tags = Array.from(new Set(['study', 'ipad', ...(input.tags ?? [])]));
  const frontmatter = [
    '---',
    `title: "${input.title.replace(/"/g, '\\"')}"`,
    `date: ${dateStr}`,
    `tags: [${tags.join(', ')}]`,
    'source: project-1-ipad-study-studio',
    '---',
    ''
  ].join('\n');

  const sections: string[] = [frontmatter, `# ${input.title}`, ''];

  if (input.summary) {
    sections.push('## AI 핵심 요약', '', input.summary.trim(), '');
  }

  if (input.content) {
    sections.push('## 학습 노트', '', input.content.trim(), '');
  }

  if (input.quizzes && input.quizzes.length > 0) {
    sections.push('## 복습 퀴즈 (Flashcards)', '');
    input.quizzes.forEach((q, idx) => {
      sections.push(`### Q${idx + 1}. ${q.question}`);
      sections.push(`> [!success]- 정답 보기`);
      sections.push(`> ${q.answer}`);
      sections.push('');
    });
  }

  await fs.writeFile(fullPath, sections.join('\n'), 'utf8');
  return { fileName, fullPath };
}

export async function listObsidianNotes() {
  const results: Array<{ name: string; folder: string; fullPath: string; updatedAt: string }> = [];
  for (const [label, dir] of [
    ['02_DevLogs', NOTES_DIR],
    ['03_References', QUIZZES_DIR]
  ] as const) {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile() && entry.name.endsWith('.md')) {
          const fullPath = path.join(dir, entry.name);
          const stat = await fs.stat(fullPath);
          results.push({
            name: entry.name,
            folder: label,
            fullPath,
            updatedAt: stat.mtime.toISOString()
          });
        }
      }
    } catch {
      // Directory might not exist yet
    }
  }
  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
