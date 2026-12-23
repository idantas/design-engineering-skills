---
name: next
description: "Use when the user calls /next or asks what the next phase is, where the project stopped or what is left to do in it."
argument-hint: "[optional focus, e.g.: backend only]"
disable-model-invocation: true
license: MIT
metadata:
  author: Iverson Dantas
---

# next

Find out where the project stands and what the next phase is, with evidence from the code. Only diagnose and present the plan: do not implement anything. Answer in the user's language, headings included.

If `$ARGUMENTS` was given, use it as the focus of the audit (e.g.: "backend only", "skip mobile").

## 1. Find the roadmap

Look, in this order, and use the first one that has phases, milestones or goals:

1. `CLAUDE.md` or `AGENTS.md` at the root
2. `ROADMAP.md`, `PROGRESS.md` or `PLAN.md`
3. `docs/` (plans and specs)
4. `README.md`

No roadmap in any of them: say so in one line, build a picture of the current state from the code and git, and ask what the goal is before proposing a phase. Do not invent a roadmap. In the answer, keep the status part of the format (Complete, Halfway, Not started, grouped by feature found in the code) and replace the next phase with the question.

## 2. Audit the code

For each milestone of the current phase and the earlier ones, check in the code whether it was done:

- Read the files that matter (routes, components, services, schema, store).
- Does it really work, or is it just a skeleton? A skeleton does not count as done.
- Look for pending `TODO`, `FIXME` and placeholders.

## 3. Check git

- `git log --oneline -20`: recent commits.
- `git status`: is the working tree clean?
- `git log @{u}..HEAD --oneline`: are there local commits not pushed? If the branch has no upstream, compare with the remote's default branch (`git remote show origin`) and say which one you used.

## 4. Pick the next phase

- Which milestones of the current phase are complete?
- Which are halfway (the skeleton exists, the logic is missing)?
- Which one is next? If the current phase is not complete, the next phase is finishing it. A milestone of an earlier phase that the code does not confirm goes into Halfway with its phase name, and counts as work for the next phase.

## 5. Answer in this format

```
## Project status: [name]

**Current phase:** [name]
**Progress:** [X of Y milestones complete]

### Complete
- [milestone]: [evidence: file, feature]

### Halfway
- [milestone]: [what is missing]

### Not started
- [milestone]

---

## Next phase: [name]

**Goal:** [specific objective]

**What to do:**
1. [concrete task, with the files involved]
2. ...

**Depends on:** [what has to be ready first]
**Main files:** [what will be created or changed]
```

## Rules

- Be honest about what is a skeleton and what works.
- If the working tree is not clean, or there are commits not pushed, say so at the top of the answer, right after the title.
- Do not implement anything. If the user wants to start the phase, the next step is to design the solution before coding (for example, with the `brainstorming` skill).

---

Copyright (c) 2026 Iverson Dantas. MIT license, full text in `LICENSE`.
