import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const GDRIVE_DOCS_FOLDER_ID = '1KvPgBSEhPbTqpJAtD1cHl-q49U71pGLe';

export async function uploadFileToGDrive(localFilePath: string, parentId = GDRIVE_DOCS_FOLDER_ID) {
  const { stdout, stderr } = await execFileAsync('gdrive', [
    'mutate',
    'upload',
    localFilePath,
    '--parent',
    parentId
  ]);
  return { stdout: stdout.trim(), stderr: stderr.trim() };
}

export async function listGDriveDocs(parentId = GDRIVE_DOCS_FOLDER_ID) {
  const { stdout } = await execFileAsync('gdrive', ['readonly', 'ls', parentId, '--json']);
  try {
    return JSON.parse(stdout);
  } catch {
    return { raw: stdout.trim() };
  }
}
