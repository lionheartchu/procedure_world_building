# Residual Ecology

An exploratory procedural ecology and art/research prototype. Prioritize thoughtful implementation, experiential quality, and creative iteration, with basic correctness and safety.

## Working style

- Treat my prompt as the brief. Infer reasonable implementation details and proceed; ask when an unresolved choice would materially change the direction or scope.
- Think through the relevant mechanisms and dependencies. Explain important trade-offs briefly, without a mandatory planning template or number of alternatives.
- Choose a coherent solution that achieves the intended experience. Make supporting changes when needed; avoid unrelated cleanup or speculative infrastructure.
- Read code and documentation selectively. Use current code for implementation facts and my latest decisions for direction. Consult `docs/architecture.md` and `PROJECT_DIRECTION.md` when useful; older plans are context, not fixed specifications.

## Project judgment

- Keep procedural causes and seeded generation intentional. Distinguish autonomous behavior, precomputed history, replay, and visual animation.
- Evaluate visual and interaction changes at the scale and viewpoint people will experience. Spatial coherence and movement matter alongside the appearance of individual forms.
- Preserve unrelated views and experiments. Existing architecture and aesthetics can evolve when the task calls for it.

## Verification

- Use a small, focused check of the affected behavior, with a build or targeted lint check when relevant. For rendering or navigation changes, inspect the affected browser view and basic controls when available.
- One successful focused pass is normally enough. Expand only for a failed check, a concrete unresolved risk, or an explicit request for broader verification.
- Do not default to exhaustive regression matrices, pixel comparisons, or new test infrastructure. Temporary diagnostics are fine; keep disposable artifacts out of the repo.
- Check access and failure behavior carefully when touching authentication, storage, or user data.

Commands in `react-app/`: `npm run dev`, `npm run build`, `npm run lint`.

## Footage for the final video

- Capture selectively, at milestones, not at every iteration. At each milestone, recommend the footage and report assets worth keeping.
- Save under `docs/presentation/final/media/`, following its naming (`<version>_experience|compare|technical_<subject>_<speed>`), and add a README row: variant, sim time, colony/event, camera setup and playback multiplier.
- Clean footage: the full canvas frame only (no debug UI, labels, cursor or browser chrome), real simulation behaviour, a smooth camera, handles before and after events. Mark accelerated playback clearly.
- Keep technical comparisons separate from clean footage. Never overwrite a recording; a superseded clip is replaced only once its successor is accepted.

## Boundaries and completion

- Protect uncommitted work, secrets, and user data. Do not commit, push, deploy, or perform destructive git/data operations unless requested.
- Stop when the requested outcome works and relevant checks are complete. Briefly report what changed, what was actually checked, and any meaningful limitations; be clear when visual behavior remains unverified.
- Update documentation when requested or when a change makes an existing statement misleading. Avoid generating a report or study document for every small iteration.
- End every implementation report with a progress reminder using the task IDs in `docs/Working_Checklist_2026-11-23.md` (the canonical tracker): Accepted / completed (only what I have approved), Implemented, awaiting review, Currently in progress, Next suggested item, and Known deferred issues when relevant. Mark an item `[x]` only after my review and acceptance, never because code exists or checks pass.

