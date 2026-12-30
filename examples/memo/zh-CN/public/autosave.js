// 停止输入后保存。失败时最多再试两次
export const WAIT = 600, RETRY_WAIT = 2000, RETRIES = 2;

export class AutoSave {
  state = 'saved';
  timer = 0;
  tries = 0;

  constructor(save, show) { this.save = save; this.show = show; }

  set(state) { this.state = state; this.show(state); }

  // 每打一个字调用一次。取消之前的预约，从头开始数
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
      // 保存期间又写了就是 waiting，所以不去改它
      if (this.state === 'saving') this.set('saved');
    } catch {
      if (this.state !== 'saving') return;
      if (this.tries++ < RETRIES) { this.set('retry'); this.later(RETRY_WAIT); }
      else this.set('failed');
    }
  }
}
