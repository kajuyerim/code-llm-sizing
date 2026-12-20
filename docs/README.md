# Context Ops field guide

[Project overview](../README.md) · [Presentation](https://kajuyerim.github.io/code-llm-sizing/) · [How it works](https://kajuyerim.github.io/code-llm-sizing/how-it-works.html) · [Results](https://kajuyerim.github.io/code-llm-sizing/experiments.html) · [What we measured](studies.md) · [Console](web-console.md) · [Research archive](../reports/README.md)

## Present in three minutes

Open the [presentation](https://kajuyerim.github.io/code-llm-sizing/) or launch `site/index.html` from the checkout. The three pages, charts and animations run from disk. Only the source links need internet access. GitHub's file viewer displays the HTML source. If JavaScript is disabled, the scenes and charts remain readable in order.

![A developer's decision about storing amounts moves through investigation, review and reuse.](assets/flow.svg)

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | **How it works** | “The database says 1500. Is that $15.00 or $1,500? Where could a new agent find out?” |
| 0:20 | **Chat** through **Notes** · tap a step to hold it | “The developer explains why every currency uses the same scale. The diff and tests confirm it. Two specialists capture a definition and a mistake to avoid. One writer proposes the patch.” |
| 1:00 | **Reuse** | “Suppose the team adopts the patch. A new coding session can now apply the same decision.” Enter `27.40` and show `2740`. |
| 1:20 | **Sweeper first vs. fresh specialists** | “A forks a shared investigation. B starts each specialist fresh. In the original Sonnet comparison, A found more required facts and B finished sooner.” |
| 1:50 | **Results** → **Outcomes** | “Count the sessions that passed every hidden test. Compare that with basic functionality. A feature can work and still break a team rule.” |
| 2:35 | **Staleness** | “When we left the old guidance in place, 21 of 48 sessions followed the retired rule. Keeping knowledge current matters as much as writing it.” |

The first four scenes reconstruct the **November 14 Actual Budget run** at `b20f3f9`. Six simulated development sessions and seven development commits supplied the evidence. Human approval and the later coding task are illustrative. For questions, open the [recorded result](demo/actual/result-b20f3f9.patch), [acceptance notes](first-run-acceptance.md) and [reproduction guide](demo/README.md).

The [October walkthrough](walkthrough/README.md) follows a **different** Actual Budget checkpoint. Its [12-scene HTML archive](walkthrough/index.html) contains 53 messages, four conditions, judgments and patches. [Provenance](provenance.md) documents sanitization and the archive checksum.

## Read the results

**Maintenance** asks which facts specialists propose and a writer records. **Downstream evaluation** asks whether a different coding session benefits from those facts. Each comparison has its own tasks, denominator and scoring method.

| Question | Where to look | What to watch for |
| --- | --- | --- |
| How much did A and B find? | [Original v2](evaluation.md#experiment-v2-5-november-2026) and [joint reassessment](evaluation.md#maintenance-rerun-and-persona-driven-development-15-november-2026) | A proposal can pass review and still be missing from a final document. The two scoring passes use different judgments. |
| Did the next session pass? | [Hidden suites](https://kajuyerim.github.io/code-llm-sizing/experiments.html#tests) and [individual measures](https://kajuyerim.github.io/code-llm-sizing/experiments.html#outcomes) | For rules missing from code, 33% passed with no notes, 65% with 35 generated notes and 81% with a single hand-written rule. Each group had 48 sessions. |
| Where do rules come from? | [Reviewer requests](https://kajuyerim.github.io/code-llm-sizing/experiments.html#reviews) and [team simulation](https://kajuyerim.github.io/code-llm-sizing/experiments.html#team) | The Pydantic AI comments came from real reviews. Models classified the requests. The team scenarios were simulated. |
| Which notes survive growth? | [Rule types](https://kajuyerim.github.io/code-llm-sizing/experiments.html#selection) and [retrieval](https://kajuyerim.github.io/code-llm-sizing/experiments.html#scale) | At 200 entries, 96% followed the target with task ranking versus 58% in file order. The ranking prototype and baseline ran on different days. |
| What happens after a change? | [Retired rules](https://kajuyerim.github.io/code-llm-sizing/experiments.html#stale) | Direct use of an old rule is a separate outcome from failing the replacement suite. The stale versus absent pass-rate difference was inconclusive. |

The [study index](https://kajuyerim.github.io/code-llm-sizing/experiments.html#catalog) covers the pilot through v11. The [historical evaluation](evaluation.md) and [dated reports](../reports/README.md) cover the earlier work. For v5 through v11, the figures use the team's December 18, 2026 poster handoff (`HANDOFF.md` and `src/data.py`). The handoff supplies aggregate results. The later raw sessions and judgments remain on the experiment machine. These summaries do not certify the current runtime.

## Use the system

| Goal | Start here |
| --- | --- |
| Inspect a prepared run with no provider account | [Demo](demo/README.md#present-the-recorded-result-without-inference) and [preparation verification](demo/verification.md) |
| Set up your own application | [Manual setup](../setup.md) or [agent-led setup](../README.md#set-up-with-your-agent) |
| Connect repositories, select categories and inspect a diff | [Local web console](web-console.md) |
| Understand sweeper forks, fresh sessions, handoffs and the writer | [Architecture](architecture.md) and [agent assignments](../agents/README.md) |
| Review authentication, costs, local branches and optional hooks | [Runtime operations](../runtime/README.md) |
| Inspect a proposed lint or test patch separately | [Application checks](application-checks.md) |

## Check the presentation site

The website is static. Keep links relative so it works from disk and beneath a GitHub Pages project path. Keep raw evidence and private workspaces outside `site/`.

For browser checks, use Node.js 22 with npm and run from the repository root. This example installs the browser test dependency in a temporary directory.

```sh
QA=$(mktemp -d)
npm install --prefix "$QA" --no-save --no-package-lock --ignore-scripts playwright@1.61.1
"$QA/node_modules/.bin/playwright" install chromium
NODE_PATH="$QA/node_modules" SITE_SCREENSHOTS="$QA/screens" node --test scripts/test-site.cjs
```

The [browser suite](../scripts/test-site.cjs) serves the presentation under `/code-llm-sizing/`. It exercises navigation, touch controls, every step, input validation, chart switches and study details at 320, 390, 768, 844, 1024 and 1440 CSS pixels. It also checks overflow, image loading and runtime errors. Screenshots go outside the repository.

The [Presentation site workflow](../.github/workflows/pages.yml) runs on relevant pull requests and manual runs. Its browser job tests the proposed changes and saves the `site-screenshots` artifact. A separate job compares the live pages and assets with the published `gh-pages` branch.

## Publish the presentation

GitHub Pages serves the [presentation](https://kajuyerim.github.io/code-llm-sizing/) from the root of `gh-pages`. The editable source lives in `site/` on `master`. Review the site and its browser checks, then set `REVIEWED_SHA` to the full commit ID you approved. Run the following commands from a clean checkout. They publish only the site tree at that revision and refuse a non-fast-forward push.

```sh
(
  set -eu
  git fetch origin master gh-pages
  source_commit=$(git rev-parse --verify "${REVIEWED_SHA:?Set REVIEWED_SHA to the approved full commit ID}^{commit}")
  test "$REVIEWED_SHA" = "$source_commit"
  git merge-base --is-ancestor "$source_commit" origin/master
  release=$(git commit-tree "$source_commit:site" -p origin/gh-pages -m "Publish Context Ops from $source_commit")
  git push origin "$release:refs/heads/gh-pages"
)
```

Wait for **pages build and deployment** to finish, then run **Presentation site** on `master` to verify the live files.
