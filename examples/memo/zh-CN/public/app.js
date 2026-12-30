// 记事本画面。接收输入并修改笔记，保存交给 AutoSave
import { TextNote, TodoNote, fromJSON } from './notes.js';
import { AutoSave } from './autosave.js';
import { search } from './search.js';

const $ = id => document.getElementById(id);
const SEARCH_WAIT = 150, UNDO_WAIT = 5000;
const LABELS = { saved: '已保存', waiting: '输入中', saving: '保存中', retry: '正在重试', failed: '保存失败' };

let notes = [], current = null, removed = null;
let searchTimer = 0, undoTimer = 0;

const saver = new AutoSave(async () => {
  const res = await fetch('/api/notes', { method: 'PUT', body: JSON.stringify(notes) });
  if (!res.ok) throw new Error(`保存失败 ${res.status}`);
}, state => { $('state').textContent = LABELS[state]; $('state').dataset.state = state; });

function drawList() {
  const found = search(notes, $('search').value);
  $('list').replaceChildren(...found.map(note => {
    const li = document.createElement('li');
    li.textContent = note.title || '无标题';
    li.className = note === current ? 'on' : '';
    li.onclick = () => open(note);
    return li;
  }));
  $('empty').hidden = found.length > 0;
}

function open(note) {
  current = note;
  $('editor').hidden = !note;
  $('title').value = note?.title ?? '';
  $('body').value = note instanceof TodoNote
    ? note.items.map(i => (i.done ? '[x] ' : '[ ] ') + i.label).join('\n')
    : note?.body ?? '';
  drawList();
}

function typed() {
  current.title = $('title').value;
  if (current instanceof TodoNote) {
    current.items = $('body').value.split('\n').filter(Boolean)
      .map(line => ({ done: line.startsWith('[x]'), label: line.replace(/^\[[ x]\] ?/, '') }));
  } else current.body = $('body').value;
  current.touch();
  drawList();
  saver.changed();
}

function create(Kind) {
  const note = new Kind();
  notes.push(note);
  $('search').value = '';
  open(note);
  $('title').focus();
  saver.changed();
}

// 马上删除，只记住一条，以便在 5 秒内撤销
function remove() {
  removed = current;
  notes = notes.filter(n => n !== removed);
  open(null);
  $('undo').hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(forget, UNDO_WAIT);
  saver.changed();
}

function forget() { removed = null; $('undo').hidden = true; }

function undo() {
  const note = removed;
  clearTimeout(undoTimer);
  forget();
  notes.push(note);
  open(note);
  saver.changed();
}

$('title').oninput = $('body').oninput = typed;
$('new-text').onclick = () => create(TextNote);
$('new-todo').onclick = () => create(TodoNote);
$('remove').onclick = remove;
$('undo-button').onclick = undo;
$('search').oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(drawList, SEARCH_WAIT); };

notes = (await (await fetch('/api/notes')).json()).map(fromJSON);
drawList();
