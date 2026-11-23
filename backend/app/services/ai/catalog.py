"""
Catalog of supported AI providers.

Every endpoint is fixed here on the server. Users can only choose a provider id, a model name and
their own API key; they can never supply a URL (no SSRF surface).
Default models are suggestions; "Test key" lists the models the user's key can actually use.
"""
import re
from dataclasses import dataclass, field
from typing import Optional

MODEL_RE = re.compile(r"^[A-Za-z0-9._:/@+\-]{1,120}$")


@dataclass(frozen=True)
class ProviderSpec:
    id: str
    label: str
    kind: str                      # gemini | anthropic | openai_compat
    default_model: str
    key_url: str                   # where users create a key
    key_prefix_hint: str = ""      # shown as input placeholder only
    base_url: str = ""             # openai_compat only
    json_mode: bool = False        # supports response_format={"type": "json_object"}
    send_temperature: bool = True
    max_tokens_param: str = "max_tokens"
    min_output_tokens: int = 0     # reasoning models spend output budget on thinking
    key_check_path: str = ""       # authenticated endpoint to verify a key when /models is public
    suggested_models: tuple = field(default_factory=tuple)
    description: str = ""


# Model ids below are the ones printed on each provider's official model page (checked 2026-11-23).
# They are suggestions only: "Test" lists the models a user's key can really use, and any valid id
# can be typed in. Re-check these whenever a provider retires models.
PROVIDERS: dict[str, ProviderSpec] = {p.id: p for p in [
    ProviderSpec("gemini", "Google Gemini", "gemini", "gemini-3.8-flash", "https://aistudio.google.com/apikey",
                 "AIza…", suggested_models=(
                     "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-pro-preview",
                     "gemini-flash-latest", "gemini-4-carbon", "gemini-4-neon", "gemini-4-hydrogen", "gemini-4-argon"),
                 description="Google's Gemini models (AI Studio key)."),
    ProviderSpec("anthropic", "Anthropic Claude", "anthropic", "claude-opus-5-5",
                 "https://console.anthropic.com/settings/keys", "sk-ant-…",
                 suggested_models=("claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"),
                 description="Claude models via the official Anthropic SDK."),
    ProviderSpec("openai", "OpenAI", "openai_compat", "gpt-5.5", "https://platform.openai.com/api-keys", "sk-…",
                 base_url="https://api.openai.com/v1", json_mode=True, send_temperature=False,
                 max_tokens_param="max_completion_tokens", min_output_tokens=32000,
                 suggested_models=(
                     "gpt-5.5", "gpt-5.5-pro", "gpt-6.2-sol", "gpt-6.2-astra", "gpt-6.1-terra", "gpt-6-luna",
                     "gpt-5.6-sol", "gpt-5.6-terra", "gpt-5.6-luna", "gpt-5.4", "gpt-5.4-mini"),
                 description="GPT models (Chat Completions API)."),
    ProviderSpec("deepseek", "DeepSeek", "openai_compat", "deepseek-flash", "https://platform.deepseek.com/api_keys",
                 "sk-…", base_url="https://api.deepseek.com", json_mode=True,
                 suggested_models=("deepseek-flash", "deepseek-v4-pro"),
                 description="DeepSeek V4 Flash and Pro."),
    ProviderSpec("groq", "Groq", "openai_compat", "openai/gpt-oss-120b", "https://console.groq.com/keys", "gsk_…",
                 base_url="https://api.groq.com/openai/v1", json_mode=True,
                 suggested_models=(
                     "openai/gpt-oss-120b", "openai/gpt-oss-20b", "llama-3.3-70b-versatile", "llama-3.1-8b-instant",
                     "qwen/qwen3.8-27b", "minimaxai/minimax-m2.7"),
                 description="Very fast open models (GPT-OSS, Llama, Qwen, MiniMax)."),
    ProviderSpec("mistral", "Mistral AI", "openai_compat", "mistral-large-latest", "https://console.mistral.ai/api-keys",
                 base_url="https://api.mistral.ai/v1", json_mode=True,
                 suggested_models=("mistral-large-latest", "mistral-medium-latest", "mistral-small-latest",
                                   "codestral-latest"),
                 description="Mistral and Codestral models."),
    ProviderSpec("xai", "xAI Grok", "openai_compat", "grok-4.7", "https://console.x.ai", "xai-…",
                 base_url="https://api.x.ai/v1", json_mode=True,
                 suggested_models=("grok-4.7", "grok-4.6", "grok-4.5", "grok-4.3", "grok-4.20-0309-reasoning",
                                   "grok-4.20-0309-non-reasoning", "grok-build-0.1"),
                 description="Grok models."),
    ProviderSpec("openrouter", "OpenRouter", "openai_compat", "openrouter/auto", "https://openrouter.ai/keys", "sk-or-…",
                 base_url="https://openrouter.ai/api/v1", key_check_path="/key",
                 suggested_models=("openrouter/auto",),
                 description="One key for hundreds of models from many providers — Test lists them all."),
    ProviderSpec("together", "Together AI", "openai_compat", "deepseek-ai/DeepSeek-V4.1-Flash",
                 "https://api.together.ai/settings/api-keys", base_url="https://api.together.xyz/v1",
                 suggested_models=(
                     "deepseek-ai/DeepSeek-V4.1-Flash", "deepseek-ai/DeepSeek-V4-Pro-0813", "moonshotai/Kimi-K3.1-Pro",
                     "moonshotai/Kimi-K3", "Qwen/Qwen4-Max", "Qwen/Qwen3.7-Plus", "Qwen/Qwen3.8-Flash",
                     "zai-org/GLM-5.3", "zai-org/GLM-5.3-Flash", "MiniMaxAI/MiniMax-M3.1-Flash", "openai/gpt-oss-120b"),
                 description="Open models: DeepSeek, Kimi, Qwen, GLM, MiniMax, GPT-OSS."),
    ProviderSpec("fireworks", "Fireworks AI", "openai_compat", "accounts/fireworks/models/deepseek-v4-pro",
                 "https://fireworks.ai/account/api-keys", "fw_…", base_url="https://api.fireworks.ai/inference/v1",
                 suggested_models=(
                     "accounts/fireworks/models/deepseek-v4-pro", "accounts/fireworks/models/kimi-k3p1-pro",
                     "accounts/fireworks/models/kimi-k3", "accounts/fireworks/models/glm-5p3",
                     "accounts/fireworks/models/qwen3p8-max", "accounts/fireworks/models/qwen3p7-plus",
                     "accounts/fireworks/models/minimax-m3", "accounts/fireworks/models/gpt-oss-120b"),
                 description="Fast inference for open models (DeepSeek, Kimi, GLM, Qwen…)."),
    ProviderSpec("cerebras", "Cerebras", "openai_compat", "gpt-oss-120b", "https://cloud.cerebras.ai", "csk-…",
                 base_url="https://api.cerebras.ai/v1", suggested_models=("gpt-oss-120b", "qwen-3.8-27b"),
                 description="Ultra-fast inference (GPT-OSS, Qwen)."),
]}


def get_spec(provider_id: str) -> Optional[ProviderSpec]:
    return PROVIDERS.get((provider_id or "").lower())


def valid_model(model: str) -> bool:
    return bool(MODEL_RE.match(model or ""))
