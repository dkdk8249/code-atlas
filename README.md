# code-atlas

낯선 코드베이스를 사람이 이해하고 검토할 수 있게 **작동 지도** HTML 한 파일로 만들어 주는 Claude Code 스킬입니다.

## 무엇을 만드나

- **전체 지도**: 버튼을 누르면 코드가 어디를 지나가는지 한 단계씩 따라갑니다. 단계마다 실제 코드가 나옵니다.
- **기능별 상세**: 모든 기능이 자기 지도, 일곱 가지 그림, 짧은 학습 코스, 리뷰를 갖습니다.
- **일곱 가지 그림**: Mermaid 흐름도, PlantUML 시퀀스(순서)와 액티비티(복잡한 갈래), nomnoml(상속), DBML(자료 구조), Mermaid 상태도, WaveDrom(타이밍)
- **시퀀스 이야기**: 시퀀스마다 직접 움직이기, 컷 그림, 시간 비교, 비유, 갈림길로도 보여 줍니다.
- **학습 코스와 리뷰**

그림은 모두 PC 안에서 그립니다. 코드를 외부 렌더링 서비스로 보내지 않고, 결과도 인터넷 없이 열립니다.

## 설치

필요한 것: Node.js, Chrome 또는 Edge

```powershell
git clone https://github.com/dkdk8249/code-atlas "$HOME\.claude\skills\code-atlas"
```

```powershell
npm ci --prefix "$HOME\.claude\skills\code-atlas\scripts"
```

```powershell
node "$HOME\.claude\skills\code-atlas\scripts\atlas.mjs" doctor
```

학습 코스는 별도 스킬인 `codebase-to-course`의 화면을 빌립니다. 이 저장소에는 들어 있지 않으므로 따로 설치해야 합니다. 그 저장소에는 라이선스 표시가 없었으니 다시 배포하기 전에 확인하세요. 코스가 필요 없으면 `atlas.json`의 `course`를 비우면 됩니다.

## 쓰기

프로젝트를 연 Claude Code에서 이렇게 말합니다.

- `/code-atlas` 전체 만들기, 이미 있으면 갱신
- `/code-atlas 깊이 보기 <흐름·그림·파일>`
- `/code-atlas 리뷰 <대상>`

결과는 `<프로젝트>/docs/code-atlas/index.html`입니다. **프로젝트의 소스 코드가 들어 있으니** 공유할 때 주의하세요.
