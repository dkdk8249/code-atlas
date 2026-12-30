// 커밋 변경분 읽기. git이 알려 준 줄 번호로 무엇이 추가, 수정, 삭제됐는지 가린다.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// UTF-8이 아니면 CP949로 읽는다. 한국어 레거시 소스에 두 인코딩이 섞여 있는 경우가 많다.
export function decode(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return b.toString('utf16le').slice(1);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
  catch { return new TextDecoder('euc-kr').decode(b); }
}
const git = (root, ...x) => execFileSync('git', ['-c', 'core.quotepath=false', ...x], { cwd: root, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const EMPTY = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'; // 첫 커밋과 견줄 빈 상태
const id = (root, x) => {
  try { return git(root, 'rev-parse', '--verify', '--quiet', '--end-of-options', x + '^{commit}').toString().trim(); }
  catch { throw new Error(`커밋을 찾지 못했습니다: ${x}`); }
};

// 범위 읽기: 없으면 마지막 커밋, `A..B`, `A...B`(갈라진 곳부터), 커밋 하나, `작업중`(커밋하지 않은 수정)
export function range(root, s) {
  try { git(root, 'rev-parse', '--git-dir'); } catch { throw new Error('git 저장소가 아니라서 변경분을 읽을 수 없습니다: ' + root); }
  if (s === '작업중' || s === 'working') return { base: id(root, 'HEAD'), head: '' };
  const m = /^(.*?)(\.{2,3})(.*)$/.exec(s || '');
  if (m) {
    const a = id(root, m[1] || 'HEAD'), b = id(root, m[3] || 'HEAD');
    return { base: m[2] === '...' ? git(root, 'merge-base', a, b).toString().trim() : a, head: b };
  }
  const head = id(root, s || 'HEAD');
  let base; try { base = id(root, head + '^'); } catch { base = EMPTY; }
  return { base, head };
}

const OPTS = ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--relative', '-U0', '-M', '--ignore-cr-at-eol', '--ignore-submodules', '--src-prefix=a/', '--dst-prefix=b/'];
function parse(text) {
  const files = [], rows = text.split('\n');
  const name = s => { s = s.replace(/\t$/, '').replace(/\r$/, ''); if (s[0] === '"') try { s = JSON.parse(s); } catch { /* 그대로 둔다 */ } return s === '/dev/null' ? '' : s.slice(2); };
  let f;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; let m;
    if (r.startsWith('diff --git ')) {
      const both = r.slice(11), half = name(both.slice(0, (both.length - 1) / 2));
      files.push(f = { path: half, old: half, status: '수정', hunks: [] });
    } else if (r.startsWith('new file')) f.status = '추가';
    else if (r.startsWith('deleted file')) f.status = '삭제';
    else if (r.startsWith('rename from ')) { f.old = name('a/' + r.slice(12)); f.renamed = true; }
    else if (r.startsWith('rename to ')) f.path = name('b/' + r.slice(10));
    else if (r.startsWith('Binary files')) f.binary = true;
    else if (r.startsWith('--- ')) f.old = name(r.slice(4)) || f.old;
    else if (r.startsWith('+++ ')) f.path = name(r.slice(4)) || f.path;
    else if ((m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(r))) {
      const h = { a: +m[1], an: +(m[2] ?? 1), b: +m[3], bn: +(m[4] ?? 1) };
      f.hunks.push(h);
      // 내용은 파일에서 따로 읽는다. "--- "로 시작하는 내용 줄을 머리글로 잘못 읽지 않게 건너뛴다
      for (let left = h.an + h.bn; left > 0; ) if (rows[++i]?.[0] !== '\\') left--;
    }
  }
  // 줄바꿈 문자만 바뀐 파일은 볼 것이 없다
  return files.filter(x => x.hunks.length || x.binary || x.renamed || x.status !== '수정');
}

const words = s => s.match(/[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) || [];
function alike(a, b) {
  const x = words(a), y = words(b), n = x.length + y.length;
  if (!n) return 0;
  const left = new Map(); for (const w of x) left.set(w, (left.get(w) || 0) + 1);
  let same = 0; for (const w of y) if (left.get(w) > 0) { same++; left.set(w, left.get(w) - 1); }
  return 2 * same / n;
}
// 바뀐 덩어리 안에서 옛 줄과 새 줄을 짝짓는다. 닮은 짝은 수정, 짝이 없으면 추가나 삭제다
function pair(was, now) {
  const n = was.length, m = now.length, out = [];
  if (n && m && n * m <= 40000) {
    const s = was.map(a => now.map(b => { const v = alike(a, b); return v >= .5 ? v : 0; }));
    const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], s[i][j] ? s[i][j] + best[i + 1][j + 1] : 0);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (s[i][j] && best[i][j] === s[i][j] + best[i + 1][j + 1]) out.push([i++, j++]);
      else if (best[i][j] === best[i + 1][j]) out.push([i++, -1]);
      else out.push([-1, j++]);
    }
    while (i < n) out.push([i++, -1]);
    while (j < m) out.push([-1, j++]);
    return out;
  }
  return [...was.map((_, i) => [i, -1]), ...now.map((_, j) => [-1, j])];
}

// own은 지도 폴더. 지도 자신의 변경은 살펴볼 코드가 아니다
export function read(root, base, head, own) {
  const rel = own ? path.relative(root, own).replace(/\\/g, '/') : '..';
  const paths = ['--', '.', ...(rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? [`:(exclude,literal)${rel}`] : [])];
  const split = b => decode(b).split(/\r?\n/);
  let files;
  try { files = parse(git(root, ...OPTS, base, ...(head ? [head] : []), ...paths).toString()); }
  catch (e) { throw new Error(`변경분을 읽지 못했습니다. 커밋 ${base.slice(0, 7)}${head ? '과 ' + head.slice(0, 7) : ''}이 이 저장소에 있는지 확인하세요.\n${String(e.stderr || e.message).trim()}`); }
  for (const f of files) {
    f.rows = new Map(); f.gone = new Map(); f.count = { 추가: 0, 수정: 0, 삭제: 0 };
    if (f.binary || !f.hunks.length) { f.lines = []; continue; }
    const was = f.status === '추가' ? [] : split(git(root, 'show', `${base}:./${f.old}`));
    f.lines = f.status === '삭제' ? [] : split(head ? git(root, 'show', `${head}:./${f.path}`) : fs.readFileSync(path.join(root, f.path)));
    for (const h of f.hunks) {
      const o = was.slice(h.a - 1, h.a - 1 + h.an), n = f.lines.slice(h.b - 1, h.b - 1 + h.bn);
      let at = h.bn ? h.b - 1 : h.b; // 삭제된 줄은 이 줄 뒤에 있었다
      for (const [i, j] of h.an ? pair(o, n) : n.map((_, j) => [-1, j])) {
        if (j < 0) { f.gone.has(at) || f.gone.set(at, []); f.gone.get(at).push(o[i]); f.count.삭제++; continue; }
        at = h.b + j;
        f.rows.set(at, i < 0 ? { k: '추가' } : { k: '수정', w: o[i] }); f.count[i < 0 ? '추가' : '수정']++;
      }
    }
  }
  // 살펴보는 커밋 뒤에 코드가 더 바뀌었으면 지금 줄 번호와 다르다. 지금 줄이 그 커밋의 몇째 줄이었는지 되짚는다
  const later = head ? new Map(parse(git(root, ...OPTS, head, ...paths).toString()).map(f => [f.old, f])) : new Map();
  const then = (f, line) => {
    let shift = 0;
    for (const h of later.get(f.path)?.hunks || []) {
      if (h.bn ? line < h.b : line <= h.b) break;
      if (h.bn && line < h.b + h.bn) return 0;
      shift += h.an - h.bn;
    }
    return line + shift;
  };
  const log = head ? git(root, 'log', '--format=%h%x09%s', '-n', '50', ...(base === EMPTY ? [head] : [`${base}..${head}`]), '--').toString().trim().split('\n').filter(Boolean).map(s => s.split('\t')) : [];
  return { files, then, log, byPath: new Map(files.map(f => [path.resolve(root, f.path), f])) };
}

export const reach = h => h.bn ? [h.b, h.b + h.bn - 1] : [h.b, h.b + 1];
// 고른 덩어리를 앞뒤 세 줄과 함께 보여 줄 줄 목록으로 만든다
export function blocks(f, hunks) {
  const out = [], last = f.lines.length - (f.lines.at(-1) === '' ? 1 : 0);
  if (f.status === '삭제') return f.gone.size ? [[...f.gone.values()].flat().map(t => ({ k: '삭제', t }))] : [];
  for (const h of hunks) {
    const [a, b] = reach(h), from = Math.max(1, a - 3), to = Math.min(last, b + 3), p = out.at(-1);
    if (p && from <= p[1] + 1) p[1] = Math.max(p[1], to); else out.push([from, to]);
  }
  return out.map(([from, to]) => lined(f, from, to, x => x, f.lines));
}
// from~to 줄. at은 지금 줄 번호를 변경분의 줄 번호로 바꾼다(0이면 뒤에 또 바뀐 줄)
export function lined(f, from, to, at, all) {
  const out = [], gone = n => (f.gone.get(n) || []).forEach(t => out.push({ k: '삭제', t }));
  if (at(from) === 1) gone(0);
  for (let i = from; i <= to; i++) {
    const n = at(i), r = n ? f.rows.get(n) : null;
    out.push({ ...(r || {}), t: all[i - 1], n: i });
    if (n && (i < to || i === all.length)) gone(n);
  }
  return out;
}
