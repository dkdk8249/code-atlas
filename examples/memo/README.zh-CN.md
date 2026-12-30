# 记事本示例

[English](README.md) · [한국어](README.ko.md) · **简体中文** · [日本語](README.ja.md)

为展示 code-atlas 的结果而制作的小程序。只需 Node.js 即可运行，无需安装其他东西。

![记事本画面](../../docs/images/zh-CN/example-app.png)

运行程序（http://localhost:4170）：

```sh
node zh-CN/server.js
```

生成运行地图，完成后打开 `zh-CN/docs/code-atlas/index.html`。请先完成 code-atlas 的 `setup`。

```sh
node build-map.mjs zh-CN
```

程序中特意保留了一些未修复的问题，例如保存操作重叠，用来展示审查页面的样子。
