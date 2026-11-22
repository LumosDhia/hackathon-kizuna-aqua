# Built from the repository root (see docker-compose.yml): it needs backend/, web/ and site/.

# 1. the web app
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2. the API, which also serves the web app at / and the home page at /welcome/
FROM python:3.13-slim
WORKDIR /srv
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app app
COPY --from=web /web/dist /srv/web
COPY site /srv/site
ENV WEB_DIR=/srv/web \
    SITE_DIR=/srv/site \
    PRIVATE_DIR=/data/private \
    UPLOADS_DIR=/data/uploads
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
