import json
from pathlib import Path
import tempfile
import threading
import unittest

from scripts.agent_loop import run_plan, triage_packet, replay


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

    def test_replay_is_labelled(self):
        with tempfile.TemporaryDirectory() as folder:
            result = run_plan(replay, "replay", Path(folder))
            self.assertEqual(result["backend"], "replay")
            self.assertIn("not live AI", result["note"])

    def test_triage_only_sends_allowlisted_assertion_lines(self):
        report = {"baseline": {}, "seededFaults": [], "recommendation": "review-required", "evidence": {
            "baseline": {"exitCode": 1, "globalErrors": 0, "tests": [{
                "title": "R-2a", "outcome": "unexpected", "attempts": [{
                    "status": "failed", "durationMs": 100, "errors": [
                        "at /private/home/file.ts\nExpected: 200\nReceived: 201"
                    ]
                }]
            }]}
        }}
        packet = triage_packet(report)
        self.assertIn("Expected: 200", packet)
        self.assertNotIn("/private/home", packet)


if __name__ == "__main__":
    unittest.main()
