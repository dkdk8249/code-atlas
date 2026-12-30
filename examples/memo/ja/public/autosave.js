// 入力が止まったら保存する。失敗したらあと 2 回まで試す
export const WAIT = 600, RETRY_WAIT = 2000, RETRIES = 2;

export class AutoSave {
  state = 'saved';
  timer = 0;
  tries = 0;

  constructor(save, show) { this.save = save; this.show = show; }

  set(state) { this.state = state; this.show(state); }

  // 文字を打つたびに呼ぶ。前の予約を消して最初から数える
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
      // 保存中にまた書いていたら waiting なので触らない
      if (this.state === 'saving') this.set('saved');
    } catch {
      if (this.state !== 'saving') return;
      if (this.tries++ < RETRIES) { this.set('retry'); this.later(RETRY_WAIT); }
      else this.set('failed');
    }
  }
}
