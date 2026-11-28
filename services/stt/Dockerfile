# GPU image: docker build -t birlikte-stt . && docker run --gpus all -p 8000:8000 -e API_KEY=... birlikte-stt
FROM nvidia/cuda:12.3.2-cudnn9-runtime-ubuntu22.04
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt
COPY main.py .
ENV MODEL_SIZE=large-v3-turbo DEVICE=cuda COMPUTE_TYPE=float16
EXPOSE 8000
CMD ["python3", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
