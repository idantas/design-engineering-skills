# lazy-code

Adapted from the `ponytail` skill in [Ponytail](https://github.com/DietrichGebert/ponytail), by DietrichGebert, under the MIT license (see `LICENSE`).

## What changed from the original

Based on `skills/ponytail/SKILL.md` from Ponytail (commit `5ddd8bd`, 2026-12-10). Changes in this version, by Iverson Dantas:

- Answers in the user's language, with triggers in English and Portuguese.
- Reads the project rules (`CLAUDE.md`, `AGENTS.md`) before writing, and they win over the skill.
- Works alongside TDD: the test comes first, and this skill only decides the size of the solution.
- Rules for money in floating point and for edge cases the request does not cover.
- Name `lazy-code` and command `/lazy-code`, so it is not confused with the original plugin.

Only the skill was adapted. The Ponytail plugin's hooks and dashboard are not part of this version.
