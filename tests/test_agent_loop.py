import json
from pathlib import Path
import tempfile
import threading
import unittest

from scripts.agent_loop import run_plan, shelter_packet


class AgentLoopTests(unittest.TestCase):
    def test_parallel_analysis_feeds_both_findings_to_planner(self):
        barrier = threading.Barrier(2, timeout=3)
        seen = {}
        def provider(role, content):
            seen[role] = content
            if role in ("requirements", "risk"):
                barrier.wait()
            return f"OUTPUT_{role}"
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)
            manifest = run_plan(provider, "test-double", out)
            self.assertIn("OUTPUT_requirements", seen["planner"])
            self.assertIn("OUTPUT_risk", seen["planner"])
            self.assertIn("OUTPUT_planner", seen["generator"])
            self.assertEqual(manifest["status"], "candidate_generated_for_human_review")
            self.assertTrue((out / "candidate.spec.ts.txt").exists())
            self.assertEqual(list(out.glob("*.spec.ts")), [])

    def test_failed_agent_cannot_silently_use_reference(self):
        seen = []
        def provider(role, content):
            seen.append(role)
            if role == "requirements":
                raise RuntimeError("unavailable")
            return "some evidence"
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)
            with self.assertRaisesRegex(RuntimeError, "unavailable"):
                run_plan(provider, "test-double", out)
            self.assertNotIn("generator", seen)
            self.assertEqual(json.loads((out / "manifest.json").read_text())["status"], "failed")

    def test_manifest_identifies_shelter_and_unreviewed_output(self):
        with tempfile.TemporaryDirectory() as folder:
            result = run_plan(lambda role, content: "draft", "mock", Path(folder))
            self.assertEqual(result["project"], "shelter")
            self.assertEqual(result["backend"], "mock")
            self.assertIn("no test was executed", result["note"])

    def test_global_error_without_cases_is_triageable(self):
        result = json.loads(shelter_packet({"suites": [], "errors": [{"message": "PRIVATE"}]}))
        self.assertEqual(result["cases"], [])
        self.assertEqual(result["globalErrors"], 1)
        self.assertNotIn("PRIVATE", json.dumps(result))


if __name__ == "__main__":
    unittest.main()
