from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import json
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import patch

from scripts import agent_loop as loop


class ProgressTests(unittest.TestCase):
    def test_live_updates_before_provider_returns(self):
        seen = threading.Event()

        class Capture(StringIO):
            def flush(self):
                if "triage still running" in self.getvalue():
                    seen.set()

        def slow(role, content):
            self.assertTrue(seen.wait(3))
            return "private result"

        log = Capture()
        with tempfile.TemporaryDirectory() as folder, redirect_stderr(log), patch.object(
                loop, "HEARTBEAT_SECONDS", 0.01):
            loop.run_stage(slow, "triage", "private input", Path(folder) / "triage.md")
        self.assertIn("triage saved triage.md", log.getvalue().splitlines()[-1])
        self.assertNotIn("private", log.getvalue())

    def test_plan_stdout_remains_json(self):
        log, output = StringIO(), StringIO()
        with tempfile.TemporaryDirectory() as folder, redirect_stdout(output), redirect_stderr(log), \
                patch.object(loop, "ROOT", Path(folder)), patch.object(loop, "OUT", Path(folder)), \
                patch.object(loop, "read", return_value="fixture"), \
                patch.object(loop, "codex", side_effect=lambda role, content: "mock draft"), \
                patch("sys.argv", ["agent_loop", "plan"]):
            self.assertEqual(loop.main(), 0)
        self.assertEqual(json.loads(output.getvalue())["backend"], "codex")
        for stage in ("requirements", "risk", "planner", "generator"):
            self.assertIn(stage + " started", log.getvalue())
            self.assertIn(stage + " saved", log.getvalue())

    def test_timeout_preserves_parallel_success(self):
        def provider(role, content):
            if role == "requirements":
                raise subprocess.TimeoutExpired(["private"], 240)
            return "ok"

        log = StringIO()
        with tempfile.TemporaryDirectory() as folder, redirect_stderr(log):
            with self.assertRaisesRegex(RuntimeError, "time limit"):
                loop.run_plan(provider, "fake", Path(folder))
            manifest = json.loads((Path(folder) / "manifest.json").read_text())
        self.assertIn("risk", manifest["stages"])
        self.assertEqual(manifest["failed_stages"], {"requirements": "TimeoutExpired"})
        self.assertIn("requirements timed out after 240s", log.getvalue())
        self.assertNotIn("private", log.getvalue())

    def test_cli_error_is_classified_without_echoing_prompt(self):
        self.assertEqual(loop.failure_hint("private: access is denied"), "Check local permissions.")
