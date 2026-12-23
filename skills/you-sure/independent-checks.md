# Independent checks (Rigorous and Choice)

Part of you-sure. Read this only when the Rigorous or Choice level runs.

**Model:** if your subagent tool lets you choose the model, dispatch reviewers and self-consistency agents on a cheaper model than yours (in Claude Code: `model: "sonnet"`). Their job is to check and to answer from the facts, not to out-think you, so the cheaper model keeps the check independent at a fraction of the cost and time. Use your own model only when the user asks.

7. **Rigorous: independent reviewer.** Dispatch a subagent that did NOT write the draft. Give it the user's request, the corrected answer and the project path — not your reasoning or your scorecard. Ask it to (a) score 1–5 on Correctness, Completeness, Risks covered, Clarity and (b) list every contradiction or unsupported claim it finds. One round = review + fix. **After the fix, check the stop rule. If it is not met and you ran fewer than 3 rounds, the next round is REQUIRED:** send the fixed answer to a NEW reviewer (fresh subagent, same inputs). Stop only when rubric average ≥ 4.5 AND coverage 100% AND the round found 0 new contradictions AND the answer barely changed — or at round 3 (then report what is still open). "I fixed it but did not run another round" is not a stop reason.
   - Tell each reviewer: gaps only the user can close (a fact you can't check here, a decision that is theirs) are scored as fine **when the answer states them as open**. This never ends the loop early: only the stop rule or round 3 does.
8. **Choice: self-consistency.** Write down the 2–6 **key decisions** of your answer (the pick, the order, what is left out, the verdict). Dispatch 3 independent subagents in parallel, each with the user's request and the same facts you verified (files, command results) — never your answer, your key decisions or your reasoning. Each returns its own answer. For each key decision count how many of the 3 reached the same one:
   - 3/3 → supported.
   - 2/3 → report what the dissenter saw. Keep your decision only if you show evidence that refutes it; otherwise change the answer or cap confidence at Medium.
   - ≤1/3 → change the answer or confidence is Low; say what the agents saw that you didn't.
   Report it as "k of N decisions at 3/3" plus each dissent in one line.

**No subagent tool** (some harnesses have none): run step 7 as one separate pass where you re-read only the request and the corrected answer, and run step 8 by writing two alternative answers from the facts alone before comparing. Count your draft plus the two alternatives as 3 votes. Say in the table that the check was not independent, and cap confidence at Medium; this cap applies even when all 3 agree.
