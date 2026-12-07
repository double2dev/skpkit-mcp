import { open, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

export interface SkpHeaderReport {
  filePath: string;
  fileName: string;
  fileSizeBytes: number;
  fileSizeHuman: string;
  isSketchUp: boolean;
  isBackupSkb: boolean;
  rawVersion: string;
  majorYear: string;
  majorNumber: number | null;
  container: 'VFF (2021–2026)' | 'Classic Stream (Pre-2021)' | 'Unknown';
  isVff: boolean;
  needsDowngradeForLegacy: boolean;
  compatibleNote: string;
  recommendedAction: {
    taskType: string | null;
    toolUrl: string;
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Inspect only the first 64 bytes of a local .skp or .skb file.
 * Mirrors web/src/lib/skpHeader.ts with zero cloud upload.
 */
export async function inspectLocalSkpFile(filePath: string): Promise<SkpHeaderReport> {
  const resolved = path.resolve(filePath);
  const info = await stat(resolved);
  if (!info.isFile()) {
    throw new Error(`Path is not a regular file: ${resolved}`);
  }

  const fileName = path.basename(resolved);
  const lower = fileName.toLowerCase();
  const isBackupSkb = lower.endsWith('.skb');

  const fh = await open(resolved, 'r');
  const buffer = Buffer.alloc(64);
  try {
    await fh.read(buffer, 0, 64, 0);
  } finally {
    await fh.close();
  }

  let isVff = false;
  for (let i = 0; i < buffer.length - 2; i++) {
    if (buffer[i] === 0x56 && buffer[i + 1] === 0x46 && buffer[i + 2] === 0x46) {
      isVff = true;
      break;
    }
  }

  let utf16 = '';
  for (let i = 0; i + 1 < buffer.length; i += 2) {
    const code = buffer[i] | (buffer[i + 1] << 8);
    if (code >= 32 && code <= 126) {
      utf16 += String.fromCharCode(code);
    }
  }

  const isSketchUp = utf16.includes('SketchUp') || lower.endsWith('.skp') || isBackupSkb;
  const verMatch = utf16.match(/\{(\d+)\.(\d+)\.(\d+)\}/);

  if (!verMatch) {
    return {
      filePath: resolved,
      fileName,
      fileSizeBytes: info.size,
      fileSizeHuman: formatBytes(info.size),
      isSketchUp,
      isBackupSkb,
      rawVersion: 'Unknown',
      majorYear: isSketchUp ? 'Unrecognized' : 'Non-SKP',
      majorNumber: null,
      container: isVff ? 'VFF (2021–2026)' : 'Unknown',
      isVff,
      needsDowngradeForLegacy: isVff,
      compatibleNote: isSketchUp
        ? 'Header version string not found in first 64 bytes.'
        : 'External 3D / CAD input file ready for import.',
      recommendedAction: isBackupSkb
        ? { taskType: 'skb_to_skp', toolUrl: 'https://skpkit.com/convert/skb-to-skp' }
        : { taskType: null, toolUrl: 'https://skpkit.com/skp-version-checker' },
    };
  }

  const major = Number(verMatch[1]);
  const rawVersion = `${verMatch[1]}.${verMatch[2]}.${verMatch[3]}`;
  const majorYear = major >= 13 ? `SketchUp 20${major}` : `SketchUp ${major}`;
  const container: SkpHeaderReport['container'] = isVff
    ? 'VFF (2021–2026)'
    : 'Classic Stream (Pre-2021)';
  const needsDowngradeForLegacy = major >= 21 || isVff;

  let compatibleNote = '';
  if (needsDowngradeForLegacy) {
    compatibleNote = `Created in ${majorYear} (VFF). Requires downgrade to open in SketchUp 2017–2020.`;
  } else if (major >= 17) {
    compatibleNote = `Created in ${majorYear} (Classic). Opens in ${majorYear} and all newer versions.`;
  } else {
    compatibleNote = `Legacy ${majorYear} file. Compatible with SketchUp 2017–2026.`;
  }

  const recommendedAction = isBackupSkb
    ? { taskType: 'skb_to_skp', toolUrl: 'https://skpkit.com/convert/skb-to-skp' }
    : needsDowngradeForLegacy
      ? { taskType: 'downgrade_v17', toolUrl: 'https://skpkit.com/downgrade-sketchup-file' }
      : { taskType: null, toolUrl: 'https://skpkit.com/skp-version-checker' };

  return {
    filePath: resolved,
    fileName,
    fileSizeBytes: info.size,
    fileSizeHuman: formatBytes(info.size),
    isSketchUp: true,
    isBackupSkb,
    rawVersion,
    majorYear,
    majorNumber: major,
    container,
    isVff,
    needsDowngradeForLegacy,
    compatibleNote,
    recommendedAction,
  };
}

/**
 * Scan a directory (non-recursive by default) for .skp and .skb files and inspect each header.
 */
export async function inspectSkpDirectory(dirPath: string, limit = 25): Promise<SkpHeaderReport[]> {
  const resolved = path.resolve(dirPath);
  const entries = await readdir(resolved, { withFileTypes: true });
  const targets = entries
    .filter((e) => e.isFile() && /\.(skp|skb)$/i.test(e.name))
    .slice(0, limit);

  const reports: SkpHeaderReport[] = [];
  for (const entry of targets) {
    reports.push(await inspectLocalSkpFile(path.join(resolved, entry.name)));
  }
  return reports;
}
