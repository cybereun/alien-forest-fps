"""Synthesize 10 deep, emotional, villainous Korean male battlefield voice lines
using the Supertonic-2 ONNX model from cybereun/TTS-supersonic2.

Faithfully implements the exact ONNX pipeline from TTS-supersonic2/src/helper.rs
(duration_predictor, text_encoder, vector_estimator, vocoder) using Python onnxruntime,
then masters each clip through ffmpeg for villainous baritone weight and crisp
battlefield comms clarity.
"""

import json
import pathlib
import re
import subprocess
import unicodedata
import wave

import numpy as np
import onnxruntime as ort

GAME_ROOT = pathlib.Path(__file__).resolve().parent.parent
MODEL_ROOT = GAME_ROOT.parent / "TTS-supersonic2" / "supertonic2-model"
ONNX_DIR = MODEL_ROOT / "onnx"
STYLE_DIR = MODEL_ROOT / "voice_styles"
OUT_DIR = GAME_ROOT / "audio" / "voices"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# 10 Dramatic, Villainous / Anti-Hero Space Marine Voice Lines
# Supertonic-2 male styles: M1..M5 (M3 & M5 are deep authoritative/rugged male styles)
LINES = [
    {
        "id": "start_attack",
        "text": "하하! 총 공격이다!",
        "voice": "M3",
        "speed": 1.08,
        "formant": 0.94,
    },
    {
        "id": "start_final",
        "text": "크하하하! 전군 돌격! 총 공격이다!",
        "voice": "M5",
        "speed": 1.10,
        "formant": 0.93,
    },
    {
        "id": "boss_spawn",
        "text": "오메가 타이탄? 하! 고철로 만들어주마! 총 공격이다!",
        "voice": "M5",
        "speed": 1.04,
        "formant": 0.92,
    },
    {
        "id": "strongest_1",
        "text": "크하하하! 아주 좋아! 나는 우주 최강이다!",
        "voice": "M3",
        "speed": 1.06,
        "formant": 0.93,
    },
    {
        "id": "strongest_2",
        "text": "하하하! 덤벼라, 고철 덩어리들아! 나는 우주 최강이다!",
        "voice": "M5",
        "speed": 1.08,
        "formant": 0.93,
    },
    {
        "id": "nice_1",
        "text": "흐흥, 나이스!",
        "voice": "M3",
        "speed": 1.05,
        "formant": 0.94,
    },
    {
        "id": "nice_crit",
        "text": "하하! 나이스! 정중앙 명중이다!",
        "voice": "M3",
        "speed": 1.12,
        "formant": 0.94,
    },
    {
        "id": "pickup_heal",
        "text": "좋아! 에너지 충전 완료! 이제 끝장내주마!",
        "voice": "M5",
        "speed": 1.06,
        "formant": 0.93,
    },
    {
        "id": "pickup_ammo",
        "text": "탄약 완충! 다 쓸어버려주지! 총 공격이다!",
        "voice": "M3",
        "speed": 1.10,
        "formant": 0.93,
    },
    {
        "id": "stage_clear",
        "text": "크하하하! 아주 좋아! 역시 나는 우주 최강이다!",
        "voice": "M5",
        "speed": 1.04,
        "formant": 0.92,
    },
]


def preprocess_text(text: str, lang: str = "ko") -> str:
    text = unicodedata.normalize("NFKD", text)
    for src, dst in [
        ("–", "-"), ("‑", "-"), ("—", "-"), ("_", " "),
        ("\u201C", '"'), ("\u201D", '"'), ("\u2018", "'"), ("\u2019", "'"),
        ("´", "'"), ("`", "'"), ("[", " "), ("]", " "), ("|", " "),
        ("/", " "), ("#", " "), ("→", " "), ("←", " "),
    ]:
        text = text.replace(src, dst)
    for sym in ["♥", "☆", "♡", "©", "\\"]:
        text = text.replace(sym, "")
    text = re.sub(r"\s+", " ", text).strip()
    if text and not re.search(r'[.!?;:,\'"\)\]\}…。」』】〉》›»]$', text):
        text += "."
    return f"<{lang}>{text}</{lang}>"


def length_to_mask(lengths, max_len=None):
    bsz = len(lengths)
    max_len = max_len or max(lengths)
    mask = np.zeros((bsz, 1, max_len), dtype=np.float32)
    for i, ln in enumerate(lengths):
        mask[i, 0, : min(ln, max_len)] = 1.0
    return mask


class Supertonic2Engine:
    def __init__(self, onnx_dir: pathlib.Path, style_dir: pathlib.Path):
        with open(onnx_dir / "tts.json", "r", encoding="utf-8") as f:
            self.cfg = json.load(f)
        with open(onnx_dir / "unicode_indexer.json", "r", encoding="utf-8") as f:
            self.indexer = json.load(f)

        self.sample_rate = int(self.cfg["ae"]["sample_rate"])
        self.base_chunk_size = int(self.cfg["ae"]["base_chunk_size"])
        self.chunk_compress = int(self.cfg["ttl"]["chunk_compress_factor"])
        self.latent_dim = int(self.cfg["ttl"]["latent_dim"])
        self.style_dir = style_dir

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 4
        providers = ["CPUExecutionProvider"]

        print(f"Loading Supertonic-2 ONNX models from {onnx_dir} (sr={self.sample_rate}Hz)...")
        self.dp = ort.InferenceSession(str(onnx_dir / "duration_predictor.onnx"), opts, providers=providers)
        self.text_enc = ort.InferenceSession(str(onnx_dir / "text_encoder.onnx"), opts, providers=providers)
        self.vector_est = ort.InferenceSession(str(onnx_dir / "vector_estimator.onnx"), opts, providers=providers)
        self.vocoder = ort.InferenceSession(str(onnx_dir / "vocoder.onnx"), opts, providers=providers)
        self.styles = {}

    def get_style(self, voice_id: str):
        if voice_id in self.styles:
            return self.styles[voice_id]
        path = self.style_dir / f"{voice_id}.json"
        with open(path, "r", encoding="utf-8") as f:
            raw = json.load(f)
        ttl = np.array(raw["style_ttl"]["data"], dtype=np.float32).reshape(raw["style_ttl"]["dims"])
        dp = np.array(raw["style_dp"]["data"], dtype=np.float32).reshape(raw["style_dp"]["dims"])
        self.styles[voice_id] = (ttl, dp)
        return ttl, dp

    def synthesize(self, text: str, voice_id: str = "M3", lang: str = "ko", speed: float = 1.05, total_step: int = 10, seed: int = 42):
        proc = preprocess_text(text, lang)
        ids = [self.indexer[ord(ch)] if ord(ch) < len(self.indexer) else -1 for ch in proc]
        text_ids = np.array([ids], dtype=np.int64)
        text_mask = length_to_mask([len(ids)], len(ids))
        style_ttl, style_dp = self.get_style(voice_id)

        # 1. Duration prediction
        duration = self.dp.run(None, {
            "text_ids": text_ids,
            "style_dp": style_dp,
            "text_mask": text_mask,
        })[0].astype(np.float32).flatten() / float(speed)

        # 2. Text encoding
        text_emb = self.text_enc.run(None, {
            "text_ids": text_ids,
            "style_ttl": style_ttl,
            "text_mask": text_mask,
        })[0]

        # 3. Sample noisy latent
        max_dur = float(np.max(duration))
        wav_len_max = max(1, int(max_dur * self.sample_rate))
        chunk_size = self.base_chunk_size * self.chunk_compress
        latent_len = max(1, (wav_len_max + chunk_size - 1) // chunk_size)
        latent_dim_val = self.latent_dim * self.chunk_compress

        rng = np.random.default_rng(seed)
        xt = rng.standard_normal((1, latent_dim_val, latent_len)).astype(np.float32)
        latent_mask = length_to_mask([latent_len], latent_len)
        xt *= latent_mask

        total_step_arr = np.array([float(total_step)], dtype=np.float32)

        # 4. Iterative flow-matching denoising
        for step in range(total_step):
            cur_step_arr = np.array([float(step)], dtype=np.float32)
            xt = self.vector_est.run(None, {
                "noisy_latent": xt,
                "text_emb": text_emb,
                "style_ttl": style_ttl,
                "latent_mask": latent_mask,
                "text_mask": text_mask,
                "current_step": cur_step_arr,
                "total_step": total_step_arr,
            })[0]

        # 5. Vocoder waveform synthesis
        wav = self.vocoder.run(None, {"latent": xt})[0].flatten()
        wav_len = min(len(wav), int(duration[0] * self.sample_rate))
        return wav[:wav_len]


def save_wav(path: pathlib.Path, audio: np.ndarray, sample_rate: int):
    pcm = np.clip(audio, -1.0, 1.0)
    int16 = (pcm * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(int16.tobytes())


def master_to_mp3(raw_wav: pathlib.Path, out_mp3: pathlib.Path, sample_rate: int, formant: float):
    shifted_sr = int(sample_rate * formant)
    tempo = round(1.0 / formant, 4)
    af = (
        f"asetrate={shifted_sr},"
        f"aresample={sample_rate},"
        f"atempo={tempo},"
        "highpass=f=75,"
        "lowpass=f=7800,"
        "equalizer=f=130:t=q:w=1.1:g=5.5,"
        "equalizer=f=2600:t=q:w=1.3:g=3.5,"
        "acompressor=threshold=-15dB:ratio=4:attack=4:release=80:makeup=3.5,"
        "aecho=0.88:0.82:24:0.15,"
        "alimiter=limit=0.95,"
        "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw_wav), "-af", af, "-b:a", "128k", str(out_mp3)],
        check=True,
    )


def main():
    if not ONNX_DIR.exists():
        raise FileNotFoundError(f"Supertonic-2 ONNX directory not found: {ONNX_DIR}")

    print("Available styles:", sorted(p.stem for p in STYLE_DIR.glob("*.json")))
    engine = Supertonic2Engine(ONNX_DIR, STYLE_DIR)

    for idx, item in enumerate(LINES):
        raw_wav = OUT_DIR / f"_st2_{item['id']}.wav"
        out_mp3 = OUT_DIR / f"{item['id']}.mp3"

        wav = engine.synthesize(
            text=item["text"],
            voice_id=item["voice"],
            lang="ko",
            speed=item["speed"],
            total_step=10,
            seed=100 + idx * 7,
        )
        save_wav(raw_wav, wav, engine.sample_rate)
        master_to_mp3(raw_wav, out_mp3, engine.sample_rate, item["formant"])
        raw_wav.unlink(missing_ok=True)
        dur = len(wav) / engine.sample_rate
        print(f"  OK [{item['voice']}] {out_mp3.name} ({dur:.2f}s, {out_mp3.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
