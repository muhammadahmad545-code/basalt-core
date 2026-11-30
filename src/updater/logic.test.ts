import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanNotes, restoreDownload, verifyMessage } from './logic';

test('release notes lose GitHub links and markdown, and empty notes disappear', () => {
  assert.equal(cleanNotes('**Full Changelog**: https://github.com/a/b/compare/v1.0.0...v1.1.0'), '');
  assert.equal(cleanNotes('## What\'s new\n- **Faster** search\n- See [the guide](https://x.dev)\n\n**Full Changelog**: https://github.com/a/b'), "What's new\n• Faster search\n• See the guide");
  assert.equal(cleanNotes('Fixes https://github.com/a/b/issues/3 crash'), 'Fixes  crash');
  assert.equal(cleanNotes(''), '');
});

test('a running download comes back as downloading with its progress', () => {
  const r = restoreDownload({ id: 1, version: '1.6.0', status: 'running', bytes: 50, total: 200, expectedSize: 200 }, '1.5.0');
  assert.deepEqual(r, { kind: 'downloading', version: '1.6.0', size: 200, progress: 0.25, waiting: false });
});

test('a download waiting for the network is shown as waiting, never as an error', () => {
  const r = restoreDownload({ id: 1, version: '1.6.0', status: 'paused', reason: 2, bytes: 0, total: -1, expectedSize: 300 }, '1.5.0');
  assert.equal(r.kind, 'downloading');
  assert.equal(r.kind === 'downloading' && r.waiting, true);
});

test('finished and failed jobs, and jobs that are no longer needed', () => {
  assert.equal(restoreDownload({ id: 1, version: '1.6.0', status: 'successful', expectedSize: 10 }, '1.5.0').kind, 'finished');
  const failed = restoreDownload({ id: 1, version: '1.6.0', status: 'failed', reason: 1006 }, '1.5.0');
  assert.equal(failed.kind === 'failed' && failed.message, 'Not enough free storage to download the update.');
  assert.equal(restoreDownload({ id: 1, version: '1.6.0', status: 'successful' }, '1.6.0').kind, 'stale', 'installed already');
  assert.equal(restoreDownload({ id: 1, version: '1.5.0', status: 'running', test: true }, '1.6.0').kind, 'downloading', 'the emulator test downloads an older release on purpose');
  assert.equal(restoreDownload(null, '1.0.0').kind, 'none');
});

test('verification messages', () => {
  assert.match(verifyMessage('checksum'), /integrity/);
  assert.match(verifyMessage('size'), /incomplete/);
});
