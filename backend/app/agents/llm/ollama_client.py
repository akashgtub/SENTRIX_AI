import json
import os
from typing import Any, Dict, Optional

import httpx


class OllamaClient:
    def __init__(self):
        self.base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
        self.model = os.getenv("OLLAMA_MODEL", "llama3.1:8b")
        self.timeout = float(os.getenv("OLLAMA_TIMEOUT", "15.0"))

    def check_health(self) -> Dict[str, Any]:
        try:
            with httpx.Client(timeout=3.0) as client:
                res = client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    models = [m.get("name") for m in res.json().get("models", [])]
                    return {
                        "available": True,
                        "base_url": self.base_url,
                        "configured_model": self.model,
                        "model_installed": self.model in models,
                    }
        except Exception:
            pass
        return {
            "available": False,
            "base_url": self.base_url,
            "configured_model": self.model,
            "model_installed": False,
        }

    def generate_json(self, system_prompt: str, user_prompt: str) -> Optional[Dict[str, Any]]:
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "format": "json",
            "stream": False,
        }
        for _ in range(2):
            try:
                with httpx.Client(timeout=self.timeout) as client:
                    res = client.post(f"{self.base_url}/api/chat", json=payload)
                    if res.status_code == 200:
                        content = res.json().get("message", {}).get("content", "{}")
                        return json.loads(content)
            except Exception:
                continue
        return None
