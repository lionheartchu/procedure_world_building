# C04 capture scripts (docs 79–85; doc 86's C05 captures use the same harness)

The headless captures behind docs 79–85 (and C05's doc 86, see `research/c05/README.md`). Each drives one headless Chrome on a production preview of the research branch,
with one simulation at a time:
- the lifecycles are paused as they mount, then stepped in lockstep from an exact `?at=` arrival;
- the visitor and the drawing's clock are held;
- the scene is rendered directly, canvas only.

The frames they wrote were temporary and have been removed. The encoded previews and boards are in
`docs/presentation/final/media/` and `docs/images/`.

| Folder | For | Scripts |
|---|---|---|
| `study79/` | doc 79: one contour's weathering (stages, the ×120/×7200 recording, context) | `capture.mjs` (+ `cams*.json` cameras), `check_routes.mjs`, `compose_stages.py`, `compose_context.py`, `label.py` |
| `study80/` | doc 80: three approaches by the visual study clock, the ground-patch diagnosis | `explore.mjs`, `compose.py`, `label_clips.py` |
| `study81-83/` | docs 81–85: the farewell on 12:2, its quiet refinement, its materials, and its live check | `farewell.mjs` (modes `probe`, `qprobe`, `mprobe`, `sprobe`, `list`, `clip`, `debug`; `live` with `TIMES` for doc 85; `c05`, `c05skins`, `histcheck`, `glinfo` for doc 86), `base.mjs`, `compose.py`, `encode*.py` |

**Running a capture.**
- Serve the build with `npx vite preview --port <free port>`, then run, for example,
  `OUT=<dir> MODE=clip AT=2139 TGT=12:2 STYLE=quiet MATERIAL=nacre node farewell.mjs`.
- The scripts point at a fixed preview port (4197–4199). Edit `BASE` if needed.
- `farewell.mjs` closes its browser on any exit or error and picks its own debugging port. An orphaned headless Chrome
  otherwise keeps rendering in the background.
