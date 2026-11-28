# Birlikte STT servisi (faster-whisper) — opsiyonel

MVP'de çalıştırılması **zorunlu değil**; varsayılan STT OpenAI Whisper API'dir. Bu servis
kendi GPU'nda (veya Colab/Kaggle'da) Whisper çalıştırmak için hazırdır.

## API
`POST /transcribe` — multipart: `file`, `language` (varsayılan `tr`), `initial_prompt` (opsiyonel).
Header: `X-API-Key: <API_KEY>` (API_KEY ayarlıysa). Yanıt: `{segments:[{start,end,text}], language, duration}`.
`GET /health` — durum.

## Ortam değişkenleri
| Değişken | Varsayılan | Not |
|---|---|---|
| `MODEL_SIZE` | `large-v3-turbo` | CPU için `small` |
| `DEVICE` | `cuda` | `cpu` |
| `COMPUTE_TYPE` | `float16` (cuda) / `int8` (cpu) | |
| `API_KEY` | boş | Boşsa kontrol yapılmaz |

## Yerel (GPU)
```bash
cd services/stt
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
API_KEY=gizli uvicorn main:app --host 0.0.0.0 --port 8000
```
CPU'da denemek için: `DEVICE=cpu MODEL_SIZE=small uvicorn main:app --port 8000`

## Docker (GPU)
```bash
docker build -t birlikte-stt services/stt
docker run --gpus all -p 8000:8000 -e API_KEY=gizli birlikte-stt
```

## Google Colab / Kaggle (ücretsiz GPU)
1. Not defteri aç, çalışma zamanını **GPU (T4)** yap.
2. Hücreler:
   ```python
   !git clone https://github.com/<kullanici>/<repo>.git && cd <repo>/services/stt && pip install -q -r requirements.txt
   import os; os.environ["API_KEY"] = "gizli"
   !cd <repo>/services/stt && nohup uvicorn main:app --host 0.0.0.0 --port 8000 > stt.log 2>&1 &
   ```
3. Dışarı aç (biri):
   - **cloudflared:** `!wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O cf && chmod +x cf && ./cf tunnel --url http://localhost:8000`
     → çıktıdaki `https://....trycloudflare.com` adresini al.
   - **ngrok:** `pip install pyngrok`, `from pyngrok import ngrok; ngrok.set_auth_token("..."); print(ngrok.connect(8000))`
4. Uygulama env: `STT_PROVIDER=faster-whisper`, `FASTER_WHISPER_URL=<https adresi>`, `FASTER_WHISPER_API_KEY=gizli`, `MOCK_STT=false`.

Not: Colab oturumu kapanınca adres değişir; demo öncesi yeniden başlatın.
