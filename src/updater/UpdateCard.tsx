import ArrowDownToLine from 'lucide-react-native/icons/arrow-down-to-line';
import CheckCircle2 from 'lucide-react-native/icons/circle-check';
import CircleAlert from 'lucide-react-native/icons/circle-exclamation-point';
import PackageCheck from 'lucide-react-native/icons/package-check';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Sparkles from 'lucide-react-native/icons/sparkles';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { Text } from '../ui/Text';
import { formatBytes } from '../utils/format';
import { installedSize } from './install';
import { cleanNotes } from './logic';
import type { Updater } from './useUpdater';

/**
 * Shows nothing unless there is something to say about an update. `showUpToDate` also shows the
 * "latest version" result of a manual check (used in Settings).
 */
export function UpdateCard({ updater, showUpToDate = false }: { updater: Updater; showUpToDate?: boolean }) {
  const { colors, spacing } = useTheme();
  const { state } = updater;
  const notes = useMemo(() => ('update' in state && state.update ? cleanNotes(state.update.notes) : ''), [state]);
  if (state.phase === 'idle' || state.phase === 'checking') return null;

  const header = (Icon: typeof Sparkles, tone: string, title: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <Icon size={18} color={tone} />
      <Text variant="bodyStrong" style={{ flex: 1 }}>
        {title}
      </Text>
    </View>
  );

  if (state.phase === 'up-to-date') {
    if (!showUpToDate) return null;
    return <Card style={{ gap: spacing.sm }}>{header(CheckCircle2, colors.success, "You're on the latest version")}</Card>;
  }

  if (state.phase === 'error') {
    return (
      <Card style={{ gap: spacing.md }}>
        {header(CircleAlert, colors.danger, 'Update problem')}
        <Text color="textMuted">{state.message}</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {state.update ? <Button label="Retry" onPress={updater.download} style={{ flex: 1 }} /> : null}
          <Button label="Dismiss" variant="secondary" onPress={updater.dismiss} style={{ flex: 1 }} />
        </View>
      </Card>
    );
  }

  const { update } = state;
  if (state.phase === 'ready') {
    return (
      <Card variant="glow" style={{ gap: spacing.md }}>
        {header(PackageCheck, colors.accent, 'Ready to install')}
        <Text variant="caption" color="textMuted">
          Version {update.version} is downloaded{update.sizeBytes > 0 ? ` · ${formatBytes(update.sizeBytes)}` : ''}
        </Text>
        {state.needsPermission ? (
          <Text variant="caption" color="warning">
            Allow this app to install updates in the screen that opened, then come back and tap Install update.
          </Text>
        ) : null}
        <Button label="Install update" icon={ArrowDownToLine} onPress={() => void updater.install()} />
      </Card>
    );
  }

  return (
    <Card variant="glow" style={{ gap: spacing.md }}>
      {header(Sparkles, colors.accent, `Version ${update.version} is available`)}
      <Text variant="caption" color="textMuted">
        You have {updater.currentVersion}
        {update.sizeBytes > 0 ? ` · ${formatBytes(update.sizeBytes)} download` : ''}
      </Text>
      {state.phase === 'downloading' ? (
        <View style={{ gap: spacing.sm }}>
          <ProgressBar progress={state.progress} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="caption" color="textMuted">
              {state.waiting && state.progress === 0 ? 'Waiting for a connection…' : `Downloading… ${Math.round(state.progress * 100)}%`}
            </Text>
            <Button label="Cancel" variant="ghost" onPress={updater.cancel} />
          </View>
          <Text variant="caption" color="textFaint">
            You can leave the app — the download continues in the background.
          </Text>
        </View>
      ) : (
        <>
          {notes ? (
            <Text color="textMuted" numberOfLines={4}>
              {notes}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button label="Update" icon={ArrowDownToLine} onPress={updater.download} style={{ flex: 1 }} />
            <Button label="Skip" variant="secondary" onPress={updater.skip} style={{ flex: 1 }} />
          </View>
        </>
      )}
    </Card>
  );
}

/**
 * Settings → Updates, identical in every Basalt app: "Check for updates" with the installed version
 * and size, a Check button, and the status card underneath.
 */
export function UpdatesSection({ updater }: { updater: Updater }) {
  const { colors, spacing, radius } = useTheme();
  const size = useMemo(() => installedSize(), []);
  const checking = updater.state.phase === 'checking';
  return (
    <View style={{ gap: spacing.md }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <RefreshCw size={18} color={colors.accent} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">Check for updates</Text>
          <Text variant="caption" color="textMuted">
            Version {updater.currentVersion}
            {size > 0 ? ` · ${formatBytes(size)}` : ''}
          </Text>
        </View>
        <Button label="Check" icon={RefreshCw} variant="secondary" loading={checking} onPress={() => void updater.check()} />
      </Card>
      <UpdateCard updater={updater} showUpToDate />
    </View>
  );
}
