import importlib
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from scripts import backlot_watch_captures
from tools.graphics import blender_world


def _load_script_module(name: str):
    if name == "atelier_snapshots":
        from scripts import atelier_snapshots as mod
    elif name == "backlot_screenshot_stage":
        from scripts import backlot_screenshot_stage as mod
    elif name == "backlot_visual_eval":
        from scripts import backlot_visual_eval as mod
    elif name == "backlot_watch_captures":
        from scripts import backlot_watch_captures as mod
    else:
        raise ValueError(f"Unexpected script module: {name}")
    return mod


class ReviewSecurityTests(unittest.TestCase):
    def test_redirects_stay_on_loopback(self):
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path == "/local":
                    self.send_response(302)
                    self.send_header("Location", "/result")
                elif self.path == "/external":
                    self.send_response(302)
                    self.send_header("Location", "http://example.com/")
                else:
                    self.send_response(200)
                self.end_headers()
                if self.path == "/result":
                    self.wfile.write(b'{"ok": true}')

            def log_message(self, *args):
                pass

        server = HTTPServer(("127.0.0.1", 0), Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base = f"http://127.0.0.1:{server.server_port}"
            self.assertEqual(backlot_watch_captures.fetch_json(base, "/local"), {"ok": True})
            with self.assertRaisesRegex(ValueError, "non-loopback"):
                backlot_watch_captures.fetch_json(base, "/external")
        finally:
            server.shutdown()
            thread.join()
            server.server_close()

    def test_windows_npx_is_direct_or_fails_closed(self):
        for name in ("backlot_watch_captures", "backlot_visual_eval", "backlot_screenshot_stage", "atelier_snapshots"):
            try:
                module = _load_script_module(name)
            except ModuleNotFoundError as exc:
                if exc.name == "PIL":
                    with self.subTest(script=name):
                        self.skipTest("Pillow is not installed")
                    continue
                raise
            with self.subTest(script=name), tempfile.TemporaryDirectory() as temp:
                npx = Path(temp) / "npx.cmd"
                cli = Path(temp) / "node_modules" / "npm" / "bin" / "npx-cli.js"
                cli.parent.mkdir(parents=True)
                cli.touch()
                with patch.object(module, "os", SimpleNamespace(name="nt")), patch.object(
                    module.shutil, "which", side_effect=lambda name, npx_path=npx: str(npx_path) if name == "npx" else "node.exe"
                ):
                    self.assertEqual(module._npx_cmd("a&b"), ["node.exe", str(cli), "a&b"])
                    cli.unlink()
                    with self.assertRaises(FileNotFoundError):
                        module._npx_cmd("a&b")

    def test_external_project_root_is_allowed_but_siblings_are_not(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "projects"
            root.mkdir()
            inputs = {
                "operation": "build",
                "world_spec": {},
                "blend_path": str(root / "project" / "scene.blend"),
                "output_path": str(root / "project" / "render.png"),
            }
            process = SimpleNamespace(returncode=0, stdout="", stderr="")
            with patch.object(blender_world, "PROJECTS_DIR", root), patch.object(
                blender_world, "find_blender", return_value=Path("/bin/blender")
            ), patch.object(blender_world.subprocess, "run", return_value=process):
                self.assertTrue(blender_world.BlenderWorld().execute(inputs).success)
                inputs["blend_path"] = str(Path(temp) / "escape.blend")
                self.assertIn("within the workspace", blender_world.BlenderWorld().execute(inputs).error)


if __name__ == "__main__":
    unittest.main()
