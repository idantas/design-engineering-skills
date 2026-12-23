# safe-code-review

Adapted from the `ponytail-review` skill in [Ponytail](https://github.com/DietrichGebert/ponytail), by DietrichGebert, under the MIT license (see `LICENSE`). Formerly `code-review-seguro`.

## What changed from the original

Based on `skills/ponytail-review/SKILL.md` from Ponytail (commit `5ddd8bd`, 2026-12-10). Changes in this version, by Iverson Dantas:

- Answers in the user's language instead of always in English.
- A broken project rule (`CLAUDE.md`, `AGENTS.md`) is a finding.
- A defined role when another review exists: that one checks the plan, this one looks for risk.
- A prompt to run a dedicated security audit when the change touches login, permissions, payment or personal data.
- An `Already there:` line for problems the change did not create, kept out of the verdict.
- The time-zone example moved to São Paulo.
