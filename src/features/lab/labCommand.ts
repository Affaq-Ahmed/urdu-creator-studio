import { Directory, File, Paths } from 'expo-file-system';

/**
 * File-based twin of the lab automation link, for runs where nothing can tap the screen
 * (e.g. the iOS simulator asks for confirmation on every opened URL). A runner writes
 * `Documents/m0-lab/command.json` (same keys as the link, plus a changing `nonce`); the lab
 * polls it and mirrors its state to `Documents/m0-lab/status.json`.
 */
export function parseLabCommand(text: string): Record<string, string> | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const params: Record<string, string> = {};
  for (const [key, v] of Object.entries(value)) {
    if (typeof v === 'string' || typeof v === 'number') params[key] = String(v);
  }
  return params.nonce ? params : null;
}

const labDir = () => new Directory(Paths.document, 'm0-lab');

export function readLabCommand(): Record<string, string> | null {
  try {
    const file = new File(labDir(), 'command.json');
    return file.exists ? parseLabCommand(file.textSync()) : null;
  } catch {
    return null;
  }
}

export async function writeLabStatus(status: Record<string, unknown>): Promise<void> {
  try {
    const dir = labDir();
    if (!dir.exists) return; // only when a runner has created the folder
    const file = new File(dir, 'status.json');
    if (!file.exists) file.create();
    await file.write(JSON.stringify(status));
  } catch {
    // Status mirroring is diagnostic only.
  }
}
