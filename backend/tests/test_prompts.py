from types import SimpleNamespace

from app.services.ai.prompts import brute_force_prompt, generator_prompt, specification_prompt
from app.services.generation.steps import _small_n


def _spec(**kw):
    base = dict(idea="sum", algorithm="", constraints="", input_format="", output_format="",
                difficulty="Div. 2 A", time_limit_s=1.0, memory_limit_mb=256)
    return specification_prompt(**{**base, **kw})


def test_author_sample_is_passed_to_specification():
    p = _spec(sample_input="3\n1 2 3", sample_output="6")
    assert "AUTHOR'S SAMPLE" in p and "1 2 3" in p and "--- output ---\n6" in p


def test_sample_input_without_output_asks_model_to_compute_it():
    p = _spec(sample_input="2\n5 5")
    assert "AUTHOR'S SAMPLE" in p and "compute its correct output" in p and "--- output ---" not in p


def test_no_author_sample_block_when_empty():
    assert "AUTHOR'S SAMPLE" not in _spec()


def test_brute_force_limit_flows_into_prompts():
    assert "n ≤ 40" in brute_force_prompt({}, 40)
    assert '"small" (n≤40' in generator_prompt({}, 40)
    assert _small_n(SimpleNamespace(brute_force_max_n=40)) == 40
    assert _small_n(SimpleNamespace(brute_force_max_n=None)) == 15
