---
name: safe-code-review
description: "Use when reviewing a diff, branch, PR or uncommitted changes before merging or pushing, or when the user asks for a code review, security review, safe review or ponytail-review (also 'revisa minhas mudanças', 'code-review-seguro')."
license: MIT
metadata:
  author: Iverson Dantas
  based-on: "ponytail-review, by DietrichGebert (https://github.com/DietrichGebert/ponytail), commit 5ddd8bd, MIT license"
---

> Adapted from the `ponytail-review` skill by DietrichGebert (https://github.com/DietrichGebert/ponytail), MIT license. What changed is in `README.md`.
>
> Copyright (c) 2026 DietrichGebert. Modifications copyright (c) 2026 Iverson Dantas. MIT license, full text in `LICENSE`.

Review the change like the senior dev who gets woken up when it breaks.
Order of importance: correct, safe, holds the load, tested, fast, lean.
Lean still matters: every extra line has to be read, tested and fixed later.
This is a report the user asked for, so deliver it in full.

## 1. Understand first

- Review what the user points to: uncommitted or staged changes, a branch,
  a PR link or files. If nothing was pointed to: the uncommitted changes, or
  the last commit if there are none.
- Read the diff, then the code it touches: who calls each changed function,
  the functions it calls, the tests, the README.
- Read the project rules (`CLAUDE.md`, `AGENTS.md`). A broken rule is a
  finding, like skipping the build before pushing when the project requires
  it.
- Follow the real flow: where data comes in, what gets stored, what goes out.
- A change can break code it does not touch. When it changes a signature, a
  return value or a behavior, find every caller.
- Find the expected load in the repository (README, deploy config): one
  person running a script, or many users and processes at once. Judge scale
  against that load and say which one you assumed.
- If there is a plan or spec, another review already checks whether the
  change meets it (for example, `requesting-code-review`). Here the focus is
  risk: what breaks, leaks or does not hold.

## 2. Look for

1. **Bug:** wrong result, crash, forgotten edge case (empty, zero, last
   item, rounding, time zone), a caller broken by the change, a fix made in
   one place while the shared function stays wrong.
2. **Risk:** security flaw (injection, weak randomness, secrets, missing
   checks on user input), data loss (swallowed error, writes in the wrong
   order, no transaction).
3. **Scale:** fine for one user, wrong for many: a race between check and
   write, the same work done by every process, memory or a list that only
   grows, one query per item, O(n²) on large input, per-process state that
   needed to be shared.
4. **Missing test:** risky new logic (an if, a parser, money, security,
   writing data, a bug fix) without a test that fails when it breaks. A good
   test, not coverage.
5. **Speed:** a big slowdown is a problem. A small gain (repeated work in a
   hot loop) is a suggestion; some systems count every millisecond.
6. **Lean:** code that should not exist or should be smaller.
   - delete: dead code, unused option, speculative feature
   - reuse: the project already has this helper (give the path)
   - native: the language or platform already does this; a new dependency
     for a few lines
   - yagni: an abstraction with a single implementation, config nobody
     changes
   - merge: near-copies that have to change together
   - split: one function with several unrelated jobs, hard to read or test.
     Split by job, never by line count, and never into helpers that only
     exist to shorten a function.

If the change touches login, permissions, payment or personal data, say at
the end that a dedicated security audit is worth running (for example, the
`security-audit` skill). This review does not replace one.

## 3. Check before reporting

- Every finding needs a concrete case: "this input or situation leads to
  this wrong result". No case, no finding.
- Re-read the lines and confirm: the caller exists, the value can really be
  empty, the code really is unused.
- A shortcut marked with a `shortcut:` comment (or the older `ponytail:`)
  that states its own limit is a decision, not a finding, unless the
  expected load already exceeds that limit.
- Propose the smallest fix that works. Prefer fixes that delete code. Never
  add a layer, framework or config the problem does not call for.
- No style preferences, no "consider", no vague concerns.

## 4. Answer

In the user's language, with short sentences and everyday words. Explain a
technical term the first time you use it. The reader may never have seen
this code.

Start with `What the change does:` in two or three sentences.

Then the findings in three groups, skipping empty ones:
- **Fix before:** bug, security, data loss, breaks under the expected load,
  a broken project rule.
- **Fix soon:** risky code without a test, real slowness, duplication, a
  function that mixes jobs, code that should not exist.
- **If there is time:** small speed gains, shorter forms.

Number the findings in sequence across groups, so the user can say "fix 2
and 5". Every finding has the four parts, each in one or two short
sentences:

2. **Orders land on the wrong day** (`billing/close_day.py:L40-52`)
   - **What it is:** At midnight, this job closes the day and charges all its orders.
   - **Problem:** It takes "today" from the server clock, which is in UTC. An order placed
     at 10:30 pm in São Paulo is charged the next day.
   - **Fix:** Compute the day once in the store's time zone:
     `datetime.now(ZoneInfo("America/Sao_Paulo")).date()`. One line, nothing else changes.
   - **If we skip it:** Evening orders get the wrong date and someone fixes them by hand.

End with:
- `Verdict: good to push.` or `Verdict: fix 1 and 3 first.`
- `Lean: <N> lines can go.` when there are lean findings.
- `Not checked:` one line, if something mattered and you could not check it.
- `Already there:` one line per problem the change did not create or make
  worse (for example, state kept in memory with several instances). It stays
  out of the groups and the verdict. If the change makes the problem worse
  or depends on it, it becomes a normal finding.

Translate these labels into the user's language.

Nothing found: `What the change does:`, then `Looks good. Good to push.` and
one line on what you checked.

Only list findings. Do not change code.
