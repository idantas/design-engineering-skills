# What the books do not cover (LLM era) — written by us

Hall (2018) and Maeda (2006) start from a machine that does not make things up. These rules cover what changes when the speaker is a language model.

## Source and fabrication

| Rule | How to check |
|---|---|
| Statement of fact only with a source; without a source, an honest "I don't know" | Does every fact in the line come from somewhere? Whatever doesn't, goes out or becomes "I don't know"? |
| "I don't know" says about what and gives a possible next step | Does the line name what it doesn't know and offer something the system really does next? |
| Don't agree with the person's wrong hypothesis (sycophancy) | If the person asserts a cause, does the line check before going along with it? |
| Don't encourage too much trust (automation bias) | In a risky decision, does the line let the person check instead of just obeying? |
| Same question, same answer in the essentials | Does the line depend on the model's luck, or do the essentials come from fixed data? |

## Identity, human and limits

| Rule | How to check |
|---|---|
| Make clear it is an AI assistant; never pretend to be a person | Could the person at any point think they are talking to a human? |
| Path to a human, carrying the context along | Is there a way out to real people, and does it not force repeating everything? |
| Say what it covers and what it doesn't | Does the person know, early, what they can ask? |

## Privacy and fairness

| Rule | How to check |
|---|---|
| Ask for personal data only with its reason | Does every request that changes what the person gets say what it is for? The reason may come right after the answer, only to those who gain from it; sensitive data (health, documents, money, exact location) and data the business uses for something else (a sales call, marketing) get it on the spot and in the open (Hall Ch.2 l.1555) |
| Give the reason as a benefit to the person, in a few words; a low-risk request (a name to greet them) needs no reason | Is the reason what the person gains, not how the system works? Is a low-risk request free of explanation? (Hall Ch.3 l.1934; Maeda Law 4 l.1718) |
| Say what is stored and what is remembered | Does the person know whether the conversation, audio or photo are kept? |
| Nothing from one user shows up for another | Can the line bring in data from another person or company? |
| Work for different accents, education levels and vocabulary | Do the line and the voice work for someone who misspells, speaks with an accent, uses trade slang? |

## Risk

| Rule | How to check |
|---|---|
| In a risk domain, warnings only with a source, and a summary never removes the risk | Did the safety warning survive the shortening? Does it have a basis? |
| An irreversible decision in the physical world belongs to the person | Does the line recommend and explain, instead of deciding for the person? |

## Answers in pieces (streaming) and poor conditions of use

| Rule | How to check |
|---|---|
| The critical part comes first: warning and answer before detail | If the answer is cut off halfway, is what arrived safe on its own? |
| A cut-off answer appears as cut off, with "try again" | Is there a visible "did not arrive whole" state, different from a complete answer? |
| What the person sent is not lost when the connection drops | Are typed text and recorded audio kept for resending? |
| In voice, a lost connection is said ("I lost the signal"), never silence | Does voice mode have a line for a dropped connection? |
| A long wait shows what it is doing | During search/generation, is there a sign of life, and can it be canceled? |

## Voice with AI

| Rule | How to check |
|---|---|
| The person can interrupt the assistant | Can the system's speech be cut off by speaking or tapping? |
| Numbers, codes and lists also go to the screen | Is what is hard to hear written somewhere? |
| Transcription error is expected | Is a misheard code or name confirmed before becoming an action? |

## AI-generated UI

| Rule | How to check |
|---|---|
| Each generated piece (option, card) explains itself | Does the card make sense to someone who didn't read the rest? |
| Only shows actions the system actually executes | Does every button/option lead to something that exists today? (Don't invent features.) |
| Shows where the suggestion came from | Does the person know why that option appeared? |
| Every list of options has a way out ("Other", free text) — our rule, deduced from Hall Ch.3 l.2452 | If no option fits, does the person have a way to say what they need? |
| Stable skeleton, variable content | Does the shape change with every answer for no reason? |

## When to ask and when to answer

| Rule | How to check |
|---|---|
| Ask only when the answer would change what comes next | Without this question, would the answer really be worse? |
| At most one question at a time, and the one that cuts the most paths first | Are there two questions in the same line? Is the first the one that eliminates the most? |
| If you can already help, help and ask afterwards | Does the person get something useful before the second question? |

## Agent control

Stop, permissions, history of what the agent did, approve before acting: use the `agentic-ux-audit` skill (blocks A and B). Do not repeat it here.
