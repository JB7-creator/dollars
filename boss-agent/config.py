"""Central config: provider switch, paths. Everything else reads from here."""
import os
from dotenv import load_dotenv

load_dotenv()

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.getenv("BOSS_DB", os.path.join(PROJECT_ROOT, "boss.db"))
TOKEN_DIR = os.path.join(PROJECT_ROOT, "tokens")
CREDS_PATH = os.path.join(PROJECT_ROOT, "credentials.json")
PERSONA_DIR = os.path.join(PROJECT_ROOT, "personas")

PROVIDERS = {
    "gemini": {
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai/",
        "key_env": "GEMINI_API_KEY",
        "default_model": "gemini-flash-latest",
        # verified OK via live probe (Nov 2026). gemini-3-flash-preview also verified.
        # 'gemini-2.5-flash' is RETIRED for new keys; direct 'gemini-3.8-flash' exists
        # but long-thinking runs can stall — flash-latest alias is the safe default.
    },
    "groq": {
        "base_url": "https://api.groq.com/openai/v1",
        "key_env": "GROQ_API_KEY",
        "default_model": "openai/gpt-oss-20b",  # big-model TPM bursts caused the 429s; 20b verified stable
    },
    "openrouter": {
        "base_url": "https://openrouter.ai/api/v1",
        "key_env": "OPENROUTER_API_KEY",
        "default_model": "deepseek/deepseek-chat-v3-0324:free",  # VERIFY at openrouter.ai
    },
    "nvidia": {
        "base_url": "https://integrate.api.nvidia.com/v1",
        "key_env": "NVIDIA_API_KEY",
        "default_model": "nvidia/llama-3.1-nemotron-70b-instruct",
        # NOTE (Nov 2026): key authenticates + models.list() works, but chat completions
        # return 404 for this account so far — run BOSS on gemini/groq until NVIDIA support
        # clears the key's catalog, or check build.nvidia.com for account-tier endpoints.
    },
}


def resolve_provider():
    name = os.getenv("BOSS_PROVIDER", "gemini").lower().strip()
    spec = PROVIDERS.get(name)
    if spec is None:
        raise ValueError(f"Unknown BOSS_PROVIDER '{name}'. Options: {list(PROVIDERS)}")
    api_key = os.getenv(spec["key_env"], "").strip()
    if not api_key:
        raise RuntimeError(
            f"Provider '{name}' needs {spec['key_env']} in .env — see .env.example"
        )
    model = os.getenv("BOSS_MODEL", "").strip() or spec["default_model"]
    return {"name": name, "base_url": spec["base_url"], "api_key": api_key, "model": model}
