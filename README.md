# code-atlas

**English** · [한국어](README.ko.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

A Claude Code skill that turns an unfamiliar codebase into a **working map**: a single HTML file that helps people understand and review the code.

![Following a flow step by step on the whole map](docs/images/en/map.gif)

All diagrams are drawn on your own computer. Your code is not sent to any external rendering service, and the result opens without an internet connection.

Maps can be made in English, Korean, Simplified Chinese, or Japanese. Claude uses the language you write to it in, and you can also ask for a different one.

## Install

You need Git, Node.js, and Chrome or Edge.

```sh
git clone https://github.com/dkdk8249/code-atlas "$HOME/.claude/skills/code-atlas"
```

```sh
node "$HOME/.claude/skills/code-atlas/scripts/atlas.mjs" setup
```

`setup` installs the diagram tools and the [codebase-to-course](https://github.com/zarazhangrui/codebase-to-course) skill, which the learning course uses. It never overwrites anything you already have. codebase-to-course is someone else's work and shows no license, so it is not copied into this repository. `setup` downloads a checked version from its original repository instead.

## Use

Open your project in Claude Code and type one of these:

- `/code-atlas`: make the whole map, or update it if there is one
- `/code-atlas deep dive <flow, diagram, or file>`: look at one part in more detail
- `/code-atlas review <target>`: find problems in one part, with the code that shows them
- `/code-atlas changes [commit range]`: highlight what a commit added, modified, and deleted. Without a range, it shows the last commit

The result is `<project>/docs/code-atlas/index.html`. **It contains your project's source code**, so be careful about who you share it with.

## What you get

Every screen below is real output, made from a small notepad example ([examples/memo](examples/memo/README.md)). The notepad has no save button. It saves by itself 0.6 seconds after you stop typing.

### Whole map

This is the animation at the top. Pick a flow and press "Next" to follow where the code goes. Each step shows the actual code.

### Feature details

Each feature has its own map, sequences, seven kinds of diagram, learning course, and review on one screen.

![The map, sequence, diagram list, and learning course of one feature](docs/images/en/feature.gif)

### Seven kinds of diagram

Each kind of diagram answers one question.

**Flow** (Mermaid): where does it go, and through what?

![Flowchart](docs/images/en/diagram-flow.png)

**Order** (PlantUML sequence): who does what, in what order?

![Sequence diagram](docs/images/en/diagram-sequence.png)

**Complex branches** (PlantUML activity): where does it split, and how does each path end?

![Activity diagram](docs/images/en/diagram-activity.png)

**Inheritance** (nomnoml): what is inherited, and what is added?

![Inheritance diagram](docs/images/en/diagram-inherit.png)

**Data structure** (DBML): what is inside a file or table?

![Data structure diagram](docs/images/en/diagram-data.png)

**State** (Mermaid state diagram): what changes the state, and when?

![State diagram](docs/images/en/diagram-state.png)

**Timing** (WaveDrom): what overlaps in time?

![Timing diagram](docs/images/en/diagram-timing.png)

### Other ways to see a sequence

Sequence diagrams can be hard to read at first, so the same order is shown in five more ways.

**Play it yourself**: press a button to move one step at a time, and choose a case where the path splits.

![Moving through a sequence one step at a time](docs/images/en/sequence-play.gif)

**Pictures**: what the user sees at each moment.

![Five picture panels](docs/images/en/sequence-cuts.png)

**Time comparison**: what has to wait, compared with another approach. An approach that is not in the code is marked "(hypothetical)".

![Time bars for two approaches](docs/images/en/sequence-time.png)

**Analogy**: the same thing in everyday terms.

![Analogy cards](docs/images/en/sequence-like.png)

**Fork in the road**: when the result turns out differently.

![Questions leading down to each result](docs/images/en/sequence-fork.png)

### Learning course

Learn through a conversation between the parts, code explained in plain words, and a quiz. The screens come from codebase-to-course.

![Going through the conversation and answering the quiz](docs/images/en/course.gif)

### Review

Each problem comes with what happens, why, how to check it, which way to fix it, and the code behind it.

![An open review item](docs/images/en/review.png)

### Commit changes

Colors show what a commit changed: green for added, blue for modified, red for deleted. A modified line appears below its old version, with the changed characters in a darker shade. The map is not finished until every change is either explained or listed with a reason for leaving it out.

![Before and after a change, with added lines in green](docs/images/en/change.png)

The same colors appear on the map, in the code for each step, and in the diagrams. Press "Turn off highlights" to go back to the normal view.

![A map with the changed part and arrow in color](docs/images/en/change-map.png)

![A diagram with a new branch in green and a modified branch in blue](docs/images/en/change-diagram.png)

These screens come from a copy of the notepad example with one trial commit.
