// メモの種類。toJSON の形がそのまま notes.json に保存される
export class Note {
  constructor({ id = crypto.randomUUID(), title = '', updated = Date.now() } = {}) {
    this.id = id;
    this.title = title;
    this.updated = updated;
  }
  // 検索に使う文字。メモごとに足すものがあれば足す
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
// 知らない種類は文章メモとして開く
export const fromJSON = raw => new (KINDS[raw.kind] || TextNote)(raw);
