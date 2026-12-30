# code-atlas

[English](README.md) · [한국어](README.ko.md) · **简体中文** · [日本語](README.ja.md)

一个 Claude Code 技能，把陌生的代码库变成一张**运行地图**：只有一个 HTML 文件，帮助人理解和审查代码。

![在整体地图上逐步跟踪流程的画面](docs/images/zh-CN/map.gif)

所有图都在你自己的电脑上绘制。代码不会发送到任何外部渲染服务，生成的结果无需联网即可打开。

地图可以用简体中文、英语、韩语或日语制作。Claude 会使用你与它交流的语言，你也可以要求换成其他语言。

## 安装

需要 Git、Node.js，以及 Chrome 或 Edge。

```sh
git clone https://github.com/dkdk8249/code-atlas "$HOME/.claude/skills/code-atlas"
```

```sh
node "$HOME/.claude/skills/code-atlas/scripts/atlas.mjs" setup
```

`setup` 会一并安装绘图工具和学习课程所用的 [codebase-to-course](https://github.com/zarazhangrui/codebase-to-course) 技能，不会覆盖已有的内容。codebase-to-course 是他人的作品，且没有标明许可证，因此本仓库不包含它的副本，而是在安装时从原仓库下载经过确认的版本。

## 使用

在 Claude Code 中打开你的项目，然后输入：

- `/code-atlas`: 生成整张地图；如果已有地图，则进行更新
- `/code-atlas 深入查看 <流程、图或文件>`: 更详细地查看某一部分
- `/code-atlas 审查 <对象>`: 找出某一部分的问题，并附上依据代码
- `/code-atlas 变更 [提交范围]`: 用颜色标出提交中新增、修改和删除的地方。不写范围时显示最近一次提交

结果保存在 `<项目>/docs/code-atlas/index.html`。**其中包含项目的源代码**，分享时请注意。

## 效果展示

下面的画面都是用一个小型记事本示例（[examples/memo](examples/memo/README.zh-CN.md)）生成的真实结果。这个记事本没有保存按钮，停止输入 0.6 秒后会自动保存。

### 整体地图

就是页面顶部的动图。选择一个流程并点击“下一步”，即可跟踪代码经过哪些地方，每一步都会显示实际代码。

### 功能详情

每个功能都有自己的地图、时序、七种图、学习课程和审查，集中在同一个页面上。

![依次查看一个功能的地图、时序、图列表和学习课程](docs/images/zh-CN/feature.gif)

### 七种图

每种图回答一个问题。

**流程**（Mermaid）：什么东西经过哪些地方？

![流程图](docs/images/zh-CN/diagram-flow.png)

**顺序**（PlantUML 时序图）：谁按什么顺序做事？

![时序图](docs/images/zh-CN/diagram-sequence.png)

**复杂分支**（PlantUML 活动图）：在哪里分叉，各自如何结束？

![活动图](docs/images/zh-CN/diagram-activity.png)

**继承关系**（nomnoml）：继承了什么，又增加了什么？

![继承图](docs/images/zh-CN/diagram-inherit.png)

**数据结构**（DBML）：文件或表里有什么？

![数据结构图](docs/images/zh-CN/diagram-data.png)

**状态**（Mermaid 状态图）：什么时候变成什么状态？

![状态图](docs/images/zh-CN/diagram-state.png)

**时间关系**（WaveDrom）：哪些事情在时间上重叠？

![时间关系图](docs/images/zh-CN/diagram-timing.png)

### 查看时序的其他方式

为了方便不熟悉时序图的人，同样的顺序还会用另外五种方式展示。

**亲手操作**：点击按钮逐步前进，在分叉处选择一种情况。

![逐步推进时序的画面](docs/images/zh-CN/sequence-play.gif)

**看图**：每个时刻用户看到的画面。

![五格画面](docs/images/zh-CN/sequence-cuts.png)

**时间对比**：与另一种做法比较，看看需要等待什么。代码中不存在的做法会标上“（假设）”。

![两种做法的时间条](docs/images/zh-CN/sequence-time.png)

**比喻**：用日常生活中的事情来说明。

![比喻卡片](docs/images/zh-CN/sequence-like.png)

**岔路口**：看结果在什么情况下会不同。

![沿着问题走向各个结果的岔路图](docs/images/zh-CN/sequence-fork.png)

### 学习课程

通过各部件之间的对话、代码讲解和小测验来学习。页面样式来自 codebase-to-course。

![翻看对话并回答测验的画面](docs/images/zh-CN/course.gif)

### 审查

每个问题都会说明发生了什么、原因、确认方法、修复方向，并附上依据代码。

![展开的审查条目](docs/images/zh-CN/review.png)

### 提交变更

用颜色显示提交改了什么：绿色为新增，蓝色为修改，红色为删除。修改后的行显示在旧行的正下方，变化的字符颜色更深。每一处变更都必须有说明或写明略过的理由，地图才能完成。

![变更前后的说明，以及用绿色标出新增行的代码](docs/images/zh-CN/change.png)

地图、每一步的代码和图中也使用同样的颜色。点击“关闭高亮”即可回到普通画面。

![变更的部件和箭头带有颜色的地图](docs/images/zh-CN/change-map.png)

![新增分支为绿色、修改分支为蓝色的图](docs/images/zh-CN/change-diagram.png)

这些画面取自记事本示例的副本，其中加入了一个试验性的提交。
