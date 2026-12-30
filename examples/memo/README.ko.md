# 메모장 예제

[English](README.md) · **한국어** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

code-atlas의 결과를 보여 주려고 만든 작은 프로그램입니다. 따로 설치할 것 없이 Node.js로 돌아갑니다.

![메모장 화면](../../docs/images/ko/example-app.png)

프로그램 실행(http://localhost:4170):

```sh
node ko/server.js
```

작동 지도 만들기. 끝나면 `ko/docs/code-atlas/index.html`을 엽니다. 먼저 code-atlas의 `setup`을 마쳐야 합니다.

```sh
node build-map.mjs ko
```

이 프로그램에는 저장이 겹치는 문제처럼 고치지 않은 것이 있습니다. 리뷰 화면이 어떻게 나오는지 보여 주기 위해 남겨 두었습니다.
