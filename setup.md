# Install, configure, and run Context Ops

Keep this knowledge checkout separate from your application. You need Python 3.11+, Git, private authentication for your chosen maintenance backend, an existing application with committed development changes, and its local Claude Code sessions. Any coding agent can help with setup. For Codex authentication, follow the [Codex CLI instructions](runtime/README.md#codex-cli).

For agent-guided setup, use the prompt in the [README](README.md#set-up-with-your-agent). The [setup skill](skills/setup-shared-knowledge/SKILL.md) is the authoritative agent procedure. The commands below are the equivalent manual path. The agent prepares configuration and invokes the runtime; it does not prefill learned knowledge.

## 1. Install in a clean environment

Both backends ship in the same checkout. Clone the repository and record the implementation revision.

```sh
git clone https://github.com/kajuyerim/code-llm-sizing.git
cd code-llm-sizing
git rev-parse HEAD
```

From that checkout:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r runtime/requirements-lock.txt
python -m pip install --no-deps -e runtime
contextops --help
```

Installation downloads packages but does not authenticate or call a model. Keep the full clone: roles, maintenance instructions, and runtime are used together.

For a guided interface, run `./start-ui.sh` and follow the [local console guide](docs/web-console.md). The [presentation site](docs/README.md) works without installing the runtime.

## 2. Test without credentials

```sh
python -m unittest discover -s runtime/tests -v
python runtime/check_docs.py
python runtime/check_public.py --history
```

Tests use fake responses and disposable repositories outside this checkout. They do not read your Claude history, authenticate, call a model, push to a real remote, or install hooks outside their temporary repositories. They verify software behavior, not live model quality. See the [live acceptance records](docs/first-run-acceptance.md).

## 3. Choose your development evidence

Identify the separate application and the committed range containing the development you want to learn from. Inspect its Git log, then resolve your chosen refs with:

```sh
git -C /path/to/application rev-parse --verify BASE_REF^{commit}
git -C /path/to/application rev-parse --verify HEAD_REF^{commit}
contextops sessions --repo /path/to/application
```

Use the resolved commit SHAs and selected session IDs in the run command. Session listing prints each ID, last message time, and opening line without inference. Do not guess the range or automatically choose the latest session. Uncommitted application edits are not included; completing application development is outside this setup.

Choose an explicit cutoff after the relevant development messages, using ISO 8601 with a timezone, for example `2026-11-13T12:00:00+03:00`. It cannot be in the future. For a cutoff of now, capture the value once with:

```sh
python -c 'from datetime import datetime, timezone; print(datetime.now(timezone.utc).isoformat())'
```

The collector requires local Claude Code JSONL history for this application. Sessions exported with `contextops export-session` can be installed for another checkout with `contextops import-session`; other exports and Codex history are not accepted. Missing or ambiguous sessions fail before inference. Selected sessions include their complete retained history through the cutoff, not just messages newer than the base commit. Tool results and thinking are omitted, sidechains are excluded by default, and truncation is reported. Your setup conversation is not a substitute for the development conversation.

## 4. Choose scope and prepare a blank knowledge branch

Choose scope before initialization. `team` is the default: one knowledge repository can serve several applications, with application-specific entries kept scoped. Use `repository` for a knowledge repository dedicated to one application.

The runtime uses the application checkout's lowercase folder name as its label unless `contextops.app` is set. Labels accept lowercase ASCII letters, digits, dots, hyphens and underscores, starting with a letter or digit. For a folder containing spaces or other characters, choose a stable label and set it explicitly:

```sh
git -C /path/to/application config contextops.app my-app
```

This is local Git configuration, not an application source edit or hook installation. Preserve an existing label unless deliberately changing it. For repository scope, the `--application` value below must match this label.

For a **fresh clone only**, choose a new branch name:

```sh
contextops init --kb . --branch knowledge/my-app
```

For a single-application destination, use this instead:

```sh
contextops init --kb . --branch knowledge/my-app --scope repository --application my-app
```

Choose one initialization command, not both.

This requires a clean checkout. It creates and switches to the new branch, replaces core knowledge with four blank templates, empties tool entry points while retaining frontmatter/relevance hints, removes additional learned Markdown in core/tools, and refreshes the index/log. Runtime, roles, maintenance guides, skills, and historical research documents are retained. The original branch and its committed knowledge remain available. Symlinks and non-Markdown knowledge files are rejected before initialization.

Initialization leaves changes unstaged and uncommitted. It makes no model calls. The original Context Ops glossary and project-specific knowledge are absent from the new knowledge baseline. Empty templates are expected; do not invent facts to populate them.

For an existing installation, reuse the accepted knowledge branch and skip `init`. It is not a reset step for later runs. An existing branch name or dirty checkout is a reason to inspect your current work, not force a reset.

## 5. Configure and commit the baseline

Review [init.md](init.md). Keep `mode: null` and choose the strategy in the command. Claude defaults are `claude-sonnet-5-5`, $1.50 estimated per agent, a $10 estimated aggregate threshold, 30 turns, and up to three concurrent specialists. Change the model only when needed for your account or requested. Client estimates are not invoices; concurrent calls and the writer can exceed the threshold.

Keep `open_pr: false`, auto-memory disabled, and run output outside both checkouts. The default output parent is `~/.contextops/runs`. Both repositories must be separate and non-nested. Firebase/Dataform folders are relevance categories, not assumptions about your application's stack.

Check your Git identity before committing. If missing, configure your own name/email locally; never use an invented identity. From the knowledge checkout:

```sh
git var GIT_AUTHOR_IDENT
git var GIT_COMMITTER_IDENT
git diff --stat
git diff -- core tools index.md log.md init.md
git add -- core tools index.md log.md init.md
git commit -m "Prepare empty knowledge for my application"
git rev-parse HEAD
git status --short
```

Record the resulting baseline SHA and the Context Ops implementation revision. Configuration and roles must be committed so the runtime's snapshot matches the reviewed settings. The checkout must be clean before sweeping.

Authentication means your own provider access, not a credential distributed with Context Ops. No authentication is needed to install, initialize, select evidence, or inspect recorded results. If access is unavailable, stop before step 6 and retain the prepared baseline and command; use the [recorded demo](docs/demo/README.md#present-the-recorded-result-without-inference).

For the Claude backend, the checked-in `auth: subscription` mode uses an existing private Claude Code login and removes `ANTHROPIC_API_KEY` from the runtime process. For API-key execution, set `auth: api-key` in `init.md` **before committing the baseline**, and set `ANTHROPIC_API_KEY` privately in the shell that will run maintenance. The [official Agent SDK quickstart](https://code.claude.com/docs/en/agent-sdk/quickstart) documents this API-key path. Merely exporting a key while leaving subscription mode selected will not use it. Never paste a credential into chat, put it in tracked files, or copy authentication stores between people. The configured Claude service performs inference remotely.

## 6. Run A manually

Substitute the paths, immutable commits, selected session, and fixed cutoff:

```sh
contextops sweep \
  --repo /path/to/application \
  --kb /path/to/code-llm-sizing \
  --base BASE_COMMIT --head HEAD_COMMIT \
  --strategy sweeper-first \
  --session SESSION_ID \
  --cutoff CUTOFF_WITH_TIMEZONE
```

Repeat `--session` for additional selected sessions. This makes real model calls. The selected conversation is copied and hashed before inference. A completes its sweeper before independently forking specialists; a failed sweeper never falls back to B. No hook is needed.

A setup-and-run request to your agent includes this configured local run. A setup-only request ends with the prepared command. Neither request implies publication or merging.

## 7. Inspect the actual result

The command prints the outcome, actual changed files, report/patch locations when present, estimated spend, and commands to review and open a committed result branch. It preserves the starting checkout branch. `completion.txt` saves the same summary.

Run artifacts are under `~/.contextops/runs/<strategy>/<run-id>/`. Inspect `run.json`, `pack/manifest.json`, `workers/`, `review.json`, `report.md`, and `metrics.json`. When produced, `knowledge.patch` contains the written changes. Compare it with accepted records; neither accepted proposals nor writer-reported applications establish faithful writing.

For a successful commit, use the exact printed commands, equivalent to:

```sh
git -C /path/to/code-llm-sizing diff BASELINE_COMMIT RESULT_BRANCH
git -C /path/to/code-llm-sizing show RESULT_BRANCH:core/terminology.md
# After review, explicitly open the result if you want to use it:
git -C /path/to/code-llm-sizing switch RESULT_BRANCH
```

A run with no relevant knowledge changes is valid. Deferred findings require review. Budget exhaustion can leave accepted records unapplied. A failed writer is not committed; its candidate patch is retained and its temporary worktree is removed. Failed or no-change runs do not advertise nonexistent result branches. Unexpected interruptions may leave only partial artifacts; the command prints the run directory before inference. Preserve it and investigate before creating another attempt.

For your next maintenance run, use the accepted knowledge branch as the baseline and select the next committed development range and appropriate sessions. Generated knowledge remains subject to human review. Raw runs are private local artifacts; sharing them requires deliberate selection and sanitization.

## 8. Use it day to day: attach your application

After the first run, a team can keep its shared knowledge repository on GitHub or GitLab, with each developer cloning it next to their applications. Reuse the scope and accepted knowledge chosen in step 4; do not initialize again to attach an application. Team-wide (`company`) entries require an explicit team-wide developer decision.

Commit the initialized baseline, set `open_pr: true` in `init.md` if pushes should open review requests, and push the branch your team will treat as the accepted knowledge (for example `main`). Each developer then clones it, installs the runtime as in step 1, and connects each application:

```sh
contextops attach --repo /path/to/application --kb /path/to/code-llm-sizing --strategy sweeper-first
```

From then on:

1. **Reading.** Every new Claude Code session in the application is told where the knowledge is and reads its `index.md` before a task. At session start the knowledge checkout is fast-forwarded to the merged branch.
2. **Maintenance.** `git push` in the application starts a background run on the pushed commits and the sessions active since the last run.
3. **Review.** With `open_pr: true`, the run pushes its result branch and opens a pull request (GitHub, through `gh`) or merge request (GitLab, through `glab` or push options). A teammate reviews and merges it; the next session reads the merged knowledge.

`attach` writes a local knowledge pointer and Claude Code settings, updates local Git configuration and excludes the two application files from tracking. By default it also configures a session-start refresh and installs a pre-push hook.

Use `--no-hook` to skip installing the pre-push hook. This leaves an existing pre-push hook intact. Local configuration and session startup still apply. Keep the knowledge checkout clean because local edits there cause push-triggered runs to skip maintenance. See the [runtime guide](runtime/README.md#attached-applications-and-the-pre-push-hook) for worktrees and hook managers.

## Optional B from the same baseline

B is available with `--strategy fresh-specialists`. For an independent A/B comparison, use the same original knowledge baseline, source commits, selected sessions, cutoff, model and budgets. Do not switch to A's result before preparing B.

For an exact replay of A's frozen selections, prepare B without inference and verify its conversation hash before running it. Set `A_RUN` to the completed A run directory. This advanced snippet uses the installed runtime's Python preparation interface:

```sh
python - /path/to/A_RUN <<'PY'
import sys
from pathlib import Path
from contextops import gitutil
from contextops.run import create_run, load_run

a = load_run(Path(sys.argv[1]).expanduser())
if gitutil.rev_parse(a.kb_root, 'HEAD') != a.kb_baseline:
    raise SystemExit('Return to the original knowledge baseline before preparing B.')
b = create_run(a.app_root, a.kb_root, 'origin', 'manual', a.head_sha, a.base_sha,
               strategy='fresh-specialists', sessions=a.sessions, cutoff=a.cutoff)
if b is None or b.conversation_sha256 != a.conversation_sha256:
    raise SystemExit('Conversation history changed. Do not run this prepared directory.')
print(b.run_dir)
PY
contextops run /path/printed/for/B_RUN
```

Execute the final command only if preparation succeeded. B receives raw evidence and fresh sessions, with independent run artifacts and output branches. The snippet does not copy A's summaries or generated knowledge. Preserve changed-history attempts for diagnosis rather than quietly substituting different evidence.

## Troubleshooting and optional integration

- **No sessions found:** check the application path and local Claude Code history. Complete setup when the actual development sessions are available; unsupported exports are not a workaround.
- **Dirty knowledge checkout:** inspect the changes and commit the intended baseline. Preserve unrelated user work.
- **Missing Git identity:** configure the user's identity locally before committing.
- **Invalid refs or identical base/head:** inspect the application's history and select the intended committed development range.
- **Authentication/model failure:** resolve private login or model availability, retain failed artifacts, and create a new run only when ready. Do not loop retries automatically.
- **No result branch:** read the outcome and failures; no-change, deferred, budget-limited, and failed-writer runs may correctly have no branch.

Existing integrations can be preserved. `attach` (step 8) is a separate, explicit choice; the first-run steps install no hook. See the [runtime guide](runtime/README.md).
