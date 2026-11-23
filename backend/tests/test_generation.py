import uuid
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from app.models.problem import Problem


def test_generate_without_api_key(client: TestClient, db_session, auth_user):
    problem = Problem(
        owner_id=auth_user.id,
        title="Test Problem",
        slug=f"test-slug-{uuid.uuid4().hex[:6]}",
        idea="Test idea",
    )
    db_session.add(problem)
    db_session.commit()
    db_session.refresh(problem)

    with patch("app.api.routes.generation.get_settings") as mock_settings:
        mock_settings.return_value.GEMINI_API_KEY = ""
        mock_settings.return_value.AI_PROVIDER = "gemini"
        response = client.post(f"/api/v1/problems/{problem.id}/generate")
        assert response.status_code == 503
        assert "AI Providers page" in response.json()["detail"]


def test_generation_status_not_found(client: TestClient, db_session, auth_user):
    problem = Problem(
        owner_id=auth_user.id,
        title="Test Problem",
        slug=f"test-slug-{uuid.uuid4().hex[:6]}",
    )
    db_session.add(problem)
    db_session.commit()
    db_session.refresh(problem)

    response = client.get(f"/api/v1/problems/{problem.id}/generation-status")
    assert response.status_code == 404


def test_generate_creates_job_and_returns_status(client: TestClient, db_session, auth_user):
    problem = Problem(
        owner_id=auth_user.id,
        title="Knapsack Problem",
        slug=f"knapsack-{uuid.uuid4().hex[:6]}",
        idea="Given items with weights and values, find max value.",
    )
    db_session.add(problem)
    db_session.commit()
    db_session.refresh(problem)

    with patch("app.api.routes.generation.get_settings") as mock_settings, \
         patch("app.api.routes.generation.run_generation_pipeline", new_callable=AsyncMock) as mock_pipeline:
        mock_settings.return_value.GEMINI_API_KEY = "dummy-test-key"
        mock_settings.return_value.AI_PROVIDER = "gemini"

        response = client.post(f"/api/v1/problems/{problem.id}/generate")
        assert response.status_code == 202
        data = response.json()
        assert "job_id" in data
        assert data["problem_id"] == str(problem.id)

        # Status check
        status_resp = client.get(f"/api/v1/problems/{problem.id}/generation-status")
        assert status_resp.status_code == 200
        status_data = status_resp.json()
        assert status_data["status"] == "running"
        assert status_data["total_steps"] == 7


def test_regenerate_step_invalid_step(client: TestClient, db_session, auth_user):
    problem = Problem(
        owner_id=auth_user.id,
        title="Test Problem",
        slug=f"test-slug-{uuid.uuid4().hex[:6]}",
    )
    db_session.add(problem)
    db_session.commit()
    db_session.refresh(problem)

    with patch("app.api.routes.generation.get_settings") as mock_settings:
        mock_settings.return_value.GEMINI_API_KEY = "dummy-key"
        response = client.post(
            f"/api/v1/problems/{problem.id}/regenerate-step",
            json={"step": "invalid_step_name"}
        )
        assert response.status_code == 422



class _FakeAI:
    name, model = "fake", "fake-model-1"

    async def generate_json(self, prompt, *, temperature=0.2):
        return {"problem_name": "Sum", "legend": "L", "formal_statement": "Add numbers.",
                "input_format": "n then a", "output_format": "sum", "samples": [{"input": "1\n5", "output": "5"}]}

    async def generate_text(self, prompt, *, temperature=0.4):
        return "// generated"


class _SameSession:
    """Lets the pipeline's `with SessionLocal() as db` reuse the test's transactional session."""
    def __init__(self, s):
        self.s = s

    def __call__(self):
        return self

    def __enter__(self):
        return self.s

    def __exit__(self, *exc):
        return False


def test_pipeline_records_timing_model_and_saves_each_step(client, db_session, auth_user, monkeypatch):
    import asyncio
    from app.models.artifact import ProblemArtifact
    from app.models.generation import GenerationJob
    from app.services.generation import pipeline

    problem = Problem(owner_id=auth_user.id, title="T", slug=f"t-{uuid.uuid4().hex[:6]}", idea="add")
    db_session.add(problem)
    db_session.flush()
    job = GenerationJob(problem_id=problem.id, status="running", total_steps=len(pipeline.STEPS),
                        current_step=0, steps_log=[])
    db_session.add(job)
    db_session.commit()

    monkeypatch.setattr(pipeline, "SessionLocal", _SameSession(db_session))
    monkeypatch.setattr(pipeline, "resolve_provider", lambda db, owner, settings: (_FakeAI(), 0))
    asyncio.run(pipeline.run_generation_pipeline(problem.id, job.id))

    data = client.get(f"/api/v1/problems/{problem.id}/generation-status").json()
    assert data["status"] == "completed"
    log = data["steps_log"]
    assert [s["key"] for s in log] == [k for k, _ in pipeline.STEPS]
    for s in log:
        assert s["status"] == "completed" and s["model"] == "fake · fake-model-1"
        assert s["started_at"] and isinstance(s["duration_ms"], int) and s["duration_ms"] >= 0
    saved = {a.artifact_type for a in db_session.query(ProblemArtifact).filter_by(problem_id=problem.id)}
    assert saved == {k for k, _ in pipeline.STEPS}
