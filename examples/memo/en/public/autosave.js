// Saves when typing stops. On failure, tries up to two more times
export const WAIT = 600, RETRY_WAIT = 2000, RETRIES = 2;

export class AutoSave {
  state = 'saved';
  timer = 0;
  tries = 0;

  constructor(save, show) { this.save = save; this.show = show; }

  set(state) { this.state = state; this.show(state); }

  // Called on every letter. Drops the last timer and counts from the start
  changed() {
    this.tries = 0;
    this.set('waiting');
    this.later(WAIT);
  }

  later(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), ms);
  }

  async run() {
    this.set('saving');
    try {
      await this.save();
      // If you typed while saving, the state is waiting, so leave it alone
      if (this.state === 'saving') this.set('saved');
    } catch {
      if (this.state !== 'saving') return;
      if (this.tries++ < RETRIES) { this.set('retry'); this.later(RETRY_WAIT); }
      else this.set('failed');
    }
  }
}
