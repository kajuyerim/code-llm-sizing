# Architecture and the A/B boundary

[Presentation guide](README.md) · [Interactive example](https://kajuyerim.github.io/code-llm-sizing/how-it-works.html#walkthrough) · [Local console](web-console.md)

Context Ops starts after development. It reads a separate application and proposes documentation changes in the knowledge repository. The diagram shows a choice of strategy for one run. When comparing A and B, each run has its own frozen inputs, working state and output.

```mermaid
flowchart TD
    source["Application revision"] --> freeze["Freeze evidence and knowledge baseline"]
    change["Committed diff"] --> freeze
    chat["Selected conversation"] --> freeze
    freeze --> roster["Select core and relevant tool roles"]
    roster --> strategy{"Strategy"}
    strategy -->|A| sweep["Sweeper investigates"]
    sweep --> fork["Specialists fork the completed session"]
    strategy -->|B| fresh["Specialists start fresh"]
    fork --> handoffs["Resolve specialist handoffs"]
    fresh --> handoffs
    handoffs --> validate["Check scope, profile and evidence"]
    validate --> writer["One knowledge writer"]
    writer --> patch["Local patch and report"]
    patch --> review{"Human review"}
    review -->|Adopt| next["Later sessions read updated knowledge"]
    review -->|Revise or decline| keep["Keep the accepted baseline"]
```

Both Claude and Codex support `fresh-specialists` and `sweeper-first`. For A, the sweeper must finish before each specialist independently forks its session. A failed sweep cannot silently become B. The [backend guide](../runtime/README.md#codex-cli) documents how the integrations differ.

## Shared contract

Manual runs require an explicit strategy and Claude Code session selection. Source refs and the committed knowledge baseline are frozen in `run.json`; the normalized selected conversation is copied and hashed. The source and knowledge snapshots use those commits. Configuration and role definitions must be committed before preparation. New output directories and branches include the strategy. Cutoff state and unowned findings cannot cross that boundary.

Four core specialists handle terminology, stack, conventions, and pitfalls. One tool maintainer is instantiated for each relevant folder under `tools/`; relevance comes from that folder's frontmatter. Both strategies receive the same selected roster and raw evidence. Neither receives future evidence, evaluator answers, or the other strategy's outputs. The public command does not select or score comparison cases.

Shared prompts use the stricter evidence and scope rules from A. They are a new integrated configuration, not the archived pilot prompts. Every sweeper and specialist receives the same role-free system prompt and output schema; its role arrives as the first user message. This keeps an A fork on its sweeper's prompt cache prefix, and B uses the same layout so the strategies differ only in the sweeper. Developer statements can establish intent and definitions; source can establish implementation. Dependency declarations or completion messages alone do not demonstrate runtime use. Observed application choices do not establish company policy.

A committed knowledge profile can restrict categories. The application profile takes priority over a team default. A disabled category causes rejection and an unclassified proposal is deferred. Without a profile the existing admission policy applies. See [project setup](web-console.md#set-up-a-project).

## Handoffs and review

Specialists run in parallel, so a finding one of them hands to another document's owner arrives after the owner has finished. After the strategy completes, every specialist that received handoffs gets one extra turn on a fork of its own session, with the handoffs as its next message. It keeps its reading and its cache prefix and returns records only for supported findings in its document. Both strategies run this pass the same way; handoffs produced in it are reported but not delivered again.

Review checks every evidence locator. A locator that does not resolve is dropped and reported with the record; a record is rejected only when none of its locators resolve. `diff/commits.txt` is valid diff evidence for commit messages.

## Deployment loop

Use `scope: team` for a shared repository or `scope: repository` for one application. The first run can be manual. The [local console](web-console.md) lets a reviewer follow a finding back to its source and inspect the resulting file diff.

An optional [attachment](../runtime/README.md#attached-applications-and-the-pre-push-hook) gives Claude Code sessions a knowledge pointer and a session-start refresh. The pre-push adapter can start background maintenance with the pushed range and recent sessions. The `--no-hook` option skips installation of the pre-push adapter. It leaves existing hooks in place and still configures local access and session startup by default.

Browser sweeps retain output locally. The default configuration also keeps CLI results local. With explicit `open_pr: true`, a supported remote can receive a review request. A human decides what to merge. A separate [application check proposal](application-checks.md) can turn a supported decision into a candidate lint or test patch for explicit review.

## Writing and boundaries

Specialists have Read/Grep/Glob capabilities. Only the writer has Edit/Write. SDK pre-tool checks resolve paths and restrict evidence reads; writes are limited to Markdown beneath `core/` and `tools/`, plus exact `index.md` and `log.md`. Traversal, escaping symlinks, repository internals, and credential files are excluded. Grep content searches require a specific permitted file after Glob discovery, so recursive search cannot bypass filename restrictions. Deterministic checks and post-write inspection provide additional checks, not a claim of operating-system sandbox isolation.

The writer preserves existing frontmatter. Structural expansion and relevance-hint changes are proposals for human review. Agent definitions, skills, maintenance instructions, runtime source, and walkthroughs are not maintenance outputs. A failed writer does not create a commit. Inspect the actual patch separately from its structured self-report.

`tools/` means knowledge about technologies. It is distinct from the SDK capabilities the agent can invoke. Historical `products/` paths and `product:` scopes remain unchanged in archived evidence. Legacy manifests and worker metadata can be read; legacy runs lacking frozen selections must be prepared anew for execution.

## Limits

Conversation parsing depends on Claude Code's internal format. Tool results and thinking are omitted, retained messages can be truncated, and unavailable history cannot be reconstructed. Optional auto-memory is disabled by default. Cost limits are estimates and a concurrent run can exceed its aggregate threshold. The pre-push path and review requests are tested with local remotes and fake forge CLIs; the feature-sequence experiment ran them against local bare remotes, not a hosted forge. See [evaluation](evaluation.md) for the historical results and [runtime operations](../runtime/README.md) for the public interface.
