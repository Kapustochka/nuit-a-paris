"""Tiny text-to-speech service: POST /say {"text": "...", "voice": "f" | "m"} -> MP3.

Only the backend container talks to it; the port is not published."""
import io
import json
import threading
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import lameenc
import onnxruntime
from piper import PiperConfig, PiperVoice, SynthesisConfig


def load(name):
    path = f"/voices/{name}.onnx"
    options = onnxruntime.SessionOptions()
    # By default onnxruntime starts a thread for every core of the server. The container may use only 2 cores,
    # so the threads of both voices block each other: measured 9-25 s per phrase. One thread: about 1 s.
    options.intra_op_num_threads = 1
    with open(path + ".json", encoding="utf-8") as file:
        config = PiperConfig.from_dict(json.load(file))
    return PiperVoice(session=onnxruntime.InferenceSession(path, sess_options=options, providers=["CPUExecutionProvider"]), config=config)


VOICES = {
    "f": (load("fr_FR-siwis-medium"), SynthesisConfig()),
    "m": (load("fr_FR-upmc-medium"), SynthesisConfig(speaker_id=1)),   # 1 = "pierre"
}
lock = threading.Lock()


def say(text, voice):
    model, config = VOICES[voice]
    raw = io.BytesIO()
    with lock, wave.open(raw, "wb") as out:
        model.synthesize_wav(text, out, syn_config=config)
    raw.seek(0)
    with wave.open(raw, "rb") as clip:
        encoder = lameenc.Encoder()
        encoder.set_bit_rate(48)
        encoder.set_in_sample_rate(clip.getframerate())
        encoder.set_channels(clip.getnchannels())
        encoder.set_quality(2)
        encoder.silence()
        return bytes(encoder.encode(clip.readframes(clip.getnframes())) + encoder.flush())


class Handler(BaseHTTPRequestHandler):
    def answer(self, status, body, kind="text/plain"):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.answer(200 if self.path == "/health" else 404, b"ok" if self.path == "/health" else b"not found")

    def do_POST(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if self.path != "/say" or not 0 < size < 8000:
                return self.answer(400, b"bad request")
            data = json.loads(self.rfile.read(size))
            text, voice = str(data["text"]).strip()[:400], data["voice"]
            if not text or voice not in VOICES:
                return self.answer(400, b"bad request")
            self.answer(200, say(text, voice), "audio/mpeg")
        except ConnectionError:
            pass   # the backend stopped waiting
        except (KeyError, ValueError, TypeError):
            self.answer(400, b"bad request")
        except Exception as error:
            print("say failed:", error)
            self.answer(500, b"error")

    def log_message(self, *args):
        pass


print("voices are ready")
ThreadingHTTPServer(("0.0.0.0", 5010), Handler).serve_forever()
