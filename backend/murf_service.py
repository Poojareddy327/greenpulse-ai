"""
Murf AI Text-to-Speech Service
Provides high-quality voice synthesis for GreenPulse EcoAdvisor
using Murf Falcon 2.1 ('Pooja', Conversational) for Telugu and English/Telugish.
"""

import os
import re
import base64
import hashlib
import httpx
from pathlib import Path
from typing import Dict, Any
from dotenv import load_dotenv

# Ensure local .env in backend directory is loaded regardless of import order
load_dotenv(Path(__file__).resolve().parent / ".env")
load_dotenv()

MURF_API_KEY = os.getenv("MURF_API_KEY")
MURF_STREAM_URL = "https://api.murf.ai/v1/speech/stream"
MURF_GENERATE_URL = "https://api.murf.ai/v1/speech/generate"

# Voice configurations (Falcon 2.1 native Indian/Telugu speaker 'Pooja')
VOICE_PROFILES = {
    "te": {
        "voiceId": "Pooja",
        "locale": "te-IN",
        "style": "Conversational",
        "model": "FALCON-2.1",
    },
    "en": {
        "voiceId": "Pooja",
        "locale": "en-IN",
        "style": "Conversational",
        "model": "FALCON-2.1",
    },
}

# In-memory audio cache to save API credits and provide instant responses
_audio_cache: Dict[str, Dict[str, Any]] = {}


def clean_text_for_speech(text: str) -> str:
    """
    Strips Markdown formatting, bullet symbols, and excessive emojis
    to make text sound natural when spoken by TTS.
    """
    if not text:
        return ""

    cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    cleaned = re.sub(r"\*([^*]+)\*", r"\1", cleaned)
    cleaned = re.sub(r"^[•\-\*]\s*", "", cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r"^\d+\.\s*", "", cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r"#+\s*", "", cleaned)
    cleaned = re.sub(r"[\U00010000-\U0010ffff]", "", cleaned)
    cleaned = re.sub(r"\n+", ". ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()

    if len(cleaned) > 400:
        cut = cleaned[:400].rsplit(".", 1)[0]
        cleaned = (cut + ".") if cut else cleaned[:400]

    return cleaned


async def generate_speech(text: str, language: str = "en") -> Dict[str, Any]:
    """
    Generate speech audio via Murf AI Falcon 2.1 ('Pooja', Conversational).
    Returns dictionary with base64 MP3 data URL or audio URL.
    """
    has_telugu_script = any(0x0C00 <= ord(c) <= 0x0C7F for c in text)
    lang_key = "te" if has_telugu_script or language.lower().startswith("te") else "en"
    voice_config = VOICE_PROFILES.get(lang_key, VOICE_PROFILES["en"])

    spoken_text = clean_text_for_speech(text)
    if not spoken_text:
        return {"error": "Empty text after cleaning", "audioFile": None}

    cache_key = hashlib.md5(f"{lang_key}:{voice_config['voiceId']}:{spoken_text}".encode("utf-8")).hexdigest()
    if cache_key in _audio_cache:
        return _audio_cache[cache_key]

    murf_key = (os.getenv("MURF_API_KEY") or MURF_API_KEY or "").strip()
    if not murf_key:
        return {"error": "MURF_API_KEY is not configured on the backend.", "audioFile": None}

    headers = {
        "api-key": murf_key,
        "Content-Type": "application/json",
    }

    stream_payload = {
        "voice_id": voice_config["voiceId"],
        "style": voice_config["style"],
        "text": spoken_text,
        "model": voice_config["model"],
        "locale": voice_config["locale"],
        "format": "MP3",
    }

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            response = await client.post(MURF_STREAM_URL, json=stream_payload, headers=headers)

            if response.status_code == 200 and response.content:
                b64_audio = base64.b64encode(response.content).decode("utf-8")
                result = {
                    "audioFile": f"data:audio/mpeg;base64,{b64_audio}",
                    "voiceId": voice_config["voiceId"],
                    "model": voice_config["model"],
                    "language": lang_key,
                    "cleanedText": spoken_text,
                }
                _audio_cache[cache_key] = result
                return result

            # Fallback to Murf v1/speech/generate if stream returns non-200
            fallback_payload = {
                "voiceId": "ta-IN-iniya" if lang_key == "te" else "en-IN-isha",
                "style": "Conversational",
                "text": spoken_text,
                "locale": voice_config["locale"],
                "format": "MP3",
            }
            if lang_key == "te":
                fallback_payload["multiNativeLocale"] = "te-IN"

            gen_resp = await client.post(MURF_GENERATE_URL, json=fallback_payload, headers=headers)
            if gen_resp.status_code == 200:
                data = gen_resp.json()
                result = {
                    "audioFile": data.get("audioFile"),
                    "audioLengthInSeconds": data.get("audioLengthInSeconds"),
                    "voiceId": fallback_payload["voiceId"],
                    "model": "GEN2",
                    "language": lang_key,
                    "cleanedText": spoken_text,
                }
                _audio_cache[cache_key] = result
                return result

            return {
                "error": f"Murf API error: {response.status_code} - {response.text}",
                "audioFile": None,
            }
    except Exception as e:
        return {
            "error": f"Failed to connect to Murf API: {str(e)}",
            "audioFile": None,
        }
