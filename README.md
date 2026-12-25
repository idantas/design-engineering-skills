# Design Engineering Skills

Skills for the intersection of product design and engineering, for coding agents (Claude Code, Codex, Cursor). They cover the roles a product designer often takes on in a small team: product (what to build next, how to price it), UX (auditing products with AI and agents) and engineering (planning, writing lean code, reviewing before you push). These are the ones I use every day. Each folder in `skills/` is a complete skill.

The instructions are in English and the skills answer in the user's language. Each one was tested before and after every change, including with answers in Brazilian Portuguese.

Open source, MIT license: use, copy and adapt them, keeping the credit.

| Skill | What it is for |
|---|---|
| [you-sure](skills/you-sure) | Reviews a plan or recommendation before delivering it and computes confidence from evidence. Runs on its own for plans, on "are you sure?" and before irreversible actions. |
| [agentic-ux-audit](skills/agentic-ux-audit) | Finds the agent in the code and audits the UX of a product with AI in 23 items and three blocks: control (does the agent respect the person?), people (do they understand it, trust it the right amount and correct it?) and agents (AX: can an outside agent use the product?). Also points out improvement opportunities grounded in the code. Shows the Top 3 in the chat and saves the full report, with paste-ready fixes for your agent, to `docs/ux-audit-<date>.md`. |
| [next](skills/next) | Reads the project and the roadmap and says what the next phase is, separating what works from what only exists in the code. |
| [lazy-code](skills/lazy-code) | Makes the smallest complete change: no abstraction, dependency or "for later" code. |
| [safe-code-review](skills/safe-code-review) | Reviews a diff before pushing: bugs, security, scale and tests, with a verdict. Formerly `code-review-seguro`. |
| [product-pricing](skills/product-pricing) | A pricing specialist for B2B, B2C and AI products: diagnoses the product, searches the market, lets the owner choose among Reforge's 4 decisions and answers the best price, the payback and why, computing margin, earnings, owner payback and a 4-step profitability ladder with a script, in three scenarios. |
| [convo-design-audit](skills/convo-design-audit) | Audits anything a person reads or hears from a chat or voice assistant (a reply, a question, options, onboarding, an error, a voice line, generated UI) against Erika Hall's *Conversational Design*, John Maeda's *The Laws of Simplicity* and rules for the LLM era. Returns a verdict and up to 5 failures, each with its rule and source. The book rules are our own summary; the books are not included. |

## Install

Claude Code, just for you:

```bash
git clone https://github.com/idantas/design-engineering-skills.git
cp -R design-engineering-skills/skills/you-sure ~/.claude/skills/
```

Replace `you-sure` with the skill you want. For a single project, copy it into `.claude/skills/` inside it. In Codex and Cursor, use each one's skills folder.

Optional shortcut in Claude Code: type `/ux-audit` instead of `/agentic-ux-audit`. The file is in the skill folder; copy it to your commands:

```bash
mkdir -p ~/.claude/commands
cp design-engineering-skills/skills/agentic-ux-audit/ux-audit.md ~/.claude/commands/
```

Then `/ux-audit` runs the full audit, and `/ux-audit ax` (or `control`, `people`) runs one block.

## License

MIT, in `LICENSE`. `lazy-code` and `safe-code-review` are adaptations of [Ponytail](https://github.com/DietrichGebert/ponytail), by DietrichGebert, also MIT: each one carries the original license in its own folder.
