# Aqua

A water assistant for small farms. Kizuna Hackathon 2026.

Soil, tank and rain sensors on an ESP32, a FastAPI backend that decides when to water, and a React app for the farm.

## Run

```bash
cp .env.example .env
docker compose up -d
cd web && npm install && npm run dev
```
