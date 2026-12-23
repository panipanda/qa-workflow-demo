import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from subprocess import CompletedProcess
from scripts.agent_loop import codex, run_plan, shelter_packet


class CodexTests(unittest.TestCase):
    @patch("scripts.agent_loop.shutil.which", return_value="codex")
    @patch("scripts.agent_loop.subprocess.run")
    def test_cli_uses_stdin_and_isolated_directory(self, run, which):
        run.return_value = CompletedProcess([], 0, stdout="analysis")
        self.assertEqual(codex("risk", "sample data"), "analysis")
        args = run.call_args.args[0]
        self.assertEqual(args[:2], ["codex", "exec"])
        self.assertIn("read-only", args)
        self.assertIn("--ephemeral", args)
        self.assertNotIn("sample data", args)
        self.assertIn("sample data", run.call_args.kwargs["input"])
        self.assertFalse(Path(run.call_args.kwargs["cwd"]).exists())
        run.return_value = CompletedProcess([], 1, stdout="partial")
        with self.assertRaises(RuntimeError):
            codex("risk", "sample data")

    def test_project_inputs(self):
        for project in ("shelter", "time"):
            seen = {}
            def fake(role, evidence):
                seen[role] = evidence
                return "sample " + role
            with tempfile.TemporaryDirectory() as out:
                run_plan(fake, "mock", Path(out), project)
                self.assertNotIn("Regression plan (reviewed reference)", seen["planner"])
                self.assertIn("sample planner", seen["generator"])
                self.assertEqual("devAdmin" in seen["generator"], project == "shelter")
                self.assertNotIn("dev-password", seen["requirements"])
        with self.assertRaises(ValueError):
            run_plan(fake, "replay", project="shelter")

    def test_shelter_triage_omits_raw_data(self):
        attempt = {"status": "failed", "errors": [{"message": "Timeout PRIVATE"}]}
        spec = {"title": "S2 PRIVATE", "tests": [{"results": [attempt]}]}
        packet = shelter_packet({"suites": [{"specs": [spec]}]})
        self.assertNotIn("PRIVATE", packet)
        self.assertEqual(json.loads(packet)["cases"][0]["signals"], ["Timeout"])
        with self.assertRaises(ValueError):
            shelter_packet({})
