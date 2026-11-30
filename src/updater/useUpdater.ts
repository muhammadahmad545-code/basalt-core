import * as Application from 'expo-application';
import * as Device from 'expo-device';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { createSetting } from '../storage/settings';
import { toMessage } from '../utils/errors';
import { checkForUpdate } from './github';
import type { UpdateInfo, UpdateSource } from './github';
import { clearDownloadedUpdates, installUpdate, startDownload } from './install';
import { restoreDownload, verifyMessage } from './logic';
import { UpdaterNative } from './native';

export type UpdaterState =
  | { phase: 'idle' }
  | { phase: 'checking' }
  | { phase: 'up-to-date' }
  | { phase: 'available'; update: UpdateInfo }
  /** `waiting`: the system is waiting for a connection; it resumes by itself. */
  | { phase: 'downloading'; update: UpdateInfo; progress: number; waiting?: boolean }
  | { phase: 'ready'; update: UpdateInfo; needsPermission?: boolean }
  | { phase: 'error'; message: string; update?: UpdateInfo };

const lastCheckAt = createSetting<number>('basalt.updater.lastCheckAt', 0);
const skippedVersion = createSetting<string | null>('basalt.updater.skipped', null);
const lastSeenVersion = createSetting<string | null>('basalt.updater.lastSeenVersion', null);

/**
 * Checked every time the app is opened. Coming back from the background re-checks only after this
 * long, so switching apps back and forth does not hit the network on every switch.
 */
const RESUME_RECHECK_MS = 15 * 60 * 1000;
const POLL_MS = 500;

export const currentVersion = Application.nativeApplicationVersion ?? '0.0.0';
const appName = Application.applicationName ?? 'the app';

/** Processor types this phone runs, best first (e.g. ["arm64-v8a", "armeabi-v7a"]). */
function deviceAbis(): string[] {
  try {
    return Device.supportedCpuArchitectures ?? [];
  } catch {
    return [];
  }
}

/*
 * One updater per app process, shared by every screen. The download itself belongs to Android's
 * DownloadManager, so it survives leaving the app, the screen turning off and even the app being
 * closed; this store only mirrors it while the app is open.
 */
let state: UpdaterState = { phase: 'idle' };
const listeners = new Set<() => void>();
let autoChecked = false;
let appWatch: { remove: () => void } | null = null;
let poll: ReturnType<typeof setInterval> | null = null;
let started = false;
let lastSource: UpdateSource | null = null;

function setState(next: UpdaterState | ((s: UpdaterState) => UpdaterState)) {
  state = typeof next === 'function' ? next(state) : next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getState = () => state;

const MESSAGES = {
  offline: 'No internet connection. Updates are checked online; everything else works offline.',
  'rate-limited': 'The update server is busy right now. Try again in a while.',
  'no-release': 'No update has been published yet.',
  'no-apk': 'The latest update is not ready for download yet. Try again later.',
  'server-error': 'Could not reach the update server. Try again later.',
} as const;

/** A placeholder for an update known only from a running download (after the app was reopened). */
function restoredInfo(version: string, size: number, known?: UpdateInfo): UpdateInfo {
  if (known && known.version === version) return known;
  return { version, notes: '', publishedAt: '', pageUrl: '', apkUrl: '', apkName: '', sizeBytes: size, sha256: null };
}

function stopPolling() {
  if (poll) clearInterval(poll);
  poll = null;
}

function startPolling() {
  if (poll) return;
  poll = setInterval(() => void sync(), POLL_MS);
}

/** Mirrors the DownloadManager job into the visible state. Safe to call any time. */
async function sync(): Promise<void> {
  if (!UpdaterNative) return;
  let job;
  try {
    job = UpdaterNative.status();
  } catch {
    return;
  }
  const r = restoreDownload(job, currentVersion);
  const known = 'update' in state ? state.update : undefined;
  switch (r.kind) {
    case 'none':
      stopPolling();
      if (state.phase === 'downloading') setState({ phase: 'idle' });
      return;
    case 'stale':
      stopPolling();
      clearDownloadedUpdates();
      if (state.phase === 'downloading' || state.phase === 'ready') setState({ phase: 'idle' });
      return;
    case 'downloading':
      setState({ phase: 'downloading', update: restoredInfo(r.version, r.size, known), progress: r.progress, waiting: r.waiting });
      if (AppState.currentState === 'active') startPolling();
      return;
    case 'finished': {
      stopPolling();
      if (state.phase === 'ready' && state.update.version === r.version) return;
      const problem = await UpdaterNative.verify().catch(() => 'missing');
      if (problem) {
        UpdaterNative.cancel();
        setState({ phase: 'error', message: verifyMessage(problem), update: known?.version === r.version && known.apkUrl ? known : undefined });
        return;
      }
      setState({ phase: 'ready', update: restoredInfo(r.version, r.size, known), needsPermission: !UpdaterNative.canInstall() });
      return;
    }
    case 'failed':
      stopPolling();
      UpdaterNative.cancel();
      setState({ phase: 'error', message: r.message, update: known?.version === r.version && known.apkUrl ? known : undefined });
      return;
  }
}

let testMode = false;

async function check(source: UpdateSource, manual: boolean): Promise<void> {
  if (state.phase === 'checking' || state.phase === 'downloading' || state.phase === 'ready') return;
  // The emulator tests ask (via an adb intent extra) to treat the latest release as new.
  try {
    if (UpdaterNative?.takeUpdateTest()) testMode = true;
  } catch {
    // Older native build.
  }
  setState({ phase: 'checking' });
  const result = await checkForUpdate(source, testMode ? '0.0.0' : currentVersion, deviceAbis());
  lastCheckAt.set(Date.now());
  if (result.status === 'available') {
    if (!manual && !testMode && skippedVersion.get() === result.update.version) return setState({ phase: 'idle' });
    return setState({ phase: 'available', update: result.update });
  }
  if (result.status === 'up-to-date') return setState({ phase: manual ? 'up-to-date' : 'idle' });
  setState(manual ? { phase: 'error', message: MESSAGES[result.reason] } : { phase: 'idle' });
}

function download(): void {
  const s = state;
  if (s.phase !== 'available' && s.phase !== 'error') return;
  const update = s.update;
  if (!update || !update.apkUrl) return;
  try {
    startDownload(update, appName, testMode);
  } catch (error) {
    setState({ phase: 'error', message: toMessage(error), update });
    return;
  }
  setState({ phase: 'downloading', update, progress: 0, waiting: true });
  startPolling();
}

function start(source: UpdateSource, auto: boolean) {
  lastSource = source;
  if (!started) {
    started = true;
    // After a successful update, remove the installer file that got us here.
    if (lastSeenVersion.get() !== currentVersion) {
      clearDownloadedUpdates();
      lastSeenVersion.set(currentVersion);
    }
    // Pick up a download that was started earlier (the app may have been closed since).
    void sync();
  }
  if (!appWatch) {
    appWatch = AppState.addEventListener('change', (next) => {
      if (next !== 'active') {
        // The system keeps downloading; only the on-screen progress pauses.
        stopPolling();
        return;
      }
      void sync().then(() => {
        if (state.phase === 'downloading' || state.phase === 'ready') return;
        if (auto && lastSource && Date.now() - lastCheckAt.get() > RESUME_RECHECK_MS) void check(lastSource, false);
      });
    });
  }
  // Every launch checks once, so a new release shows up as soon as the app is opened.
  if (auto && !autoChecked) {
    autoChecked = true;
    void sync().then(() => {
      if (state.phase === 'idle') void check(source, false);
    });
  }
}

export interface UseUpdaterOptions {
  source: UpdateSource;
  /** Check on mount and when coming back after a while. Default true. */
  auto?: boolean;
}

export function useUpdater({ source, auto = true }: UseUpdaterOptions) {
  const current = useSyncExternalStore(subscribe, getState, getState);
  const { owner, repo } = source;

  useEffect(() => {
    start({ owner, repo }, auto);
  }, [auto, owner, repo]);

  const install = useCallback(async () => {
    const s = state;
    if (s.phase !== 'ready') return;
    try {
      await installUpdate();
      setState({ ...s, needsPermission: false });
    } catch (error) {
      if ((error as { code?: string }).code === 'needs-permission') return setState({ ...s, needsPermission: true });
      setState({ phase: 'error', message: toMessage(error), update: s.update.apkUrl ? s.update : undefined });
    }
  }, []);

  return {
    state: current,
    currentVersion,
    check: () => check({ owner, repo }, true),
    download,
    install,
    cancel: () => {
      stopPolling();
      try {
        UpdaterNative?.cancel();
      } catch {
        // Nothing to cancel.
      }
      const s = state;
      setState(s.phase === 'downloading' && s.update.apkUrl ? { phase: 'available', update: s.update } : { phase: 'idle' });
    },
    skip: () => {
      if (state.phase === 'available') skippedVersion.set(state.update.version);
      setState({ phase: 'idle' });
    },
    dismiss: () => setState({ phase: 'idle' }),
  };
}

export type Updater = ReturnType<typeof useUpdater>;
