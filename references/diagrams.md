# 그림 일곱 가지 쓰는 법

원본은 `diagrams/`에 두고 `atlas.json`에 이렇게 적는다.

```jsonc
{ "id": "order-save", "kind": "sequence", "src": "diagrams/order-save.puml",
  "question": "저장을 누르면 왜 잠깐 멈추나?",     // 제목은 질문으로
  "explain": "답을 먼저 두세 문장으로. 그림은 그 답을 보여 준다.",
  "legend": ["이 그림에서만 쓰는 색이나 기호의 뜻"],        // 선택. 기본 읽는 법은 화면에 이미 나온다
  "flows": ["save"],
  "refs": [{ "at": "src/Order.cpp:40-48", "note": "여기서 기다림" }] }
```

모든 그림에 통하는 것:

- 그림 하나가 질문 하나에 답한다. 상자가 15개를 넘으면 나누거나 덜 중요한 것을 뺀다.
- 이름은 "하는 일 + 코드 이름"으로 적는다. 한쪽만 있으면 이해가 안 되거나 코드를 못 찾는다.
- 갈림길과 중요한 화살표에는 근거가 있어야 한다. `refs`는 3~5곳이면 된다.
- 폭 1250px, 높이 1000px 안쪽을 목표로 한다. 더 넓으면 PC에서도 줄어들어 글자가 작아지고 `build`가 알려 준다. 넘으면 방향(LR/TB)을 바꾸거나 줄인다.
- 바탕은 어두운 화면에서도 흰색이다. 글자는 진하게, 색은 뜻이 있을 때만 두세 가지 쓴다.
- `build`가 문법 오류를 줄 번호와 함께 알려 준다.

## flow: Mermaid 흐름도 (`.mmd`)

전체 그림 한 장, 또는 자료가 여러 부품을 거쳐 가는 길에 쓴다.

```
flowchart TB
  U(["사용자"]) -->|"명령"| V["화면<br/><b>MainView</b>"]
  V --> D[("설계 데이터<br/><b>Design</b>")]
  D -->|"읽어서"| C["캔버스"]
  V -.->|"저장 없이 바로"| C
  classDef data fill:#DDF1E4,stroke:#2E8B57,color:#14202B
  class D data
```

글자는 `"…"`로 감싼다. 괄호나 `/`가 그냥 들어가면 문법으로 읽힌다. `end`를 상자 id로 쓰지 않는다.

## sequence: PlantUML 시퀀스 (`.puml`)

호출이 여러 부품과 스레드를 오갈 때 쓴다. 비동기, 재시도, 응답 순서가 핵심인 흐름을 고른다.

```
@startuml
skinparam defaultFontName "Malgun Gothic"
skinparam shadowing false
skinparam maxMessageSize 230
actor "사용자" as U
participant "캔버스\nCanvas" as C
queue "다운로드 줄\nQueue" as Q
autonumber
U -> C : 화면 이동
loop 필요한 조각마다
  alt 캐시에 있음
    C -> C : 바로 그리기
  else 없음
    C ->> Q : 내려받기 부탁
  end
end
== 여기부터 뒤에서 ==
Q --> C : 완료 알림
@enduml
```

`->`는 기다리는 호출, `->>`는 기다리지 않는 호출, `-->`는 대답이다. 코드가 정말 기다리는지 확인하고 고른다. 스레드가 바뀌는 곳은 `== … ==`로 나눈다.

시퀀스에는 `story`가 꼭 있어야 한다. 원본이 그대로 움직이는 화면이 되므로 `actor`를 두고, 화살표 글은 단추에 써도 어색하지 않게 짧게 적는다. [sequence-story.md](sequence-story.md)를 본다.

## activity: PlantUML 액티비티 (`.puml`)

조건이 여러 겹이거나 입구가 여럿인 처리에 쓴다. 단순히 순서대로 가는 일은 `flow`로 충분하다.

```
@startuml
skinparam defaultFontName "Malgun Gothic"
skinparam shadowing false
start
switch (어디서 가져오나?)
case ( 파일 )
  if (캐시가 맞나?) then (예)
    :캐시 읽기;
  else (아니요)
    :새로 계산;
  endif
case ( 서버 )
  :내려받기;
endswitch
:저장;
stop
@enduml
```

실패해서 일찍 끝나는 길도 그린다(`stop`). 검토할 때 가장 볼 만한 곳이다. 행동은 `:…;`로 감싸고 세미콜론을 빼먹지 않는다. 색은 `:글; <<#FBE1DE>>`로 준다. 옛 문법 `#FBE1DE:글;`은 그림 위에 영어 경고가 생겨 `build`가 막는다. 글이 `#`로 시작하면 번호 목록이 되므로 다른 글자로 시작한다.

## inherit: nomnoml (`.nomnoml`)

클래스, 인터페이스, 프로토콜의 부모와 자식을 그린다.

```
#font: Malgun Gothic
#fontSize: 13
#direction: down
#.x: fill=#ECEFF2
#.m: fill=#FBE9D3
[<x>Entity|라이브러리의 부모|clone();Serialize()]
[<m>MapImage|지도 이미지|저장 버전 3]
[Entity]<:-[MapImage]
```

`[부모]<:-[자식]` 순서다. 선언부(`class A : public B`, `extends`, `implements`)를 검색해 나온 것만 그린다. 밖에서 온 부모와 프로젝트에서 만든 자식을 색으로 가르면 어디까지 고칠 수 있는지 보인다. 칸은 `|`, 줄은 `;`로 나눈다.

## data: DBML (`.dbml`)

데이터베이스가 없어도 쓴다. 파일 형식, 저장 객체, API 응답, 설정도 표로 보면 잘 읽힌다.

```
Table project_file {
  "1 서명 · 버전 확인" string
  "2 옵션" Option
  "3 개체들" Entity
}
Table Option {
  gridInterval int
  title string
}
Ref: project_file."2 옵션" - Option.gridInterval
```

`[note: …]`는 그림에 나오지 않는다. 보여 줄 말은 이름에 `·`로 붙인다. 긴 한글 종류는 칸 밖으로 나가기 쉬우니 이름 쪽에 적고 종류는 짧게 둔다. 통째로 담는 관계(`Entry[]` 같은 것)는 `Ref`를 상대 표의 첫 필드에 잇는다.

`-`는 1:1, `<`는 1:여럿, `>`는 여럿:1이다. 순서가 뜻이 있는 형식이면 앞에 번호를 붙인다. 모든 필드를 옮기지 말고 이해에 필요한 것만 고르고 `explain`에 골랐다고 적는다. 공백이나 한글, `[]`가 든 이름과 종류는 `"…"`로 감싼다.

## state: Mermaid 상태도 (`.mmd`)

enum, 플래그, 타이머로 바뀌는 모드에 쓴다. 상태 이름은 코드의 값에서 가져온다.

```
stateDiagram-v2
  direction LR
  state "그리기 시도" as Try
  state "잠시 미룸<br/>Deferred" as Wait
  [*] --> Try: 앱 시작
  Try --> Wait: 창 크기 변경 중
  Wait --> Try: 40ms 뒤
```

화살표마다 바꾸는 사건을 적는다. 그린 뒤에는 빠져나오지 못하는 상태, 들어갈 수 없는 상태가 있는지 본다. 있으면 리뷰 거리다. 글 안의 `#`는 `#35;`로 적는다.

## timing: WaveDrom (`.json`)

스레드가 하나뿐인 기능에도 쓸 수 있다. 화면이 멈춰 있는 구간, 끄는 동안과 놓은 뒤, 타이머가 도는 때를 그린다. 칸의 폭은 실제 시간이 아니라 순서이므로, 재 본 적 없는 시간을 재 본 것처럼 적지 않는다.

디바운스, 동시 다운로드, 애니메이션, 재시도 간격처럼 때가 겹치는 일에 쓴다.

```json
{ "signal": [
  { "name": "요청",  "wave": "010.10....", "node": ".a..b....." },
  { "name": "타이머", "wave": "01.....0..", "node": ".......c.." },
  { "name": "저장",  "wave": "0......10.", "node": ".......d.." }
 ],
 "edge": ["b~>c", "c~>d"] }
```

`0`은 쉬는 중, `1`은 하는 중, `.`은 앞과 같음이다. 모든 `wave`의 길이가 같아야 하고 `edge`의 글자는 `node`에 있어야 한다. 같은 값이 이어지면 다시 쓰지 말고 `.`을 쓴다. `0` 뒤에 또 `0`을 쓰면 선이 튄다. `node`의 글자는 `edge`에서 쓸 때만 넣는다. 쓰지 않으면 선 위에 뜻 없는 글자만 남는다. `config`의 `hscale`은 1로 두고, 칸이 여덟 이하일 때만 2를 쓴다. 시간 값(33ms 등)은 코드의 상수에서 가져와 이름이나 `explain`에 적는다.
