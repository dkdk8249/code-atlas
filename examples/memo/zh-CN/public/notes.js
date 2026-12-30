// 笔记的种类。toJSON 的样子就是存进 notes.json 的样子
export class Note {
  constructor({ id = crypto.randomUUID(), title = '', updated = Date.now() } = {}) {
    this.id = id;
    this.title = title;
    this.updated = updated;
  }
  // 用于搜索的文字。每种笔记有要补充的就加上
  text() { return this.title; }
  touch() { this.updated = Date.now(); }
  toJSON() { return { kind: this.kind, id: this.id, title: this.title, updated: this.updated }; }
}

export class TextNote extends Note {
  kind = 'text';
  constructor(raw = {}) { super(raw); this.body = raw.body || ''; }
  text() { return `${this.title}\n${this.body}`; }
  toJSON() { return { ...super.toJSON(), body: this.body }; }
}

export class TodoNote extends Note {
  kind = 'todo';
  constructor(raw = {}) { super(raw); this.items = raw.items || []; }
  text() { return [this.title, ...this.items.map(i => i.label)].join('\n'); }
  toJSON() { return { ...super.toJSON(), items: this.items }; }
}

const KINDS = { text: TextNote, todo: TodoNote };
// 未知的种类作为文字笔记打开
export const fromJSON = raw => new (KINDS[raw.kind] || TextNote)(raw);
