// 예제의 작동 지도를 만든다. 학습 코스의 화면은 따로 설치된 codebase-to-course에서 가져온다
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAP = path.join(HERE, 'docs/code-atlas'), COURSE = path.join(MAP, 'course');
const PARTS = [path.join(HERE, '../../../codebase-to-course/references'), path.join(process.env.USERPROFILE || process.env.HOME || '', '.claude/skills/codebase-to-course/references')].find(p => fs.existsSync(p));
if (!PARTS) { console.error('codebase-to-course가 없습니다. 먼저 scripts/atlas.mjs setup을 실행하세요.'); process.exit(1); }

const chapters = ['저장 단추가 없는 메모장', '찾기와 지우기', '문제가 생기면 어디를 볼까'];
const dots = chapters.map((t, i) => `<button class="nav-dot" data-target="module-${i + 1}" data-tooltip="${t}" role="tab" aria-label="${t}"></button>`).join('');
const font = '<style>body,.module-title,.screen-heading{font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif}p,h1,h2,h3,button{word-break:keep-all}</style>';
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');

const base = read(PARTS, '_base.html').replace('lang="en"', 'lang="ko"').replaceAll('COURSE_TITLE', '메모장 이해하기')
  .replace('ACCENT_COLOR', '#2A7B9B').replace('ACCENT_HOVER', '#1F6280').replace('ACCENT_LIGHT', '#E4F2F7').replace('ACCENT_MUTED', '#5A9DB8')
  .replace(/<!--(?:(?!-->)[\s\S])*nav-dot[\s\S]*?-->/, '').replace('NAV_DOTS', dots).replace('</head>', font + '</head>');
for (const f of ['styles.css', 'main.js']) fs.copyFileSync(path.join(PARTS, f), path.join(COURSE, f));
const modules = fs.readdirSync(path.join(COURSE, 'modules')).sort().map(f => read(COURSE, 'modules', f));
fs.writeFileSync(path.join(COURSE, 'index.html'), base + modules.join('') + read(PARTS, '_footer.html'));

execFileSync(process.execPath, [path.join(HERE, '../../scripts/atlas.mjs'), 'build', MAP], { stdio: 'inherit' });
