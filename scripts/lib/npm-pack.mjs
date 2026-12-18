/**
 * `npm pack`, run again once when its process dies by a signal.
 *
 * Twice in two months a postbuild step's `npm pack` aborted with nothing on stdout or stderr, in a step that passed on
 * the next run. The report says what macOS recorded of the crash, which it keeps for about a day, so the next one
 * names its cause.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const REPORTS = join(homedir(), 'Library/Logs/DiagnosticReports');
/** How long a crash report gets to appear: ReportCrash writes it after the process is gone. */
const REPORT_WAIT_MS = 10_000;

/** The crashed thread of a macOS crash report's text as `image symbol` lines, innermost first; none if unreadable. */
export function crashedFrames(report) {
  try {
    const { threads, faultingThread = 0, usedImages = [] } = JSON.parse(report.slice(report.indexOf('\n') + 1));
    return threads[faultingThread].frames.map(({ imageIndex, symbol, imageOffset }) =>
      `${usedImages[imageIndex]?.name ?? '?'} ${symbol ?? `+${imageOffset}`}`);
  } catch {
    return [];
  }
}

/** The text of `pid`'s crash report in `dir`, or null where there is none. */
export function crashReportOf(pid, dir = REPORTS) {
  let names = [];
  try {
    names = readdirSync(dir).filter((name) => name.startsWith('node-') && name.endsWith('.ips')).sort().reverse();
  } catch {
    // No such directory off macOS.
  }
  for (const name of names) {
    const text = readFileSync(join(dir, name), 'utf8');
    if (new RegExp(`"pid"\\s*:\\s*${pid}\\b`).test(text)) return text;
  }
  return null;
}

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function waitForReport(pid) {
  if (process.platform !== 'darwin') return null;
  for (let waited = 0; waited < REPORT_WAIT_MS; waited += 500) {
    const report = crashReportOf(pid);
    if (report) return report;
    pause(500);
  }
  return null;
}

/**
 * The stdout of `npm pack ...args` in `cwd`. A run a signal ends is reported and tried once more; a second, or an
 * ordinary failure, throws with what npm printed.
 * @param {string[]} args
 * @param {string} cwd
 * @param {{ npm?: string, report?: (pid: number) => string | null, log?: (line: string) => void }} [options]
 */
export function npmPack(args, cwd, { npm = 'npm', report = waitForReport, log = console.error } = {}) {
  for (let attempt = 1; ; attempt++) {
    const { status, signal, stdout, stderr, error, pid } = spawnSync(npm, ['pack', ...args], {
      cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    });
    if (error) throw error;
    if (status === 0) return stdout;
    const ended = signal ? `died of ${signal}` : `exited ${status}`;
    const said = `\`npm pack\` in ${cwd} ${ended} (node ${process.version}, pid ${pid})\n${stdout}${stderr}`.trimEnd();
    if (!signal) throw new Error(said);
    const crash = report(pid);
    const frames = crash ? crashedFrames(crash).slice(0, 20) : [];
    const detail = `${said}\n${frames.length ? frames.map((frame) => `    ${frame}`).join('\n') : '    no crash report found'}`;
    if (attempt === 2) throw new Error(`${detail}\nIt died the same way twice.`);
    log(`${detail}\nRunning it once more.`);
  }
}
