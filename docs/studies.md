# What we measured

[Project overview](../README.md) · [Presentation guide](README.md) · [Report archive](../reports/README.md) · [Interactive study index](https://kajuyerim.github.io/code-llm-sizing/experiments.html#catalog)

Context Ops studies two questions. Can agents recover team decisions from completed work? Do those decisions help another agent complete a later task? A **fact** is an item of knowledge, a **check** is one scored criterion, and a **session** is one attempt at a task. A session can contain many checks.

The tables below render directly on GitHub. To interact with a figure, open [the results page](https://kajuyerim.github.io/code-llm-sizing/experiments.html).

## Reading the headline result

On a fork of Mealie, each condition covered 24 rules with two attempts per rule. The prompts omitted the rule and the source did not reveal it. A session passed only if every hidden acceptance test passed.

| What the agent received | Sessions passing | Study |
| --- | ---: | --- |
| No notes | 33% | v10 S |
| 35 automatically generated notes | 65% | v11 B |
| One relevant hand-written rule | 81% | v10 S |

Each group had 48 sessions. One maintenance run recovered 21 of 24 rules from six simulated conversations. The generated and hand-written conditions differed in both coverage and volume. The three percentages cannot isolate the effect of authorship. See [task outcomes](https://kajuyerim.github.io/code-llm-sizing/experiments.html#outcomes).

## Studies with repository evidence

Each study links to its own scoring notes. The [midterm report](../reports/2026-11-18-midterm/context-ops-midterm.pdf) describes the earlier experiments. The [supplement](../reports/2026-11-18-midterm/context-ops-supplement.pdf) provides additional evidence.

| Study and sample | What we measured | Result and limit |
| --- | --- | --- |
| [October pilot](evaluation.md#pilot-october-2026) · 60 outputs | Required facts proposed and written across three applications and five checkpoints | Claude strategies A and B fully proposed 10/20 and 9/20. Knowledge reset at each checkpoint. Writer failures affected GPT results. |
| [v2](evaluation.md#experiment-v2-5-november-2026) · three applications | Sweeper first versus fresh specialists on the same inputs | On the original Sonnet scores, A covered 17/21 required facts and B covered 10/21. The means were 233 s and 115 s per push. One run per application and condition. [Comparison chart](https://kajuyerim.github.io/code-llm-sizing/how-it-works.html#strategies) |
| [v3](evaluation.md#maintenance-rerun-and-persona-driven-development-15-november-2026) · rerun and 126 persona sessions | Maintenance on v2 inputs and later first-commit adherence | A joint reassessment scored v2 at 16/21 and 9/21, and v3 at 16/21 and 8/21. The persona study showed no clear first-commit gain. |
| [Downstream](evaluation.md#downstream-comparison-14-november-2026) · 120 sessions | Passing review checks on six tasks | No notes 146/188, A 161/188, B 152/188. B ran later. Three checks assumed the wrong namespace. |
| [Feature sequence](evaluation.md#feature-sequence-experiment-15-november-2026) · 81 sessions | Whether later features respected earlier decisions | No notes 43/60, repository notes 58/58 judged, team notes 60/60. Two repository checks went unjudged. |
| [v4](evaluation.md#team-decisions-across-repositories-15-november-2026) · 40 sessions | First-commit compliance across three repositories | Rule checks rose from 29/48 to 42/48. Commit formatting accounted for 12 of the 13 additional passes. |

## Studies with aggregate results

The source for v5 through v11 is the team's December 18, 2026 poster handoff, specifically its experiment catalog, number index and chart data. The links open the corresponding figures and explanations in the local site. The raw sessions, judgments and experiment workspaces remain outside this repository. These summaries describe historical configurations.

| Study and sample | What we measured | Result and limit |
| --- | --- | --- |
| [v5 · Team week](https://kajuyerim.github.io/code-llm-sizing/experiments.html#team) · 120 sessions | Reviewer requests on simulated Mealie tasks | Requests fell from 21 to 11 for general rules and from 20 to 1 for team decisions. The team-specific scenario was designed after early trials. |
| [v6 · Review history](https://kajuyerim.github.io/code-llm-sizing/experiments.html#reviews) · 1,318 comments and a separate 98-session memory comparison | Which requests depended on knowledge missing from the code | Models classified 349 of 1,141 change requests as requiring such knowledge. The comments were real. Labels came from models. The separate memory comparison used one attempt per task and condition. |
| [v7 · Admission](https://kajuyerim.github.io/code-llm-sizing/experiments.html#selection) · 691 sessions | Whether to keep rules that code already shows | In one policy comparison, adherence to visible rules fell from 100% to 71% when the policy dropped those entries. There were three rules per type. |
| [v8 · Retrieval](https://kajuyerim.github.io/code-llm-sizing/experiments.html#scale) · 189 sessions | Finding one relevant rule among 20, 80 or 200 entries | With a file-order digest, adherence was 100%, 73% and 58%. The study included 129 target sessions and 60 controls. |
| [v9 · Rule changes](https://kajuyerim.github.io/code-llm-sizing/experiments.html#stale) · 80 sessions | Whether agents reused retired guidance | An unchanged instruction file led to the old commit format in 7/8 sessions at each checkpoint. The study followed a single simulated history. |
| [v10 · Hidden tests](https://kajuyerim.github.io/code-llm-sizing/experiments.html#outcomes) · 264 sessions | Functional success, hidden-suite success and adherence, plus [changed rules](https://kajuyerim.github.io/code-llm-sizing/experiments.html#stale) | For rules missing from code, functional success rose from 79% to 85% with a hand-written rule. Hidden-suite success rose from 33% to 81%. There were 192 task-outcome sessions and 72 changed-rule sessions. |
| [v11 · Follow-ups](https://kajuyerim.github.io/code-llm-sizing/experiments.html#tests) · 288 sessions | [Retrieval](https://kajuyerim.github.io/code-llm-sizing/experiments.html#scale), generated notes, [outdated advice](https://kajuyerim.github.io/code-llm-sizing/experiments.html#stale) and a second coding model | Task ranking reached 96% adherence at 200 entries on different days from v8. With generated notes, 65% passed the hidden suite. Pooling changed-rule runs with v10, agents used the retired rule in 21/48 sessions with stale notes and 0/48 with corrected notes. |

The original v2 scores and the later joint reassessment use different judgments. Maintenance scores count proposal coverage. Downstream scores measure what another agent did with the resulting knowledge. None of these comparisons establishes the quality of a new run on the current checkout.
