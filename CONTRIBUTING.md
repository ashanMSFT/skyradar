# Contributing

Read [docs/project-management.md](docs/project-management.md) first: every change starts as an issue and ships through a pull request (`Closes #N`).

1. Create a branch `<user>/<issue>-<slug>`.
2. `npm start` to run locally (front end only); `npm test` before pushing.
3. Keep `js/geo.js` free of DOM code and cover new math with tests in `tests/`.
4. The UI must stay usable with focus + Enter only (Meta Ray-Ban Display glasses): every action needs a focusable control and a visible focus outline. See [docs/meta-display-glasses.md](docs/meta-display-glasses.md).
5. Open a PR using the template and update the docs when behaviour changes.

## Documentation rules
- Explain flows with a Mermaid diagram (GitHub renders them). Start from [docs/architecture.md](docs/architecture.md).
- Keep [docs/configuration.md](docs/configuration.md) in step with any constant, secret or env var you add.
- New API route? Add it to [docs/api-reference.md](docs/api-reference.md).

```mermaid
flowchart LR
    A[Change] --> B[npm test]
    B --> C[Update docs + diagrams]
    C --> D[PR]
    D --> E[CI green]
    E --> F[Merge to main, auto deploy]
```

Be respectful and constructive in all interactions.
