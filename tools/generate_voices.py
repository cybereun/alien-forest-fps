"""Generate deep, emotional, villainous Korean male battlefield voice lines (.mp3).

Uses Microsoft Neural Korean Male voice (ko-KR-InJoonNeural) via edge-tts
with Windows system SSL trust store, then masters each clip through ffmpeg
for deep baritone chest resonance, gritty battlefield radio edge, and punchy
loudness so every shout cuts clearly over Suno BGM and explosions.

If GEMINI_API_KEY is set, optionally uses Google Gemini Expressive TTS
(gemini-2.5-flash-preview-tts, voice 'Charon') with villain acting direction.
"""

import asyncio
import base64
import json
import os
import pathlib
import ssl
import subprocess
import sys
import urllib.request
import wave

import edge_tts
import edge_tts.communicate as et_comm
import edge_tts.voices as et_voices

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "audio" / "voices"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Use OS system trust store (standard verified TLS on Windows)
SYS_SSL = ssl.create_default_context()
et_comm._SSL_CTX = SYS_SSL
et_voices._SSL_CTX = SYS_SSL

VOICE_NAME = "ko-KR-InJoonNeural"

# 10 Dramatic, Villainous / Anti-Hero Space Marine Voice Lines
LINES = [
    {
        "id": "start_attack",
        "subtitle": "하하... 총 공격이다!!",
        "tts": "하하... 총 공격이다!",
        "rate": "+8%",
        "pitch": "-16Hz",
        "formant": 0.90,
    },
    {
        "id": "start_final",
        "subtitle": "크하하하! 전군 돌격! 총 공격이다!!",
        "tts": "크하하하! 전군 돌격! 총 공격이다!",
        "rate": "+10%",
        "pitch": "-18Hz",
        "formant": 0.89,
    },
    {
        "id": "boss_spawn",
        "subtitle": "오메가 타이탄? 하! 고철로 만들어주마! 총 공격이다!!",
        "tts": "오메가 타이탄? 하! 고철로 만들어주마! 총 공격이다!",
        "rate": "+6%",
        "pitch": "-18Hz",
        "formant": 0.88,
    },
    {
        "id": "strongest_1",
        "subtitle": "크하하하! 아주 좋아~! 나는 우주 최강이다!!",
        "tts": "크하하하! 아주 좋아! 나는 우주 최강이다!",
        "rate": "+8%",
        "pitch": "-15Hz",
        "formant": 0.90,
    },
    {
        "id": "strongest_2",
        "subtitle": "하하하! 덤벼라 고철 덩어리들아! 나는 우주 최강이다!!",
        "tts": "하하하! 덤벼라, 고철 덩어리들아! 나는 우주 최강이다!",
        "rate": "+10%",
        "pitch": "-17Hz",
        "formant": 0.89,
    },
    {
        "id": "nice_1",
        "subtitle": "흐흥... 나이스!!",
        "tts": "흐흥... 나이스!",
        "rate": "+5%",
        "pitch": "-16Hz",
        "formant": 0.90,
    },
    {
        "id": "nice_crit",
        "subtitle": "하하! 나이스! 정중앙 명중이다!!",
        "tts": "하하! 나이스! 정중앙 명중이다!",
        "rate": "+12%",
        "pitch": "-14Hz",
        "formant": 0.91,
    },
    {
        "id": "pickup_heal",
        "subtitle": "좋아... 에너지 충전 완료! 이제 끝장내주마!",
        "tts": "좋아... 에너지 충전 완료! 이제 끝장내주마!",
        "rate": "+7%",
        "pitch": "-16Hz",
        "formant": 0.89,
    },
    {
        "id": "pickup_ammo",
        "subtitle": "탄약 완충! 다 쓸어버려주지! 총 공격이다!!",
        "tts": "탄약 완충! 다 쓸어버려주지! 총 공격이다!",
        "rate": "+10%",
        "pitch": "-16Hz",
        "formant": 0.89,
    },
    {
        "id": "stage_clear",
        "subtitle": "크하하하! 아주 좋아~! 역시 나는 우주 최강이다!!",
        "tts": "크하하하! 아주 좋아! 역시 나는 우주 최강이다!",
        "rate": "+6%",
        "pitch": "-17Hz",
        "formant": 0.89,
    },
]


def master_villain_voice(raw_path: pathlib.Path, out_path: pathlib.Path, formant: float) -> None:
    """Apply deep villainous baritone formant shift, battlefield grit & loudnorm via ffmpeg."""
    # asetrate lowers pitch & vocal-tract formant (menacing deep male voice); atempo restores snappy speed
    sr = 24000
    shifted_sr = int(sr * formant)
    tempo = round(1.0 / formant, 4)

    af = (
        f"aresample={sr},"
        f"asetrate={shifted_sr},"
        f"aresample={sr},"
        f"atempo={tempo},"
        "highpass=f=85,"
        "lowpass=f=6200,"
        "equalizer=f=135:t=q:w=1.1:g=6.5,"
        "equalizer=f=2400:t=q:w=1.3:g=4.5,"
        "acompressor=threshold=-16dB:ratio=4.5:attack=4:release=85:makeup=4,"
        "aecho=0.85:0.8:28:0.18,"
        "alimiter=limit=0.95,"
        "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(raw_path),
        "-af",
        af,
        "-b:a",
        "128k",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)


def try_gemini_tts(text: str, raw_wav: pathlib.Path, api_key: str) -> bool:
    """Optional Google Gemini Expressive TTS (requires GEMINI_API_KEY)."""
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    )
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": (
                            "다음 한국어 대사를 전장에서 외치는 거칠고 카리스마 넘치는 악당/다크히어로 "
                            "굵은 저음 남자 목소리로 감정을 듬뿍 담아 강렬하게 말해줘: " + text
                        )
                    }
                ]
            }
        ],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": "Charon"}
                }
            },
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, context=SYS_SSL, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    parts = data["candidates"][0]["content"]["parts"]
    pcm = base64.b64decode(parts[0]["inlineData"]["data"])
    with wave.open(str(raw_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(24000)
        wf.writeframes(pcm)
    return True


async def generate_all() -> None:
    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    mode = "gemini" if api_key else "edge-neural"
    print(f"Generating {len(LINES)} villainous Korean male voice clips using: {mode}")

    for item in LINES:
        out_mp3 = OUT_DIR / f"{item['id']}.mp3"
        raw_tmp = OUT_DIR / f"_raw_{item['id']}.mp3"
        raw_wav = OUT_DIR / f"_raw_{item['id']}.wav"

        used_source = None
        if api_key:
            try:
                if try_gemini_tts(item["tts"], raw_wav, api_key):
                    used_source = raw_wav
            except Exception as exc:
                print(f"  [Gemini fallback] {item['id']}: {exc}")

        if used_source is None:
            comm = edge_tts.Communicate(
                text=item["tts"],
                voice=VOICE_NAME,
                rate=item["rate"],
                pitch=item["pitch"],
            )
            await comm.save(str(raw_tmp))
            used_source = raw_tmp

        master_villain_voice(used_source, out_mp3, item["formant"])
        for tmp in (raw_tmp, raw_wav):
            if tmp.exists():
                tmp.unlink()
        print(f"  OK -> {out_mp3.name} ({out_mp3.stat().st_size} bytes)")


if __name__ == "__main__":
    asyncio.run(generate_all())
