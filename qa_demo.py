"""Prepare a QA evidence packet, review a proposal and export approved cases."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
FIXTURE = ROOT / "fixtures" / "checkout.json"
OUTPUT = ROOT / "outputs" / "reviewed-test-cases.json"


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def digest(value):
    """Hash canonical JSON so formatting changes do not invalidate review."""
    data = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


def coverage(requirements, cases):
    """Report explicit traceability, not test execution or semantic correctness."""
    result = {}
    for req in requirements:
        current, stale = [], []
        for case in cases:
            revision = case["requirement_revisions"].get(req["id"])
            if revision == req["revision"]:
                current.append(case["id"])
            elif revision is not None:
                stale.append(case["id"])
        result[req["id"]] = {"current": current, "stale": stale}
    return result


def prepare(fixture):
    return {
        "evidence_digest": digest(fixture),
        **fixture,
        "coverage": coverage(fixture["requirements"], fixture["test_cases"]),
    }


def require(condition, message):
    if not condition:
        raise ValueError(message)


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def review(fixture, proposal):
    """Validate references and compute the candidate inventory without writing."""
    require(isinstance(proposal, dict), "Proposal must be a JSON object.")
    require(proposal.get("evidence_digest") == digest(fixture),
            "Evidence changed or digest is missing. Prepare and review again.")
    reqs = {r["id"]: r["revision"] for r in fixture["requirements"]}
    sources = {e["id"] for e in fixture["evidence"]}
    require(isinstance(proposal.get("findings"), list), "Findings must be a list.")
    require(isinstance(proposal.get("questions"), list), "Questions must be a list.")
    require(isinstance(proposal.get("changes"), list) and proposal["changes"],
            "Provide at least one proposed test change.")
    for finding in proposal["findings"]:
        require(isinstance(finding, dict) and nonempty(finding.get("description")),
                "Each finding needs a description.")
        refs = finding.get("sources")
        require(isinstance(refs, list) and refs and
                all(isinstance(ref, str) and ref in sources for ref in refs),
                "Finding references an unknown evidence ID.")
        require(finding.get("status") in {"potential_defect", "coverage_risk"},
                "Findings must be hypotheses or coverage risks, not confirmed defects.")
    require(all(nonempty(q) for q in proposal["questions"]), "Invalid open question.")

    original = {case["id"]: case for case in fixture["test_cases"]}
    candidate = dict(original)
    touched = set()
    for change in proposal["changes"]:
        require(isinstance(change, dict), "Invalid test change.")
        action, case = change.get("action"), change.get("case")
        require(action in {"create", "update"} and isinstance(case, dict),
                "Only create and update operations are allowed.")
        case_id = case.get("id")
        require(nonempty(case_id) and case_id not in touched,
                "Missing or duplicate test case ID.")
        require((action == "create" and case_id not in original) or
                (action == "update" and case_id in original), "Invalid operation for case ID.")
        for field in ("title", "preconditions"):
            require(nonempty(case.get(field)), f"{case_id}: missing {field}.")
        require(case.get("priority") in {"critical", "high", "medium", "low"},
                f"{case_id}: invalid priority.")
        require(case.get("layer") in {"api", "ui", "integration"}, f"{case_id}: invalid layer.")
        refs = case.get("requirement_revisions")
        require(isinstance(refs, dict) and refs and
                all(key in reqs and refs[key] == reqs[key] for key in refs),
                f"{case_id}: missing, unknown or stale requirement reference.")
        steps = case.get("steps")
        require(isinstance(steps, list) and steps and
                all(isinstance(s, dict) and nonempty(s.get("action")) and
                    nonempty(s.get("expected")) for s in steps),
                f"{case_id}: steps require explicit actions and expected results.")
        touched.add(case_id)
        candidate[case_id] = case

    return {
        "approval_digest": digest({"evidence": fixture, "proposal": proposal}),
        "findings": proposal["findings"],
        "questions": proposal["questions"],
        "changes": [{"action": c["action"], "id": c["case"]["id"], "title": c["case"]["title"]}
                    for c in proposal["changes"]],
        "before": coverage(fixture["requirements"], fixture["test_cases"]),
        "after": coverage(fixture["requirements"], candidate.values()),
        "candidate_cases": list(candidate.values()),
    }


def publish(fixture, proposal, approval, destination):
    """Require approval of this exact evidence and proposal before export."""
    result = review(fixture, proposal)
    require(approval == result["approval_digest"], "Missing or stale approval digest.")
    destination = Path(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    artifact = {
        "status": "reviewed_export",
        "approval_digest": approval,
        "evidence_digest": digest(fixture),
        "test_cases": result["candidate_cases"],
        "open_questions": result["questions"],
    }
    destination.write_text(json.dumps(artifact, indent=2) + "\n", encoding="utf-8")
    return artifact


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("prepare")
    for command in ("review", "publish"):
        cmd = sub.add_parser(command)
        cmd.add_argument("proposal", type=Path)
        if command == "publish":
            cmd.add_argument("--approve", required=True)
    args = parser.parse_args()
    try:
        fixture = read_json(FIXTURE)
        if args.command == "prepare":
            print(json.dumps(prepare(fixture), indent=2))
        else:
            proposal = read_json(args.proposal)
            if args.command == "review":
                print(json.dumps(review(fixture, proposal), indent=2))
            else:
                publish(fixture, proposal, args.approve, OUTPUT)
                print("Reviewed export written to outputs/reviewed-test-cases.json")
    except (ValueError, OSError, KeyError, TypeError) as exc:
        print(f"QA workflow stopped: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
