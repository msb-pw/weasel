// @vitest-environment node
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { crashedFrames, crashReportOf, npmPack } from './npm-pack.mjs';

let dir: string;
beforeEach(() => {
  dir = realpathSync(mkdtempSync(join(tmpdir(), 'npm-pack-')));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** A stand-in for npm that counts its runs in `runs` and then does `body`. */
function fakeNpm(body: string): string {
  const path = join(dir, 'npm');
  writeFileSync(path, `#!/bin/sh\necho run >> runs\n${body}\n`);
  chmodSync(path, 0o755);
  return path;
}
const runs = () => (existsSync(join(dir, 'runs')) ? readFileSync(join(dir, 'runs'), 'utf8').trim().split('\n').length : 0);

const REPORT = `{"app_name":"node"}\n${JSON.stringify({
  pid: 4242,
  faultingThread: 1,
  usedImages: [{ name: 'libsystem_c.dylib' }, { name: 'node' }],
  threads: [{ frames: [] }, { frames: [{ imageIndex: 0, symbol: 'abort', imageOffset: 1 }, { imageIndex: 1, imageOffset: 77 }] }],
})}`;

describe('npmPack', () => {
  it('runs a pack that died of a signal once more, naming the signal and where it crashed', () => {
    const npm = fakeNpm('[ "$(wc -l < runs)" -gt 1 ] || kill -ABRT $$\necho "$@"');
    const lines: string[] = [];
    expect(npmPack(['--json'], dir, { npm, report: () => REPORT, log: (line) => lines.push(line) })).toBe('pack --json\n');
    expect(runs()).toBe(2);
    expect(lines.join('\n')).toContain('died of SIGABRT');
    expect(lines.join('\n')).toContain('libsystem_c.dylib abort');
  });

  it('throws when it dies twice', () => {
    const npm = fakeNpm('kill -ABRT $$');
    expect(() => npmPack([], dir, { npm, report: () => null, log: () => {} })).toThrow(/SIGABRT[\s\S]*twice/);
    expect(runs()).toBe(2);
  });

  it('does not run an ordinary failure again, and says what npm printed', () => {
    const npm = fakeNpm('echo "no such tag" >&2\nexit 3');
    expect(() => npmPack([], dir, { npm, report: () => null })).toThrow(/exited 3[\s\S]*no such tag/);
    expect(runs()).toBe(1);
  });
});

describe('a crash report', () => {
  it('is found by the pid in it, and reads as its crashed thread', () => {
    writeFileSync(join(dir, 'node-2026-12-16-000000.ips'), REPORT);
    expect(crashReportOf(4242, dir)).toBe(REPORT);
    expect(crashReportOf(424, dir)).toBeNull();
    expect(crashReportOf(4242, join(dir, 'gone'))).toBeNull();
    expect(crashedFrames(REPORT)).toEqual(['libsystem_c.dylib abort', 'node +77']);
    expect(crashedFrames('not a report')).toEqual([]);
  });
});
