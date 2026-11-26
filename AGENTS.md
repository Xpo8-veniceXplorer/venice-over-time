# Working in this repo

## Parallel agents

When working through a plan or backlog, such as [the citywide plan](docs/citywide-3d-delivery-plan.md), keep at least 16 subagents running at the same time until the backlog is empty.

- When a subagent finishes, start the next backlog item in the same step so the count never drops.
- No two agents edit the same file. Give each agent its own files or its own worktree. Only the coordinating thread edits shared registries such as `data/tracing-publication.json` and merges changes to them.
- Split verification and review work by district and hand it to agents too, instead of running it in the coordinating thread.
- Put the running count in every progress update.
- No work waits for a human specialist. Build each district–edition once its research is adequate (see the plan's Research before modeling), and have an agent that did not produce it run the independent review. Record any human specialist's review alongside when one exists.
- Archive permissions and physical device runs still need people. Record them as open and keep the agents on everything else.

## Publishing

The repository has no GitHub CI. The local checks below take about 10 seconds and are the merge gate.

- A change that touches no shared registry ships without the coordinating thread. The agent that produces it branches from the latest `origin/main`, runs `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`, and opens the PR. The independent reviewer merges it once the review passes.
- Before merging, rebase on the latest `origin/main`. If it moved, run the four checks again.
- The coordinating thread does not repeat a check that an agent logged against the same commit.
- Once a PR merges, delete its check's staging copy and keep the logs.
