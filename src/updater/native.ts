import { requireOptionalNativeModule } from 'expo';
import type { NativeDownload } from './logic';

interface BasaltUpdaterNative {
  installedSize(): number;
  takeUpdateTest(): boolean;
  enqueue(url: string, fileName: string, title: string, version: string, size: number, sha256: string | null, test: boolean): number;
  status(): NativeDownload | null;
  verify(): Promise<string | null>;
  cancel(): void;
  clearAll(): void;
  canInstall(): boolean;
  openInstallSettings(): boolean;
  install(): void;
}

/** The shared Android updater (DownloadManager based). Null outside Android or in an old build. */
export const UpdaterNative = requireOptionalNativeModule<BasaltUpdaterNative>('BasaltUpdater');
