FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    APP_ENV=production \
    APP_HOST=0.0.0.0 \
    APP_PORT=8002

WORKDIR /app

RUN pip install --no-cache-dir uv && \
    groupadd -r appuser && useradd -r -g appuser appuser

COPY pyproject.toml README.md ./
RUN uv sync --no-dev

COPY app ./app
COPY static ./static

RUN mkdir -p /app/data/outbox && chown -R appuser:appuser /app

USER appuser
EXPOSE 8002

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8002/api/health', timeout=3)" || exit 1

CMD ["uv", "run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8002"]
