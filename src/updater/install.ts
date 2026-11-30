import { Platform } from 'react-native';
import { UserFacingError } from '../utils/errors';
import type { UpdateInfo } from './github';
import { UpdaterNative } from './native';

function native() {
  if (Platform.OS !== 'android' || !UpdaterNative) throw new UserFacingError('unsupported', 'In-app updates are only available on Android.');
  return UpdaterNative;
}

/** Remove downloaded updates, e.g. once the app has been updated. */
export function clearDownloadedUpdates(): void {
  try {
    UpdaterNative?.clearAll();
  } catch {
    // Best effort.
  }
}

/**
 * Hands the download to Android's DownloadManager. It keeps going when the person leaves the app or
 * the phone sleeps, with progress in the notification shade.
 */
export function startDownload(update: UpdateInfo, appName: string, test = false): void {
  try {
    native().enqueue(update.apkUrl, update.apkName || `update-${update.version}.apk`, `Updating ${appName}`, update.version, update.sizeBytes, update.sha256, test);
  } catch (cause) {
    if (cause instanceof UserFacingError) throw cause;
    throw new UserFacingError('download-failed', 'Could not start the download. Check your connection and try again.', { cause });
  }
}

/** Opens Android's installer for the verified download. The person confirms the install there. */
export async function installUpdate(): Promise<void> {
  const n = native();
  if (!n.canInstall()) {
    n.openInstallSettings();
    throw new UserFacingError('needs-permission', 'Allow this app to install updates in the screen that opened, then come back and tap Install update.');
  }
  try {
    n.install();
  } catch (cause) {
    throw new UserFacingError('install-failed', 'Could not open the installer. Download the update again and try once more.', { cause });
  }
}

/** Installed app size in bytes (0 when unknown). */
export function installedSize(): number {
  try {
    return UpdaterNative?.installedSize() ?? 0;
  } catch {
    return 0;
  }
}
