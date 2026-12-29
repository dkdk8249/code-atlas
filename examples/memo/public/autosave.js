// 쓰기를 멈추면 저장한다. 실패하면 두 번까지 다시 해 본다
export const WAIT = 600, RETRY_WAIT = 2000, RETRIES = 2;

export class AutoSave {
  state = 'saved';
  timer = 0;
  tries = 0;

  constructor(save, show) { this.save = save; this.show = show; }

  set(state) { this.state = state; this.show(state); }

  // 글자를 칠 때마다 불린다. 앞의 예약을 지우고 처음부터 다시 센다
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
      // 저장하는 동안 또 썼으면 waiting이므로 건드리지 않는다
      if (this.state === 'saving') this.set('saved');
    } catch {
      if (this.state !== 'saving') return;
      if (this.tries++ < RETRIES) { this.set('retry'); this.later(RETRY_WAIT); }
      else this.set('failed');
    }
  }
}
