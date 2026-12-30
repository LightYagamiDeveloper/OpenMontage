"""Centralized subprocess wrapper.

All command execution in the project goes through this module so that:
- executables are resolved to absolute paths where possible (reduces partial-path risk)
- shell=True is never used
- arguments are passed as lists (no shell interpolation)
"""

from __future__ import annotations

import shutil
import subprocess as _subprocess
from typing import Any, Mapping, Sequence

CompletedProcess = _subprocess.CompletedProcess
PIPE = _subprocess.PIPE
DEVNULL = _subprocess.DEVNULL
STDOUT = _subprocess.STDOUT
TimeoutExpired = _subprocess.TimeoutExpired
CalledProcessError = _subprocess.CalledProcessError
SubprocessError = _subprocess.SubprocessError


class Popen(_subprocess.Popen):
    def __init__(self, cmd: Sequence[str] | str, **kwargs: Any):
        if kwargs.get("shell"):
            raise ValueError("shell=True is not supported")
        kwargs["shell"] = False
        super().__init__(normalize_command(cmd), **kwargs)


def _run_kwargs(kwargs: dict[str, Any]) -> dict[str, Any]:
    if kwargs.get("shell"):
        raise ValueError("shell=True is not supported")
    kwargs["shell"] = False
    return kwargs


def check_output(cmd: Sequence[str] | str, **kwargs: Any) -> bytes:
    normalized = normalize_command(cmd)
    return _subprocess.check_output(normalized, **_run_kwargs(kwargs))


def check_call(cmd: Sequence[str] | str, **kwargs: Any) -> int:
    normalized = normalize_command(cmd)
    return _subprocess.check_call(normalized, **_run_kwargs(kwargs))


def call(cmd: Sequence[str] | str, **kwargs: Any) -> int:
    normalized = normalize_command(cmd)
    return _subprocess.call(normalized, **_run_kwargs(kwargs))


def resolve_executable(command: str) -> str:
    """Resolve an executable name to an absolute path when available."""
    if not command:
        raise ValueError("command must not be empty")
    # Keep explicit paths as-is.
    if "/" in command or "\\" in command:
        return command
    resolved = shutil.which(command)
    return resolved or command


def normalize_command(cmd: Sequence[str] | str) -> Sequence[str] | str:
    """Return command with resolved executable for list-form commands."""
    if isinstance(cmd, str):
        # String commands are not supported by this wrapper.
        raise TypeError("Command must be a sequence of arguments, not a string")
    if not cmd:
        raise ValueError("Command must not be empty")
    resolved = resolve_executable(str(cmd[0]))
    return [resolved, *[str(x) for x in cmd[1:]]]


def run(
    cmd: Sequence[str] | str,
    *,
    shell: bool = False,
    check: bool = False,
    capture_output: bool = False,
    text: bool = False,
    timeout: float | None = None,
    cwd: str | None = None,
    env: Mapping[str, str] | None = None,
    stdout: Any = None,
    stderr: Any = None,
    **kwargs: Any,
) -> _subprocess.CompletedProcess[Any]:
    if shell:
        raise ValueError("shell=True is not supported")
    normalized = normalize_command(cmd)
    run_input = kwargs.pop("input", None)
    return _subprocess.run(
        normalized,
        shell=False,
        check=check,
        capture_output=capture_output,
        text=text,
        timeout=timeout,
        cwd=cwd,
        env=env,
        input=run_input,
        stdout=stdout,
        stderr=stderr,
        **kwargs,
    )
