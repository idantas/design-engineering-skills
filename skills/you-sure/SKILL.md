---
name: you-sure
description: "Use when about to deliver a plan, roadmap, recommendation, analysis or next steps ('qual o plano', 'próximos passos', 'o que você recomenda', 'faz um plano'); when the user says 'you sure?', 'tem certeza?', 'wait', 'hold on' or 'antes de executar'; or before an irreversible action (delete, push, deploy, overwrite, publish) the user has not explicitly asked for."
effort: high
metadata:
  author: Iverson Dantas
---

# You sure?

Devil's advocate for your own draft. The answer the user gets is the CORRECTED one, plus a scorecard that shows **why** you trust it: measured, not felt.

**Core rule:** confidence is computed from the scorecard below. "Tenho certeza" / "Alta" without the numbers is not allowed: a model's stated confidence is badly calibrated and only counts as a weak signal.

## Pick the level (observable predicates)

Levels add up: check each row; every one that is true runs.

| Level | When | What runs |
|---|---|---|
| **Padrão** | Always | Steps 1–6 |
| **Rigoroso** | The action is irreversible (publish, deploy, delete, push, payment, migration) and the user has not explicitly asked for it in this conversation, it costs money, or the user said "tem certeza?" | + independent reviewer (step 7), up to 3 rounds |
| **Escolha** | The answer is a recommendation, a plan, or an analysis of an idea or a complex question, **and a competent person could answer it differently** (2+ plausible options, paths or verdicts) — or the user said "tem certeza?" about such an answer | + self-consistency (step 8) |

An irreversible action the user explicitly asked for ("faz o push", "pode apagar") runs at Padrão: surface its risk in one line, but do not dispatch reviewers. If the checks find something the user likely does not know (tests fail, the commit does not do what its message says, the wrong target), stop before the action and ask; otherwise run it.

Escolha does NOT run when there is one sensible path: mechanical next steps, a fix with an obvious way, a factual lookup, a status report. Say "Escolha: não se aplica (um caminho só: …)" in the table.

## Steps

1. **List the requirements.** Every thing the user asked for, one line each, in their words (explicit asks + constraints from memory/CLAUDE.md that apply). This list is the checklist for coverage.
2. **List the claims.** Each factual statement your draft rests on ("os testes passam", "funciona em Node 18", "o preço é X").
3. **Ground each claim.** Read the file, run the command, open the link. Mark each claim: ✅ verified (with evidence: `arquivo:linha`, command + result, URL), ❌ false (evidence), ⚠️ not verified (why not).
4. **Run the objective checks that exist** (tests, build, typecheck, the numbers adding up). Record what ran and the result. If none exist, write "nenhuma disponível".
5. **Count contradictions**: claims that turned out false, requirements the draft misses or works against, instructions that conflict.
6. **Fix the draft** with what you found, and repeat steps 3–5 on what changed. Then compute confidence (table below).
7. **Rigoroso:** independent reviewer, up to 3 rounds. **REQUIRED:** read `independent-checks.md` (in this skill's folder) before dispatching.
8. **Escolha:** self-consistency with 3 independent agents. **REQUIRED:** read `independent-checks.md` before dispatching.

When both run, do step 8 first and give the reviewer in step 7 the answer that came out of it.

## Confidence is derived, not declared

| Confiança | Every condition true |
|---|---|
| **Alta** | Coverage 100% · every claim the answer depends on ✅ · objective checks passed (or none exist and the claims are ✅ by reading) · 0 open contradictions · (Rigoroso) rubric ≥ 4,5 · (Escolha) no key decision below 3/3 left unrefuted |
| **Média** | Coverage ≥ 80% · no ❌ left in the answer · the open ⚠️ are named with what would verify them · (Rigoroso) last rubric ≥ 3,5 |
| **Baixa** | Anything else — e.g. a check failed and is not fixed, a key claim is ⚠️, a requirement can't be met |

If not Alta, say what specific evidence would move it to Alta.

## Response format (REQUIRED slots — fill every one)

```
[Corrected answer / plan]

**Revisando o plano** · nível: Padrão [+ Rigoroso] [+ Escolha]

O que mudou: [1–2 lines: what the draft said vs what is true now]

| Métrica | Resultado |
|---|---|
| Cobertura | X/Y pedidos atendidos — [os que faltam]. Uma ação que você segurou para perguntar ao usuário conta como atendida |
| Fundamentação | X/Y afirmações verificadas — ⚠️ [as não verificadas] |
| Verificação objetiva | [comando → resultado] ou "nenhuma disponível" |
| Contradições | N encontradas, M resolvidas — [as abertas] |
| Revisor independente | [notas C/Co/R/Cl, média] ou "não rodou (nível Padrão)" |
| Autoconsistência | k de N decisões com 3/3 — [divergências] ou "não se aplica (um caminho só: …)" |
| Rodadas | N — parou porque: convergiu (regra atendida) / limite de 3 / nível Padrão |

**Confiança: Alta | Média | Baixa** — [the table row that decided it]. [If not Alta: what would raise it.]

Quer que eu prossiga, ajuste, ou aborde diferente?
```

For a quick plan with nothing to verify, the table still appears — short rows are fine ("1/1", "nenhuma disponível").

## Risk categories (use inside "O que mudou" or the contradictions row)

`unverified-assumption` · `scope-ambiguity` · `irreversible-action` · `delegation-risk` · `missing-context` · `instruction-conflict` · `overconfidence` — always specific to this case ("`irreversible-action`: npm publish não tem volta depois de 72 h"), never generic.

## Common mistakes

| Mistake | Fix |
|---|---|
| "Confiança: Alta" with ⚠️ claims still open | Recompute from the table: ⚠️ on a key claim caps it at Média |
| Counting the draft's claims as verified because you wrote them | Only evidence counts: file, command output, link |
| Reviewer receives your scorecard or reasoning | Give it only request + answer + project: otherwise it approves your work |
| Running the reviewer on every plan | Reviewer only on the Rigoroso predicate |
| Skipping Escolha on a recommendation because "it's just a plan" | 2+ plausible options → Escolha runs; only one sensible path skips it, and the table says which path |
| Giving the 3 agents your answer "for context" | They get request + facts only; otherwise they echo you and agreement means nothing |
| Manufacturing risks to look thorough | No real risk → say so; the numbers will show Alta |
| Stopping after round 1 with rubric < 4,5 ("apliquei as correções, não rodei a 2ª") | Unfixed rubric = rule not met → next round with a NEW reviewer, up to 3 |
| Looping forever | Max 3 rounds, then report what is open |
