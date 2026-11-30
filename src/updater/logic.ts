import { isNewer } from '../utils/version';

/** What the native DownloadManager job looks like (see BasaltUpdaterModule.status). */
export interface NativeDownload {
  id: number;
  version: string | null;
  status: 'pending' | 'running' | 'paused' | 'successful' | 'failed' | 'missing';
  bytes?: number;
  total?: number;
  expectedSize?: number;
  reason?: number;
  test?: boolean;
}

export type Restored =
  | { kind: 'none' }
  | { kind: 'stale' }
  | { kind: 'downloading'; version: string; size: number; progress: number; waiting: boolean }
  | { kind: 'finished'; version: string; size: number }
  | { kind: 'failed'; version: string; size: number; message: string };

/** DownloadManager.ERROR_INSUFFICIENT_SPACE */
const NO_SPACE = 1006;
/** DownloadManager.PAUSED_WAITING_TO_RETRY / WAITING_FOR_NETWORK / QUEUED_FOR_WIFI */
const WAITING_REASONS = new Set([1, 2, 3]);

/**
 * Turns the remembered download job into what the app should show. A job for a version that is not
 * newer than the installed one is stale (the update was installed, or the app was updated another
 * way), except for the emulator test, which downloads the current release on purpose.
 */
export function restoreDownload(job: NativeDownload | null, currentVersion: string): Restored {
  if (!job || !job.version) return { kind: 'none' };
  if (!job.test && !isNewer(job.version, currentVersion)) return { kind: 'stale' };
  const size = job.expectedSize && job.expectedSize > 0 ? job.expectedSize : job.total && job.total > 0 ? job.total : 0;
  switch (job.status) {
    case 'pending':
    case 'running':
    case 'paused': {
      const total = job.total && job.total > 0 ? job.total : size;
      const progress = total > 0 && job.bytes ? Math.min(1, job.bytes / total) : 0;
      const waiting = job.status === 'pending' || (job.status === 'paused' && WAITING_REASONS.has(job.reason ?? -1));
      return { kind: 'downloading', version: job.version, size, progress, waiting };
    }
    case 'successful':
      return { kind: 'finished', version: job.version, size };
    case 'failed':
      return {
        kind: 'failed',
        version: job.version,
        size,
        message: job.reason === NO_SPACE ? 'Not enough free storage to download the update.' : 'The download could not finish. Check your connection and try again.',
      };
    default:
      return { kind: 'none' };
  }
}

/** Messages for a finished file that failed its checks (see UpdateDownloads.verify). */
export function verifyMessage(reason: string): string {
  if (reason === 'size') return 'The download was incomplete. Please try again.';
  if (reason === 'checksum') return 'The downloaded update failed its integrity check and was discarded.';
  return 'The downloaded update is missing. Please download it again.';
}

/**
 * Release notes as people should see them: no "Full Changelog" link, no web addresses, no markdown
 * markers. Returns '' when nothing meaningful is left.
 */
export function cleanNotes(notes: string): string {
  const text = (notes ?? '')
    .replace(/\*\*Full Changelog\*\*[\s\S]*$/i, '')
    .replace(/Full Changelog:?[\s\S]*$/i, '')
    .replace(/\[([^\]]+)\]\((?:https?:)?[^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return /[A-Za-z0-9]/.test(text) ? text : '';
}
