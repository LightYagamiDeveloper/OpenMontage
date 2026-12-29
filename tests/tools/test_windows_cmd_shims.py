"""Windows .cmd/.bat shims must never be spawned through cmd.exe.

CreateProcess cannot start a batch file directly: the OS hands it to cmd.exe,
which re-parses the arguments. A ``&``/``|``/``%`` in a user-controlled path or
option value then becomes shell syntax (command injection). npm/npx are Node
programs behind such shims, so the fix is to invoke node.exe on the JS entry
point instead, and to fail closed when that is not possible.
"""

from __future__ import annotations

import os
from lib import safe_subprocess as subprocess
from pathlib import Path
from types import SimpleNamespace

import pytest

from tools import base_tool
from tools.base_tool import BaseTool, ToolResult, node_cli_argv


def _make_shim(root: Path, name: str = "npx") -> Path:
    shim = root / f"{name}.cmd"
    shim.write_text("@echo off\n", encoding="utf-8")
    cli = root / "node_modules" / "npm" / "bin" / f"{name}-cli.js"
    cli.parent.mkdir(parents=True)
    cli.write_text("// node cli entry\n", encoding="utf-8")
    return shim


def _fake_windows(monkeypatch, shim: Path) -> None:
    monkeypatch.setattr(base_tool, "os", SimpleNamespace(name="nt"))
    monkeypatch.setattr(
        base_tool.shutil,
        "which",
        lambda name: "node.exe" if name == "node" else str(shim),
    )


def test_node_cli_argv_uses_node_for_windows_batch_shims(tmp_path, monkeypatch):
    shim = _make_shim(tmp_path)
    _fake_windows(monkeypatch, shim)

    argv = node_cli_argv(["npx", "--yes", "hyperframes", "--quality", "low&calc"])

    assert argv[0] == "node.exe"
    assert argv[1] == str(tmp_path / "node_modules" / "npm" / "bin" / "npx-cli.js")
    assert argv[2:] == ["--yes", "hyperframes", "--quality", "low&calc"]


def test_node_cli_argv_refuses_metachars_without_cli_js(tmp_path, monkeypatch):
    shim = tmp_path / "mmdc.cmd"
    shim.write_text("@echo off\n", encoding="utf-8")
    _fake_windows(monkeypatch, shim)

    with pytest.raises(ValueError, match="cmd.exe"):
        node_cli_argv(["mmdc", "-i", "in&calc.mmd", "-o", "out.png"])


def test_node_cli_argv_passes_benign_args_to_other_shims(tmp_path, monkeypatch):
    shim = tmp_path / "mmdc.cmd"
    shim.write_text("@echo off\n", encoding="utf-8")
    _fake_windows(monkeypatch, shim)

    argv = ["mmdc", "-i", "diagram.mmd", "-o", "diagram.png"]
    assert node_cli_argv(argv) == argv


def test_node_cli_argv_leaves_real_executables_untouched(monkeypatch):
    monkeypatch.setattr(base_tool, "os", SimpleNamespace(name="nt"))
    monkeypatch.setattr(base_tool.shutil, "which", lambda name: f"{name}.exe")

    assert node_cli_argv(["ffmpeg", "-i", "x.mp4"]) == ["ffmpeg", "-i", "x.mp4"]


class _DummyTool(BaseTool):
    name = "dummy_tool"

    def execute(self, inputs):
        return ToolResult(success=True)


def test_run_command_converts_npx_shim_before_spawning(tmp_path, monkeypatch):
    shim = _make_shim(tmp_path)
    seen: dict = {}

    def fake_run(argv, **kwargs):
        seen["argv"] = list(argv)
        return subprocess.CompletedProcess(argv, 0, stdout="", stderr="")

    _fake_windows(monkeypatch, shim)
    monkeypatch.setattr(base_tool, "platform", SimpleNamespace(system=lambda: "Windows"))
    monkeypatch.setattr(base_tool.subprocess, "run", fake_run)

    _DummyTool().run_command(["npx", "remotion", "render", "out&calc.mp4"])

    assert seen["argv"][0] == "node.exe"
    assert seen["argv"][1].endswith("npx-cli.js")
    assert seen["argv"][-1] == "out&calc.mp4"


def test_run_command_refuses_metachars_for_unconvertible_shim(tmp_path, monkeypatch):
    shim = tmp_path / "mmdc.cmd"
    shim.write_text("@echo off\n", encoding="utf-8")
    _fake_windows(monkeypatch, shim)
    monkeypatch.setattr(base_tool, "platform", SimpleNamespace(system=lambda: "Windows"))

    def boom(*args, **kwargs):
        raise AssertionError("cmd.exe shim must not be spawned with unsafe args")

    monkeypatch.setattr(base_tool.subprocess, "run", boom)

    with pytest.raises(ValueError):
        _DummyTool().run_command(["mmdc", "-i", "in&calc.mmd"])


def test_hyperframes_run_hf_never_invokes_batch_shim(tmp_path, monkeypatch):
    from tools.video import hyperframes_compose

    shim = _make_shim(tmp_path)
    seen: dict = {}

    def fake_run(argv, **kwargs):
        seen["argv"] = list(argv)
        return subprocess.CompletedProcess(argv, 0, stdout="", stderr="")

    _fake_windows(monkeypatch, shim)
    monkeypatch.setattr(hyperframes_compose.subprocess, "run", fake_run)

    hyperframes_compose.HyperFramesCompose()._run_hf(
        ["render", "--output", "x&calc.mp4"], cwd=tmp_path, timeout=5, check=False
    )

    assert seen["argv"][0] == "node.exe"
    assert seen["argv"][1].endswith("npx-cli.js")
    assert seen["argv"][-1] == "x&calc.mp4"


def test_minicut_run_guards_batch_shim_arguments(tmp_path, monkeypatch):
    from tools import minicut_cli

    shim = tmp_path / "minicut.cmd"
    shim.write_text("@echo off\n", encoding="utf-8")
    monkeypatch.setattr(base_tool, "os", SimpleNamespace(name="nt"))
    monkeypatch.setattr(
        base_tool.shutil,
        "which",
        lambda name: "node.exe" if name == "node" else str(shim),
    )
    monkeypatch.setattr(minicut_cli, "find_cli", lambda: str(shim))

    def boom(*args, **kwargs):
        raise AssertionError("batch shim must not be spawned with unsafe args")

    monkeypatch.setattr(minicut_cli.subprocess, "run", boom)

    with pytest.raises(ValueError):
        minicut_cli.run(["music", "check", "song&calc.json"])


@pytest.mark.skipif(os.name != "nt", reason="junctions are Windows-specific")
def test_stale_junction_is_removed_without_cmd(tmp_path, monkeypatch):
    from tools.video import video_compose

    composer = tmp_path / "remotion-composer"
    (composer / "projects").mkdir(parents=True)
    real_project = tmp_path / "projects" / "myproj"
    real_project.mkdir(parents=True)
    entry = real_project / "index.tsx"
    entry.write_text("// entry\n", encoding="utf-8")
    junction_target = tmp_path / "junction-target"
    junction_target.mkdir()
    staging = composer / "projects" / "myproj"
    made = subprocess.run(
        ["cmd", "/c", "mklink", "/J", str(staging), str(junction_target)],
        capture_output=True,
        text=True,
    )
    if made.returncode != 0:
        pytest.skip(f"cannot create junction: {made.stderr or made.stdout}")

    def no_subprocess(*args, **kwargs):
        raise AssertionError("staging cleanup must not spawn a subprocess")

    monkeypatch.setattr(video_compose.subprocess, "run", no_subprocess)

    staged = video_compose.VideoCompose()._stage_atelier_project(entry, composer)

    assert staged == composer / "projects" / "myproj" / "index.tsx"
    assert staged.is_file()
    assert not (junction_target / "index.tsx").exists()
