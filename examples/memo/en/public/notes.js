// Kinds of note. What toJSON returns is what notes.json stores
export class Note {
  constructor({ id = crypto.randomUUID(), title = '', updated = Date.now() } = {}) {
    this.id = id;
    this.title = title;
    this.updated = updated;
  }
  // The text to search. Each kind adds its own if it has more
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
// An unknown kind opens as a text note
export const fromJSON = raw => new (KINDS[raw.kind] || TextNote)(raw);
