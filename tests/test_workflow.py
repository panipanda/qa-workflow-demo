import copy
from pathlib import Path
import tempfile
import unittest

from qa_demo import ROOT, FIXTURE, coverage, digest, prepare, publish, read_json, review


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.fixture = read_json(FIXTURE)
        self.proposal = read_json(ROOT / "examples" / "proposal.json")

    def test_prepare_distinguishes_stale_and_missing_coverage(self):
        result = prepare(self.fixture)
        self.assertEqual(result["coverage"]["R-2"], {"current": [], "stale": ["TC-102"]})
        self.assertEqual(result["coverage"]["R-3"], {"current": [], "stale": []})

    def test_review_preserves_existing_case_and_closes_traceability_gaps(self):
        result = review(self.fixture, self.proposal)
        self.assertTrue(all(item["current"] for item in result["after"].values()))
        self.assertTrue(all(not item["stale"] for item in result["after"].values()))
        self.assertEqual(result["candidate_cases"][0], self.fixture["test_cases"][0])

    def test_stale_evidence_rejected(self):
        self.fixture["requirements"][1]["revision"] = 3
        with self.assertRaisesRegex(ValueError, "Evidence changed"):
            review(self.fixture, self.proposal)

    def test_unknown_evidence_rejected(self):
        self.proposal["findings"][0]["sources"] = ["invented"]
        with self.assertRaisesRegex(ValueError, "unknown evidence"):
            review(self.fixture, self.proposal)

    def test_duplicate_test_change_rejected(self):
        self.proposal["changes"].append(copy.deepcopy(self.proposal["changes"][0]))
        with self.assertRaisesRegex(ValueError, "duplicate"):
            review(self.fixture, self.proposal)

    def test_stale_requirement_reference_rejected(self):
        self.proposal["changes"][0]["case"]["requirement_revisions"]["R-2"] = 1
        with self.assertRaisesRegex(ValueError, "stale requirement"):
            review(self.fixture, self.proposal)

    def test_expected_result_required(self):
        self.proposal["changes"][0]["case"]["steps"][0]["expected"] = ""
        with self.assertRaisesRegex(ValueError, "expected results"):
            review(self.fixture, self.proposal)

    def test_wrong_approval_writes_nothing(self):
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / "export.json"
            with self.assertRaisesRegex(ValueError, "approval"):
                publish(self.fixture, self.proposal, "wrong", dest)
            self.assertFalse(dest.exists())

    def test_edit_after_approval_is_rejected(self):
        approval = review(self.fixture, self.proposal)["approval_digest"]
        self.proposal["questions"].append("A new question")
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / "export.json"
            with self.assertRaisesRegex(ValueError, "approval"):
                publish(self.fixture, self.proposal, approval, dest)
            self.assertFalse(dest.exists())

    def test_publish_is_repeatable_and_does_not_modify_input(self):
        approval = review(self.fixture, self.proposal)["approval_digest"]
        before = digest(self.fixture)
        with tempfile.TemporaryDirectory() as folder:
            dest = Path(folder) / "export.json"
            publish(self.fixture, self.proposal, approval, dest)
            first = dest.read_bytes()
            publish(self.fixture, self.proposal, approval, dest)
            self.assertEqual(first, dest.read_bytes())
            self.assertEqual(read_json(dest)["status"], "reviewed_export")
        self.assertEqual(digest(self.fixture), before)


if __name__ == "__main__":
    unittest.main()
