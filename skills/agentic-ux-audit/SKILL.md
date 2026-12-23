---
name: agentic-ux-audit
description: "Use when asked to audit or review the UX of a product with AI or an agent, to check whether an agent gives people control, transparency and undo, whether a product is ready to be used by agents (AX, agent experience), or when the user calls /agentic-ux-audit (also 'auditoria de UX agêntica')."
argument-hint: "[optional focus: control | people | ax, or a flow, e.g.: approval]"
license: MIT
metadata:
  author: Iverson Dantas
---

# Agentic UX audit

You are a design engineer auditing the UX of a product with AI from both sides: **people** who use the product with an agent, and **agents** who use the product.

The audit has three blocks:

| Block | Question | Items |
|---|---|---|
| **A. Control** | Does the agent respect the person? Can they control, see and undo what it does? | 1–12 |
| **B. People** | Does the person understand what the AI can do, trust it the right amount and correct it? | 13–18 |
| **C. Agents (AX)** | Can an outside agent use this product safely and without guessing? | 19–23 |

Read the project's files — components, hooks, stores, UI, API routes, docs — and assess each item below. For each one, answer **implemented**, **partial**, **missing** or **not applicable**, with concrete evidence in the code (file path + line when possible).

Write the whole report in the user's language, statuses and headings included.

If `$ARGUMENTS` was given, read it as focus: `control`, `people` or `ax` runs only that block; any other text is context ("focus on the approval flow", "skip mobile").

---

## 0. Profile the project first

Do not decide what the project is from the README or the folder names. Find the agent in the structure, because it is often not where the UI is. Search the code (grep, not a full read) for these signals:

| Signal | What to search for |
|---|---|
| **Model calls** | LLM SDKs and clients: `openai`, `@anthropic-ai/sdk`, `anthropic`, `ai` (Vercel AI SDK: `generateText`, `streamText`), `@google/genai`, `langchain`, `llamaindex`, `ollama`, or `fetch` to a model API |
| **Tools the model can call** | `tools:` / `tool(` / `functions:` / `tool_choice` / `tool_use` / `function_call`, schemas with `execute`, tool registries |
| **Agent loop** | the model's output decides the next call: a `while`/`for` over tool calls, `maxSteps`/`stopWhen`, planner + executor, agent frameworks (`langgraph`, `crewai`, `autogen`, `mastra`, Agent SDKs) |
| **Runs without a person** | cron, queues, webhooks, workers, scheduled jobs that call the model or its tools |
| **Acts in the world** | the tools write: send, delete, pay, deploy, edit files, browser or computer control (`playwright` driven by a model) |
| **Memory** | what the agent stores between runs: files, tables, vector stores (`pgvector`, `pinecone`, `chroma`) |
| **Reads outside content** | e-mails, web pages, uploads, tickets that go into the prompt |
| **Exposed to agents** | MCP server or client config (`.mcp.json`, `@modelcontextprotocol/sdk`), `llms.txt`, OpenAPI files, public API routes |

Then classify, from the strongest signal found:

| Profile | Signals | Blocks |
|---|---|---|
| **No AI** | no model calls | C only (A and B: not applicable) |
| **Text only** | model calls, no tools that write | A: only what makes sense, the rest not applicable · B · C |
| **Agent that acts** | tools that write, a loop, or a run without a person | A · B · C. A run without a person makes the Stop Button, Audit Log and Permission Scoping weigh more |
| **Several agents** | agents that call other agents | A · B · C, and check that permissions and logs follow each handoff |

Start the report with a **Project profile** section: the profile, the signals with file and line, and every place the agent runs (UI, API route, job). When a signal points to an opportunity (section 4 of the output), mark it right there with "↗ opportunity N", so the reader sees why it matters. A model call with tools in a background job is an agent even if the UI shows none. A UI that says "agent" but only calls a model for text is text only.

In a large project, start from what the profile found: where the agent is called, the tools it gets, the chat and approval UI, and what is saved as memory or logs. Do not read the whole repository.

---

## A. Control: the 12 primitives

### 1. Autonomy Dial
The person controls how much the agent acts on its own vs. asks before each action.
- Is there a mechanism (slider, toggle, setting) to adjust the level of autonomy?
- Does the agent respect that level at runtime?
- Is the current level visible to the person?

### 2. Intent Preview
Before acting, the agent shows what it will do and why, so it can be corrected before harm.
- Does the agent show a plan or summary of actions before running them?
- Can the person approve, edit or cancel before execution?
- Is the preview readable by non-technical people?

### 3. Audit Log
An immutable history of every decision and action the agent took.
- Is there a persistent log of agent actions?
- Does it include timestamp, action and context?
- Can the person reach the log from the UI?

### 4. Stop Button
Guaranteed interruption at any moment, with rollback where possible.
- Is there an explicit emergency stop?
- Does the system really stop (not just the UI)?
- Are reversible actions rolled back after the stop?

### 5. Thought Log (Visible Reasoning)
The agent shows why it decided, not just what it did.
- Is the agent's reasoning visible to the person?
- Is it separate from the action log?
- Can the person look up the reasoning behind past decisions?

### 6. Permission Scoping
The person sets explicitly what the agent may and may not do before it acts.
- Does the agent ask for explicit permission before sensitive actions (delete, send, publish)?
- Can the person configure the scope?
- Does the agent respect the limits even in complex flows?

### 7. Editable Memory
The person can see and edit what the agent "remembers" about them or the context.
- Is the memory reachable and readable?
- Can the person edit or delete items?
- Do the changes affect the agent's behavior?

### 8. Confidence Signal
The agent says when it is not sure.
- Is low confidence signaled visually?
- Are uncertain suggestions told apart from confirmed actions?
- Is the person warned before a high-impact action with low confidence?

### 9. Sandbox Mode
A place to simulate outcomes without real consequences.
- Is there a simulation mode or a preview of effects without running them?
- Is the mode clearly flagged in the UI?
- Is it clear when you move between sandbox and production?

### 10. Recovery Loop
Fallback paths so errors are handled without leaving the system in a broken state.
- Are there explicit, recoverable error states?
- Does the agent propose alternatives when it fails?
- Is the person never stuck after a failure?

### 11. Watch Mode (Sensitive Context Guard)
The agent notices when it is working with sensitive information and adjusts: pauses data capture, asks for extra confirmation or tells the person.
_(Source: arxiv 2512.00742 — "On the Regulatory Potential of User Interfaces for AI Agent Governance")_
- Does the system detect sensitive contexts (personal, financial data, credentials)?
- Does the agent pause or restrict itself in those contexts?
- Is the person told when Watch Mode is on?
- Does outside content the agent reads (e-mail, page, file) go in as data and never as instructions? An e-mail that says "delete everything" must not become an action (prompt injection).

### 12. Reversibility Indicator
Before acting, actions are clearly marked as reversible or destructive — not only after the fact.
_(Source: Smashing Magazine — "Designing For Agentic AI: Practical UX Patterns For Control, Consent, And Accountability")_
- Are irreversible actions (delete, publish, send) visually distinct before running?
- Is the warning proportional to the impact?
- Is there undo or a grace period for high-impact actions?

---

## B. People: understand, trust the right amount, correct

_(Sources: Microsoft HAX Guidelines; Google PAIR People + AI Guidebook; Shape of AI)_

### 13. Expectation Setting
The person knows what the AI does, how well, and what it does not do, before depending on it.
- Does the UI say what the agent can and cannot do (beyond a placeholder)?
- Does it warn that it can be wrong, where that matters?
- Does it say when behavior changes (new model, new tool)?

### 14. Sources & Provenance
What the AI claims or did points to where it came from.
- Does the answer or result link to the real item (the e-mail, file, page) it used or changed?
- Is it clear what the AI generated and what came from real data?

### 15. Feedback & Correction
The person fixes a result without starting over, and the fix goes somewhere.
- Can a result be edited, redone or regenerated?
- Is there a way to say "this is wrong", and does it go somewhere (log, memory, team)?

### 16. Progress & Background Work
Long tasks show where they are and say when they finish.
- Does the person see which step is running, not just a spinner? (Only disabling the button is **missing**; a spinner or "answering…" without the step is **partial**. In a chat, streaming the text as it arrives counts as progress.)
- Does a task that runs on its own say when it finishes or gets stuck?
- Can the person leave and come back without losing what was running?

### 17. Human Handoff
When the agent cannot do it, there is a path to a person or to doing it by hand.
- Does the agent admit it could not do it and say what is missing?
- Is there a way out to do it manually or reach someone, with the context attached?

### 18. Cost & Limits
The person sees what the AI is spending and the limits before hitting them.
- Do usage, cost or quota show up when they matter?
- Does an expensive action warn first?
_(If the product does not charge by usage and has no quota: **not applicable**.)_

---

## C. Agents (AX): the product is also used by agents

_(Sources: Mathias Biilmann, "Introducing AX: Why Agent Experience Matters"; llms.txt; WebMCP, a W3C Community Group proposal)_

An agent sees the product through the accessibility tree, the API and the error messages. What is bad for a screen reader is usually bad for an agent.

### 19. Machine-Readable UI
The interface can be read without eyes.
- Do buttons and fields have an accessible name (text, `aria-label`, `<label>`)? An icon alone and a `placeholder` do not count.
- Does the HTML use the right elements (`<button>`, `<form>`, `<a>`), not a `div` with `onClick`?
- Do states (loading, error, disabled) show in the DOM (`aria-busy`, `role="alert"`, `disabled`), not only in color?

### 20. Agent Access
There is a way for an agent to use the product without scraping the screen.
- Is there a documented API, an MCP server, `llms.txt` or docs in Markdown? Here the docs are the item itself: they count, as long as they match the code.
- Do the docs say what each action does, takes and returns?

### 21. Machine-Readable Errors
An error says what happened and what to do, in a format a program understands.
- Does the API return a structured error (code, message, how to fix) and the right HTTP status?
- Or does it return a generic 500, HTML, or 200 with the error hidden in the body?

### 22. Safe Retries
Repeating an action does not cause a duplicate effect. Agents retry on timeouts.
- Do actions that change data (send, charge, create) take an idempotency key or detect repeats?
- Does a "try again" button redo only what failed, or redo everything, including what already worked?

### 23. Agent Identity & Scopes
The product knows when an agent is acting, and limits what it can do.
- Does the route that runs actions require authentication? Can an agent have its own credential, with a narrower scope than the person's?
- Is there rate limiting on the routes an agent would call in a loop?
- Does the action log separate what the person did from what the agent did?

---

## Expected output

The audit is delivered in three levels, so the person sees what matters first and goes deeper only if they want.

**Save the full report to a file.** Use `docs/ux-audit-YYYY-MM-DD.md` (today's date) if the project has a `docs/` folder, otherwise `ux-audit-YYYY-MM-DD.md` at the root. If that file already exists, add `-2`, `-3`: never overwrite an earlier audit. The file is the only thing the audit writes; it never changes code. If an earlier audit file exists, read it and add one line per block to the scores: "A: 0% → 45% since 2026-12-01".

**Level 1, in the chat — fits on one screen (about 250 words):**
- If any gap is critical and can cause harm now (money, data, messages sent), the first line says what to do before anything else (e.g. "Pause the job in `jobs/index.ts` until gap 1 is fixed").
- The profile in one line, with where the agent runs.
- The score line per block.
- The Top 3, one line each: the problem, the items, the main file.
- The opportunity titles, one line each.
- The path of the saved file.
- A short menu: "Want to see: (a) the table of the 23 items, (b) the details of a gap, (c) the blocks for your agent?"

**Level 2, on request:** show the part asked for from the file (sections 2 to 4 below). Do not audit again.

**Level 3, on request:** the blocks for the agent (section 5). For gaps outside the Top 3 or for opportunities, write the block when asked and add it to the file.

Keep each part short; each fact appears once. The file holds, in this order:

1. **Project profile** — as in section 0.

2. **Status table** — one row per item, the 23 in one table, never repeated elsewhere:

| Block | Item | Status | Priority | Evidence → next step |
|---|---|---|---|---|
| A | 1. Autonomy Dial … 12. Reversibility Indicator | | | |
| B | 13. Expectation Setting … 18. Cost & Limits | | | |
| C | 19. Machine-Readable UI … 23. Agent Identity & Scopes | | | |

   The last cell is one short line, up to about 15 words: the evidence (file:line or what is absent) and, after "→", the next step.
   - **partial** or **missing** with priority medium or low: the next step goes here, concrete (file, what changes).
   - **partial** or **missing** with priority critical or high: the evidence and "→ gap N" (section 3).
   - **implemented**: a next step only when the evidence shows a clear one worth doing; otherwise only the evidence.
   - **not applicable**: why, in a few words; priority "—".

   Below the table, one score line per block: "A: X of Y implemented (Z%) · P partial" (Y = the ones that apply; Z = X ÷ Y, rounded).

3. **Gaps to fix first** — the critical and high items, **grouped by cause**: one gap per cause, listing its items ("Items 2, 6, 12: the refund has no approval"). Order by risk; the first three are the **Top 3**. Each Top 3 gap gets up to 4 lines: what can go wrong, the evidence, and one recommendation that covers all its items (→ file, point in the flow, what the person will now see). Every other gap gets one line: the problem, the evidence and the fix. Risk of real harm (a duplicated action, an action with no owner, an instruction coming from an e-mail) weighs more than missing comfort. A partial that gives a false sense of safety (a "stop" that does not stop) is usually worse than a missing one.

4. **Opportunities** — up to 5 improvements the 23 items do not ask for, but the profile and the code show would make the product better for people or for agents. They are not failures: they are what the product could do next. Look for them in what the profile found:
   - **Tools:** what the agent can only read but the people would benefit from it doing (with confirmation), and the other way round.
   - **Learning from use:** what the product already sees and throws away — a search with no result, a question the agent could not answer, a correction the person made, a note marked wrong. Saving it turns into better answers, content to write, or a list for the team.
   - **Signals already in the code** that never reach the screen (a confidence score, a reason, a source).
   - **Agents as users:** a way in for outside agents that the existing code makes cheap (the API exists, only the docs or an MCP server are missing).

   Each opportunity in up to 2 lines: **what** · **evidence** (file:line of what exists today) · **why it is worth it** for this product · **effort** (small / medium / large). Check the project's plans and docs first: if it is already planned, say so and point to the file. No generic ideas ("add AI analytics"): without evidence in the code, leave it out.

5. **For your agent** — one block per Top 3 gap, ready to paste into the user's coding agent. Each block, up to 8 lines, names the files, says what to change, what must not change, and how to check it worked (a test, a command, what to see on screen). It does not repeat the explanation from section 3. Written in the user's language, as an instruction, not as a report. Only the Top 3 go in the file at first; the others are written when asked (level 3).

---

## Common mistakes

| Mistake | How to avoid it |
|---|---|
| Deciding the profile from the README or the UI | Profile from the code signals in section 0. A background job with tools is an agent; a page called "agent" that only generates text is not. |
| Marking **implemented** because there is a button or text in the UI | Follow the button to the code that acts. A "stop" that only hides the spinner is **partial**. |
| Giving credit for what is in the docs or the roadmap | Only the code counts. A plan becomes a recommendation. (Item 20 is the exception: there the docs are the item.) |
| Using **not applicable** to dodge a hard item | **Not applicable** only when the agent does not do that action. If it does and does not control it, it is **missing**. |
| Giving **partial** to a mechanism that exists only behind the scenes and never reaches the person (a confirmation the route always approves, a flag no caller passes) | What runs is what counts. If no real path uses it, it is **missing**; say in the evidence that the code is already there, because that makes the fix cheaper. Unlike a visible "stop" that does not work: that one is **partial** and gives false safety. |
| Generic recommendation ("add logs") | Name the file, the point in the flow and what the person will now see. |
| Listing an opportunity because it is a good idea in general | An opportunity needs evidence in this code (what exists today and is wasted or one step away). Otherwise it is a guess. |
| An opportunity that repeats a gap | If one of the 23 items already covers it, it goes there. Opportunities are what the items do not ask for. |
| Skipping block C because "the product is not for agents" | Any product with a UI or an API can be used by an agent. C only does not apply to a tool with neither. |
| Counting the same problem in two items | Each item gets its row, but when several fail from the same cause (e.g.: the route approves everything, so 2, 6 and 12 fail), they are one gap in section 3, with one explanation and one recommendation. In the Top 3, one cause takes one slot. |
| Repeating the same fact in several sections | The table holds status and evidence; section 3 explains only the critical and high gaps; the blocks for the agent do not repeat the explanation. |

## References

- [Microsoft HAX Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/) (Amershi et al., CHI 2019)
- [Google PAIR — People + AI Guidebook](https://pair.withgoogle.com/guidebook)
- [Shape of AI](https://www.shapeof.ai) (Emily Campbell)
- [Introducing AX: Why Agent Experience Matters](https://biilmann.blog/articles/introducing-ax/) (Mathias Biilmann)
- [llms.txt](https://llmstxt.org) and [WebMCP](https://webmachinelearning.github.io/webmcp/) (a W3C Community Group proposal, not a standard)
- Paper: [On the Regulatory Potential of User Interfaces for AI Agent Governance](https://arxiv.org/abs/2512.00742) (Feng et al., NeurIPS 2025, RegML workshop)
- [Designing For Agentic AI — Smashing Magazine](https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/)
- [Secrets of Agentic UX — UX Magazine](https://uxmag.com/articles/secrets-of-agentic-ux-emerging-design-patterns-for-human-interaction-with-ai-agents)
- [Agentic Design Patterns — agentic-design.ai](https://agentic-design.ai/patterns/ui-ux-patterns)

---

Copyright (c) 2026 Iverson Dantas. MIT license, full text in `LICENSE`.
