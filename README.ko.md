# code-atlas

[English](README.md) · **한국어** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

낯선 코드베이스를 사람이 이해하고 검토할 수 있게 **작동 지도** HTML 한 파일로 만들어 주는 Claude Code 스킬입니다.

![전체 지도에서 흐름을 한 단계씩 따라가는 모습](docs/images/ko/map.gif)

그림은 모두 PC 안에서 그립니다. 코드를 외부 렌더링 서비스로 보내지 않고, 결과도 인터넷 없이 열립니다.

지도는 한국어, 영어, 중국어(간체), 일본어로 만들 수 있습니다. Claude에게 말한 언어로 나오고, 다른 언어로 만들어 달라고 해도 됩니다.

## 설치

Git, Node.js, Chrome 또는 Edge가 필요합니다.

```sh
git clone https://github.com/dkdk8249/code-atlas "$HOME/.claude/skills/code-atlas"
```

```sh
node "$HOME/.claude/skills/code-atlas/scripts/atlas.mjs" setup
```

`setup`은 그림 도구와, 학습 코스에 쓰는 [codebase-to-course](https://github.com/zarazhangrui/codebase-to-course) 스킬을 함께 설치합니다. 이미 있는 것은 덮어쓰지 않습니다. codebase-to-course는 다른 사람이 만든 스킬이고 라이선스 표시가 없어서, 이 저장소에 복사하지 않고 설치할 때 원래 저장소에서 확인된 버전을 받습니다.

## 쓰기

프로젝트를 연 Claude Code에 이렇게 입력합니다.

- `/code-atlas`: 전체 지도 만들기. 이미 있으면 갱신
- `/code-atlas 깊이 보기 <흐름·그림·파일>`: 한 부분을 더 자세히 보기
- `/code-atlas 리뷰 <대상>`: 한 부분의 문제를 근거 코드와 함께 찾기
- `/code-atlas 변경 [커밋 범위]`: 커밋에서 추가·수정·삭제된 곳을 강조색으로 보기. 범위가 없으면 마지막 커밋

결과는 `<프로젝트>/docs/code-atlas/index.html`입니다. **프로젝트의 소스 코드가 들어 있으니** 공유할 때 주의하세요.

## 이렇게 나옵니다

아래 화면은 모두 작은 메모장 예제([examples/memo](examples/memo/README.ko.md))로 만든 실제 결과입니다. 저장 단추가 없고, 쓰기를 멈추면 0.6초 뒤에 스스로 저장하는 프로그램입니다.

### 전체 지도

맨 위의 움직이는 그림입니다. 흐름을 고르고 "다음"을 누르면 코드가 어디를 지나가는지 따라가고, 단계마다 실제 코드가 나옵니다.

### 기능별 상세

기능마다 자기 지도, 시퀀스, 일곱 가지 그림, 학습 코스, 리뷰가 한 화면에 모입니다.

![기능 하나의 지도, 시퀀스, 그림 목록, 학습 코스를 차례로 보는 모습](docs/images/ko/feature.gif)

### 일곱 가지 그림

그림마다 질문 하나에 답합니다.

**흐름** (Mermaid): 무엇이 어디를 거쳐 가나

![흐름도](docs/images/ko/diagram-flow.png)

**순서** (PlantUML 시퀀스): 누가 차례로 일하나

![시퀀스 그림](docs/images/ko/diagram-sequence.png)

**복잡한 갈래** (PlantUML 액티비티): 어디서 갈라지고 어떻게 끝나나

![액티비티 그림](docs/images/ko/diagram-activity.png)

**상속 관계** (nomnoml): 무엇을 물려받고 무엇을 더하나

![상속 그림](docs/images/ko/diagram-inherit.png)

**자료 구조** (DBML): 파일이나 표에 무엇이 들어 있나

![자료 구조 그림](docs/images/ko/diagram-data.png)

**상태** (Mermaid 상태도): 언제 무엇으로 바뀌나

![상태도](docs/images/ko/diagram-state.png)

**타이밍** (WaveDrom): 때가 어떻게 겹치나

![타이밍 그림](docs/images/ko/diagram-timing.png)

### 시퀀스를 보는 다른 방법

시퀀스 그림이 낯선 사람을 위해 같은 순서를 다섯 가지로 더 보여 줍니다.

**직접 움직이기**: 단추를 누르면 한 단계씩 진행되고, 갈라지는 곳에서는 경우를 고릅니다.

![시퀀스를 한 단계씩 움직이는 모습](docs/images/ko/sequence-play.gif)

**그림으로 보기**: 그때마다 사용자가 보는 화면입니다.

![컷 그림 다섯 장](docs/images/ko/sequence-cuts.png)

**시간 비교**: 다른 방식과 견주어 무엇을 기다리는지 봅니다. 코드에 없는 방식에는 "(가상)"이 붙습니다.

![두 방식의 시간 막대](docs/images/ko/sequence-time.png)

**비유**: 일상의 일에 빗댑니다.

![비유 카드](docs/images/ko/sequence-like.png)

**갈림길**: 결과가 언제 달라지는지 봅니다.

![질문을 따라 내려가는 갈림길](docs/images/ko/sequence-fork.png)

### 학습 코스

부품끼리 나누는 대화, 코드 풀이, 퀴즈로 배웁니다. 화면은 codebase-to-course의 것을 씁니다.

![대화를 넘기고 퀴즈를 푸는 모습](docs/images/ko/course.gif)

### 리뷰

문제마다 무슨 일이 생기는지, 왜 그런지, 확인하는 방법, 고치는 방향, 근거 코드가 붙습니다.

![펼친 리뷰 항목](docs/images/ko/review.png)

### 커밋 변경분

커밋이 무엇을 바꿨는지 강조색으로 보여 줍니다. 초록은 추가, 파랑은 수정, 빨강은 삭제입니다. 수정된 줄은 옛 줄 바로 아래에 나오고 달라진 글자가 더 진합니다. 모든 변경을 설명하거나 뺀 이유를 적어야 지도가 완성됩니다.

![변경 전과 후, 추가된 줄이 초록으로 표시된 코드](docs/images/ko/change.png)

같은 색이 지도, 단계별 코드, 그림에도 나옵니다. "강조 끄기"를 누르면 평소 화면이 됩니다.

![바뀐 부품과 화살표에 색이 칠해진 지도](docs/images/ko/change-map.png)

![새로 생긴 갈래가 초록, 바뀐 갈래가 파랑으로 표시된 그림](docs/images/ko/change-diagram.png)

이 화면은 메모장 예제의 사본에 시험 삼아 고친 커밋을 하나 만들어 찍었습니다.
