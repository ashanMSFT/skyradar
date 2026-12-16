# Project management and workflow

How work is planned and shipped in this repo. Rule: **no work without a work item, no code on `main` without a pull request.**

## The big picture

```mermaid
flowchart LR
    I[Idea] --> W[Work item<br/>GitHub Issue]
    W --> B[Backlog]
    B -->|sprint planning| S[Sprint milestone]
    S --> P[Project board]
    P --> BR[Branch ashan/N-name]
    BR --> PR[Pull request<br/>Closes #N]
    PR --> CI{CI green?}
    CI -->|no| BR
    CI -->|yes| M[Merge to main]
    M --> D[Auto deploy to Azure]
    D --> C[Issue closes, board shows Done]
```

## Vocabulary mapped to GitHub

| Agile term | GitHub feature |
|---|---|
| Work item (story, bug, task) | **Issue**, created from a template |
| Backlog | Open issues with no milestone (`status: backlog`) |
| Sprint | **Milestone** named `Sprint N` with a 2-week due date |
| Board | **GitHub Project** (Board view) |
| Epic | An issue labelled `type: epic` that lists child issues as a task list |
| Definition of done | Acceptance-criteria checklist in the issue, plus merged PR |
| Release | **GitHub Release** (notes grouped by label via `.github/release.yml`) |

## Labels

| Group | Labels |
|---|---|
| Type | `type: feature`, `type: bug`, `type: chore`, `type: docs`, `type: epic` |
| Priority | `P1 - must have`, `P2 - should have`, `P3 - nice to have` |
| Status | `status: backlog`, `status: ready`, `status: blocked` |
| Area | `area: ui`, `area: api`, `area: glasses`, `area: infra`, `area: docs` |

## Work item lifecycle

```mermaid
stateDiagram-v2
    [*] --> Backlog: issue created
    Backlog --> Ready: refined, has acceptance criteria
    Ready --> InProgress: pulled into sprint, branch created
    InProgress --> InReview: PR opened
    InReview --> InProgress: changes requested or CI fails
    InReview --> Done: PR merged, issue auto-closed
    Backlog --> Cancelled: won't do
    Done --> [*]
```

Board columns: **Backlog, Ready, In progress, In review, Done**.

## Sprint cadence (2 weeks)

```mermaid
flowchart LR
    PL[Planning<br/>pick issues, set milestone] --> DO[Build<br/>branch + PR per issue]
    DO --> RV[Review<br/>demo on glasses]
    RV --> RT[Retro<br/>what to change]
    RT --> PL
```

- **Planning:** move the top backlog items into the next `Sprint N` milestone. Keep it realistic for side-project hours.
- **During:** one issue, one branch, one PR.
- **Review:** close the milestone; cut a release if shippable (see below).
- **Retro:** note 1-2 improvements as new `type: chore` issues.

## Daily developer flow

```mermaid
sequenceDiagram
    participant Me
    participant GH as GitHub
    participant CI as CI
    participant Az as Azure SWA
    Me->>GH: Create issue from template
    Me->>Me: git switch -c ashan/12-short-name
    Me->>GH: git push, open PR "Closes #12"
    GH->>CI: run npm test
    CI-->>GH: green
    Me->>GH: Squash and merge
    GH->>Az: deploy workflow on main
    GH->>GH: issue 12 closes automatically
```

Commands:

```bash
git switch main && git pull
git switch -c ashan/12-short-name          # <user>/<issue number>-<slug>
# ...edit, test...
npm test
git add -A && git commit -m "Short summary (#12)"
git push -u origin HEAD
gh pr create --fill --body "Closes #12"
```

## Branch protection (ruleset on `main`)

- Changes only through a pull request.
- The `test` CI check must pass.
- Branch must be up to date and conversations resolved.
- Force-push and deletion blocked.
- Squash merge only; head branches deleted after merge.
- Required approvals is 0, because GitHub does not let you approve your own PR. Raise it if you add collaborators.

## Releases

When a sprint ends and `main` is stable: **Releases, Draft a new release, new tag `vX.Y.Z`, Generate release notes**. Notes are grouped by `type:` labels. Versioning: patch for fixes, minor for features.

## Project board setup (one-time, in the browser)

GitHub Projects cannot be created with the repo token used by the assistant, so create it once yourself:

1. GitHub profile, **Projects, New project, Board**; name it `SkyRadar`.
2. **Settings, Workflows**: enable *Item added to project* (Backlog), *Item closed* (Done), *Pull request merged* (Done).
3. Add fields: `Priority` (single select P1-P3), `Size` (single select S/M/L/XL), `Sprint` (iteration, 2 weeks).
4. Link the project to the repo: project **Settings, Linked repositories**.
5. Views: *Board* grouped by Status, *Backlog* table sorted by Priority, *Sprint* table filtered to the current iteration.
6. In the repo Issues list, use **Projects** in the sidebar, or enable *Auto-add to project* (Workflows) filtered to `is:issue is:open`.
