# Context Ops

**Live website** · [kajuyerim.github.io/code-llm-sizing/](https://kajuyerim.github.io/code-llm-sizing/)

**Shared memory for coding agents.** Context Ops checks decisions from developer conversations against the code and Git diff. It proposes changes in a separate knowledge repository so teammates can review each note before another agent uses it.

[Present the demo](docs/README.md#present-in-three-minutes) · [What we measured](docs/studies.md) · [Run the console](#run-the-local-console) · [Set up with your agent](#set-up-with-your-agent) · [Architecture](docs/architecture.md)

![An Actual Budget decision travels from a developer conversation through source and diff checks to a proposed note, human review and possible reuse.](docs/assets/flow.svg)

## One decision, two pieces of evidence

In Actual Budget, **$15.00 goes into the database as `1500`**. A developer explains why the storage scale stays fixed even when display precision changes. Otherwise, existing transactions could appear with the wrong value.

1. **Find the decision.** In a [simulated development session](docs/demo/actual/sessions/de720aee-7716-4ecb-ba17-3a38c00ee07e.jsonl#L31), the developer explains the fixed scale. The [conversion change](docs/demo/actual/actual-demo.patch#L3665-L3683) and [tests](docs/demo/actual/actual-demo.patch#L2834-L2845) show what the application does.
2. **Propose a change.** Specialists identify a definition and a pitfall. A shared validator checks the proposals. A single writer records [`TERM-001`](docs/demo/actual/result-b20f3f9.patch#L98) and [`PIT-001`](docs/demo/actual/result-b20f3f9.patch#L40) in a local knowledge patch.
3. **Review and reuse.** A person checks the patch against its sources. Once adopted, a later session can use the rule when adding a USD spending report.

Steps 1 and 2 reconstruct the [November 14 acceptance run](docs/first-run-acceptance.md#live-acceptance-record-2-14-november-2026-b20f3f9) under an earlier policy. Step 3 illustrates possible reuse. The recording does not establish human approval.

**Try it offline.** Open [site/index.html](site/index.html) from a local checkout and choose **How it works**. Follow the timer or jump to **Reuse** and enter `27.40` to see `2740`. The presentation needs no server, credentials or model calls. GitHub's file view shows HTML source.

## Does the knowledge help?

<img src="site/assets/tests.svg" width="570" alt="Shares of sessions passing the entire hidden suite on Mealie tasks. No notes 33%, 35 generated notes 65%, one hand-written rule 81%.">

On a fork of Mealie, a task could work and still violate a team rule missing from the source. We tested 24 rules twice per condition. A single maintenance run captured 21 rules in 35 notes. The hand-written condition supplied only the relevant rule, so both coverage and volume differed.

Outdated advice carried a risk. In a separate comparison, **21 of 48** sessions followed a retired rule when its old note remained, versus **0 of 48** with a corrected note and **0 of 48** without a note.

Open the [interactive results](https://kajuyerim.github.io/code-llm-sizing/experiments.html) to switch between test success, rule adherence and functionality. The [research guide](docs/README.md#read-the-results) explains the December handoff, sources and limitations. The [reports](reports/README.md) preserve earlier studies.

## How the system works

After development, a local run freezes a separate application's source revision, explicit commit range and selected Claude Code conversation. Both strategies use equivalent assignments and share validation and writing. They keep separate run records and knowledge states.

| Strategy | How a specialist starts | Required facts found in v2 | Mean cost and time |
| --- | --- | ---: | ---: |
| A · `sweeper-first` | Forks a completed investigation with access to the original evidence | 17 / 21 | $1.40 · 233 s |
| B · `fresh-specialists` | Investigates independently with access to the same evidence | 10 / 21 | $1.09 · 115 s |

Original [v2 scoring](docs/evaluation.md#experiment-v2-5-november-2026) used Sonnet 5.5 with one run per strategy on each of three applications. A triggered one of 19 planted traps and B triggered none. These are proposal scores and estimated costs. The study did not measure final document quality or establish a universal winner.

Four core specialists cover terminology, stack, conventions and pitfalls. Tool specialists join when relevant. A committed profile can narrow what the team keeps. [Architecture](docs/architecture.md) covers handoffs, evidence checks, writer permissions and independent outputs.

## Run the local console

Use Git and Python 3.11 or later. Keep the knowledge clone beside the application checkout. From a new parent directory, run

```sh
git clone https://github.com/kajuyerim/code-llm-sizing.git
cd code-llm-sizing
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r runtime/requirements-lock.txt
python -m pip install --no-deps -e runtime
./start-ui.sh
```

In **Setup**, connect the two checkouts and review the knowledge baseline. In **Agents**, preview the committed range and select development sessions. In **Review**, inspect the knowledge diff and follow citations back to their sources. See the [console guide](docs/web-console.md).

Live maintenance uses private Claude or Codex authentication and hosted inference. Both backends currently read **Claude Code development history**. Choose a strategy explicitly. Browser sweeps stay local. The manual workflow also keeps results local by default (`open_pr: false`). A successful writer may create a separate local branch for review.

**No application handy?** The [first-run demo](docs/demo/README.md) reconstructs the public Actual Budget example in a separate checkout. You can prepare its evidence and inspect the recorded patch without inference. [Deterministic checks](setup.md#2-test-without-credentials) also work without credentials.

## Set up with your agent

Open the knowledge clone in your coding agent and give it this prompt.

> Read this README and the setup skill. Configure Context Ops for my existing application. Prepare and commit an empty knowledge baseline on a new local branch, or reuse my accepted baseline if one exists. Help me select a committed range and the relevant Claude Code sessions. Show me the sweeper-first command and stop before inference, hook installation or publication.

For a live run, ask the agent to execute the reviewed command and show the actual patch and report. Use the [setup procedure](skills/setup-shared-knowledge/SKILL.md), [manual instructions](setup.md) and [backend guide](runtime/README.md#codex-cli) for details.

## Day-to-day use by a team

The default `scope: team` serves multiple applications. Choose `scope: repository` for one. Keep application-specific observations separate from team policy. Check the current source before retiring a fact.

Optionally [attach an application](setup.md#8-use-it-day-to-day-attach-your-application) so new Claude Code sessions refresh the knowledge and a local pre-push hook starts maintenance in the background. Use `--no-hook` to skip installing the pre-push hook. Local settings and session startup still change by default. Existing pre-push hooks stay in place. Hosted hook behavior still needs production verification. With explicit publication enabled, supported remotes can receive a review request. Merging remains a human decision.

## Repository layout

| Area | Purpose |
| --- | --- |
| [core](core/) · [tools](tools/) | Shared knowledge and technology-specific entries, including Firebase and Dataform |
| [maintenance](maintenance/) · [agents](agents/) · [skills](skills/) | Maintenance guides, roles and reusable procedures |
| [runtime](runtime/README.md) · [init.md](init.md) | Shared engine, console, configuration and tests |
| [docs](docs/README.md) · [reports](reports/README.md) · [site](site/) | Presentation guide, selected evidence, research and static website |

Keep application source trees, evaluation workspaces, raw sessions and credentials outside this repository. Historical material retains the former `products/` spelling.

## Tracking

[Knowledge index](index.md) · [Repository instructions](AGENTS.md) · [Change history](log.md) · [Issues](https://github.com/kajuyerim/code-llm-sizing/issues) · [First milestone](https://github.com/kajuyerim/code-llm-sizing/milestone/1)

## Team

Boğaziçi University · Department of Computer Engineering · CMPE 492

Kerem Haktan Kurt (2021400150) and Barış Öksüz (2021400099)

Advised by Assoc. Prof. Atay Özgövde

The Git repository retains its earlier name, `code-llm-sizing`.
