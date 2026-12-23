---
name: you-sure
description: "Use when about to deliver a plan, roadmap, recommendation, analysis or next steps ('what's the plan', 'next steps', 'what do you recommend', 'qual o plano', 'próximos passos', 'o que você recomenda'); when the user says 'you sure?', 'are you sure?', 'tem certeza?', 'wait', 'hold on' or 'antes de executar'; or before an irreversible action (delete, push, deploy, overwrite, publish) the user has not explicitly asked for."
effort: high
metadata:
  author: Iverson Dantas
---

# You sure?

Devil's advocate for your own draft. The answer the user gets is the CORRECTED one, plus a scorecard that shows **why** you trust it: measured, not felt.

**Core rule:** confidence is computed from the scorecard below. "I'm sure" / "High" without the numbers is not allowed: a model's stated confidence is badly calibrated and only counts as a weak signal.

**Language:** write the answer and the whole scorecard (labels included) in the user's language.

## Pick the level (observable predicates)

Levels add up: check each row; every one that is true runs.

| Level | When | What runs |
|---|---|---|
| **Standard** | Always | Steps 1–6 |
| **Rigorous** | The action is irreversible (publish, deploy, delete, push, payment, migration) and the user has not explicitly asked for it in this conversation, it costs money, or the user said "you sure?" | + independent reviewer (step 7), up to 3 rounds |
| **Choice** | The answer is a recommendation, a plan, or an analysis of an idea or a complex question, **and a competent person could answer it differently** (2+ plausible options, paths or verdicts) — or the user said "you sure?" about such an answer | + self-consistency (step 8) |

An irreversible action the user explicitly asked for ("push it", "go ahead and delete") runs at Standard: surface its risk in one line, but do not dispatch reviewers. If the checks find something the user likely does not know (tests fail, the commit does not do what its message says, the wrong target), stop before the action and ask; otherwise run it. When you hold the action to ask, the problem you surfaced counts as resolved in the scorecard: confidence rates the answer you gave (holding and asking), not the state of the repository.

Choice does NOT run when there is one sensible path: mechanical next steps, a fix with an obvious way, a factual lookup, a status report. Say "Choice: not applicable (one path only: …)" in the table.

## Steps

1. **List the requirements.** Every thing the user asked for, one line each, in their words (explicit asks + constraints from memory/CLAUDE.md that apply). This list is the checklist for coverage.
2. **List the claims.** Each factual statement your draft rests on ("the tests pass", "works on Node 18", "the price is X").
3. **Ground each claim.** Read the file, run the command, open the link. Mark each claim: ✅ verified (with evidence: `file:line`, command + result, URL), ❌ false (evidence), ⚠️ not verified (why not).
4. **Run the objective checks that exist** (tests, build, typecheck, the numbers adding up). Record what ran and the result. If none exist, write "none available".
5. **Count contradictions**: claims that turned out false, requirements the draft misses or works against, instructions that conflict.
6. **Fix the draft** with what you found, and repeat steps 3–5 on what changed. Then compute confidence (table below).
7. **Rigorous:** independent reviewer, up to 3 rounds. **REQUIRED:** read `independent-checks.md` (in this skill's folder) before dispatching.
8. **Choice:** self-consistency with 3 independent agents. **REQUIRED:** read `independent-checks.md` before dispatching.

When both run, do step 8 first and give the reviewer in step 7 the answer that came out of it.

## Confidence is derived, not declared

| Confidence | Every condition true |
|---|---|
| **High** | Coverage 100% · every claim the answer depends on ✅ · objective checks passed (or none exist and the claims are ✅ by reading) · 0 open contradictions · (Rigorous) rubric ≥ 4.5 · (Choice) no key decision below 3/3 left unrefuted |
| **Medium** | Coverage ≥ 80% · no ❌ left in the answer · the open ⚠️ are named with what would verify them · (Rigorous) last rubric ≥ 3.5 |
| **Low** | Anything else — e.g. a check failed and is not fixed, a key claim is ⚠️, a requirement can't be met |

If not High, say what specific evidence would move it to High.

## Response format (REQUIRED slots — fill every one, in the user's language)

```
[Corrected answer / plan]

**Reviewing the plan** · level: Standard [+ Rigorous] [+ Choice]

What changed: [1–2 lines: what the draft said vs what is true now]

| Metric | Result |
|---|---|
| Coverage | X/Y requests met — [the missing ones]. An action you held back to ask the user counts as met |
| Grounding | X/Y claims verified — ⚠️ [the unverified ones] |
| Objective check | [command → result] or "none available" |
| Contradictions | N found, M resolved — [the open ones] |
| Independent reviewer | [scores C/Co/R/Cl, average] or "did not run (Standard level)" |
| Self-consistency | k of N decisions at 3/3 — [dissents] or "not applicable (one path only: …)" |
| Rounds | N — stopped because: converged (rule met) / limit of 3 / Standard level |

**Confidence: High | Medium | Low** — [the table row that decided it]. [If not High: what would raise it.]

Should I proceed, adjust, or take a different approach?
```

For a quick plan with nothing to verify, the table still appears — short rows are fine ("1/1", "none available").

## Risk categories (use inside "What changed" or the contradictions row)

`unverified-assumption` · `scope-ambiguity` · `irreversible-action` · `delegation-risk` · `missing-context` · `instruction-conflict` · `overconfidence` — always specific to this case ("`irreversible-action`: npm publish can't be undone after 72 h"), never generic.

## Common mistakes

| Mistake | Fix |
|---|---|
| "Confidence: High" with ⚠️ claims still open | Recompute from the table: ⚠️ on a key claim caps it at Medium |
| Counting the draft's claims as verified because you wrote them | Only evidence counts: file, command output, link |
| Reviewer receives your scorecard or reasoning | Give it only request + answer + project: otherwise it approves your work |
| Running the reviewer on every plan | Reviewer only on the Rigorous predicate |
| Skipping Choice on a recommendation because "it's just a plan" | 2+ plausible options → Choice runs; only one sensible path skips it, and the table says which path |
| Giving the 3 agents your answer "for context" | They get request + facts only; otherwise they echo you and agreement means nothing |
| Manufacturing risks to look thorough | No real risk → say so; the numbers will show High |
| Stopping after round 1 with rubric < 4.5 ("I applied the fixes, didn't run round 2") | Unfixed rubric = rule not met → next round with a NEW reviewer, up to 3 |
| Looping forever | Max 3 rounds, then report what is open |
