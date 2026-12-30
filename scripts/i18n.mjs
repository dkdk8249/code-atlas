// 지도 화면의 언어. 화면 코드(template.html, story.js)는 한국어로 쓰고, 다른 언어는 여기 적힌 짝으로 바꿔 넣는다.
// 줄마다 [한국어, 영어, 중국어, 일본어]. 어순이 달라 글만 바꿔서는 안 되는 곳은 코드 조각째로 적는다.
// 화면의 한국어를 고치면 이 표도 함께 고친다. 짝이 맞지 않으면 build가 멈춘다.
export const LANGS = ['ko', 'en', 'zh', 'ja'];
const HTML = { ko: 'ko', en: 'en', zh: 'zh-CN', ja: 'ja' };
export const FONT = {
  ko: '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif',
  en: '"Segoe UI","Helvetica Neue",Arial,sans-serif',
  zh: '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif',
  ja: '"Yu Gothic UI","Hiragino Sans","Noto Sans JP",sans-serif',
};
// 코드 글꼴. 주석의 중국어와 일본어가 명조체로 떨어지지 않게 화면 글꼴을 이어 붙인다
export const MONO = Object.fromEntries(LANGS.map(l => [l, FONT[l].replace('sans-serif', 'monospace')]));

// 입력 파일에서 고르는 말. 어느 언어로 적어도 되고, 안에서는 한국어로 다룬다
const TOKENS = [
  ['높음', 'High', '高', '高'],
  ['보통', 'Medium', '中', '中'],
  ['낮음', 'Low', '低', '低'],
  ['참고', 'Note', '参考', '参考'],
  ['코드로만 확인', 'Checked by reading the code', '仅通过阅读代码确认', 'コードを読んで確認'],
  ['실행해서 확인', 'Checked by running it', '通过运行确认', '実行して確認'],
  ['추가', 'Added', '新增', '追加'],
  ['수정', 'Modified', '修改', '変更'],
  ['삭제', 'Deleted', '删除', '削除'],
];
// 도구(atlas.mjs)가 화면에 넣는 글
const TOOL = [
  ['Mermaid 흐름도', 'Mermaid flowchart', 'Mermaid 流程图', 'Mermaid フローチャート'],
  ['PlantUML 시퀀스', 'PlantUML sequence diagram', 'PlantUML 时序图', 'PlantUML シーケンス図'],
  ['PlantUML 액티비티', 'PlantUML activity diagram', 'PlantUML 活动图', 'PlantUML アクティビティ図'],
  ['Mermaid 상태도', 'Mermaid state diagram', 'Mermaid 状态图', 'Mermaid 状態遷移図'],
  ['이번 변경과 이어지지 않아 만들지 않았습니다.', 'Not made, because it is not related to this change.', '与本次变更无关，因此没有制作。', '今回の変更と関係がないため作っていません。'],
  ['안에서 오가는 대화', 'What the parts say to each other', '内部的对话', '中で交わされる会話'],
  ['다음 말', 'Next message', '下一句', '次のせりふ'],
  ['모두 재생', 'Play all', '全部播放', 'すべて再生'],
  ['코드를 우리말로', 'The code in plain words', '用平常的话读代码', 'コードをふつうの言葉で'],
  ['확인해 보기', 'Check yourself', '自我检查', '確かめる'],
  ['맞는지 보기', 'Check answers', '检查答案', '答え合わせ'],
  ['다시', 'Again', '重来', 'もう一度'],
];
const SCREEN = [
  // 큰 틀
  ['보기 고르기', 'Choose a view', '选择视图', '表示を選ぶ'],
  ['저장되는 것과 아닌 것', 'What is kept and what is not', '哪些会保存，哪些不会', '保存されるものとされないもの'],
  ['알고 보면 쉬워지는 배경', 'Background that makes this easier', '有助于理解的背景知识', '知っておくとわかりやすい背景'],
  ['고치고 싶은 것과 열어 볼 파일', 'What to change and which file to open', '想修改的内容和要打开的文件', '直したいことと開くファイル'],
  ['고치고 싶은 것', 'What you want to change', '想修改的内容', '直したいこと'],
  ['먼저 열 파일', 'Open this file first', '先打开的文件', '最初に開くファイル'],
  ['기능 고르기', 'Choose a feature', '选择功能', '機能を選ぶ'],
  ['그림 고르기', 'Choose a diagram', '选择图', '図を選ぶ'],
  ['흐름 고르기', 'Choose a flow', '选择流程', '流れを選ぶ'],
  ['버튼을 누르면 어디를 지나가나', 'Where does it go when you press a button?', '按下按钮后会经过哪里？', 'ボタンを押すとどこを通る？'],
  ["'변경분'", "'Changes'", "'变更'", "'変更点'"],
  ['전체 지도', 'Whole map', '整体地图', '全体マップ'],
  ["['part','기능별 상세']", "['part','Features']", "['part','功能详情']", "['part','機能ごとの詳細']"],
  ["'기능별 상세'", "'Feature details'", "'功能详情'", "'機能ごとの詳細'"],
  ["['draw','그림으로 보기']", "['draw','Diagrams']", "['draw','看图']", "['draw','図で見る']"],
  ['학습 코스', 'Learning course', '学习课程', '学習コース'],
  ['리뷰', 'Review', '审查', 'レビュー'],
  // 그림의 종류와 읽는 법
  ["'흐름'", "'Flow'", "'流程'", "'流れ'"],
  ['상자는 하는 일, 화살표는 다음으로 가는 방향입니다.', 'A box is something that gets done. An arrow points to what comes next.', '方框表示要做的事，箭头指向下一步。', '箱はすること、矢印は次に進む方向です。'],
  ['마름모는 갈림길입니다. 화살표에 적힌 글이 그 길로 가는 조건입니다.', 'A diamond is a fork. The text on an arrow is the condition for taking that path.', '菱形是分岔口。箭头上的文字是走这条路的条件。', 'ひし形は分かれ道です。矢印の文字がその道に進む条件です。'],
  ['점선은 가끔 가거나 성격이 다른 길입니다.', 'A dotted line is a path taken only sometimes, or one of a different nature.', '虚线表示偶尔才走，或性质不同的路。', '点線は、たまに通る道か、性質の違う道です。'],
  ["'순서'", "'Order'", "'顺序'", "'順序'"],
  ['위에서 아래로 시간이 흐릅니다.', 'Time runs from top to bottom.', '时间从上往下推进。', '時間は上から下へ流れます。'],
  ['세로줄 하나가 참여자 하나입니다. 실선 화살표는 부탁, 점선 화살표는 대답입니다.', 'Each vertical line is one participant. A solid arrow is a request, and a dashed arrow is a reply.', '每条竖线代表一个参与者。实线箭头是请求，虚线箭头是回答。', '縦線 1 本が登場するもの 1 つです。実線の矢印は依頼、点線の矢印は返事です。'],
  ['loop 상자는 되풀이, alt 상자는 경우에 따라 갈리는 부분입니다.', 'A loop box repeats. An alt box splits by case.', 'loop 框表示重复，alt 框表示按情况分开的部分。', 'loop の枠は繰り返し、alt の枠は場合によって分かれる部分です。'],
  ["'복잡한 갈래'", "'Complex branches'", "'复杂分支'", "'複雑な分岐'"],
  ['검은 점에서 시작해 테두리 있는 점에서 끝납니다.', 'It starts at the black dot and ends at a dot with a ring.', '从黑点开始，到带圆圈的点结束。', '黒い点から始まり、縁取りのある点で終わります。'],
  ['마름모에서 갈라진 길은 아래에서 다시 만납니다.', 'Paths that split at a diamond meet again further down.', '在菱形处分开的路会在下方重新汇合。', 'ひし形で分かれた道は、下でまた合流します。'],
  ['어느 길로 가도 거치는 상자가 이 처리의 핵심입니다.', 'The boxes that every path goes through are the heart of the process.', '无论走哪条路都会经过的方框，是这段处理的核心。', 'どの道でも通る箱が、この処理の中心です。'],
  ["'상속 관계'", "'Inheritance'", "'继承关系'", "'継承関係'"],
  ['빈 삼각형이 가리키는 쪽이 부모입니다. 자식은 부모의 기능을 물려받습니다. 점선이면 정해진 함수를 직접 채우기로 약속한 관계(인터페이스)입니다.', 'The hollow triangle points to the parent. A child inherits what the parent can do. A dotted line means a promise to supply certain functions itself (an interface).', '空心三角形指向父类。子类继承父类的功能。虚线表示约定由自己实现指定函数的关系（接口）。', '白い三角形が指す側が親です。子は親の機能を受け継ぎます。点線は、決められた関数を自分で用意すると約束した関係（インターフェース）です。'],
  ['부모를 고치면 아래 자식이 모두 영향을 받습니다.', 'A change to the parent affects every child below it.', '修改父类会影响下面所有子类。', '親を直すと、下の子すべてに影響します。'],
  ["'자료 구조'", "'Data structure'", "'数据结构'", "'データ構造'"],
  ['표 하나가 자료 묶음 하나이고, 줄마다 이름과 종류가 적혀 있습니다.', 'Each table is one group of data. Each row gives a name and a type.', '每个表是一组数据，每行写着名称和类型。', '表 1 つがデータのまとまり 1 つで、行ごとに名前と種類が書かれています。'],
  ['선은 한쪽이 다른 쪽을 갖고 있거나 가리킨다는 뜻입니다. 1은 하나, *는 여러 개입니다.', 'A line means that one side contains or points to the other. 1 means one, and * means many.', '连线表示一方包含或指向另一方。1 表示一个，* 表示多个。', '線は、一方がもう一方を持っているか、指していることを表します。1 は 1 つ、* は複数です。'],
  ["'상태'", "'State'", "'状态'", "'状態'"],
  ['상자는 머무는 상태, 화살표는 상태를 바꾸는 사건입니다.', 'A box is a state it stays in. An arrow is an event that changes the state.', '方框是停留的状态，箭头是改变状态的事件。', '箱はとどまる状態、矢印は状態を変える出来事です。'],
  ['검은 점이 처음 상태입니다. 나가는 화살표가 없는 상태에서는 스스로 빠져나오지 못합니다.', 'The black dot is where it starts. It cannot leave a state that has no outgoing arrow.', '黑点表示初始状态。没有向外箭头的状态，自己无法离开。', '黒い点が最初の状態です。出ていく矢印がない状態からは、自分では抜け出せません。'],
  ["'타이밍'", "'Timing'", "'时间关系'", "'タイミング'"],
  ['왼쪽에서 오른쪽으로 시간이 흐릅니다. 선이 올라간 동안 그 일이 진행 중입니다.', 'Time runs from left to right. While a line is raised, that work is going on.', '时间从左往右推进。线升高的期间，表示那件事正在进行。', '時間は左から右へ流れます。線が上がっている間、その作業が進んでいます。'],
  ['굽은 화살표는 앞의 일이 뒤의 일을 일으킨다는 뜻입니다.', 'A curved arrow means that the first event causes the second.', '弯曲的箭头表示前一件事引发后一件事。', '曲がった矢印は、前の出来事が後の出来事を起こすという意味です。'],
  ['가로 길이는 순서를 보이기 위한 것으로, 실제 시간 비율과 다를 수 있습니다.', 'Widths show the order. They may not match real durations.', '横向长度用来表示顺序，可能与实际时间比例不同。', '横の長さは順序を示すためのもので、実際の時間の比率とは違うことがあります。'],
  // 지도
  ['복사했습니다. Claude에 붙여 넣으세요', 'Copied. Paste it into Claude', '已复制。请粘贴到 Claude', 'コピーしました。Claude に貼り付けてください'],
  ["'이전'", "'Back'", "'上一步'", "'前へ'"],
  ["'다음'", "'Next'", "'下一步'", "'次へ'"],
  ["'변경 '+c", "c+(c===1?' change':' changes')", "c+' 处变更'", "'変更 '+c"],
  ["'  '+f.steps.length+'단계 중 '+(si+1)", "'  Step '+(si+1)+' of '+f.steps.length", "'  第 '+(si+1)+' 步，共 '+f.steps.length+' 步'", "'  '+f.steps.length+' ステップ中 '+(si+1)"],
  ["'\"'+f.name+'\" 순서대로 따라가기'", "'Follow \"'+f.name+'\" in order'", "'按顺序跟踪“'+f.name+'”'", "'「'+f.name+'」を順番にたどる'"],
  ["'순서대로 따라가기'", "'Follow it in order'", "'按顺序跟踪'", "'順番にたどる'"],
  ["'\"'+f.name+'\" 더 깊이 보기'", "'Look deeper into \"'+f.name+'\"'", "'深入了解“'+f.name+'”'", "'「'+f.name+'」をもっと詳しく'"],
  ["'리뷰 · '", "'Review · '", "'审查 · '", "'レビュー · '"],
  ['이 흐름을 더 자세히 물어보기', 'Ask more about this flow', '进一步询问这个流程', 'この流れをもっと詳しく聞く'],
  ["'깊이 보기 '", "'deep dive '", "'深入查看 '", "'詳しく見る '"],
  // 그림
  ["' '+ds.length+'장'", "' ('+ds.length+')'", "'（'+ds.length+' 张）'", "' '+ds.length+' 枚'"],
  ["'전체'", "'Whole program'", "'整体'", "'全体'"],
  ['근거 코드', 'The code behind this', '依据代码', '根拠のコード'],
  ['그림. 확대한 뒤 끌어서 움직일 수 있습니다', 'Diagram. Zoom in, then drag to move it', '图。放大后可以拖动', '図。拡大してからドラッグで動かせます'],
  ['그림 원본 (', 'Diagram source (', '图的源文件（', '図の元データ（'],
  ["d.tool+')'", "d.tool+')'", "d.tool+'）'", "d.tool+'）'"],
  ["'작게'", "'Smaller'", "'缩小'", "'縮小'"],
  ["'크게'", "'Larger'", "'放大'", "'拡大'"],
  ["'전체 보기'", "'Fit'", "'适应窗口'", "'全体を表示'"],
  ['읽는 법', 'How to read this', '读图方法', '読み方'],
  ['이 그림에서 살펴볼 문제', 'Problems to look at in this diagram', '这张图中值得注意的问题', 'この図で見ておきたい問題'],
  ['기능별 상세에서 보기', 'See it in feature details', '在功能详情中查看', '機能ごとの詳細で見る'],
  ['작동 지도에서 보기', 'See it on the map', '在运行地图中查看', '動作マップで見る'],
  ['이 그림을 더 자세히 물어보기', 'Ask more about this diagram', '进一步询问这张图', 'この図をもっと詳しく聞く'],
  // 기능별 상세
  ['모든 명령과 설명된 곳', 'Every command and where it is explained', '所有命令及其说明位置', 'すべてのコマンドと説明のある場所'],
  ['찾아보기', 'Index', '索引', '索引'],
  ['프로그램에서 쓸 수 있는 명령을 빠짐없이 적고, 각각이 어느 기능에서 설명되는지 이었습니다.', 'Every command in the program, linked to the feature that explains it.', '列出了程序中的全部命令，并链接到说明它的功能。', 'プログラムで使えるコマンドをすべて挙げ、どの機能で説明しているかをつなげました。'],
  ["'명령'", "'Command'", "'命令'", "'コマンド'"],
  ['코드 이름', 'Name in the code', '代码中的名称', 'コードでの名前'],
  ['설명된 곳', 'Explained in', '说明位置', '説明のある場所'],
  ['그림으로 자세히', 'In detail, with diagrams', '用图详细了解', '図で詳しく'],
  ['이 기능의 학습 코스', 'Learning course for this feature', '这个功能的学习课程', 'この機能の学習コース'],
  ["' 학습 코스'", "': learning course'", "'：学习课程'", "'の学習コース'"],
  ['대화, 코드 풀이, 퀴즈로 배우기', 'Learn with a conversation, code in plain words, and a quiz', '通过对话、代码讲解和测验学习', '会話、コードの解説、クイズで学ぶ'],
  ['이 기능의 리뷰', 'Review of this feature', '这个功能的审查', 'この機能のレビュー'],
  ['읽은 범위에서 적어 둘 만한 문제를 찾지 못했습니다.', 'No problems worth noting were found in the code that was read.', '在阅读范围内没有发现值得记录的问题。', '読んだ範囲では、書いておくべき問題は見つかりませんでした。'],
  ['이 기능을 더 자세히 물어보기', 'Ask more about this feature', '进一步询问这个功能', 'この機能をもっと詳しく聞く'],
  // 리뷰
  ['무슨 일이', 'What happens', '会发生什么', '何が起きるか'],
  ["'왜'", "'Why'", "'原因'", "'なぜ'"],
  ["'확인 방법'", "'How to check'", "'确认方法'", "'確認方法'"],
  ['고치는 방향', 'How to fix it', '修复方向', '直す方向'],
  ['확인 정도', 'How sure', '确认程度', '確認の程度'],
  ['그림: ', 'Diagram: ', '图：', '図：'],
  ['기능: ', 'Feature: ', '功能：', '機能：'],
  ['지도: ', 'Map: ', '地图：', 'マップ：'],
  ['리뷰: ', 'Review: ', '审查：', 'レビュー：'],
  ['바뀐 코드', 'Code changed', '代码有变更', 'コードに変更あり'],
  ['이 문제를 더 자세히 물어보기', 'Ask more about this problem', '进一步询问这个问题', 'この問題をもっと詳しく聞く'],
  ["'리뷰 '", "'review '", "'审查 '", "'レビュー '"],
  // 커밋 변경분
  ['새로 생긴 곳', 'new', '新出现的地方', '新しくできた場所'],
  ['있던 것이 바뀐 곳', 'changed from before', '原有内容发生变化的地方', '前からあり、変わった場所'],
  ['없어진 곳', 'gone', '已去掉的地方', 'なくなった場所'],
  ['강조 끄기', 'Turn off highlights', '关闭高亮', '強調をオフ'],
  ['강조 켜기', 'Turn on highlights', '打开高亮', '強調をオン'],
  ["'커밋 '+C.base+' → '", "'Commit '+C.base+' → '", "'提交 '+C.base+' → '", "'コミット '+C.base+' → '"],
  ["'커밋 '+C.base+' 뒤로 아직 커밋하지 않은 수정'", "'Uncommitted changes since commit '+C.base", "'提交 '+C.base+' 之后尚未提交的修改'", "'コミット '+C.base+' より後の、まだコミットしていない変更'"],
  ["' · 파일 '+C.files.length+'개 · 추가 '+n['추가']+'줄, 수정 '+n['수정']+'줄, 삭제 '+n['삭제']+'줄'",
    "' · '+C.files.length+(C.files.length===1?' file':' files')+' · lines: '+n['Added']+' added, '+n['Modified']+' modified, '+n['Deleted']+' deleted'",
    "' · '+C.files.length+' 个文件 · 新增 '+n['新增']+' 行，修改 '+n['修改']+' 行，删除 '+n['删除']+' 行'",
    "' · ファイル '+C.files.length+' 個 · 追加 '+n['追加']+' 行、変更 '+n['変更']+' 行、削除 '+n['削除']+' 行'"],
  ['전에는', 'Before', '之前', '以前は'],
  ['이제는', 'Now', '现在', 'これからは'],
  ['새 파일', 'New file', '新文件', '新しいファイル'],
  ['지운 파일', 'Deleted file', '已删除的文件', '削除したファイル'],
  ["l[0].n+'~'+l[l.length-1].n+'줄'", "'lines '+l[0].n+'–'+l[l.length-1].n", "'第 '+l[0].n+'–'+l[l.length-1].n+' 行'", "l[0].n+'～'+l[l.length-1].n+' 行'"],
  [' (전 이름 ', ' (was ', '（原名 ', '（前の名前 '],
  ['글이 아닌 파일이라 내용은 보여 주지 않습니다.', 'This is not a text file, so its contents are not shown.', '这不是文本文件，因此不显示内容。', 'テキストファイルではないため、内容は表示しません。'],
  ['왜 바꿨나 ', 'Why it changed ', '为什么改 ', 'なぜ変えたか '],
  ['확인 방법 ', 'How to check ', '确认方法 ', '確認方法 '],
  ['이 변경을 더 자세히 물어보기', 'Ask more about this change', '进一步询问这项变更', 'この変更をもっと詳しく聞く'],
  ['내용은 그대로', 'Contents unchanged', '内容不变', '内容はそのまま'],
  ['설명하지 않음: ', 'Not explained: ', '未说明：', '説明なし：'],
  ['바뀐 파일 모두', 'All changed files', '所有变更的文件', '変わったファイルすべて'],
  ["'파일'", "'File'", "'文件'", "'ファイル'"],
  ["'줄 수'", "'Lines'", "'行数'", "'行数'"],
  ["'설명'", "'Explained in'", "'说明'", "'説明'"],
  ["'이 범위의 커밋 '+C.log.length+'개'", "'Commits in this range: '+C.log.length", "'此范围内的提交：'+C.log.length+' 个'", "'この範囲のコミット '+C.log.length+' 件'"],
  ["A.date+(g?', 커밋 '+g.hash+(g.dirty?'에 커밋하지 않은 수정이 더해진':'의'):'의')+' 소스를 읽고 만들었습니다. 코드 조각은 원본 파일에서 그대로 가져왔습니다. 소스 코드가 들어 있으니 공유 범위에 주의하세요.'",
    "'Made from the source on '+A.date+(g?', commit '+g.hash+(g.dirty?' plus uncommitted changes':''):'')+'. Code snippets are copied directly from the original files. This page contains source code, so be careful who you share it with.'",
    "'根据 '+A.date+(g?'，提交 '+g.hash+(g.dirty?'（另含未提交的修改）':''):'')+' 的源代码制作。代码片段直接取自原文件。本页面包含源代码，分享时请注意。'",
    "A.date+(g?'、コミット '+g.hash+(g.dirty?' と、まだコミットしていない変更':''):'')+' のソースを読んで作りました。コードは元のファイルからそのまま取っています。ソースコードが含まれているので、共有する範囲に注意してください。'"],
  // 시퀀스(story.js)
  ['짝이 없는 else', 'else without a match', 'else 没有对应的开头', '対応のない else'],
  ['짝이 없는 end', 'end without a match', 'end 没有对应的开头', '対応のない end'],
  ['읽지 못한 줄: ', 'Could not read this line: ', '无法读取的行：', '読めない行：'],
  ['end가 모자랍니다', 'An end is missing', '缺少 end', 'end が足りません'],
  ['그림을 읽지 못했습니다: ', 'Could not read the picture: ', '无法读取图片：', '絵を読めませんでした：'],
  ['없는 그림 낱말: ', 'Unknown picture word: ', '未知的图片词：', '知らない絵の言葉：'],
  ['그렇지 않음', 'Otherwise', '否则', 'そうでないとき'],
  ["x.ways[0].label+' 되풀이 · '+i+'번째'+(i===max?' (여기서는 '+max+'번만 보여 줍니다)':'')",
    "'Repeat: '+x.ways[0].label+' · round '+i+(i===max?' (only '+max+' rounds are shown here)':'')",
    "'重复：'+x.ways[0].label+' · 第 '+i+' 次'+(i===max?'（这里只显示 '+max+' 次）':'')",
    "'繰り返し：'+x.ways[0].label+' · '+i+' 回目'+(i===max?'（ここでは '+max+' 回だけ見せます）':'')"],
  ['직접 움직이기', 'Play it yourself', '亲手操作', '自分で動かす'],
  ["['cuts','그림으로 보기']", "['cuts','Pictures']", "['cuts','看图']", "['cuts','絵で見る']"],
  ['시간 비교', 'Time comparison', '时间对比', '時間の比較'],
  ["'비유'", "'Analogy'", "'比喻'", "'たとえ'"],
  ["'갈림길'", "'Fork in the road'", "'岔路口'", "'分かれ道'"],
  ['시퀀스 그림', 'Sequence diagram', '时序图', 'シーケンス図'],
  ['모두 펼치기', 'Show all', '全部展开', 'すべて開く'],
  ['보는 방식 고르기', 'Choose how to view it', '选择查看方式', '見方を選ぶ'],
  ['지금 화면', 'On screen now', '当前画面', '今の画面'],
  ['지나온 순서', 'Steps so far', '已经过的步骤', 'これまでの順序'],
  [' (스스로)', ' (itself)', '（自己）', '（自分）'],
  [' · 대답', ' · reply', ' · 回答', ' · 返事'],
  [' · 맡기고 기다리지 않음', ' · hands it off and does not wait', ' · 交出后不等待', ' · 任せて待たない'],
  ['고른 경우: ', 'Your choice: ', '所选情况：', '選んだ場合：'],
  ['끝났습니다. 다시 하면서 다른 경우를 골라 보세요.', 'Finished. Start over and try a different case.', '结束了。可以重新开始，选择另一种情况。', '終わりました。もう一度始めて、別の場合を選んでみてください。'],
  ['어떤 경우를 볼까요?', 'Which case do you want to see?', '想看哪种情况？', 'どの場合を見ますか？'],
  ['직접 할 차례입니다. 단추를 눌러 보세요.', 'It is your turn. Press the button.', '轮到你了。请点击按钮。', 'あなたの番です。ボタンを押してください。'],
  ['프로그램이 일하는 중입니다. 실제보다 느리게 보여 줍니다.', 'The program is working. This is slower than in real life.', '程序正在工作。这里放慢了速度。', 'プログラムが動いています。実際よりゆっくり見せています。'],
  ['잠깐 멈춤', 'Pause', '暂停', '一時停止'],
  ['프로그램이 할 차례입니다.', 'It is the program’s turn.', '轮到程序了。', 'プログラムの番です。'],
  ['단추를 누르면 시작합니다.', 'Press a button to start.', '点击按钮开始。', 'ボタンを押すと始まります。'],
  ['이어서 보기', 'Continue', '继续', '続きを見る'],
  ["'시작'", "'Start'", "'开始'", "'始める'"],
  ['한 단계만', 'One step', '只走一步', '1 ステップだけ'],
  ['처음부터', 'Start over', '从头开始', '最初から'],
  ['아직 아무 일도 일어나지 않았습니다.', 'Nothing has happened yet.', '还什么都没有发生。', 'まだ何も起きていません。'],
  ['막대 길이는 순서를 보여 주려는 것이고 잰 시간이 아닙니다. 빨강은 화면이 멈춘 때, 초록은 화면이 일하는 때, 옅은 초록은 자유롭게 쓸 수 있는 때, 주황은 뒤에서 하는 일, 파랑은 사람이 하는 일입니다.',
    'Bar lengths show the order and are not measured times. Red: the screen is frozen. Green: the screen is working. Light green: you are free to use it. Orange: work in the background. Blue: something a person does.',
    '条的长度用来表示顺序，不是实测时间。红色：画面卡住。绿色：画面在工作。浅绿色：可以自由使用。橙色：后台工作。蓝色：人在操作。',
    'バーの長さは順序を示すもので、測った時間ではありません。赤は画面が止まっている間、緑は画面が働いている間、薄い緑は自由に使える間、オレンジは裏での作業、青は人がすることです。'],
  ["'아니요'", "'No'", "'否'", "'いいえ'"],
];
// codebase-to-course의 화면이 스스로 띄우는 영어
const COURSE = [
  ['Pick an answer first!', '답을 먼저 고르세요.', '请先选择一个答案。', '先に答えを選んでください。'],
  ['<strong>Exactly!</strong>', '<strong>맞았습니다.</strong>', '<strong>正确。</strong>', '<strong>正解です。</strong>'],
  ['<strong>Not quite.</strong>', '<strong>아쉽지만 아닙니다.</strong>', '<strong>不对。</strong>', '<strong>惜しいですが、違います。</strong>'],
  ["messages.length + ' messages'", "messages.length + '마디'", "messages.length + ' 句'", "messages.length + ' 件'"],
];

const column = lang => { const i = LANGS.indexOf(lang); if (i < 0) throw new Error(`lang은 ${LANGS.join(', ')} 중 하나여야 합니다 (지금 ${lang})`); return i; };
const words = [...TOKENS, ...TOOL];
// 글 하나를 그 언어로. 표에 없으면 그대로 둔다
export const say = (lang, s) => words.find(r => r[0] === s)?.[column(lang)] ?? s;
// 어느 언어로 적은 말이든 안에서 쓰는 한국어로
export const canon = s => TOKENS.find(r => r.some(x => x.toLowerCase() === String(s).toLowerCase()))?.[0] ?? s;
// 변경분 자료의 "추가" 같은 표시만 바꾼다
export const sayMarks = (lang, data) => lang === 'ko' ? data : JSON.parse(JSON.stringify(data).replace(/"(추가|수정|삭제)"/g, (m, w) => JSON.stringify(say(lang, w))));

const swap = (text, rows, i) => {
  const map = new Map(rows.map(r => [r[0], r[i]])), seen = new Set(), keys = [...map.keys()].sort((a, b) => b.length - a.length);
  const out = text.replace(new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g'), m => { seen.add(m); return map.get(m); });
  return { out, unused: keys.filter(k => !seen.has(k)) };
};
// 화면 코드 전체를 그 언어로 바꾼다. 남은 한국어나 쓰이지 않은 짝이 있으면 표가 낡은 것이다
export function screen(lang, html) {
  const i = column(lang);
  if (!i) return html;
  const code = html.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const { out, unused } = swap(code, [...SCREEN, ...TOKENS.filter(r => code.includes(`'${r[0]}'`)).map(r => r.map(x => `'${x}'`))], i);
  const left = out.split('\n').filter(l => !/^const guess=/.test(l)).join('\n').match(/[^'"`<>\n]*[가-힣][^'"`<>\n]*/g) || [];
  if (left.length || unused.length) throw new Error(`화면 번역 표(scripts/i18n.mjs)가 화면과 맞지 않습니다.\n${[...left.map(x => '  번역 없음: ' + x), ...unused.map(x => '  화면에 없음: ' + x)].join('\n')}`);
  return out.replace('<html lang="ko">', `<html lang="${HTML[lang]}">`)
    .replaceAll('"IBM Plex Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif', FONT[lang])
    .replaceAll('Malgun Gothic,Apple SD Gothic Neo,Noto Sans KR,sans-serif', FONT[lang].replaceAll('"', ''))
    .replace(/\bmonospace\b/g, MONO[lang].replaceAll('"', ''))
    // 중국어와 일본어는 낱말 사이에 빈칸이 없어 글자마다 줄이 바뀌어야 한다
    .replaceAll('word-break:keep-all', 'word-break:normal;line-break:strict');
}
export const courseScreen = (lang, js) => { for (const [en, ko, zh, ja] of COURSE) js = js.replaceAll(en, () => ({ en, ko, zh, ja })[lang]); return js; };
