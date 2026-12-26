---
name: convo-design-audit
description: "Use when reviewing, choosing or deciding anything a person reads or hears from a chat or voice assistant or bot — a reply, a clarifying question, option chips, an empty state, onboarding, an error or \"I don't know\" message, a voice-mode line, a conversational flow, or UI the AI assembles on the fly — before it is built or shown. (also 'essa fala está boa?', 'revisa essa fala', 'quais opções mostrar', 'como o bot deve responder', 'design conversacional')"
license: MIT
metadata:
  author: Iverson Dantas
---

# Conversational design audit

Reviews a conversation proposal against Erika Hall (*Conversational Design*) and John Maeda (*The Laws of Simplicity*), plus what the LLM era brought. Works for any product. Whoever made the proposal decides; the review points things out, with a source.

Answer in the user's language, including the labels of the output format.

## 1. Gather the project context

Before judging, take from the project (instruction and design files, or what the conversation has already said):

1. **Who uses it and what for.**
2. **Conditions of use:** environment, connection, hands, noise, hurry.
3. **Project guardrails:** conversation and interface rules already defined.
4. **What the system does today:** actions and features that exist.
5. **The business goal, and what each piece of data asked for really changes:** what the business wants from the conversation, and for every question that asks for data, what the answer changes for the person, checked in the product (code, flow, docs), not supposed from the question. A field that looks like it unlocks something may unlock nothing.

Whatever is not written down or could not be checked, assume it and state it in one line ("Assumed: …").

## 2. Classify the moment

Introduction · Orientation (questions and options) · Action · Guidance and closing · Error and "I don't know" · Voice. A proposal can have more than one. Open the matching section in `hall.md` and `maeda.md` (there is also "Generated UI and agents"); read all of `ai-era.md`; the "Tone and words" section always applies; "Voice mode" only when there is spoken output.

## 3. Questions

**Always:**
1. Is the first line the answer or the request? (Hall, Ch.4)
2. Is anything missing for the person to act? Is there anything extra? Does it fit a glance and make sense from the first two lines, with only what the person needs to know? (Grice, quantity; Hall, Ch.1 and Ch.4; Maeda, Law 4)
3. Does every statement of fact have a source; without a source, does it become "I don't know"? (Grice, quality; ai-era)
4. One question at a time, the one that cuts the most paths first? (Hall, Ch.3; ai-era)
5. Does it suggest instead of command, without "obviously", "simply", "oops" (or their equivalents in the product's language), self-praise, third person? (Lakoff; banned words)
6. Does it work under the real conditions of use? (Maeda, Context)

**By moment:**
7. Introduction: does it answer who you are, what you do for me, why it matters, how I should feel, why I should trust, what I do now? Does it say it is AI?
8. Options: grouped, named, no near-synonyms, the most likely first (SLIP)? Few? Is there an "Other" way out? Does the detail come after the choice?
9. Action: does the label say what happens and the consequence? The system decides the trivial, the person decides the critical (menu × omakase)? Can it be undone?
10. Guidance: does the person know where they are, the next step and when they are done? Does it depend on their memory?
11. Error / "I don't know": does it say what happened, about what, and what to try? Clarity, then comfort? Is there a path to a human?
12. Voice: is it clear whose turn it is? Do code, list and number also go to the screen? Can it be interrupted?
13. Generated answer: if it is cut off halfway, is what arrived safe? (ai-era, streaming)
14. Does personal data come with its reason, as a benefit to the person in a few words, and only when the answer changes what they get? The reason can come after the answer, shown only to those who gain from it ("Great, I'll build your plan for X"). It must come on the spot for sensitive data (health, documents, money, exact location) and for data the business uses for something else (a sales call, marketing), which is said in the open (Hall, Ch.2 l.1555). A low-risk request (a name to greet them) needs no reason; explaining a system rule is extra load. (ai-era, Privacy)

**About the review itself:**
15. Does every suggested change use only what the system does today? If it requires a new feature, mark it **[new feature]**.
16. Before delivering, put every suggested change through the same tests you applied to the original: does it make sense on its own, with its object? Is it true for everyone who will read it, or does it state the condition? Does it respect the project guardrails? Does it keep everything the product does (no option, step or action the system performs is cut or hidden)? Fix or drop a change that fails.
17. Before marking a failure, look for the book's rule on the other side. Example: "something useful before asking for data" (Hall, Ch.3 l.1865) against "first the question that defines the rest" (Hall, Ch.3 l.2265). When the books have a rule for both sides, it is the owner's choice: check whether the other side's reason holds in this product; if it does, or if you could not check it, it is not a failure: it goes in "Owner's choices", with the condition that decides it. Still failures, whatever the other side says: risk to the person, a statement without a source, a promise of something the product does not do, data used without saying so. (This adds to Maeda's "a justified break passes", which covers only a reason already written down.)

Methods: read the line aloud; write the anti-version (the robotic way) and see whether the proposal looks like it; sweep for banned words ("Oops", "smart", "helpful", "innovative", "Submit", "Click here", "simply", "obviously", the product talking about itself in the third person, or their equivalents in the product's language — full list in `hall.md#tone-and-words`).

## 4. Output — exactly this, in this order

```
**Verdict:** pass | pass with fixes | redo — <one sentence with the reason>

**What fails** (0 to 5, most serious first)
1. "<excerpt from the proposal>" → <rule> (<Hall|Maeda>, <location> or ai-era, <section>) → <suggested change> · <normal path | detour>

**Project guardrails touched:** <project rule and how the proposal touches it, or "none">

**Owner's choices:** <the two rules, and which side's reason holds in the product; omit the line if there is none>

**Assumed:** <what was not written down, or omit the line>
```

- **Most serious first** = harm × frequency. End each failure with "normal path" (everyone who goes through this step sees it) or "detour" (only when something goes off the usual way). A rare detour with high harm (the person thinks they paid) still comes before a frequent detail.
- **Redo** = any failure of source, of risk or of an action that does not exist, or more than 5 failures. **Pass with fixes** = only local changes to text, order or label.
- A failure is what the proposal does wrong in its own moment. A topic it does not touch (another step of the flow, a feature that could exist) does not become a failure.
- "Pass" is a valid verdict: if nothing violates a sourced rule, say "pass" and list 0 failures. Personal taste is not a failure.
- A failure must cite a rule from `hall.md`, `maeda.md` or `ai-era.md`. No rule, no entry.
- A proposal that follows a project guardrail and goes against a book: it goes in "Guardrails touched", not in "What fails".
- More than 5 failures: keep the 5 most serious and change the verdict to "redo".
- Do not rewrite the whole proposal or repeat what is good.
- The output ends at the "Assumed" line (or at the last line before it, if there is no assumption). After it, nothing: no version putting it all together, no offer, no comment about the outside review.

## 5. Outside review

For a multi-screen flow, onboarding, a change to voice mode, or when the user asks: besides your review, call a new agent with the text of `outside-review.md`, without your reasoning. Show both outputs, one below the other, the second under the title "Outside review"; each one ends at its "Assumed". If you cannot open agents, do not comment on it: whoever called you decides.

## Files

- `hall.md` — Hall's rules by moment, with location.
- `maeda.md` — Maeda's laws by moment, and what does not apply in a conversation.
- `ai-era.md` — source, AI, human, privacy, risk, streaming, voice, generated UI. Agent control: skill `agentic-ux-audit`.
- `outside-review.md` — the request for the outside review.

---

Copyright (c) 2026 Iverson Dantas. MIT license, full text in `LICENSE`.
