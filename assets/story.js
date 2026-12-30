// 시퀀스 하나를 다섯 가지 방식으로 보여 준다: 직접 움직이기, 컷 그림, 시간 비교, 비유, 갈림길.
// 화면(template.html)과 도구(atlas.mjs)가 함께 쓰므로 document는 view 안에서만 만진다.
const STORY=(()=>{
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const INK='#14202B',FONT='font-family="Malgun Gothic,Apple SD Gothic Neo,Noto Sans KR,sans-serif"';

// ── PlantUML 시퀀스를 읽어 순서대로 풀어 놓는다. 그림과 움직이는 화면이 같은 원본을 쓰게 하려는 것이다.
function parse(src){
 const who={},root={items:[]},stack=[root];let n=0,cur=root.items,note=null;
 for(const raw of src.split(/\r?\n/)){const s=raw.trim();let m;
  if(note){if(/^end\s*note$/i.test(s)){cur.push(note);note=null}else note.text+=(note.text?' ':'')+s;continue}
  if(!s||/^(@|'|!|skinparam|autonumber|hide|title|activate|deactivate|return\b|box|end box|\|\|\||\.\.\.)/i.test(s))continue;
  if(m=/^(actor|participant|database|queue|entity|control|boundary|collections)\s+(?:"([^"]+)"\s+as\s+(\w+)|(\w+))/i.exec(s)){const id=m[3]||m[4],[name,...code]=(m[2]||m[4]).split('\\n');who[id]={id,name,code:code.join(' '),type:m[1].toLowerCase()};continue}
  if(m=/^==\s*(.*?)\s*==$/.exec(s)){cur.push({t:'note',text:m[1]});continue}
  if(m=/^note\b[^:]*:\s*(.*)$/i.exec(s)){cur.push({t:'note',text:m[1]});continue}
  if(/^note\b/i.test(s)){note={t:'note',text:''};continue}
  if(m=/^(alt|opt|loop|par|group|critical|break)\b\s*(.*)$/i.exec(s)){const g={t:m[1].toLowerCase(),ways:[{label:m[2],items:[]}]};cur.push(g);stack.push(g);cur=g.ways[0].items;continue}
  if(m=/^else\b\s*(.*)$/i.exec(s)){const g=stack[stack.length-1];if(!g.ways)throw Error('짝이 없는 else');g.ways.push({label:m[1],items:[]});cur=g.ways[g.ways.length-1].items;continue}
  if(/^end$/i.test(s)){if(stack.length<2)throw Error('짝이 없는 end');stack.pop();const g=stack[stack.length-1];cur=g.ways?g.ways[g.ways.length-1].items:g.items;continue}
  if(m=/^(\w+)\s*(<{0,2}[-.]+(?:\[[^\]]*\])?[-.]*>{0,2})\s*(\w+)\s*(?::\s*(.*))?$/.exec(s)){let[,a,k,b,text]=m;if(k[0]==='<')[a,b]=[b,a];
   for(const x of[a,b])who[x]??={id:x,name:x,code:'',type:'participant'};
   cur.push({t:'msg',n:++n,from:a,to:b,text:(text||'').replace(/\\n/g,' '),back:/--|\.\./.test(k),async:/>>|<</.test(k)});continue}
  throw Error('읽지 못한 줄: '+s)}
 if(stack.length>1)throw Error('end가 모자랍니다');
 return{who,items:root.items,count:n}}
const hasChoice=items=>items.some(x=>x.ways&&(x.t==='alt'||x.t==='opt'||x.ways.some(w=>hasChoice(w.items))));
function* walk(items){for(const x of items){
 if(!x.ways){yield x;continue}
 if(x.t==='alt'||x.t==='opt'||x.t==='break'){const ways=x.ways.length>1?x.ways:[x.ways[0],{label:'그렇지 않음',items:[]}];const k=yield{t:'ask',ways};yield*walk(ways[k||0].items);continue}
 if(x.t==='loop'){const inner=x.ways[0].items.find(i=>i.t==='alt'),max=inner?Math.max(2,inner.ways.length):2;for(let i=1;i<=max;i++){yield{t:'note',loop:true,text:x.ways[0].label+' 되풀이 · '+i+'번째'+(i===max?' (여기서는 '+max+'번만 보여 줍니다)':'')};yield*walk(x.ways[0].items)}continue}
 for(const w of x.ways)yield*walk(w.items)}}

// ── 그림. 낱말을 이어 적으면 한 장이 된다. 예: "win map dlg(좌표계|원본|대상) cur@150,90"
const T=(x,y,s,o='')=>`<text x="${x}" y="${y}" font-size="11" fill="${INK}" ${FONT} ${o}>${esc(s)}</text>`;
const wide=s=>[...String(s)].reduce((w,c)=>w+(/[\u1100-\uffdc]/.test(c)?11:c===' '?4:6.4),0);
const cutText=(s,w)=>{if(wide(s)<=w)return s;let r='';for(const c of String(s)){if(wide(r+c+'…')>w)break;r+=c}return r+'…'};
const R=(x,y,w,h,f='#fff',o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${INK}" stroke-width="1.5" ${o}/>`;
const PIC={
 win:()=>R(3,3,234,144,'#fff','rx="4"')+`<path d="M3 7a4 4 0 0 1 4-4h226a4 4 0 0 1 4 4v9H3z" fill="#123C47"/><path d="M4 16h232v13H4z" fill="#E3ECEE"/><g fill="#8FA3A8"><path d="M10 20h14v5H10zM29 20h14v5H29zM48 20h14v5H48zM67 20h14v5H67z"/></g>`,
 dlg:(t='',...r)=>{const w=Math.min(190,Math.max(110,...[t,...r].map(x=>wide(x)+30))),h=26+Math.max(1,r.length)*19+8,x=120-w/2,y=88-h/2;return R(x,y,w,h,'#fff','rx="3"')+`<path d="M${x+.8} ${y+.8}h${w-1.6}v17h${1.6-w}z" fill="#2F6DB5"/>`+T(x+8,y+13,cutText(t,w-16),'style="fill:#fff"')+r.map((s,i)=>`<path d="M${x+8} ${y+24+i*19}h${w-16}v15h${16-w}z" fill="#EEF3F4"/>`+T(x+13,y+35.5+i*19,cutText(s,w-26))).join('')},
 bar:(t='',p=50)=>R(45,62,150,48,'#fff','rx="3"')+T(55,79,cutText(t,130))+`<path d="M55 88h130v11H55z" fill="#E3ECEE"/><path d="M55 88h${1.3*Math.max(0,Math.min(100,+p))}v11H55z" fill="#2E8B57"/>`,
 msg:(t='')=>{const w=Math.min(210,wide(t)+46),x=120-w/2;return R(x,68,w,34,'#FDEAE4','rx="4"')+`<path d="M${x+8} 93l9-16 9 16z" fill="#C93410"/><path d="M${x+17} 83v5M${x+17} 90v1.5" stroke="#fff" stroke-width="2"/>`+T(x+32,89,cutText(t,w-40))},
 say:(t='')=>{const w=Math.min(214,wide(t)+18);return R(120-w/2,122,w,20,'#FFF7DC','rx="10"')+T(120,136,cutText(t,w-14),'text-anchor="middle"')},
 wait:()=>`<path d="M4 30h232v116H4z" fill="#14202B" opacity=".28"/><circle cx="120" cy="88" r="20" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M112 77h16l-6 11 6 11h-16l6-11z" fill="#C9761A" stroke="${INK}"/>`,
 cur:()=>`<path d="M120 88l0 19 5-5 4 8 4-2-4-8h7z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`,
 click:()=>`<g stroke="#C93410" stroke-width="2"><path d="M120 76v-7M110 80l-5-5M130 80l5-5M108 88h-7"/></g>`+PIC.cur(),
 arrow:()=>`<path d="M92 88h48" stroke="#C93410" stroke-width="4"/><path d="M154 88l-16-9v18z" fill="#C93410"/>`,
 file:(t='')=>`<path d="M98 50h32l14 14v50H98z" fill="#fff" stroke="${INK}" stroke-width="1.8"/><path d="M130 50v14h14M106 76h28M106 85h28M106 94h20" fill="none" stroke="#526469" stroke-width="1.8"/>`+T(121,129,t,'text-anchor="middle"'),
 disk:(t='')=>`<path d="M95 62v40c0 7 11 11 25 11s25-4 25-11V62" fill="#DCE9F9" stroke="${INK}" stroke-width="1.8"/><ellipse cx="120" cy="62" rx="25" ry="10" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`+T(120,129,t,'text-anchor="middle"'),
 server:(t='')=>R(97,48,46,20,'#FBE9D3','rx="2"')+R(97,70,46,20,'#FBE9D3','rx="2"')+R(97,92,46,20,'#FBE9D3','rx="2"')+`<g fill="#2E8B57"><circle cx="106" cy="58" r="3"/><circle cx="106" cy="80" r="3"/><circle cx="106" cy="102" r="3"/></g>`+T(120,129,t,'text-anchor="middle"'),
 gear:(t='')=>`<circle cx="120" cy="82" r="21" fill="none" stroke="#526469" stroke-width="9" stroke-dasharray="9 7.5"/><circle cx="120" cy="82" r="17" fill="#DDF1E4" stroke="${INK}" stroke-width="1.8"/><circle cx="120" cy="82" r="6" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`+T(120,129,t,'text-anchor="middle"'),
 stack:(t='')=>R(104,56,40,46)+R(99,62,40,46)+R(94,68,40,46,'#DCE9F9')+T(118,129,t,'text-anchor="middle"'),
 table:(...r)=>R(60,44,120,18*Math.max(1,r.length)+2)+r.map((s,i)=>(i?`<path d="M60 ${45+i*18}h120" stroke="${INK}"/>`:'')+T(68,58+i*18,cutText(s,106))).join(''),
 ok:()=>`<circle cx="120" cy="88" r="15" fill="#2E8B57"/><path d="M112 88l6 6 11-12" fill="none" stroke="#fff" stroke-width="4"/>`,
 no:()=>`<circle cx="120" cy="88" r="15" fill="#C93410"/><path d="M113 81l14 14M127 81l-14 14" stroke="#fff" stroke-width="4"/>`,
 label:(t='')=>T(120,92,t,'text-anchor="middle" font-weight="700"'),
};
function pieces(spec){const out=[],re=/([a-z][\w-]*)(?:\(([^)]*)\))?(?:@(-?\d+),(-?\d+))?(?:\*([\d.]+))?\s*/gyi;let m,at=0;while(at<spec.length&&(re.lastIndex=at,m=re.exec(spec))&&m[0]){out.push({name:m[1],args:m[2]==null?[]:m[2].split('|'),x:m[3],y:m[4],s:+(m[5]||1)});at=re.lastIndex}if(at<spec.length)throw Error('그림을 읽지 못했습니다: '+spec.slice(at));return out}
// @x,y는 낱말의 한가운데(120,88)를 옮길 자리다. extra는 atlas.json의 pics
function pic(spec,extra={}){const body=pieces(spec).map(p=>{let g;if(extra[p.name])g=extra[p.name].replace(/\$(\d)/g,(m,i)=>esc(p.args[i-1]??''));else if(Object.hasOwn(PIC,p.name))g=PIC[p.name](...p.args);else throw Error('없는 그림 낱말: '+p.name);
 return p.x==null&&p.s===1?g:`<g transform="translate(${p.x??120} ${p.y??88}) scale(${p.s}) translate(-120 -88)">${g}</g>`}).join('');
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" width="480" height="300"><path d="M0 0h240v150H0z" fill="#F5F7F9"/>${body}</svg>`}

// ── 작은 그림(48×48). 참여자와 비유에 쓴다
const s2=`stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const ICON={
 person:`<circle cx="24" cy="14" r="8" fill="#FBE9D3"/><path d="M8 42c0-11 7-17 16-17s16 6 16 17z" fill="#BFE3EE"/>`,
 window:`<path d="M5 8h38v32H5z" fill="#fff"/><path d="M5 8h38v8H5z" fill="#2F6DB5"/><path d="M11 23h18M11 30h12" fill="none"/>`,
 part:`<path d="M24 5l17 9v19l-17 10L7 33V14z" fill="#E3ECEE"/><path d="M7 14l17 9 17-9M24 23v20" fill="none"/>`,
 worker:`<path d="M12 21a12 12 0 0 1 24 0z" fill="#F2B544"/><path d="M8 21h32" fill="none"/><path d="M15 21v4a9 9 0 0 0 18 0v-4" fill="#FBE9D3"/><path d="M9 43c1-7 7-10 15-10s14 3 15 10z" fill="#DDF1E4"/>`,
 disk:`<path d="M9 12v24c0 4 7 7 15 7s15-3 15-7V12" fill="#DCE9F9"/><ellipse cx="24" cy="12" rx="15" ry="6" fill="#fff"/>`,
 server:`<path d="M8 6h32v11H8zM8 19h32v11H8zM8 32h32v11H8z" fill="#FBE9D3"/><path d="M14 11.500h1M14 24.500h1M14 37.500h1M22 11.500h12M22 24.500h12M22 37.500h12" fill="none"/>`,
 file:`<path d="M11 4h18l9 9v31H11z" fill="#fff"/><path d="M29 4v9h9M17 22h15M17 29h15M17 36h9" fill="none"/>`,
 queue:`<path d="M4 16h10v16H4zM19 16h10v16H19zM34 16h10v16H34z" fill="#F3E7C4"/><path d="M8 40h30M33 36l5 4-5 4" fill="none"/>`,
 stack:`<path d="M15 5h26v28H15z" fill="#fff"/><path d="M11 10h26v28H11z" fill="#fff"/><path d="M7 15h26v28H7z" fill="#DCE9F9"/><path d="M13 23h14M13 30h14" fill="none"/>`,
 screen:`<path d="M4 7h40v27H4z" fill="#BFE3EE"/><path d="M24 34v8M14 42h20M10 28l9-10 7 7 5-5 8 8" fill="none"/>`,
 camera:`<path d="M5 14h9l4-6h12l4 6h9v27H5z" fill="#E3ECEE"/><circle cx="24" cy="27" r="9" fill="#BFE3EE"/>`,
 book:`<path d="M24 11C19 7 12 6 5 7v31c7-1 14 0 19 4 5-4 12-5 19-4V7c-7-1-14 0-19 4z" fill="#fff"/><path d="M24 11v31" fill="none"/>`,
 map:`<path d="M5 11l12-5 14 5 12-5v31l-12 5-14-5-12 5z" fill="#DDF1E4"/><path d="M17 6v31M31 11v31" fill="none"/>`,
 clock:`<circle cx="24" cy="24" r="18" fill="#fff"/><path d="M24 13v11l8 5" fill="none"/>`,
 bell:`<path d="M10 34c4-4 4-8 4-14a10 10 0 0 1 20 0c0 6 0 10 4 14z" fill="#F2B544"/><path d="M20 39a4 4 0 0 0 8 0" fill="none"/>`,
 truck:`<path d="M3 12h25v23H3z" fill="#C9761A"/><path d="M28 19h9l8 8v8H28z" fill="#FBE9D3"/><circle cx="12" cy="37" r="5" fill="#fff"/><circle cx="36" cy="37" r="5" fill="#fff"/>`,
 box:`<path d="M6 15h36v28H6z" fill="#E6C79C"/><path d="M6 15l5-9h26l5 9M24 6v18" fill="none"/>`,
 key:`<circle cx="15" cy="24" r="10" fill="#F2B544"/><circle cx="13" cy="24" r="3" fill="#fff"/><path d="M25 24h19M38 24v7M32 24v5" fill="none"/>`,
 door:`<path d="M11 5h26v38H11z" fill="#C99B66"/><circle cx="31" cy="25" r="2" fill="#fff"/><path d="M5 43h38" fill="none"/>`,
 pen:`<path d="M6 42l3-11L34 6l8 8-25 25z" fill="#F2B544"/><path d="M29 11l8 8M6 42l5-2" fill="none"/>`,
 scissors:`<path d="M14 32L36 6M34 32L12 6" fill="none"/><circle cx="12" cy="37" r="6" fill="#FBE9D3"/><circle cx="36" cy="37" r="6" fill="#FBE9D3"/>`,
 scale:`<path d="M24 6v36M13 42h22M8 13h32" fill="none"/><path d="M2 27l6-14 6 14zM34 27l6-14 6 14z" fill="#FBE9D3"/>`,
 phone:`<path d="M13 3h22v42H13z" fill="#fff"/><path d="M13 9h22v27H13z" fill="#BFE3EE"/><path d="M22 41h4" fill="none"/>`,
 note:`<path d="M7 6h34v24L30 42H7z" fill="#FFF1A8"/><path d="M41 30H30v12M14 16h20M14 24h13" fill="none"/>`,
 stamp:`<path d="M19 6h10v10l-2 10h-6l-2-10z" fill="#C99B66"/><path d="M9 26h30v9H9z" fill="#C93410"/><path d="M7 42h34" fill="none"/>`,
 pot:`<path d="M8 19h32v17a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#E3ECEE"/><path d="M4 19h40M17 12c-3-3 3-4 0-8M26 12c-3-3 3-4 0-8" fill="none"/>`,
 glass:`<circle cx="20" cy="20" r="13" fill="#BFE3EE"/><path d="M30 30l13 13" fill="none"/>`,
 tray:`<path d="M5 24l7-15h24l7 15v17H5z" fill="#FBE9D3"/><path d="M5 24h11l3 6h10l3-6h11" fill="none"/>`,
 paint:`<path d="M8 6h28v11H8z" fill="#2E8B57"/><path d="M36 11h6v11H24v7" fill="none"/><path d="M20 29h8v15h-8z" fill="#C99B66"/>`,
 frame:`<path d="M4 6h40v36H4z" fill="#C99B66"/><path d="M10 12h28v24H10z" fill="#DDF1E4"/><path d="M10 31l9-9 7 7 4-4 8 8" fill="none"/>`,
 ruler:`<path d="M4 33L33 4l11 11-29 29z" fill="#F2B544"/><path d="M12 25l4 4M18 19l6 6M24 13l4 4" fill="none"/>`,
 brick:`<path d="M4 10h40v28H4z" fill="#E9A58E"/><path d="M4 19h40M4 29h40M18 10v9M32 10v9M11 19v10M25 19v10M38 19v10M18 29v9M32 29v9" fill="none"/>`,
 lock:`<path d="M9 21h30v22H9z" fill="#F2B544"/><path d="M15 21v-6a9 9 0 0 1 18 0v6M24 29v6" fill="none"/>`,
 trash:`<path d="M11 14h26l-3 30H14z" fill="#E3ECEE"/><path d="M7 14h34M19 14V7h10v7M20 21l1 16M28 21l-1 16" fill="none"/>`,
 flag:`<path d="M12 4v41" fill="none"/><path d="M12 6h27l-7 9 7 9H12z" fill="#C93410"/>`,
};
const icon=n=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" ${s2}>${ICON[n]}</svg>`;
const guess=w=>w.type==='actor'?'person':w.type==='database'?'disk':w.type==='queue'?'queue':/서버|server|API|服务器|サーバー/i.test(w.name)?'server':/스레드|작업자|thread|worker|线程|スレッド/i.test(w.name+w.code)?'worker':/창$|창 |대화상자|dialog|window|窗口|对话框|ウィンドウ|ダイアログ/i.test(w.name)?'window':/파일|file|文件|ファイル/i.test(w.name)?'file':/기록|undo|stack|기억|历史|履歴/i.test(w.name)?'stack':/캔버스|화면|뷰|view|canvas|screen|画面|画布|キャンバス/i.test(w.name)?'screen':'part';

// ── 화면
const MODES=[['play','직접 움직이기'],['cuts','그림으로 보기'],['time','시간 비교'],['like','비유'],['fork','갈림길']];
const KINDS=['stop','run','free','bg','user','none'];
function view({d,el,rich,codeBox,pics,figure,tone=()=>null}){
 const S=d.story,G=parse(d.source),uri=s=>'data:image/svg+xml,'+encodeURIComponent(s);
 const img=(s,alt,c)=>{const i=new Image();i.src=uri(s);i.alt=alt||'';if(c)i.className=c;return i};
 const say=(t,c,s)=>el(t,c,...rich(s)),still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 function play(){
  const cards={},row=el('div','s-who'),NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg'),dot=el('i','s-dot');svg.setAttribute('aria-hidden','true');row.append(svg);
  for(const w of Object.values(G.who)){const c=el('div','s-card',img(icon(S.icons?.[w.id]||guess(w))),el('b','',w.name),w.code?el('span','',w.code):null);cards[w.id]=c;row.append(c)}
  row.append(dot);dot.hidden=true;
  const now=el('div','s-now'),btns=el('div','s-btns'),hint=el('p','s-hint'),scr=el('div','s-screen'),log=el('ol','s-log'),box=el('div','s-play',el('div','',row,hint,btns,now),el('div','',el('h4','','지금 화면'),scr,el('h4','','지나온 순서'),log));now.setAttribute('aria-live','polite');log.tabIndex=0;
  let gen,next,auto,timer,shown,line;
  const isUser=x=>x?.t==='msg'&&G.who[x.from].type==='actor';
  const button=(t,f,c)=>{const b=el('button','btn'+(c?' '+c:''),t);b.type='button';b.onclick=f;return b};
  const center=e=>{const a=row.getBoundingClientRect(),r=e.getBoundingClientRect();return[(r.left+r.right)/2-a.left,(r.top+r.bottom)/2-a.top,r.width/2,r.height/2]};
  function wire(){svg.replaceChildren();if(!line||!row.offsetParent)return;const A=center(cards[line.from]),B=center(cards[line.to]);
   const k=document.createElementNS(NS,'path');let p,e,q;
   if(line.from===line.to){const x=A[0],y=A[1]-A[3];p=`M${x-14} ${y}v-9h28v5`;e=[x+14,y];q=[x+14,y-9]}
   else{const dx=B[0]-A[0],dy=B[1]-A[1],edge=(c,s)=>{const t=Math.min(Math.abs(dx)?c[2]/Math.abs(dx):9,Math.abs(dy)?c[3]/Math.abs(dy):9);return[c[0]+s*dx*t,c[1]+s*dy*t]};
    // 한 줄에 놓인 카드 사이를 지날 때는 위로 돌아간다
    if(Math.abs(dy)<8&&Math.abs(dx)>A[2]+B[2]+40){const y=Math.min(A[1]-A[3],B[1]-B[3]);p=`M${A[0]} ${y}v-12H${B[0]}v8`;e=[B[0],y];q=[B[0],y-12]}
    else{const a=edge(A,1),b=edge(B,-1);p=`M${a}L${b}`;e=b;q=a}}
   k.setAttribute('d',p);k.setAttribute('class',line.back?'back':'');svg.append(k);const t=Math.atan2(e[1]-q[1],e[0]-q[0]),h=document.createElementNS(NS,'polygon'),v=o=>(e[0]-10*Math.cos(t+o))+','+(e[1]-10*Math.sin(t+o));h.setAttribute('points',e+' '+v(.5)+' '+v(-.5));svg.append(h);return k}
  function screen(n){const c=[...S.cuts].sort((a,b)=>a.at-b.at).filter(c=>c.at<=n).pop()||S.cuts[0];if(shown!==c){shown=c;scr.replaceChildren(img(pic(c.pic,pics),c.title),el('p','',c.title))}}
  function step(k){clearTimeout(timer);const x=next.value;
   if(x.t==='msg'){line=x;for(const i in cards)cards[i].classList.toggle('on',i===x.from||i===x.to);
    const a=G.who[x.from].name,b=G.who[x.to].name,r=d.refs[(S.code?.[x.n-1]||0)-1];
    now.replaceChildren(el('div','path',(x.from===x.to?a+' (스스로)':a+' → '+b)+(x.back?' · 대답':x.async?' · 맡기고 기다리지 않음':''),tone(x.text)),el('p','s-say',x.text),...(r?[codeBox(r)]:[]));
    log.append(el('li','',el('b','',x.from===x.to?a:a+' → '+b),' '+x.text,tone(x.text)||''));screen(x.n);const w=wire();
    if(w&&!still()){dot.hidden=false;const len=w.getTotalLength(),t0=performance.now(),me=x;const go=t=>{const q=Math.min(1,(t-t0)/600);if(!dot.isConnected||line!==me)return;const p=w.getPointAtLength(len*q);dot.style.transform=`translate(${p.x-7}px,${p.y-7}px)`;q<1?requestAnimationFrame(go):dot.hidden=true};requestAnimationFrame(go)}}
   else if(x.t==='note'){log.append(el('li','s-note',x.text));if(!x.loop)now.replaceChildren(el('p','s-say',x.text))}
   else if(x.t==='ask')log.append(el('li','s-note','고른 경우: '+x.ways[k].label));
   log.scrollTop=log.scrollHeight;next=gen.next(k);
   if(next.done||next.value.t==='ask'||isUser(next.value))auto=false;
   if(auto)timer=setTimeout(()=>box.isConnected?step():(auto=false),x.t==='note'?500:1300);ctrl()}
  function ctrl(){const x=next.value,b=[];
   if(next.done){hint.textContent='끝났습니다. 다시 하면서 다른 경우를 골라 보세요.'}
   else if(x.t==='ask'){hint.textContent='어떤 경우를 볼까요?';x.ways.forEach((w,i)=>b.push(button(w.label,()=>{auto=true;step(i)},'go')))}
   else if(isUser(x)){hint.textContent='직접 할 차례입니다. 단추를 눌러 보세요.';b.push(button(x.text,()=>{auto=true;step()},'go'))}
   else if(auto){hint.textContent='프로그램이 일하는 중입니다. 실제보다 느리게 보여 줍니다.';b.push(button('잠깐 멈춤',()=>{auto=false;clearTimeout(timer);ctrl()}))}
   else{hint.textContent=log.children.length?'프로그램이 할 차례입니다.':'단추를 누르면 시작합니다.';b.push(button(log.children.length?'이어서 보기':'시작',()=>{auto=true;step()},'go'),button('한 단계만',()=>step()))}
   if(log.children.length)b.push(button('처음부터',reset));btns.replaceChildren(...b);box.dataset.state=next.done?'end':x.t}
  function reset(){clearTimeout(timer);auto=false;gen=walk(G.items);next=gen.next();line=null;shown=null;svg.replaceChildren();dot.hidden=true;log.replaceChildren();for(const i in cards)cards[i].classList.remove('on');now.replaceChildren(el('p','s-say','아직 아무 일도 일어나지 않았습니다.'));screen(0);ctrl()}
  new ResizeObserver(wire).observe(row);reset();return box}
 const cuts=()=>el('ol','s-cuts',...S.cuts.map((c,i)=>el('li','',img(pic(c.pic,pics),c.title),el('h4','',(i+1)+'. '+c.title),say('p','',c.text))));
 const time=()=>el('div','s-time',...S.time.rows.flatMap(r=>[el('h4','',r.name),...r.lanes.map(([n,parts])=>{const sum=parts.reduce((a,p)=>a+p[1],0);return el('div','s-lane',el('span','',n),el('div','s-bar',...parts.map(([k,w,t])=>{const b=el('b',k,t||'');b.style.flex=w/sum*100+' 1 0';return b})))})]),say('p','',S.time.note),el('p','count','막대 길이는 순서를 보여 주려는 것이고 잰 시간이 아닙니다. 빨강은 화면이 멈춘 때, 초록은 화면이 일하는 때, 옅은 초록은 자유롭게 쓸 수 있는 때, 주황은 뒤에서 하는 일, 파랑은 사람이 하는 일입니다.'));
 const like=()=>el('div','',say('p','',S.like.intro),el('div','s-like',...S.like.cards.map(([i,t,x])=>el('div','',img(icon(i)),el('h4','',t),say('p','',x)))));
 const fork=()=>el('div','s-fork',...S.fork.rows.flatMap(([q,y,r],i)=>[el('div','ask',q),el('div','yes',y+' →'),say('div','res',r),el('div','no',(S.fork.no?.[i]||'아니요')+' ↓')]),el('div','ask last',...rich(S.fork.last)));
 const make={play,cuts,time,like,fork},bar=el('div','flows'),body=el('div','story');bar.setAttribute('role','group');bar.setAttribute('aria-label','보는 방식 고르기');
 const list=[...MODES,['uml','시퀀스 그림'],['all','모두 펼치기']],btn={};
 const sec=(k,n)=>el('section','',el('h3','',n),k==='uml'?el('div','',...figure()):make[k]());
 function show(m){if(!btn[m])m='play';for(const k in btn)btn[k].setAttribute('aria-pressed',k===m);body.replaceChildren(...(m==='all'?[...MODES,['uml','시퀀스 그림']].map(x=>sec(...x)):[m==='uml'?el('div','',...figure()):make[m]()]));body.dataset.mode=m}
 list.forEach(([k,n])=>{const b=el('button','',n);b.type='button';b.onclick=()=>show(k);btn[k]=b;bar.append(b)});show('play');
 return{el:el('div','',bar,body),show}}

// ── 글 검사. 도구가 build할 때 부른다
function check(d,src,pics){const e=[],S=d.story;let G;try{G=parse(src)}catch(x){return['시퀀스 원본: '+x.message]}
 if(!S)return['story가 없습니다. 직접 움직이기, 컷 그림, 시간 비교, 비유, 갈림길에 쓸 내용을 적으세요'];
 if(!Object.values(G.who).some(w=>w.type==='actor'))e.push('actor가 없습니다. 누가 시작하는지 적어야 직접 눌러 볼 수 있습니다');
 if(S.code?.length!==G.count)e.push(`story.code는 화살표마다 하나씩 ${G.count}개여야 합니다 (지금 ${S.code?.length??0}개)`);
 (S.code||[]).forEach((c,i)=>{if(!(c>=0&&c<=d.refs.length))e.push(`story.code ${i+1}번째: refs에 ${c}번이 없습니다`)});
 for(const[k,n]of Object.entries(S.icons||{})){if(!G.who[k])e.push('story.icons: 없는 참여자 '+k);if(!ICON[n])e.push('story.icons: 없는 그림 '+n)}
 if(!(S.cuts?.length>=3&&S.cuts.length<=6))e.push('story.cuts는 3~6컷이어야 합니다');
 for(const c of S.cuts||[]){if(!c.title||!c.text)e.push('story.cuts: title과 text가 필요합니다');if(!(c.at>=0&&c.at<=G.count))e.push('story.cuts at: 없는 화살표 번호 '+c.at);try{pic(c.pic||'?',pics)}catch(x){e.push('story.cuts '+c.title+': '+x.message)}}
 if(!(S.time?.rows?.length>=2)||!S.time.note)e.push('story.time에는 비교할 두 경우(rows)와 note가 필요합니다');
 for(const r of S.time?.rows||[])for(const[n,p]of r.lanes)for(const[k,w]of p)if(!KINDS.includes(k)||!(w>0))e.push(`story.time ${r.name}/${n}: 막대는 [${KINDS.join('|')}, 길이, 글]입니다`);
 if(!S.like?.intro||!(S.like.cards?.length>=2))e.push('story.like에는 intro와 카드 두 장 이상이 필요합니다');for(const[i]of S.like?.cards||[])if(!ICON[i])e.push('story.like: 없는 그림 '+i);
 if(!S.fork?.rows?.length||!S.fork.last)e.push('story.fork에는 rows와 last가 필요합니다');
 return e}
return{parse,walk,pic,icon,check,view,pictures:Object.keys(PIC),icons:Object.keys(ICON)}})();
