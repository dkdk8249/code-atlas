#!/usr/bin/env node
// code-atlas 도구. 사용법은 `node atlas.mjs help`.
// 코드 조각은 사람이 옮겨 적지 않고 여기서 소스 파일을 읽어 넣는다. 그래서 화면의 코드는 항상 실제 코드다.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as change from './change.mjs';
import { LANGS, FONT, MONO, say, canon, sayMarks, screen, courseScreen } from './i18n.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODULES = path.join(HERE, 'node_modules');
const require = createRequire(import.meta.url);

export const KINDS = {
  flow:     { ext: '.mmd',     tool: 'Mermaid 흐름도',      starts: /^\s*(flowchart|graph)\b/m },
  sequence: { ext: '.puml',    tool: 'PlantUML 시퀀스',     starts: /@startuml/ },
  activity: { ext: '.puml',    tool: 'PlantUML 액티비티',   starts: /@startuml/ },
  inherit:  { ext: '.nomnoml', tool: 'nomnoml',      starts: /\[/ },
  data:     { ext: '.dbml',    tool: 'DBML',      starts: /\bTable\b/i },
  state:    { ext: '.mmd',     tool: 'Mermaid 상태도',      starts: /^\s*stateDiagram/m },
  timing:   { ext: '.json',    tool: 'WaveDrom',     starts: /"signal"/ },
};
const STORY = new Function(fs.readFileSync(path.join(HERE, '../assets/story.js'), 'utf8') + ';return STORY')();
const LEVELS = ['높음', '보통', '낮음', '참고'];
const CHECKED = ['코드로만 확인', '실행해서 확인'];

const die = m => { console.error(m); process.exit(1); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const slash = p => p.replace(/\\/g, '/');

export const readText = file => change.decode(fs.readFileSync(file));
// 그림 원본. git이 Windows에서 줄바꿈을 CRLF로 바꾸면 nomnoml이 읽지 못하므로 LF로 맞춘다
const readSource = file => readText(file).replace(/\r\n/g, '\n');

function load(dir) {
  const file = path.join(dir, 'atlas.json');
  if (!fs.existsSync(file)) die(`atlas.json이 없습니다: ${file}\n먼저 init을 실행하세요.`);
  let atlas;
  try { atlas = JSON.parse(readText(file)); } catch (e) { die(`atlas.json 문법 오류: ${e.message}`); }
  // 기능별 상세는 파일을 나눠 둔다. 기능 하나를 고칠 때 다른 기능을 건드리지 않기 위해서다.
  const files = [file], byId = {};
  for (const g of atlas.features || []) for (const id of g.items || []) {
    const ff = path.join(dir, 'features', id + '.json');
    if (!fs.existsSync(ff)) die(`기능 파일이 없습니다: features/${id}.json`);
    let x; try { x = JSON.parse(readText(ff)); } catch (e) { die(`features/${id}.json 문법 오류: ${e.message}`); }
    if (x.id !== id) die(`features/${id}.json: id가 파일 이름과 다릅니다 (${x.id})`);
    files.push(ff); byId[id] = x;
    for (const d of x.diagrams || []) (atlas.diagrams ??= []).push({ ...d, feature: id });
    for (const v of x.review || []) (atlas.review ??= []).push({ ...v, feature: id });
  }
  atlas.featureById = byId;
  atlas.lang ??= 'ko'; // 언어를 고를 수 있기 전에 만든 지도는 한국어다
  if (!LANGS.includes(atlas.lang)) die(`atlas.json lang: ${LANGS.join(', ')} 중 하나여야 합니다 (${atlas.lang})`);
  for (const v of atlas.review || []) { v.level = canon(v.level); v.checked = canon(v.checked); }
  // 변경분 리뷰만을 위한 작은 지도는 변경과 상관없는 칸을 비워도 된다
  if (atlas.scope === 'change') {
    const why = say(atlas.lang, '이번 변경과 이어지지 않아 만들지 않았습니다.');
    for (const m of [atlas, ...Object.values(byId)]) {
      const has = k => (atlas.diagrams || []).some(d => d.kind === k && (m === atlas || d.feature === m.id || (m.uses || []).includes(d.id)));
      m.skipped ??= {};
      for (const k of Object.keys(KINDS)) if (!has(k)) m.skipped[k] ??= why;
      if (!m.course) m.skipped.course ??= why;
    }
    if (!Object.keys(byId).length) atlas.skipped.features ??= why;
  }
  const cf = path.join(dir, 'change.json');
  let plan = null;
  if (fs.existsSync(cf)) try { plan = JSON.parse(readText(cf)); } catch (e) { die(`change.json 문법 오류: ${e.message}`); }
  for (const x of [...(plan?.items || []).map(i => [i, 'kind']), ...Object.values(plan?.draws || {}).flat().map(m => [m, 'as'])]) x[0][x[1]] = canon(x[0][x[1]]);
  return { dir, file, files, atlas, plan, root: path.resolve(dir, atlas.root || '../..') };
}

const parseRef = s => {
  const m = /^(.*?)(?::(\d+)(?:-(\d+))?)?$/.exec(s);
  return { file: m[1], from: m[2] ? +m[2] : 0, to: m[3] ? +m[3] : m[2] ? +m[2] : 0 };
};
function locate(ctx, file) {
  for (const [prefix, target] of Object.entries(ctx.atlas.roots || {}))
    if (file.startsWith(prefix)) return path.resolve(ctx.root, target, file.slice(prefix.length));
  return path.resolve(ctx.root, file);
}
const cache = new Map();
function lines(full) {
  if (!cache.has(full)) cache.set(full, readText(full).split(/\r?\n/));
  return cache.get(full);
}
// 공통 들여쓰기를 걷어 낸다. 글자는 바꾸지 않는다.
const padOf = rows => Math.min(...rows.filter(r => r.trim()).map(r => /^[ \t]*/.exec(r)[0].length));
function dedent(rows) {
  const pad = padOf(rows);
  return rows.map(r => r.slice(Number.isFinite(pad) ? pad : 0).trimEnd()).join('\n');
}
function readRef(ctx, at) {
  const r = parseRef(at), full = locate(ctx, r.file);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return { error: `파일 없음: ${at}` };
  if (!r.from) return { code: null };
  const all = lines(full);
  if (r.to < r.from || r.to > all.length) return { error: `줄 번호가 파일 범위를 벗어남(${all.length}줄): ${at}` };
  const code = dedent(all.slice(r.from - 1, r.to));
  return code.trim() ? { code } : { error: `빈 줄만 가리킴: ${at}` };
}

const asRef = r => (typeof r === 'string' ? { at: r } : r);
// atlas.json 안의 모든 근거 위치를 모은다
function* allRefs(a) {
  for (const m of [a, ...Object.values(a.featureById || {})]) {
    for (const l of m.lanes || []) for (const n of l.nodes || []) for (const r of n.files || []) yield asRef(r).at;
    for (const f of m.flows || []) for (const s of f.steps || []) if (s.ref) yield s.ref;
    for (const c of m.course?.code || []) yield c.ref;
  }
  for (const d of a.diagrams || []) for (const r of d.refs || []) yield asRef(r).at;
  for (const v of a.review || []) for (const r of v.refs || []) yield asRef(r).at;
  for (const x of a.fix || []) for (const r of x.files || []) yield asRef(r).at;
}

function drift(ctx) {
  const lockFile = path.join(ctx.dir, 'atlas.lock.json');
  const lock = fs.existsSync(lockFile) ? JSON.parse(readText(lockFile)) : { refs: {} };
  const moved = [], changed = [];
  for (const at of new Set(allRefs(ctx.atlas))) {
    const old = lock.refs[at];
    if (old == null) continue;
    const now = readRef(ctx, at);
    if (now.code === old) continue;
    const r = parseRef(at), full = locate(ctx, r.file), size = r.to - r.from + 1, hits = [];
    if (fs.existsSync(full)) {
      const all = lines(full);
      for (let i = 0; i + size <= all.length; i++) if (dedent(all.slice(i, i + size)) === old) hits.push(i + 1);
    }
    if (hits.length === 1) moved.push({ at, to: `${r.file}:${hits[0]}${size > 1 ? '-' + (hits[0] + size - 1) : ''}` });
    else changed.push(at);
  }
  return { moved, changed };
}

function validate(ctx) {
  const a = ctx.atlas, err = [], warn = [];
  const need = (o, keys, where) => keys.forEach(k => { if (o[k] == null || o[k] === '') err.push(`${where}: ${k} 값이 없습니다`); });
  const uniq = (list, where) => { const s = new Set(); for (const x of list) { if (s.has(x)) err.push(`${where}: id가 겹칩니다 (${x})`); s.add(x); } return s; };
  need(a, ['title', 'intro', 'lanes', 'flows', 'diagrams', 'review'], 'atlas.json');
  if (err.length) return { err, warn };
  const flows = uniq(a.flows.map(f => f.id), 'flows');
  const diagrams = uniq(a.diagrams.map(d => d.id), 'diagrams');
  uniq(a.review.map(v => v.id), 'review');
  const link = (list, set, where) => (list || []).forEach(x => { if (!set.has(x)) err.push(`${where}: 없는 id를 가리킵니다 (${x})`); });

  const checkMap = (m, tag) => {
    const nodes = uniq(m.lanes.flatMap(l => l.nodes.map(n => n.id)), tag + 'lanes');
    for (const l of m.lanes) {
      if (l.nodes.length > 4) warn.push(`${tag}lanes "${l.name}": 부품이 ${l.nodes.length}개라 두 줄로 보입니다. 4개 이하가 읽기 쉽습니다`);
      for (const n of l.nodes) need(n, ['id', 'name', 'code', 'desc'], `${tag}부품 ${n.id}`);
    }
    for (const f of m.flows) {
    need(f, ['id', 'name', 'sub', 'steps'], `${tag}흐름 ${f.id}`);
    if (!f.steps?.length) err.push(`${tag}흐름 ${f.id}: 단계가 없습니다`);
    (f.steps || []).forEach((s, i) => {
      const w = `${tag}흐름 ${f.id} ${i + 1}단계`;
      need(s, ['from', 'to', 'title', 'desc', 'ref'], w);
      link([s.from, s.to], nodes, w);
      if (s.ref && !parseRef(s.ref).from) err.push(`${w}: ref에 줄 번호가 필요합니다`);
      else if (s.ref) { const r = parseRef(s.ref); if (r.to - r.from > 24) warn.push(`${w}: 코드가 ${r.to - r.from + 1}줄입니다. 핵심만 남기세요`); }
    });
    }
  };
  checkMap(a, '');
  const feats = new Set(Object.keys(a.featureById));
  if (!feats.size && !a.skipped?.features) err.push('features가 없습니다. 기능별 상세를 만들거나 skipped.features에 이유를 적으세요');
  for (const x of Object.values(a.featureById)) {
    const w = `기능 ${x.id}: `;
    need(x, ['name', 'where', 'summary', 'lanes', 'flows'], w.slice(0, -2));
    if (!x.lanes || !x.flows) continue;
    checkMap(x, w); uniq(x.flows.map(f => f.id), w + 'flows');
    link(x.uses, diagrams, w + 'uses');
    for (const k of Object.keys(KINDS)) {
      const has = a.diagrams.some(d => d.kind === k && (d.feature === x.id || (x.uses || []).includes(d.id))), why = x.skipped?.[k];
      if (!has && !why) err.push(`${w}${KINDS[k].tool}(${k})이 없습니다. 이 기능의 코드로 그리세요. 그릴 대상이 코드에 정말 없을 때만 skipped.${k}에 이유를 적습니다`);
      if (has && why) err.push(`${w}${k}는 그림이 있는데 skipped에도 있습니다`);
    }
  }
  checkLessons(a, err);
  if (feats.size && a.scope !== 'change' && !(a.inventory || []).length) err.push('inventory: 사용자가 쓸 수 있는 명령 목록과 각각을 설명한 기능을 적으세요');
  for (const i of a.inventory || []) {
    if (i.feature ? !feats.has(i.feature) : !i.why) err.push(`inventory "${i.name}": 있는 기능 id를 적거나, 설명하지 않은 이유(why)를 적으세요`);
  }
  if (a.scope !== 'change') for (const f of feats) if (!(a.inventory || []).some(i => i.feature === f)) warn.push(`기능 ${f}에 이어진 명령이 inventory에 없습니다`);
  for (const d of a.diagrams) {
    const w = `그림 ${d.id}`, k = KINDS[d.kind];
    need(d, ['id', 'kind', 'question', 'explain', 'src'], w);
    if (!k) { err.push(`${w}: kind는 ${Object.keys(KINDS).join(', ')} 중 하나여야 합니다`); continue; }
    if (!(d.refs || []).length) err.push(`${w}: 근거 코드(refs)가 하나도 없습니다`);
    link(d.flows, flows, w);
    const src = path.join(ctx.dir, d.src || '');
    if (!d.src || !fs.existsSync(src)) err.push(`${w}: 원본 파일이 없습니다 (${d.src})`);
    else {
      if (path.extname(src) !== k.ext) err.push(`${w}: ${d.kind}의 확장자는 ${k.ext}입니다`);
      if (!k.starts.test(readText(src))) err.push(`${w}: 내용이 ${k.tool} 형식이 아닙니다`);
      else if (d.kind === 'sequence') for (const e of STORY.check(d, readSource(src), a.pics || {})) err.push(`${w}: ${e}`);
    }
  }
  // 흐름마다 시퀀스가 하나씩 있어야 한다. 전체는 flows로, 기능은 flow로 잇는다
  const seq = a.diagrams.filter(d => d.kind === 'sequence');
  if (!a.skipped?.sequence && a.scope !== 'change') for (const f of a.flows) if (!seq.some(d => !d.feature && (d.flows || []).includes(f.id))) err.push(`흐름 ${f.id}: 이 흐름의 시퀀스가 없습니다`);
  for (const x of Object.values(a.featureById)) if (!x.skipped?.sequence && a.scope !== 'change') for (const f of x.flows || []) if (!seq.some(d => d.feature === x.id && d.flow === f.id) && !seq.some(d => (x.uses || []).includes(d.id) && [].concat(d.flow || []).includes(x.id + '/' + f.id))) err.push(`기능 ${x.id}: 흐름 ${f.id}의 시퀀스가 없습니다. 시퀀스의 flow에 이 id를 적으세요`);
  for (const k of Object.keys(KINDS)) {
    const has = a.diagrams.some(d => d.kind === k), why = a.skipped?.[k];
    if (!has && !why) err.push(`${KINDS[k].tool}(${k})이 없습니다. 그리거나 skipped.${k}에 그리지 않은 이유를 적으세요`);
    if (has && why) err.push(`${k}는 그림이 있는데 skipped에도 있습니다`);
  }
  for (const v of a.review) {
    const w = `리뷰 ${v.id}`;
    need(v, ['id', 'title', 'level', 'checked', 'what', 'why', 'verify', 'refs'], w);
    if (!LEVELS.includes(v.level)) err.push(`${w}: level은 ${LEVELS.join(', ')} 중 하나여야 합니다`);
    if (!CHECKED.includes(v.checked)) err.push(`${w}: checked는 "${CHECKED.join('" 또는 "')}"여야 합니다`);
    if (!(v.refs || []).some(r => parseRef(asRef(r).at).from)) err.push(`${w}: 줄 번호가 있는 근거가 필요합니다`);
    link(v.flows, flows, w); link(v.diagrams, diagrams, w);
  }
  if (!a.reviewScope) err.push('reviewScope: 무엇을 읽었고 무엇을 읽지 않았는지 적으세요');
  if (a.course && !fs.existsSync(path.join(ctx.dir, a.course))) err.push(`course 파일이 없습니다 (${a.course})`);
  if (!a.course && !a.skipped?.course) err.push('course가 없습니다. 코스를 만들거나 skipped.course에 이유를 적으세요');
  for (const at of new Set(allRefs(a))) { const r = readRef(ctx, at); if (r.error) err.push(r.error); }
  if (a.scope === 'change' && !ctx.plan) err.push('scope가 change인데 change.json이 없습니다. `change` 명령으로 만드세요');
  if (ctx.plan) checkChange(ctx, err, warn);
  return { err, warn };
}

// ── 커밋 변경분. 무엇이 추가, 수정, 삭제됐는지는 사람이 적지 않고 git에서 읽는다
const MARKS = ['추가', '수정', '삭제'];
const diffOf = ctx => ctx.diff ??= (() => { try { return change.read(ctx.root, ctx.plan.base, ctx.plan.head, ctx.dir); } catch (e) { die(e.message); } })();
// 근거 위치가 변경분에 닿으면 추가나 수정, 아니면 null
function touch(ctx, at) {
  const r = parseRef(at), diff = diffOf(ctx), f = diff.byPath.get(locate(ctx, r.file));
  if (!f) return null;
  if (!r.from) return { kind: f.status === '추가' ? '추가' : '수정' };
  const all = lines(locate(ctx, r.file)), rows = change.lined(f, r.from, r.to, n => diff.then(f, n), all);
  if (!rows.some(x => x.k)) return null;
  const pad = padOf(all.slice(r.from - 1, r.to)), cut = t => t.slice(Math.min(pad, /^[ \t]*/.exec(t)[0].length)).trimEnd();
  return { kind: rows.every(x => x.k === '추가' || !x.t.trim()) ? '추가' : '수정', rows: rows.map(({ k, t, w }) => ({ ...(k && { k }), t: cut(t), ...(w != null && { w: cut(w) }) })) };
}
const inRange = (h, r) => { const [a, b] = change.reach(h); return !r.from || (a <= r.to && b >= r.from); };
const hunkName = (f, h) => f.status === '삭제' ? f.path : `${f.path}:${change.reach(h).join('-')}`;
// 설명에 들어가지 않은 덩어리. 하나라도 빠지면 읽는 사람은 그 변경이 있는 줄 모른다
function uncovered(ctx) {
  const p = ctx.plan, skip = new Set((p.skip || []).map(x => x.file)), refs = (p.items || []).flatMap(i => i.code || []).map(parseRef), left = [];
  for (const f of diffOf(ctx).files) {
    if (skip.has(f.path)) continue;
    const mine = refs.filter(r => r.file === f.path);
    if (!f.hunks.length) { if (!mine.length) left.push(f.path); continue; }
    for (const h of f.hunks) if (!mine.some(r => inRange(h, r))) left.push(hunkName(f, h));
  }
  return left;
}
function checkChange(ctx, err, warn) {
  const p = ctx.plan, a = ctx.atlas, diff = diffOf(ctx), byPath = new Map(diff.files.map(f => [f.path, f]));
  if (!p.title || !p.summary) err.push('change.json: title과 summary를 적으세요');
  if (!diff.files.length) return err.push('change.json: 이 범위에는 바뀐 파일이 없습니다');
  const sets = { flows: a.flows, diagrams: a.diagrams, review: a.review }, seen = new Set();
  for (const i of p.items || []) {
    const w = `변경 ${i.id}`;
    if (!i.id || seen.has(i.id)) err.push(`${w}: id가 없거나 겹칩니다`); seen.add(i.id);
    if (!MARKS.includes(i.kind)) err.push(`${w}: kind는 ${MARKS.join(', ')} 중 하나여야 합니다`);
    for (const k of ['title', 'why', 'check', ...(i.kind === '추가' ? [] : ['before']), ...(i.kind === '삭제' ? [] : ['after'])]) if (!i[k]) err.push(`${w}: ${k} 값이 없습니다`);
    if (!i.code?.length) err.push(`${w}: code에 바뀐 파일이나 줄을 적으세요`);
    for (const c of i.code || []) { const r = parseRef(c), f = byPath.get(r.file); if (!f) err.push(`${w}: 이 범위에서 바뀌지 않은 파일입니다 (${c})`); else if (r.from && !f.hunks.some(h => inRange(h, r))) err.push(`${w}: 이 줄에는 변경이 없습니다 (${c})`); }
    for (const [k, list] of Object.entries(sets)) for (const x of i[k] || []) if (!list.some(o => o.id === x)) err.push(`${w}: 없는 id를 가리킵니다 (${k}: ${x})`);
    for (const x of i.features || []) if (!a.featureById[x]) err.push(`${w}: 없는 id를 가리킵니다 (features: ${x})`);
  }
  for (const s of p.skip || []) if (!byPath.has(s.file) || !s.why) err.push(`change.json skip: 바뀐 파일과 이유(why)를 적으세요 (${s.file})`);
  for (const x of uncovered(ctx)) err.push(`설명하지 않은 변경: ${x}. items의 code에 넣거나 skip에 이유를 적으세요`);
  for (const [id, list] of Object.entries(p.draws || {})) {
    if (!a.diagrams.some(d => d.id === id)) err.push(`change.json draws: 없는 그림입니다 (${id})`);
    for (const m of list) if (!m.text || !['추가', '수정'].includes(m.as)) err.push(`change.json draws ${id}: text와 as(추가 또는 수정)를 적으세요`);
  }
  for (const d of a.diagrams) if (!p.draws?.[d.id] && (d.refs || []).some(r => touch(ctx, asRef(r).at))) warn.push(`그림 ${d.id}: 근거 코드가 바뀌었는데 draws에 표시가 없습니다. 그림을 고칠 곳이 있는지 보세요`);
}
// 화면에 넣을 변경분
function changeData(ctx) {
  const p = ctx.plan, diff = diffOf(ctx), touched = {}, short = h => h ? h.slice(0, 7) : '';
  for (const at of new Set(allRefs(ctx.atlas))) { const t = touch(ctx, at); if (t) touched[at] = t; }
  const items = (p.items || []).map(i => {
    const wanted = new Map();
    for (const c of i.code) { const r = parseRef(c), f = diff.files.find(f => f.path === r.file); (wanted.get(f) || wanted.set(f, new Set()).get(f)); f.hunks.filter(h => inRange(h, r)).forEach(h => wanted.get(f).add(h)); }
    return { ...i, code: [...wanted].map(([f, hs]) => ({ file: f.path, status: f.status, binary: f.binary, old: f.renamed ? f.old : undefined, blocks: change.blocks(f, f.hunks.filter(h => hs.has(h))) })) };
  });
  const files = diff.files.map(f => ({ file: f.path, status: f.status, old: f.renamed ? f.old : undefined, count: f.count, items: items.filter(i => i.code.some(c => c.file === f.path)).map(i => i.id), skip: (p.skip || []).find(s => s.file === f.path)?.why }));
  return { title: p.title, summary: p.summary, base: short(p.base), head: short(p.head), log: diff.log, items, files, touched, draws: p.draws || {} };
}
// 변경분을 고르고, 무엇이 바뀌었고 지도의 어디에 닿는지 알려 준다
function changeCmd(ctx, args) {
  const file = path.join(ctx.dir, 'change.json'), want = args.find(x => !x.startsWith('--'));
  if (!ctx.plan || want || args.includes('--replace')) {
    let r; try { r = change.range(ctx.root, want); } catch (e) { die(e.message); }
    const same = ctx.plan && ctx.plan.base === r.base && ctx.plan.head === r.head;
    if (ctx.plan && !same && !args.includes('--replace')) die(`다른 변경분의 change.json이 있습니다 (${ctx.plan.title || ctx.plan.base.slice(0, 7)}). 바꾸려면 --replace를 붙이세요.`);
    if (!same) {
      ctx.plan = { ...r, title: '', summary: '', items: [], skip: [], draws: {} };
      if (!diffOf(ctx).files.length) die('이 범위에는 바뀐 파일이 없습니다.');
      fs.writeFileSync(file, JSON.stringify(ctx.plan, null, 2) + '\n');
      console.log('만들었습니다: ' + slash(file));
    }
  }
  const diff = diffOf(ctx), a = ctx.atlas;
  console.log(`범위 ${ctx.plan.base.slice(0, 7)} → ${ctx.plan.head.slice(0, 7) || '커밋하지 않은 수정'}`);
  diff.log.forEach(([h, s]) => console.log(`  ${h} ${s}`));
  console.log('바뀐 파일');
  for (const f of diff.files) console.log(`  [${f.status}] ${f.renamed ? f.old + ' → ' : ''}${f.path}  추가 ${f.count.추가} 수정 ${f.count.수정} 삭제 ${f.count.삭제}${f.binary ? ' (글이 아닌 파일)' : ''}\n${f.status === '수정' ? f.hunks.map(h => '      ' + hunkName(f, h)).join('\n') + '\n' : ''}`.trimEnd());
  const { moved, changed } = drift(ctx);
  if (moved.length) console.log(`근거 ${moved.length}곳의 줄이 밀렸습니다. relocate를 먼저 실행하세요. 아래 목록은 그 전까지 정확하지 않습니다.`);
  if (changed.length) console.log('다시 읽을 근거\n' + changed.map(c => '  ' + c).join('\n'));
  const hit = [], add = (name, refs) => { const t = refs.filter(Boolean).map(at => fs.existsSync(locate(ctx, parseRef(at).file)) && !readRef(ctx, at).error && touch(ctx, at)).filter(Boolean); if (t.length) hit.push(`  ${name}`); };
  for (const [tag, m] of [['', a], ...Object.values(a.featureById).map(x => [`기능 ${x.id} `, x])]) for (const f of m.flows || []) (f.steps || []).forEach((s, i) => add(`${tag}흐름 ${f.id} ${i + 1}단계: ${s.title}`, [s.ref]));
  for (const d of a.diagrams || []) add(`그림 ${d.id}: ${d.question}`, (d.refs || []).map(r => asRef(r).at));
  for (const v of a.review || []) add(`리뷰 ${v.id}: ${v.title}`, (v.refs || []).map(r => asRef(r).at));
  console.log(hit.length ? '변경이 닿는 곳\n' + hit.join('\n') : '지도에서 이 변경이 닿는 곳이 없습니다. 바뀐 코드를 지나는 흐름을 더하세요.');
  const left = uncovered(ctx);
  console.log(left.length ? '아직 설명하지 않은 변경\n' + left.map(x => '  ' + x).join('\n') : '모든 변경을 설명했습니다.');
}

// 기능별 학습 코스. 글은 features/<id>.json의 course에 있고, 모양은 codebase-to-course의 CSS와 JS를 쓴다.
function checkLessons(a, err) {
  for (const x of Object.values(a.featureById)) {
    const w = `기능 ${x.id} course`, c = x.course;
    if (!c) { if (!x.skipped?.course) err.push(`${w}가 없습니다. 이 기능의 짧은 코스를 쓰거나 skipped.course에 이유를 적으세요`); continue; }
    if (!a.course) err.push(`${w}: 화면 모양을 course/에서 가져오므로 전체 코스(atlas.json의 course)가 먼저 있어야 합니다`);
    if (!c.title || !c.intro) err.push(`${w}: title과 intro가 필요합니다`);
    if (!(c.talk?.length >= 3)) err.push(`${w}: talk에 대화가 세 마디 이상 필요합니다`);
    if (!(c.code?.length >= 2)) err.push(`${w}: code에 코드와 우리말이 두 줄 이상 필요합니다`);
    for (const r of c.code || []) { const p = parseRef(r.ref || ''); if (!r.say || !p.from) err.push(`${w}: code마다 줄 번호가 있는 ref와 say가 필요합니다`); else if (p.to - p.from > 5) err.push(`${w}: ${r.ref}는 너무 깁니다. 여섯 줄 이하로 나누세요`); }
    if (!c.quiz?.length) err.push(`${w}: quiz가 하나 이상 필요합니다`);
    for (const q of c.quiz || []) if (!q.q || !q.why || !(q.options?.length >= 2) || !(q.answer >= 0 && q.answer < q.options.length)) err.push(`${w}: quiz에는 q, options, answer(0부터), why가 필요합니다`);
  }
}
function lessonHtml(c, code, lang) {
  const t = s => say(lang, s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // `코드`와 [[용어|뜻]]만 꾸민다
  const rich = s => esc(s).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '<span class="term" data-definition="$2">$1</span>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const who = [...new Set(c.talk.map(t => t[0]))], color = n => `var(--color-actor-${who.indexOf(n) % 5 + 1})`;
  const talk = c.talk.map(([n, s], i) => `<div class="chat-message" data-msg="${i}" data-sender="${esc(n)}" style="display:none"><div class="chat-avatar" style="background:${color(n)}">${esc([...n][0])}</div><div class="chat-bubble"><span class="chat-sender" style="color:${color(n)}">${esc(n)}</span><p>${rich(s)}</p></div></div>`).join('');
  const rows = c.code.map(r => `<div class="translation-code"><pre><code><span class="code-line">${esc(code[r.ref])}</span></code></pre></div><div class="translation-english"><div class="translation-lines"><p class="tl">${rich(r.say)}<small>${esc(r.ref)}</small></p></div></div>`).join('');
  const quiz = c.quiz.map(q => `<div class="quiz-question-block" data-correct="${q.answer}" data-explanation-right="${esc(q.why)}" data-explanation-wrong="${esc(q.why)}"><h3 class="quiz-question">${rich(q.q)}</h3><div class="quiz-options">${q.options.map((o, i) => `<button class="quiz-option" data-value="${i}" onclick="selectOption(this)"><div class="quiz-option-radio"></div><span>${rich(o)}</span></button>`).join('')}</div><div class="quiz-feedback"></div></div>`).join('');
  return `<section class="module" id="lesson"><div class="module-content"><header class="module-header"><h1 class="module-title">${esc(c.title)}</h1><p class="module-subtitle">${rich(c.intro)}</p></header><div class="module-body">
<section class="screen"><h2 class="screen-heading">${t('안에서 오가는 대화')}</h2><div class="chat-window" id="talk"><div class="chat-messages">${talk}</div><div class="chat-typing" style="display:none"><div class="chat-avatar" id="talk-typing-avatar">?</div><div class="chat-typing-dots"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div></div><div class="chat-controls"><button class="btn chat-next-btn">${t('다음 말')}</button> <button class="btn chat-all-btn">${t('모두 재생')}</button> <button class="btn chat-reset-btn">${t('다시')}</button> <span class="chat-progress"></span></div></div></section>
<section class="screen"><h2 class="screen-heading">${t('코드를 우리말로')}</h2><div class="translation-block">${rows}</div></section>
<section class="screen"><h2 class="screen-heading">${t('확인해 보기')}</h2><div class="quiz-container" id="quiz">${quiz}<button class="quiz-check-btn" onclick="checkQuiz('quiz')">${t('맞는지 보기')}</button> <button class="quiz-reset-btn" onclick="resetQuiz('quiz')">${t('다시')}</button></div></section>
</div></div></section>`;
}
// 전체 코스에서 모양과 동작만 남긴 틀. 기능 화면 안에 끼우므로 스크롤과 화면 높이 맞춤을 끈다.
const LESSON_CSS = '<style>:root{--font-display:__FONT__;--font-mono:Consolas,__MONO__}html{scroll-snap-type:none}body{margin:0;background:transparent}.module{min-height:0;padding:8px 0 24px}.module-content{max-width:none;padding:0 4px}.module-header{margin-bottom:24px}.module-title{font-size:26px;line-height:1.35}.module-subtitle{font-size:16px;max-width:72ch}.screen{margin-bottom:32px}.screen-heading{font-size:19px;margin-bottom:12px}.chat-messages{min-height:0;max-height:none}.translation-block{margin:0}.translation-code,.translation-english{padding:10px 18px}.translation-code pre{margin:0}.code-line{white-space:pre-wrap}.tl small{display:block;opacity:.65;font-size:12px;overflow-wrap:anywhere}</style>';
const lessonShell = (course, lang) => course.replace(/<nav\b[\s\S]*?<\/nav>/i, '').replace(/<main\b[\s\S]*<\/main>/i, '<main id="main">__LESSON__</main>').replace('</head>', () => LESSON_CSS.replace('__FONT__', FONT[lang]).replace('__MONO__', MONO[lang]) + '</head>');

function browserPath() {
  const pf = process.env.PROGRAMFILES || 'C:/Program Files', pf86 = process.env['PROGRAMFILES(X86)'] || 'C:/Program Files (x86)', local = process.env.LOCALAPPDATA || '';
  return [process.env.CODE_ATLAS_BROWSER,
    pf + '/Google/Chrome/Application/chrome.exe', pf86 + '/Google/Chrome/Application/chrome.exe', local + '/Google/Chrome/Application/chrome.exe',
    pf86 + '/Microsoft/Edge/Application/msedge.exe', pf + '/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium',
  ].find(p => p && fs.existsSync(p));
}
async function openBrowser() {
  const exe = browserPath();
  if (!exe) die('Chrome이나 Edge를 찾지 못했습니다. CODE_ATLAS_BROWSER 환경 변수에 실행 파일 경로를 넣으세요.');
  return require('playwright-core').chromium.launch({ executablePath: exe });
}

// Mermaid와 PlantUML은 글자 폭을 재야 해서 브라우저가 필요하다.
// 127.0.0.1의 임시 서버 외의 요청은 모두 막아 코드 내용이 밖으로 나가지 않게 한다.
async function browserRenderer(lang) {
  const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/p') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset=utf-8><body></body>'); }
    const f = path.join(MODULES, u);
    if (!f.startsWith(MODULES + path.sep) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream');
    r.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await openBrowser(), context = await browser.newContext(), blocked = [];
  await context.route('**/*', x => x.request().url().startsWith(base + '/') ? x.continue() : (blocked.push(x.request().url()), x.abort()));
  const page = await context.newPage();
  await page.goto(base + '/p');
  let plant = false;
  return {
    blocked,
    mermaid: src => page.evaluate(async ([s, font]) => {
      const m = (await import('/mermaid/dist/mermaid.esm.min.mjs')).default;
      m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base',
        themeVariables: { fontFamily: font, fontSize: '15px', primaryColor: '#E3EDF0', primaryBorderColor: '#123C47', primaryTextColor: '#14262B', lineColor: '#526469', noteBkgColor: '#FDEAE4', noteBorderColor: '#C93410' },
        flowchart: { curve: 'basis', nodeSpacing: 28, rankSpacing: 46 } });
      return (await m.render('m' + Math.random().toString(36).slice(2), s)).svg;
    }, [src, FONT[lang]]),
    plantuml: async src => {
      if (!plant) { await page.addScriptTag({ url: base + '/@plantuml/core/viz-global.js' }); plant = true; }
      return page.evaluate(async s => {
        const m = await import('/@plantuml/core/plantuml.js');
        return new Promise((ok, no) => m.renderToString(s.split(/\r?\n/), ok, e => no(new Error(String(e)))));
      }, src.trim());
    },
    // 그림에서 글자를 찾아 그 글자를 담은 상자에 색을 칠한다. 일곱 도구의 그림에 모두 통한다
    mark: (svg, marks) => page.evaluate(([svg, marks, names, font]) => {
      const flat = s => s.replace(/[\s\u00a0\u200b]+/g, ''), NS = 'http://www.w3.org/2000/svg';
      document.body.replaceChildren(document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true));
      const root = document.body.firstElementChild, inv = root.getScreenCTM().inverse(), vb = root.viewBox.baseVal;
      const box = e => { const r = e.getBoundingClientRect(), p = new DOMPoint(r.left, r.top).matrixTransform(inv), q = new DOMPoint(r.right, r.bottom).matrixTransform(inv); return { x: p.x, y: p.y, w: q.x - p.x, h: q.y - p.y }; };
      const texts = [...root.querySelectorAll('text,foreignObject')].filter(e => !e.closest('defs') && flat(e.textContent)), shapes = [...root.querySelectorAll('rect,polygon,path,circle,ellipse')].filter(e => !e.closest('defs,marker')).map(box).filter(b => b.w > 8 && b.h > 8);
      // 낱말마다 따로 그리는 도구가 있어, 한 줄에 이어진 글자는 하나로 묶는다
      const units = [];
      for (const e of texts) {
        const b = box(e), t = flat(e.textContent), p = units.at(-1);
        if (p && Math.abs(p.b.y - b.y) < b.h * .25 && Math.abs(p.b.h - b.h) < b.h * .3 && b.x - (p.b.x + p.b.w) < b.h * .8 && b.x >= p.b.x + p.b.w - 2) { p.t += t; p.b = { x: p.b.x, y: Math.min(p.b.y, b.y), w: b.x + b.w - p.b.x, h: Math.max(p.b.h, b.h) }; p.parts.push({ t, b }); }
        else units.push({ t, b, parts: [{ t, b }] });
      }
      const every = [...units.flatMap(u => u.parts), ...units.filter(u => u.parts.length > 1)];
      const missing = [], put = [], used = new Set();
      for (const m of marks) {
        const want = flat(m.text), exact = every.filter(e => e.t === want), part = units.flatMap(u => u.parts).filter(e => e.t.includes(want)), hit = exact.length ? exact : part.length ? part : units.filter(e => e.t.includes(want));
        if (!hit.length) missing.push(m.text);
        for (const e of hit) {
          const t = e.b, area = t.w * t.h;
          const near = shapes.filter(b => b.x <= t.x + 2 && b.y <= t.y + 2 && b.x + b.w >= t.x + t.w - 2 && b.y + b.h >= t.y + t.h - 2 && b.w * b.h < area * 7).sort((a, b) => a.w * a.h - b.w * b.h)[0];
          const b = near || t, key = [b.x, b.y, b.w, b.h].map(Math.round).join();
          if (!used.has(key)) { used.add(key); put.push([m.as, b]); }
        }
      }
      const make = (n, o) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); return e; };
      // 그림마다 화면에 나오는 배율이 달라 이름표 크기를 맞춘다
      const u = vb.width / root.getBoundingClientRect().width;
      for (const [as, b] of put) {
        const c = as === '추가' ? '#1A7F37' : '#1F5FD0', p = 2.5 * u, x = Math.max(vb.x + u, b.x - p), y = Math.max(vb.y + u, b.y - p), X = Math.min(vb.x + vb.width - u, b.x + b.w + p), Y = Math.min(vb.y + vb.height - u, b.y + b.h + p);
        root.append(make('rect', { x, y, width: X - x, height: Y - y, rx: 4 * u, fill: c, 'fill-opacity': .16, stroke: c, 'stroke-width': 2.5 * u }));
        const w = ([...names[as]].reduce((n, c) => n + (c > '\u1100' ? 11 : 6.3), 0) + 8) * u, h = 17 * u, tx = Math.max(vb.x, X - w - (X - x > w * 2.5 ? 14 * u : 0)), ty = Math.max(vb.y, y - h * .7);
        root.append(make('rect', { x: tx, y: ty, width: w, height: h, rx: 3 * u, fill: c }));
        const t = make('text', { x: tx + w / 2, y: ty + 12.5 * u, 'text-anchor': 'middle', style: `font:700 ${11 * u}px ${font};fill:#fff;stroke:none` });
        t.textContent = names[as]; root.append(t);
      }
      return { svg: new XMLSerializer().serializeToString(root), missing };
    }, [svg, marks, Object.fromEntries(MARKS.map(m => [m, say(lang, m)])), FONT[lang]]),
    close: async () => { await browser.close(); srv.close(); },
  };
}

function checkTiming(src) {
  const j = JSON.parse(src), sig = [];
  const walk = x => Array.isArray(x) ? x.forEach(walk) : x && x.wave && sig.push(x);
  walk(j.signal);
  const size = new Set(sig.map(s => s.wave.length));
  if (size.size > 1) throw new Error(`wave 길이가 서로 다릅니다: ${sig.map(s => `${s.name}=${s.wave.length}`).join(', ')}`);
  const marks = new Set(sig.flatMap(s => [...(s.node || '')].filter(c => c !== '.')));
  for (const e of j.edge || []) {
    const [, a, b] = /^(\w)[^\w]+(\w)/.exec(e) || [];
    if (!marks.has(a) || !marks.has(b)) throw new Error(`edge "${e}"가 가리키는 node 글자가 없습니다`);
  }
  return j;
}

// nomnoml은 다른 종류의 선이 섞이면 상속 화살표의 속을 검게 채운다. 상속 화살표(밑변 가운데 점이 있는 삼각형)는 늘 비운다
const hollowTriangles = svg => svg.replace(/<path d="M([\d.-]+) ([\d.-]+) L([\d.-]+) ([\d.-]+) L([\d.-]+) ([\d.-]+) L[\d.-]+ [\d.-]+ Z"/g, (m, x1, y1, x2, y2, x3, y3) =>
  Math.abs((+x1 + +x3) / 2 - x2) < .2 && Math.abs((+y1 + +y3) / 2 - y2) < .2 ? m + ' fill="#fff"' : m);
// WaveDrom은 이름표 폭을 영문 기준으로 재서 한글 이름의 앞이 잘린다. 모자란 만큼 왼쪽을 넓힌다
function widenLabels(svg, j) {
  const names = l => l.flatMap(s => Array.isArray(s) ? names(s) : s?.name ? [String(s.name)] : []);
  const need = Math.max(0, ...names(j.signal).map(n => [...n].reduce((w, c) => w + (/[\u1100-\uffdc]/.test(c) ? 14.8 : c === ' ' ? 4.5 : 8.5), 0))) + 16;
  const at = +(/id="lanes_0"[^>]*translate\(([\d.]+)/.exec(svg)?.[1] ?? /translate\(([\d.]+)[^)]*\)"[^>]*id="lanes_0"/.exec(svg)?.[1] ?? NaN);
  const more = Math.ceil(need - at);
  if (!(more > 0)) return svg;
  return svg.replace(/width="(\d+)"/, (m, w) => `width="${+w + more}"`).replace(/viewBox="0 0 (\d+) /, (m, w) => `viewBox="${-more} 0 ${+w + more} `);
}

async function renderOne(kind, src, web) {
  if (kind === 'inherit') return hollowTriangles(require('nomnoml').renderSvg(src));
  if (kind === 'data') return require('@softwaretechnik/dbml-renderer').run(src, 'svg');
  if (kind === 'timing') {
    const j = checkTiming(src);
    return widenLabels(require('onml').stringify(require('wavedrom').renderAny(0, j, require('wavedrom/skins/default.js'))), j);
  }
  const w = await web();
  if (kind === 'flow' || kind === 'state') return w.mermaid(src);
  const svg = await w.plantuml(src);
  // PlantUML은 문법이 틀려도 오류 문구를 그린 그림을 돌려준다
  if (/Syntax Error|\[From .*?\(line \d+\)/i.test(svg.replace(/&nbsp;|&#160;|\u00a0/g, ' '))) {
    const text = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]).join(' | ').slice(0, 400);
    throw new Error('PlantUML 문법 오류: ' + text);
  }
  // 옛 문법은 그림 위에 영어 경고 띠를 그린다
  if (/syntax is deprecated/i.test(svg.replace(/&nbsp;|&#160;|\u00a0/g, ' '))) throw new Error('PlantUML이 옛 문법이라고 경고합니다. 색은 `:글; <<#FBE1DE>>`처럼 적으세요');
  return svg;
}

// 그림 안의 주석·메타데이터에 원본이 통째로 들어가는 도구가 있어 지운다
// 도구마다 크기 표기(100%, pt, px)와 글자 크기가 달라서, 글자가 14~16px로 보이는 픽셀 크기로 맞춘다.
const SCALE = { data: 0.5 };
function sized(s, kind) {
  const box = /<svg\b[^>]*\bviewBox=["']([^"']+)/i.exec(s)?.[1].trim().split(/[\s,]+/).map(Number);
  if (!box) return s;
  const k = SCALE[kind] || 1;
  return s.replace(/<svg\b[^>]*>/i, t => t.replace(/\s(width|height)=("[^"]*"|'[^']*')/gi, '').replace(/max-width:[^;"']*;?/i, '')
    .replace(/^<svg/i, `<svg width="${Math.ceil(box[2] * k)}" height="${Math.ceil(box[3] * k)}"`));
}
const cleanSvg = s => s.replace(/<\?xml[^>]*\?>/g, '').replace(/<!DOCTYPE[^>]*>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<desc[\s\S]*?<\/desc>/g, '').trim();

const markedFile = (ctx, id) => path.join(ctx.dir, 'svg', id + '.changed.svg');
async function renderAll(ctx, force) {
  const out = path.join(ctx.dir, 'svg'), stampFile = path.join(out, '.stamp.json');
  fs.mkdirSync(out, { recursive: true });
  const stamp = fs.existsSync(stampFile) ? JSON.parse(readText(stampFile)) : {}, svgs = {}, marked = {}, failed = [];
  let web;
  const open = async () => (web ??= await browserRenderer(ctx.atlas.lang));
  try {
    for (const d of ctx.atlas.diagrams) {
      const src = readSource(path.join(ctx.dir, d.src)), key = sha((ctx.atlas.lang === 'ko' ? '' : ctx.atlas.lang + '\n') + d.kind + '\n' + src), file = path.join(out, d.id + '.svg');
      if (!force && stamp[d.id] === key && fs.existsSync(file)) { svgs[d.id] = readText(file); continue; }
      try {
        svgs[d.id] = sized(cleanSvg(await renderOne(d.kind, src, open)), d.kind);
        fs.writeFileSync(file, svgs[d.id]);
        stamp[d.id] = key;
        console.log(`  그림 ${d.id} (${KINDS[d.kind].tool})`);
      } catch (e) { failed.push(`그림 ${d.id} (${d.src}): ${String(e?.message || e).slice(0, 600)}`); }
    }
    for (const d of ctx.atlas.diagrams) {
      const list = ctx.plan?.draws?.[d.id], file = markedFile(ctx, d.id);
      if (!list?.length || !svgs[d.id]) { fs.rmSync(file, { force: true }); continue; }
      const r = await (await open()).mark(svgs[d.id], list);
      if (r.missing.length) failed.push(`그림 ${d.id}: 변경 표시를 할 글자가 그림에 없습니다 (${r.missing.join(', ')}). 그림에 보이는 한 줄을 그대로 적으세요`);
      fs.writeFileSync(file, marked[d.id] = r.svg);
    }
    for (const [id, s] of Object.entries(svgs)) { const w = +/^<svg width="(\d+)/.exec(s)?.[1]; if (w > 1250) console.log(`  참고: 그림 ${id}: 폭이 ${w}px라 PC에서도 줄여서 보입니다. 방향을 바꾸거나 나누세요`); }
    if (web?.blocked.length) console.log('  막은 외부 요청:', [...new Set(web.blocked)].join(', '));
  } finally { await web?.close(); fs.writeFileSync(stampFile, JSON.stringify(stamp, null, 1)); }
  return { svgs, marked, failed };
}

// 코스를 파일 하나로 합친다. 글꼴 서버 연결도 빼서 오프라인에서 열리게 한다.
function inlineCourse(file, lang) {
  const dir = path.dirname(file);
  const local = u => { const f = path.resolve(dir, u.split(/[?#]/)[0]); return /^[a-z]+:/i.test(u) || !fs.existsSync(f) ? null : f; };
  return readText(file)
    .replace(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>/gi, '')
    .replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, t => { const f = local(/href=["']([^"']+)/i.exec(t)?.[1] || 'x:'); return f ? `<style>${readText(f)}</style>` : t; })
    .replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (t, a, u) => {
      const f = local(u); if (!f) return t;
      // defer였던 스크립트는 문서가 다 읽힌 뒤 실행돼야 한다
      const js = JSON.stringify(courseScreen(lang, readText(f))).replace(/</g, '\\u003c');
      return `<script>document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('script');s.textContent=${js};document.body.append(s)})</script>`;
    });
}

function commit(root) {
  try {
    const g = (...x) => execFileSync('git', x, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return { hash: g('rev-parse', '--short', 'HEAD'), dirty: !!g('status', '--porcelain', '--untracked-files=no') };
  } catch { return null; }
}

async function build(ctx, flags) {
  const { moved, changed } = drift(ctx);
  if (moved.length) die('코드가 다른 줄로 옮겨졌습니다. `relocate`를 실행하세요.\n' + moved.map(m => `  ${m.at} → ${m.to}`).join('\n'));
  if (changed.length && !flags.has('--accept')) die('근거 코드의 내용이 바뀌었습니다. 다시 읽고 설명을 고친 뒤 `build --accept`를 실행하세요.\n' + changed.map(c => '  ' + c).join('\n'));
  const { err, warn } = validate(ctx);
  warn.forEach(w => console.log('  참고:', w));
  if (err.length) die('고칠 곳이 있습니다.\n' + err.map(e => '  ' + e).join('\n'));
  const { svgs, marked, failed } = await renderAll(ctx, flags.has('--force'));
  if (failed.length) die('그리지 못한 그림이 있습니다.\n' + failed.map(e => '  ' + e).join('\n'));

  const a = structuredClone(ctx.atlas), code = {};
  for (const at of new Set(allRefs(a))) { const c = readRef(ctx, at).code; if (c != null) code[at] = c; }
  for (const d of a.diagrams) { d.tool = say(a.lang, KINDS[d.kind].tool); d.source = readSource(path.join(ctx.dir, d.src)); const uri = s => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64'); d.svg = uri(svgs[d.id]); if (marked[d.id]) d.marked = uri(marked[d.id]); }
  if (ctx.plan) a.change = sayMarks(a.lang, changeData(ctx));
  for (const v of a.review) { v.level = say(a.lang, v.level); v.checked = say(a.lang, v.checked); }
  for (const x of Object.values(a.featureById)) { delete x.diagrams; delete x.review; }
  a.code = code; a.git = commit(ctx.root); a.date = new Date().toLocaleDateString('sv-SE');
  a.courseHtml = a.course ? inlineCourse(path.join(ctx.dir, a.course), a.lang) : null;
  if (a.courseHtml) {
    a.lessonShell = lessonShell(a.courseHtml, a.lang);
    if (!a.lessonShell.includes('__LESSON__')) die('course/index.html에 <main>이 없어 기능별 코스의 틀을 만들지 못했습니다');
  }
  for (const x of Object.values(a.featureById)) if (x.course) x.course = lessonHtml(x.course, code, a.lang);
  delete a.root; delete a.roots;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // 글 검사(check)는 도구만 쓰므로 화면에는 넣지 않는다
  const story = fs.readFileSync(path.join(HERE, '../assets/story.js'), 'utf8').replace(/^\/\/ ── 글 검사[\s\S]*?(?=^return\{parse)/m, 'const check=null;\n');
  const html = screen(a.lang, fs.readFileSync(path.join(HERE, '../assets/template.html'), 'utf8').replace('__STORY__', () => story))
    .replace('__TITLE__', () => esc(a.title))
    .replace('__DATA__', () => JSON.stringify(a).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));
  const out = path.join(ctx.dir, 'index.html');
  fs.writeFileSync(out, html);
  const blank = Object.values(a.featureById).flatMap(x => Object.keys(x.skipped || {}).map(k => `${x.id}/${k}`));
  if (blank.length) console.log(`  참고: 이유를 적고 비운 칸 ${blank.length}개: ${blank.join(', ')}`);
  fs.writeFileSync(path.join(ctx.dir, 'atlas.lock.json'), JSON.stringify({ built: a.date, git: a.git, refs: code }, null, 1));
  const kinds = Object.keys(KINDS).filter(k => a.diagrams.some(d => d.kind === k)).length;
  console.log(`완성: ${slash(out)} (${Math.round(html.length / 1024)}KB)\n  흐름 ${a.flows.length}개, 기능 상세 ${Object.keys(a.featureById).length}개, 그림 ${a.diagrams.length}장(${kinds}종), 리뷰 ${a.review.length}건, 코스 ${a.course ? '전체 1개와 기능별 ' + Object.values(a.featureById).filter(x => x.course).length + '개' : '없음'}, 확인된 근거 ${Object.keys(code).length}곳`);
  if (a.change) console.log(`  변경분 ${a.change.base} → ${a.change.head || '작업 중'}: 설명 ${a.change.items.length}개, 파일 ${a.change.files.length}개, 강조한 근거 ${Object.keys(a.change.touched).length}곳`);
}

function check(ctx) {
  const { moved, changed } = drift(ctx), { err, warn } = validate(ctx);
  moved.forEach(m => console.log(`옮겨짐: ${m.at} → ${m.to}`));
  changed.forEach(c => console.log(`바뀜:   ${c}`));
  warn.forEach(w => console.log(`참고:   ${w}`));
  err.forEach(e => console.log(`오류:   ${e}`));
  if (!moved.length && !changed.length && !err.length) console.log('모든 근거가 현재 코드와 일치합니다.');
  else process.exitCode = 1;
}

function relocate(ctx) {
  const { moved } = drift(ctx);
  if (!moved.length) return console.log('옮길 근거가 없습니다.');
  const map = new Map(moved.map(m => [m.at, m.to]));
  // 문자열 전체가 근거 위치와 같을 때만 바꾼다. 한 번에 훑으므로 바뀐 값이 다시 바뀌지 않는다.
  for (const f of ctx.files) fs.writeFileSync(f, readText(f).replace(/"((?:[^"\\]|\\.)*)"/g, (t, s) => map.has(s) ? JSON.stringify(map.get(s)) : t));
  const lockFile = path.join(ctx.dir, 'atlas.lock.json'), lock = JSON.parse(readText(lockFile)), refs = {};
  for (const [k, v] of Object.entries(lock.refs)) refs[map.get(k) || k] = v;
  fs.writeFileSync(lockFile, JSON.stringify({ ...lock, refs }, null, 1));
  moved.forEach(m => console.log(`${m.at} → ${m.to}`));
}

// 화면을 실제로 열어 넘침, 깨진 그림, 스크립트 오류, 외부 요청을 찾고 화면을 찍는다
async function shot(ctx, only) {
  const out = path.join(ctx.dir, 'preview'), url = 'file:///' + slash(path.resolve(ctx.dir, 'index.html')).replace(/^\//, '').split('/').map(encodeURIComponent).join('/').replace('%3A', ':');
  const every = [...(ctx.plan ? ['change'] : []), 'map', ...ctx.atlas.flows.slice(1).map(f => 'map/' + f.id), ...Object.keys(ctx.atlas.featureById).map(f => 'part/' + f), ...(Object.keys(ctx.atlas.featureById).length ? ['part'] : []), ...ctx.atlas.diagrams.map(d => 'draw/' + d.id + (d.story ? '/all' : '')), 'review', ...(ctx.atlas.course ? ['course'] : [])];
  const views = only.length ? every.filter(v => only.some(o => v === o || v.startsWith(o + '/'))) : every;
  if (!views.length) throw new Error('찍을 화면이 없습니다: ' + only.join(', '));
  if (!only.length) fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const b = await openBrowser(), bad = [], run = (jobs, n, work) => Promise.all(Array.from({ length: Math.min(n, jobs.length) }, () => work(jobs)));
  const watch = (p, name) => { p.at = ''; p.on('pageerror', e => bad.push(`${name} ${p.at}: 스크립트 오류 ${e.message}`)); p.on('request', r => { if (/^https?:/.test(r.url())) bad.push(`${name} ${p.at}: 외부 요청 ${r.url()}`); }); return p; };
  const pics = ctx.atlas.diagrams.filter(d => views.includes('draw/' + d.id + (d.story ? '/all' : '')));
  try {
    // 화면마다 새로 여는 대신 탭을 계속 쓰며 주소만 바꾼다. 실제로 쓰는 방식과도 같다.
    const screens = ([name, width, height]) => run([...views], 3, async jobs => {
      const p = watch(await b.newPage({ viewport: { width, height } }), name);
      // ResizeObserver 오류는 pageerror로 오지 않아 화면 안에서 직접 모은다
      await p.addInitScript(() => { const t = window.top; t.atlasErrors ??= []; addEventListener('error', e => { if (e.message) t.atlasErrors.push(e.message); }); });
      for (let v; (v = jobs.shift());) {
        p.at = v;
        await p.goto(url + '#' + v);
        await p.evaluate(() => scrollTo(0, 0));
        await p.waitForFunction(() => [...document.images].filter(i => i.offsetParent).every(i => i.complete) && [...document.querySelectorAll('iframe.lesson')].every(f => f.dataset.ready));
        await p.waitForTimeout(v === 'course' ? 1200 : 120);
        const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, broken: [...document.images].filter(i => i.offsetParent && !i.naturalWidth).length }));
        for (const m of new Set(await p.evaluate(() => (window.atlasErrors || []).splice(0)))) bad.push(`${name} ${v}: 화면 오류 ${m}`);
        if (r.over > 0) bad.push(`${name} ${v}: 가로로 ${r.over}px 넘칩니다`);
        if (r.broken) bad.push(`${name} ${v}: 깨진 그림 ${r.broken}개`);
        await p.screenshot({ path: path.join(out, `${name}-${v.replaceAll('/', '-')}.png`), fullPage: v !== 'course' });
      }
    });
    // 화면에서는 긴 그림이 칸에서 잘리므로 그림 전체를 따로 찍는다
    const whole = run([...pics], 2, async jobs => {
      const p = await b.newPage();
      for (let d; (d = jobs.shift());) {
        await p.setContent(`<body style="margin:0;background:#fff"><img src="data:image/svg+xml;base64,${fs.readFileSync(fs.existsSync(markedFile(ctx, d.id)) ? markedFile(ctx, d.id) : path.join(ctx.dir, 'svg', d.id + '.svg')).toString('base64')}">`);
        await p.waitForFunction(() => document.images[0].complete);
        await p.locator('img').screenshot({ path: path.join(out, `whole-${d.id}.png`) });
      }
    });
    await Promise.all([screens(['pc', 1366, 900]), screens(['phone', 390, 844]), whole]);
  } finally { await b.close(); }
  console.log(`화면 ${views.length * 2}장과 그림 전체 ${pics.length}장을 ${slash(out)}에 저장했습니다.`);
  if (bad.length) { console.log([...new Set(bad)].map(x => '문제: ' + x).join('\n')); process.exitCode = 1; } else console.log('넘침, 깨진 그림, 스크립트 오류, 외부 요청이 없습니다.');
}

function init(dir, lang) {
  if (!LANGS.includes(lang)) die(`언어는 ${LANGS.join(', ')} 중 하나여야 합니다 (${lang})`);
  const file = path.join(dir, 'atlas.json');
  if (fs.existsSync(file)) die('이미 atlas.json이 있습니다: ' + slash(file));
  fs.mkdirSync(path.join(dir, 'diagrams'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'features'), { recursive: true });
  let root = path.resolve(dir, '../..');
  try { root = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* git이 없으면 두 단계 위 */ }
  fs.writeFileSync(file, JSON.stringify({ lang, title: '', intro: '', root: slash(path.relative(fs.realpathSync(dir), fs.realpathSync(root))) || '.', roots: {}, lanes: [], flows: [], features: [], inventory: [], stores: [], fix: [], notes: [], diagrams: [], skipped: {}, review: [], reviewScope: '', course: '' }, null, 2) + '\n');
  console.log('만들었습니다: ' + slash(file));
}

// 학습 코스는 codebase-to-course 스킬의 화면을 쓴다. 라이선스 표시가 없어 복사해 두지 않고, 설치할 때 원래 저장소에서 확인한 버전을 받는다
const COURSE = { url: 'https://github.com/zarazhangrui/codebase-to-course', commit: 'ff8837ecf8e9f6ce9874ffa42e42633394a52a00' };
const courseHome = path.join(HERE, '../../codebase-to-course');
const findCourse = () => [courseHome, path.join(process.env.USERPROFILE || process.env.HOME || '', '.claude/skills/codebase-to-course')].find(p => fs.existsSync(path.join(p, 'SKILL.md')));
const missingTools = () => Object.keys(JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'))).dependencies).filter(d => !fs.existsSync(path.join(MODULES, d)));

function doctor() {
  const missing = missingTools(), course = findCourse();
  console.log(missing.length ? '렌더링 도구 없음: ' + missing.join(', ') : '렌더링 도구: 준비됨');
  console.log('브라우저: ' + (browserPath() || '없음 (Chrome이나 Edge 필요)'));
  console.log('codebase-to-course: ' + (course ? slash(path.resolve(course)) : '없음'));
  if (missing.length || !course) console.log(`빠진 것 설치: node "${slash(fileURLToPath(import.meta.url))}" setup`);
  if (missing.length || !browserPath()) process.exitCode = 1;
}

// 빠진 것만 설치한다. 이미 있는 codebase-to-course는 사용자가 고쳤을 수 있으므로 건드리지 않는다
function setup() {
  if (missingTools().length) {
    console.log('렌더링 도구를 설치합니다.');
    // Windows의 npm은 .cmd라서 셸이 있어야 실행된다
    try { execFileSync('npm', ['ci'], { cwd: HERE, stdio: 'inherit', shell: process.platform === 'win32' }); }
    catch { console.error('렌더링 도구를 설치하지 못했습니다. 위의 npm 오류를 확인하세요.'); process.exitCode = 1; }
  }
  if (!findCourse()) {
    const dest = path.resolve(courseHome), tmp = dest + '.tmp-' + process.pid;
    if (fs.existsSync(dest)) { console.error('codebase-to-course 폴더가 있지만 SKILL.md가 없습니다. 덮어쓰지 않았으니 확인하세요: ' + slash(dest)); process.exitCode = 1; }
    else {
      console.log(`학습 코스 도구를 받습니다: ${COURSE.url}`);
      try {
        // 줄바꿈이 바뀌면 build.sh가 실행되지 않으므로 받은 그대로 둔다
        execFileSync('git', ['clone', '-q', '--no-checkout', '-c', 'core.autocrlf=false', COURSE.url, tmp], { stdio: 'inherit' });
        execFileSync('git', ['-c', 'advice.detachedHead=false', 'checkout', '-q', COURSE.commit], { cwd: tmp, stdio: 'inherit' });
        fs.renameSync(tmp, dest);
      } catch { fs.rmSync(tmp, { recursive: true, force: true }); console.error('codebase-to-course를 받지 못했습니다. 코스 말고는 모두 쓸 수 있습니다. git과 인터넷 연결을 확인하고 setup을 다시 실행하세요.'); process.exitCode = 1; }
    }
  }
  doctor();
}

const [cmd, target, ...rest] = process.argv.slice(2), flags = new Set(rest);
const HELP = `node atlas.mjs <명령> [지도 폴더]
  setup             빠진 도구와 codebase-to-course 설치 (있는 것은 그대로 둠)
  doctor            도구가 준비됐는지 확인
  init <폴더> [언어]  빈 atlas.json 만들기 (en, ko, zh, ja. 없으면 en)
  check <폴더>      근거가 현재 코드와 맞는지 확인
  relocate <폴더>   내용은 같고 줄만 밀린 근거의 번호 고치기
  build <폴더>      그림을 그리고 index.html 만들기 (--accept 바뀐 근거 인정, --force 모두 다시 그리기)
  change <폴더> [범위]  커밋 변경분을 골라 change.json을 만들고 지도의 어디에 닿는지 보기 (범위: 없으면 마지막 커밋, A..B, 커밋 하나, 작업중)
  shot <폴더>       PC와 휴대폰 화면을 찍고 문제 찾기`;
if (!cmd || cmd === 'help') console.log(HELP);
else if (cmd === 'setup') setup();
else if (cmd === 'doctor') doctor();
else if (!target) die(HELP);
else if (cmd === 'init') { fs.mkdirSync(target, { recursive: true }); init(path.resolve(target), rest.find(x => !x.startsWith('--')) || 'en'); }
else if (cmd === 'check') check(load(path.resolve(target)));
else if (cmd === 'change') changeCmd(load(path.resolve(target)), rest);
else if (cmd === 'relocate') relocate(load(path.resolve(target)));
else if (cmd === 'build') { await build(load(path.resolve(target)), flags); process.exit(process.exitCode || 0); }
else if (cmd === 'shot') await shot(load(path.resolve(target)), rest);
else die(HELP);
