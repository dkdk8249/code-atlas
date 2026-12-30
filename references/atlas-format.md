# atlas.json 쓰는 법

글 안의 `` `백틱` ``만 코드 모양으로 바뀐다. HTML과 Markdown은 그대로 글자로 나온다.

## 근거 위치 (ref)

- 형식은 `"src/app.ts:12-20"` 또는 `"src/app.ts:12"`. `root` 기준 상대 경로이고 `/`를 쓴다.
- 설명을 붙일 때는 `{ "at": "src/app.ts:12-20", "note": "여기서 갈라짐" }`.
- `files`에는 줄 번호 없이 파일만 적어도 된다. 나머지는 줄 번호가 필요하다.
- 5~12줄이 읽기 좋다. 단계의 근거가 길면 `build`가 알려 주지만 `files`와 리뷰의 `refs`는 길이를 보지 않으므로 직접 줄인다. 핵심 줄만 고른다. 주석뿐인 줄이나 함수 머리만 가리키지 않는다.
- 줄 번호는 방금 읽은 파일에서 가져온다. 짐작해서 적으면 엉뚱한 코드가 화면에 나온다.
- 저장소 밖 소스는 `roots`로 잇는다: `"roots": { "shared/": "../shared" }`.
- UTF-8이 아닌 파일은 CP949로 읽는다.

## 언어

- `lang`은 단추, 안내, 그림의 읽는 법, 학습 코스의 단추를 바꾼다. 글은 직접 그 언어로 쓴다. 두 언어를 섞지 않는다.
- 정해진 값(`level`, `checked`, 변경분의 `kind`와 `as`)은 이 문서에 적힌 한국어 그대로 쓴다. 화면에는 `lang`의 언어로 나온다.
- 그림 원본의 글꼴도 맞춘다. `en` Segoe UI, `ko` Malgun Gothic, `zh` Microsoft YaHei, `ja` Yu Gothic UI.

## 구조

```jsonc
{
  "lang": "ko",   // 화면의 언어: en, ko, zh, ja. 없으면 ko
  "title": "OO 작동 지도",
  "intro": "이 프로그램이 하는 일의 핵심을 두세 문장으로.",
  "mapTitle": "버튼을 누르면 어디를 지나가나",   // 선택. 화면이 없는 프로그램이면 "명령을 실행하면…"처럼 바꾼다
  "root": "../..", "roots": {},
  "lanes": [{
    "name": "입력을 받는 곳",
    "nodes": [{ "id": "view", "name": "주문 화면", "code": "OrderView", "desc": "무엇을 맡는지 한두 문장.", "files": ["src/View.cpp:17"] }]
  }],
  "flows": [{
    "id": "save", "name": "저장하고 열기", "sub": "이 흐름을 왜 볼 만한지 한 문장.",
    "course": { "id": "module-3", "title": "코스 장 제목" },   // 코스에 이어지는 장이 있을 때
    "steps": [{ "from": "view", "to": "doc", "title": "문서에 저장을 맡깁니다", "desc": "한두 문장.", "ref": "src/View.cpp:80-86" }]
  }],
  "stores": [{ "title": "파일에 저장됩니다", "items": ["…"] }],
  "notes":  [{ "title": "알아 두면 쉬워지는 개념", "body": "짧은 문단." }],
  "fix":    [{ "what": "버튼 문구", "files": ["src/menu.xml"] }],
  "diagrams": [],                                // diagrams.md. 시퀀스는 sequence-story.md
  "pics": {},                                    // 컷 그림에 쓸 이 프로그램만의 그림. sequence-story.md
  "skipped": { "inherit": "클래스 상속을 쓰지 않습니다. 함수와 모듈로만 되어 있습니다." },
  "review": [], "reviewScope": "",               // review.md
  "features": [], "inventory": [],               // features.md
  "course": "course/index.html"                  // course.md. 없으면 "" 로 두고 skipped.course에 이유
}
```

## 지도를 잘 만드는 법

- **부품은 12~16개, 줄(lane)은 3~4개, 한 줄에 4개까지.** 파일 목록이 아니라 역할이다. 위에서 아래로 "입력 → 기능과 데이터 → 출력 → 프로그램 밖"처럼 흐르게 놓으면 화살표가 덜 꼬인다.
- 부품의 `name`은 하는 일(`lang`의 언어), `code`는 코드에서 찾을 이름이다.
- **흐름은 5~8단계.** 단계는 함수 호출 하나하나가 아니라 이야기가 바뀌는 지점이다. `title`은 "~합니다"로 끝나는 행동이다. 같은 부품 안의 일은 `from`과 `to`를 같게 쓴다.
- `desc`에는 코드를 되풀이하지 말고 코드만 봐서는 모르는 것을 쓴다. 왜 이 순서인지, 실패하면 어떻게 되는지, 그동안 화면이 멈추는지.
- 갈래가 있으면 가장 흔한 길을 따라가고, 다른 길은 한 단계로 알려 주거나 `activity` 그림에 맡긴다.
- `stores`는 "저장된다 / 다시 만든다 / 사라진다"로 나누면 "저장했는데 왜 없지?"에 답이 된다. 맞지 않는 프로그램이면 비운다.
- `fix`는 사용자가 바꾸고 싶어 할 만한 것부터 적는다.
