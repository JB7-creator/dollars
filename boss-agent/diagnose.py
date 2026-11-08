"""Diagnose provider rate-limits. Reads keys from .env — never hardcode them here.

  python diagnose.py
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except Exception:
    pass

from openai import OpenAI


def probes():
    gem = os.getenv("GEMINI_API_KEY", "")
    grq = os.getenv("GROQ_API_KEY", "")
    out = []
    if gem:
        out.append(("GEMINI", gem, "https://generativelanguage.googleapis.com/v1beta/openai/",
                    "gemini-flash-latest"))
    if grq:
        for m in ("openai/gpt-oss-20b", "qwen/qwen3.8-27b"):
            out.append((f"GROQ-{m.split('/')[-1]}", grq, "https://api.groq.com/openai/v1", m))
    return out


def main():
    for name, key, url, model in probes():
        try:
            c = OpenAI(api_key=key, base_url=url, timeout=40, max_retries=0)
            r = c.chat.completions.create(model=model, max_tokens=40,
                                          messages=[{"role": "user", "content": "reply OK"}])
            print(f"{name}: OK -> {(r.choices[0].message.content or '(empty)')[:20]}")
        except Exception as e:
            body = str(getattr(e, "body", None) or e)
            msg = re.findall(r'"message":\s*"(.{0,220})', body)
            print(f"--- {name}: {type(e).__name__}")
            for m in msg[:2]:
                print("    ", m.replace("\\n", " ")[:220])


if __name__ == "__main__":
    main()
