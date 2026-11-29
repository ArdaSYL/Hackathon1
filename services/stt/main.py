"""Self-hosted faster-whisper STT service for Birlikte (docs/SPEC.md §9.3).

POST /transcribe (multipart: file, language, initial_prompt) ->
  {"segments": [{"start", "end", "text"}], "language": str, "duration": float}
"""
import glob
import os
import sys
import tempfile

# Windows: CUDA libraries installed with pip (nvidia-cublas-cu12, nvidia-cudnn-cu12) live in
# site-packages/nvidia/*/bin, which Windows does not search by default.
if sys.platform == "win32":
    for _dir in glob.glob(os.path.join(sys.prefix, "Lib", "site-packages", "nvidia", "*", "bin")):
        os.add_dll_directory(_dir)
        os.environ["PATH"] = _dir + os.pathsep + os.environ.get("PATH", "")

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402

MODEL_SIZE = os.getenv("MODEL_SIZE", "large-v3-turbo")
DEVICE = os.getenv("DEVICE", "cuda")
COMPUTE_TYPE = os.getenv("COMPUTE_TYPE", "float16" if DEVICE == "cuda" else "int8")
API_KEY = os.getenv("API_KEY", "")

app = FastAPI(title="birlikte-stt")
# Loaded once at start-up.
model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)


@app.get("/health")
def health():
    return {"ok": True, "model": MODEL_SIZE, "device": DEVICE}


@app.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: str = Form("tr"),
    initial_prompt: str | None = Form(None),
    x_api_key: str | None = Header(None),
):
    if API_KEY and x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="invalid api key")
    suffix = os.path.splitext(file.filename or "")[1] or ".m4a"
    # Closed before decoding: Windows cannot reopen a file that is still open for writing.
    tmp = tempfile.NamedTemporaryFile(suffix=suffix, delete=False)
    try:
        tmp.write(await file.read())
        tmp.close()
        segments, info = model.transcribe(
            tmp.name, language=language, vad_filter=True, initial_prompt=initial_prompt or None
        )
        out = [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in segments]
    finally:
        tmp.close()
        os.unlink(tmp.name)
    return {"segments": out, "language": info.language, "duration": round(info.duration, 2)}
