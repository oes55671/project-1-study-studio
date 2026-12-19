import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { listObsidianNotes, saveStudyNoteToObsidian, OBSIDIAN_VAULT_PATH } from './services/obsidian.js';
import { listGDriveDocs, uploadFileToGDrive, GDRIVE_DOCS_FOLDER_ID } from './services/gdrive.js';
import { generateStudySummaryAndQuiz } from './services/ai.js';
import { loadNotebooks, saveNotebooks } from './services/notebooks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '25mb' }));

const uploadDir = path.join(os.tmpdir(), 'project-1-uploads');
await fs.mkdir(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir });

function getLocalIpAddresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'project-1-ipad-study-studio',
    obsidianVault: OBSIDIAN_VAULT_PATH,
    gdriveFolderId: GDRIVE_DOCS_FOLDER_ID,
    lanIps: getLocalIpAddresses()
  });
});

app.get('/api/notebooks', async (_req, res) => {
  try {
    const notebooks = await loadNotebooks();
    res.json({ ok: true, notebooks });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.put('/api/notebooks', async (req, res) => {
  try {
    const { notebooks } = req.body;
    if (!Array.isArray(notebooks)) {
      res.status(400).json({ ok: false, error: 'notebooks 배열이 필요합니다.' });
      return;
    }
    await saveNotebooks(notebooks);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.get('/api/obsidian/notes', async (_req, res) => {
  try {
    const notes = await listObsidianNotes();
    res.json({ ok: true, notes });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post('/api/obsidian/notes', async (req, res) => {
  try {
    const saved = await saveStudyNoteToObsidian(req.body);
    res.json({ ok: true, ...saved });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post('/api/ai/study', async (req, res) => {
  try {
    const { text, title } = req.body as { text?: string; title?: string };
    if (!text || !text.trim()) {
      res.status(400).json({ ok: false, error: '분석할 텍스트가 비어 있습니다.' });
      return;
    }
    const result = await generateStudySummaryAndQuiz(text, title);
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post('/api/pdf/extract', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ ok: false, error: 'PDF 파일이 업로드되지 않았습니다.' });
    return;
  }
  try {
    const buffer = await fs.readFile(req.file.path);
    const pdfParseModule = await import('pdf-parse');
    const pdfParse = pdfParseModule.default;
    const parsed = await pdfParse(buffer);
    res.json({
      ok: true,
      fileName: req.file.originalname,
      numPages: parsed.numpages,
      text: parsed.text
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  } finally {
    await fs.unlink(req.file.path).catch(() => {});
  }
});

app.get('/api/gdrive/files', async (_req, res) => {
  try {
    const files = await listGDriveDocs();
    res.json({ ok: true, files });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

app.post('/api/gdrive/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ ok: false, error: '업로드할 파일이 없습니다.' });
    return;
  }
  const safeName = path.basename(req.file.originalname);
  const renamedPath = path.join(uploadDir, `${Date.now()}_${safeName}`);
  try {
    await fs.rename(req.file.path, renamedPath);
    const result = await uploadFileToGDrive(renamedPath);
    res.json({ ok: true, fileName: safeName, ...result });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  } finally {
    await fs.unlink(renamedPath).catch(() => {});
  }
});

const clientDist = path.resolve(__dirname, '../dist');
app.use(express.static(clientDist));
app.get('/{*splat}', async (_req, res, next) => {
  try {
    await fs.access(path.join(clientDist, 'index.html'));
    res.sendFile(path.join(clientDist, 'index.html'));
  } catch {
    next();
  }
});

app.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIpAddresses();
  console.log(`iPad Study Studio running at http://localhost:${PORT}`);
  if (ips.length > 0) {
    console.log(`iPad LAN URL: http://${ips[0]}:${PORT}`);
  }
});
