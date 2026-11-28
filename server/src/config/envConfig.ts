import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveEnvPath(): string {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../../.env'),
    path.resolve(__dirname, '../../../../.env'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // Default to workspace root .env
  return path.resolve(__dirname, '../../../.env');
}

export function loadLocalEnv(): void {
  const envPath = resolveEnvPath();
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function getGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    ''
  );
}

export function persistGeminiApiKey(apiKey: string): void {
  const cleaned = apiKey.trim();
  process.env.GEMINI_API_KEY = cleaned;

  const envPath = resolveEnvPath();
  let lines: string[] = [];
  if (fs.existsSync(envPath)) {
    lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  }

  let updated = false;
  const nextLines = lines.map((line) => {
    if (line.trim().startsWith('GEMINI_API_KEY=')) {
      updated = true;
      return `GEMINI_API_KEY=${cleaned}`;
    }
    return line;
  });

  if (!updated) {
    if (nextLines.length > 0 && nextLines[nextLines.length - 1].trim() === '') {
      nextLines.pop();
    }
    nextLines.push(`GEMINI_API_KEY=${cleaned}`);
  }

  fs.writeFileSync(envPath, `${nextLines.join('\n')}\n`, 'utf-8');
}
