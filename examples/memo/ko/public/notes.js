// 메모의 종류. toJSON의 모양이 그대로 notes.json에 저장된다
export class Note {
  constructor({ id = crypto.randomUUID(), title = '', updated = Date.now() } = {}) {
    this.id = id;
    this.title = title;
    this.updated = updated;
  }
  // 찾기에 쓰는 글. 종류마다 더할 것이 있으면 덧붙인다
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
// 모르는 종류는 글 메모로 연다
export const fromJSON = raw => new (KINDS[raw.kind] || TextNote)(raw);
