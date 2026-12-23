# Security review — SRM findings

Review of the static-analysis (Codacy SRM) findings on `origin/main` (`9111e9b`),
branch `fix/srm-sicurezza`. Assignment date: 2026-12-21. Local review only; no push.

Method: every flagged pattern (`subprocess.*`, `shell=True`, `Popen`,
`innerHTML`/`outerHTML`/`document.write`, `spawn`/`cross-spawn`, dynamic path
construction) was grepped, then the data flow was followed from the tool input
(or the browser request) to the sink. A finding is a true positive only when the
value is attacker-controllable AND reaches an interpreter that re-parses it.

No `shell=True`, `os.system`, `os.popen` or `cross-spawn(...)` call exists in the
tree (`cross-spawn` appears only in `remotion-composer/package-lock.json`, as a
transitive dependency that is never imported).

## True positives (fixed)

| # | Sink | Why it was exploitable | Fix | Proof |
|---|------|------------------------|-----|-------|
| 1 | `tools/base_tool.py:653` (`run_command`), reached from `tools/video/video_compose.py:1070,1100,2121,2175` and `tools/video/remotion_caption_burn.py:510-520` | On Windows the resolved executable is `npx.cmd`. `CreateProcess` runs `.cmd` through `cmd.exe`, which re-parses the arguments: `&`, `\|`, `%` in an output path, project slug or option value become shell syntax (command injection). | New `node_cli_argv()`: for npm/npx shims invoke `node.exe` on the real `*-cli.js` entry point, never `cmd.exe`. Other batch shims keep working but refuse arguments carrying cmd.exe metacharacters. | `tests/tools/test_windows_cmd_shims.py::test_run_command_converts_npx_shim_before_spawning`, `::test_run_command_refuses_metachars_for_unconvertible_shim` |
| 2 | `tools/video/hyperframes_compose.py:1396-1404` (`_run_hf`) | Same `npx.cmd` → `cmd.exe` path, with arguments built from `block_name`, `quality` and `output_path` tool inputs. | `_run_hf` builds its command through `node_cli_argv()`. | `tests/tools/test_windows_cmd_shims.py::test_hyperframes_run_hf_never_invokes_batch_shim` |
| 3 | `tools/video/video_compose.py:1217` | `subprocess.run(["cmd", "/c", "rmdir", str(staging_dir)])` ran a literal `cmd.exe` with a path derived from the user's project directory name. | `staging_dir.rmdir()` (removes a Windows junction itself, never the target's contents). | `tests/tools/test_windows_cmd_shims.py::test_stale_junction_is_removed_without_cmd` |
| 4 | `tools/minicut_cli.py:62` | `exe` is `shutil.which("minicut")`; if the CLI is installed as a `.cmd` shim on Windows, `words` (the song path, from `MINICUT_HOME`) would be re-parsed by `cmd.exe`. Conditional on the shim type, which is not installed here. | Command built through `node_cli_argv()`: convertible shims run via `node.exe`, others refuse cmd.exe metacharacters. | `tests/tools/test_windows_cmd_shims.py::test_minicut_run_guards_batch_shim_arguments` |

## False positives

Format: `file:line` — why it is not exploitable.

### OpenMontage tool layer

- `backlot/__main__.py:55` `Popen` — fixed argv `[sys.executable, "-m", "backlot", ...]`; the port is cast to `int` and range-checked; no shell.
- `backlot/server.py:362` ffmpeg thumbnail — argv list, `shell=False`, `ffmpeg.exe` is a real executable (not a batch shim); `source` is a file already contained under the project dir by `_safe_project_dir` + `relative_to()` (lines 256-260, 278-282), and it is resolved, so it cannot start with `-`.
- `lib/source_media_review.py:68,160` ffprobe — argv list, `shell=False`, real executable; `path` is an existing user-supplied media file (no interpreter is involved, so a path is only a path).
- `tools/analysis/audio_probe.py:41,123` ffprobe — same as above.
- `tools/analysis/video_understand.py:259,297,313,323` ffprobe/ffmpeg frame sampling — argv list, `shell=False`, real executables; numeric timestamps are formatted floats, the video path is a single argv element.
- `tools/analysis/audio_energy.py:133,150` ffmpeg/ffprobe — argv list, `shell=False`, fixed flags.
- `tools/audio/comfyui_music.py:355`, `tools/audio/music_library.py:158` ffprobe duration — argv list, `shell=False`.
- `tools/audio/piper_tts.py:141` piper — argv list, `shell=False`; text goes on stdin, not the command line.
- `tools/capture/cap_recorder.py:118,124,130` tasklist/pgrep — fixed argv, no user data.
- `tools/capture/screen_recorder.py:38,60,202,380` ffmpeg/ffprobe — argv list, `shell=False`; device names come from ffmpeg's own output.
- `tools/character/character_animation.py:105` ffmpeg/ffprobe probe — argv list, `shell=False`.
- `tools/graphics/blender_world.py:139,285` blender — resolved executable path, argv list, `shell=False`; numeric args are cast, paths are resolved and containment-checked (see `tests/backlot/test_review_security.py::test_external_project_root_is_allowed_but_siblings_are_not`).
- `tools/graphics/diagram_gen.py:35,215-225` mermaid-cli (`mmdc`) — on Windows `mmdc.cmd` is a batch shim, but it is not npm/npx so no JS entry point can be derived; `node_cli_argv` now refuses cmd.exe metacharacters in its arguments, so a malicious diagram path can no longer break out of the shim's quoting (normal paths are unaffected).
- `tools/graphics/math_animate.py:350,461` manim/ffprobe — argv list, `shell=False`, resolved executables.
- `tools/video/bmts_lite.py:202`, `tools/video/direct_clip_search.py:641,660`, `tools/video/seedance_ark.py:1167` ffmpeg/ffprobe/python helpers — argv list, `shell=False`, real executables; no argument is an option-injection vector that yields code execution.
- `tools/video/_shared.py:766` ffprobe on a produced file — argv list, `shell=False`.
- `tools/video/hyperframes_compose.py:261,306,347,378` npm/npx probes — argv is fixed (`view`, `doctor`, `--version`, `--offline`), no user value reaches it; `cmd.exe` therefore has nothing to re-parse. (After fix 2 the dynamic render path no longer goes through the shim.)
- `tools/video/video_compose.py:410,2406,2501,2542,2697` ffprobe/ffmpeg probes and muxing — argv list, `shell=False`, paths are resolved absolute paths.
- `render_demo.py:65,89` npm/npx with fixed arguments and checked-in demo names/paths from the repository itself; no external input.

### Shipped skill scripts and templates

- `.agents/skills/…` and `.claude/skills/…` subprocess calls (`extract-audio-data.py:52`, `manimgl-best-practices/templates/*.py:134/258/333`, `music-to-video/scripts/analyze-beatgrid.py:48`, `video-understand/scripts/understand_video.py:67,412`) — argv lists, `shell=False`, real executables; the inputs are the user's own local media files passed as single arguments.
- `ink-theater/mocap/add-motion.mjs:50` `execFileSync("node", [...])` — the executable is `node.exe`, not a batch shim, so no `cmd.exe` re-parsing; `bvh`/`name` are positional arguments to a local script.

### Path construction

- `backlot/server.py:256-260,278-282` — `(project_dir / file_path).resolve()` followed by `relative_to(project_dir.resolve())`; traversal is rejected with 403, and `_safe_project_dir` rejects `/`, `\`, `:`, `.` and `..` in the project id.
- `tools/video/video_compose.py:1204-1219` `_stage_atelier_project` — `slug` is a path segment of an already-resolved directory, `staging_dir` is rebuilt under `remotion-composer/projects/`, and the stale-link cleanup no longer shells out (fix 3). No `..` can appear because the input is resolved first.
- `tools/video/video_compose.py:949` `_stage_remotion_media`, `tools/video/video_compose.py:893-917` `_mirror_public_dir` — sources are resolved files; the destination name is a hash plus the original file name, so a source name cannot traverse (`shutil.copy2` target stays inside `public_dir`).

## Summary

| Reported | True | Fixed | False positives |
|---------:|-----:|------:|----------------:|
| 74 | 4 | 4 | 70 |

Tests: `tests/tools/test_windows_cmd_shims.py` (9 tests) plus the full
`tests/` suite: 2923 passed, 18 skipped. The only 5 failures are in
`tests/tools/test_showcase_card_security.py`, pre-existing on this machine
(ffmpeg cannot load its fontconfig default config) and reproduced unchanged in
an unmodified worktree.
