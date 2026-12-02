#!/usr/bin/env node
/**
 * Extract required (non-elective) class schedules from MBA-Schedule.html
 * and inject compact JSON into countdown/index.html.
 *
 * Usage:
 *   node scripts/sync_countdown_data.mjs          # inject into countdown/index.html
 *   node scripts/sync_countdown_data.mjs --check  # verify parity without writing
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEDULE_PATH = path.join(ROOT, 'MBA-Schedule.html');
const COUNTDOWN_PATH = path.join(ROOT, 'countdown', 'index.html');

const START_MARKER = '/* __COUNTDOWN_DATA_START__ */';
const END_MARKER = '/* __COUNTDOWN_DATA_END__ */';

const CLASS_META = [
  { id: 'quanji',   short: '全集班',     full: '全日制集中班',               rhythm: '每月集中 4 天',     unit: '次集中' },
  { id: 'feiji',    short: '非集班',     full: '非全日制集中班',             rhythm: '每月集中 4 天',     unit: '次集中' },
  { id: 'zonghe',   short: '综合班',     full: '综合班',                     rhythm: '周末班',            unit: '个周末' },
  { id: 'jinrong',  short: '金融班',     full: '金融班',                     rhythm: '周末班',            unit: '个周末' },
  { id: 'zhineng',  short: '人工智能班', full: '人工智能与应用班',           rhythm: '周末班 · 含专业课', unit: '个周末' },
  { id: 'shuzihua', short: '数字化班',   full: '数字化转型与数字化创业班', rhythm: '周末班 · 含专业课', unit: '个周末' },
  { id: 'tuocan',   short: '脱产班',     full: '脱产班',                     rhythm: '工作日脱产',        unit: '个教学周' },
];

function fmtDate(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function addDays(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function expandWeekly(w) {
  const res = [];
  const [sy, sm, sd] = w.start.split('-').map(Number);
  const [ey, em, ed] = w.end.split('-').map(Number);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));
  const exc = new Set(w.except || []);
  while (cur <= end) {
    const iso = fmtDate(cur.getUTCFullYear(), cur.getUTCMonth(), cur.getUTCDate());
    if (cur.getUTCDay() === w.dow && !exc.has(iso)) {
      res.push(iso);
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return res;
}

function extractClasses() {
  const html = fs.readFileSync(SCHEDULE_PATH, 'utf8');
  const startIdx = html.indexOf('const CLASSES = {');
  if (startIdx < 0) throw new Error('Could not find `const CLASSES = {` in MBA-Schedule.html');
  const endMarkerIdx = html.indexOf('\n};\n', startIdx);
  if (endMarkerIdx < 0) throw new Error('Could not find end of CLASSES in MBA-Schedule.html');
  const block = html.slice(startIdx, endMarkerIdx + 3).replace(/^const CLASSES\s*=/, 'CLASSES =');
  const sandbox = { CLASSES: null };
  vm.runInNewContext(block, sandbox);
  if (!sandbox.CLASSES) throw new Error('Failed to evaluate CLASSES object');
  return sandbox.CLASSES;
}

function buildPayload() {
  const raw = extractClasses();
  const classes = CLASS_META.map((meta) => {
    const src = raw[meta.id];
    if (!src) throw new Error(`Missing class "${meta.id}" in MBA-Schedule.html`);

    const mapCourses = (semKey, shift364) => {
      const sem = src.semesters?.[semKey];
      if (!sem) throw new Error(`Missing semester "${semKey}" for "${meta.id}"`);
      return (sem.courses || [])
        .filter((c) => !['ele', 'sum'].includes(c.type))
        .map((c) => {
          const sessions = (c.sessions || []).map((s) => {
            let dates = s.dates ? [...s.dates] : (s.weekly ? expandWeekly(s.weekly) : []);
            if (shift364) {
              dates = dates.map((d) => (d.startsWith('2026-') ? addDays(d, 364) : d));
            }
            dates.sort();
            return { dates, ts: s.ts, te: s.te };
          }).filter((s) => s.dates.length > 0);

          const out = {
            id: c.id,
            name: c.name,
            type: c.type,
            credits: c.credits,
            sessions,
          };
          if (c.teacher && c.teacher !== '待定') out.teacher = c.teacher;
          if (c.room && c.room !== '--' && c.room !== '待定') out.room = c.room;
          if (c.note) out.note = c.note;
          if (c.selectable) out.selectable = true;
          return out;
        });
    };

    const out = {
      id: meta.id,
      short: meta.short,
      full: meta.full,
      rhythm: meta.rhythm,
      unit: meta.unit,
      fall: mapCourses('fall2026', false),
      spring: mapCourses('spring2025', true),
    };
    // 第三学期：目前只有非集班有（26 级 2027-2028 秋，日期已按 25 级课表 +364 天落库，这里不再平移）
    if (src.semesters.fall2027) out.third = mapCourses('fall2027', false);
    return out;
  });

  return JSON.stringify(classes);
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const payload = buildPayload();

  if (!fs.existsSync(COUNTDOWN_PATH)) {
    console.error(`countdown file not found: ${COUNTDOWN_PATH}`);
    process.exit(1);
  }
  const html = fs.readFileSync(COUNTDOWN_PATH, 'utf8');
  const sIdx = html.indexOf(START_MARKER);
  const eIdx = html.indexOf(END_MARKER);
  if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) {
    console.error('Missing __COUNTDOWN_DATA_START__ / __COUNTDOWN_DATA_END__ markers in countdown/index.html');
    process.exit(1);
  }

  const expectedBlock = `${START_MARKER}\nconst COUNTDOWN_CLASSES = ${payload};\n${END_MARKER}`;
  const currentBlock = html.slice(sIdx, eIdx + END_MARKER.length);

  if (checkOnly) {
    if (currentBlock === expectedBlock) {
      console.log('countdown data: ok');
      process.exit(0);
    }
    console.error('countdown data: mismatch (run `node scripts/sync_countdown_data.mjs`)');
    process.exit(1);
  }

  const nextHtml = html.slice(0, sIdx) + expectedBlock + html.slice(eIdx + END_MARKER.length);
  fs.writeFileSync(COUNTDOWN_PATH, nextHtml, 'utf8');
  console.log(`countdown data synced (${payload.length} bytes)`);
}

main();
