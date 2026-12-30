# code-atlas

[English](README.md) · [한국어](README.ko.md) · [简体中文](README.zh-CN.md) · **日本語**

見慣れないコードベースを、人が理解しレビューできる**動作マップ**（HTML ファイル 1 つ）にする Claude Code スキルです。

![全体マップで流れを 1 ステップずつたどる様子](docs/images/ja/map.gif)

図はすべて自分の PC の中で描きます。コードを外部のレンダリングサービスに送ることはなく、結果はインターネットなしで開けます。

マップは日本語、英語、韓国語、中国語（簡体字）で作れます。Claude に話しかけた言語で作られ、別の言語を頼むこともできます。

## インストール

Git、Node.js、Chrome または Edge が必要です。

```sh
git clone https://github.com/dkdk8249/code-atlas "$HOME/.claude/skills/code-atlas"
```

```sh
node "$HOME/.claude/skills/code-atlas/scripts/atlas.mjs" setup
```

`setup` は、図を描くツールと、学習コースで使う [codebase-to-course](https://github.com/zarazhangrui/codebase-to-course) スキルを一緒にインストールします。すでにあるものは上書きしません。codebase-to-course は別の作者のスキルで、ライセンスの表示がありません。そのため、このリポジトリにはコピーせず、インストール時に元のリポジトリから確認済みのバージョンを取得します。

## 使い方

プロジェクトを開いた Claude Code で、次のように入力します。

- `/code-atlas`: 全体のマップを作成。すでにあれば更新
- `/code-atlas 詳しく見る <流れ・図・ファイル>`: 一部分をさらに詳しく見る
- `/code-atlas レビュー <対象>`: 一部分の問題を、根拠となるコードと一緒に探す
- `/code-atlas 変更 [コミット範囲]`: コミットで追加・変更・削除された場所を色で強調。範囲がなければ最後のコミット

結果は `<プロジェクト>/docs/code-atlas/index.html` です。**プロジェクトのソースコードが含まれている**ので、共有するときは注意してください。

## 出力の例

以下の画面はすべて、小さなメモ帳のサンプル（[examples/memo](examples/memo/README.ja.md)）から作った実際の結果です。このメモ帳には保存ボタンがなく、入力をやめて 0.6 秒たつと自動で保存します。

### 全体マップ

一番上のアニメーションです。流れを選んで「次へ」を押すと、コードがどこを通るかをたどれます。各ステップに実際のコードが表示されます。

### 機能ごとの詳細

機能ごとに、マップ、シーケンス、7 種類の図、学習コース、レビューが 1 つの画面にまとまります。

![1 つの機能のマップ、シーケンス、図の一覧、学習コースを順に見る様子](docs/images/ja/feature.gif)

### 7 種類の図

図はそれぞれ 1 つの問いに答えます。

**流れ**（Mermaid）：何がどこを通るのか

![フローチャート](docs/images/ja/diagram-flow.png)

**順序**（PlantUML シーケンス図）：誰がどの順番で動くのか

![シーケンス図](docs/images/ja/diagram-sequence.png)

**複雑な分岐**（PlantUML アクティビティ図）：どこで分かれ、どう終わるのか

![アクティビティ図](docs/images/ja/diagram-activity.png)

**継承関係**（nomnoml）：何を受け継ぎ、何を加えるのか

![継承の図](docs/images/ja/diagram-inherit.png)

**データ構造**（DBML）：ファイルやテーブルに何が入っているのか

![データ構造の図](docs/images/ja/diagram-data.png)

**状態**（Mermaid 状態遷移図）：いつ、どの状態に変わるのか

![状態遷移図](docs/images/ja/diagram-state.png)

**タイミング**（WaveDrom）：時間がどう重なるのか

![タイミング図](docs/images/ja/diagram-timing.png)

### シーケンスの別の見方

シーケンス図に慣れていない人のために、同じ順序をさらに 5 つの方法で見せます。

**自分で動かす**：ボタンを押すと 1 ステップずつ進み、分岐ではどの場合を見るか選びます。

![シーケンスを 1 ステップずつ進める様子](docs/images/ja/sequence-play.gif)

**絵で見る**：その時々にユーザーが見ている画面です。

![5 コマの絵](docs/images/ja/sequence-cuts.png)

**時間の比較**：別のやり方と比べて、何を待つのかを見ます。コードにないやり方には「（仮）」と付きます。

![2 つのやり方の時間バー](docs/images/ja/sequence-time.png)

**たとえ**：日常の出来事にたとえます。

![たとえのカード](docs/images/ja/sequence-like.png)

**分かれ道**：結果がいつ変わるのかを見ます。

![質問をたどって結果に進む分かれ道](docs/images/ja/sequence-fork.png)

### 学習コース

部品どうしの会話、コードの解説、クイズで学びます。画面は codebase-to-course のものを使います。

![会話を進めてクイズに答える様子](docs/images/ja/course.gif)

### レビュー

問題ごとに、何が起きるか、なぜ起きるか、確認方法、直す方向、根拠となるコードが付きます。

![開いたレビュー項目](docs/images/ja/review.png)

### コミットの変更

コミットが何を変えたかを色で示します。緑は追加、青は変更、赤は削除です。変更された行は元の行のすぐ下に表示され、変わった文字は濃い色になります。すべての変更に説明か、省いた理由を書かないとマップは完成しません。

![変更の前と後、追加された行が緑で示されたコード](docs/images/ja/change.png)

同じ色がマップ、各ステップのコード、図にも表示されます。「強調をオフ」を押すと通常の画面に戻ります。

![変わった部品と矢印に色が付いたマップ](docs/images/ja/change-map.png)

![新しい分岐が緑、変わった分岐が青で示された図](docs/images/ja/change-diagram.png)

この画面は、メモ帳サンプルのコピーに試しのコミットを 1 つ加えて撮影しました。
