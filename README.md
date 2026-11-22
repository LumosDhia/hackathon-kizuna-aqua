<div align="center">

<img src="web/public/favicon.svg" width="72" alt="Aqua logo">

# Aqua

**Every drop, in its place.**

A water assistant for small farms, wherever water is precious.

![Tests](https://img.shields.io/badge/tests-59%20passing-2ea44f)
![License](https://img.shields.io/badge/license-MIT-blue)
![Kizuna Hackathon 2026](https://img.shields.io/badge/Kizuna%20Hackathon-2026-c8102e)

</div>

## 💧 What is Aqua

Small farms often water by habit: too much on a rainy week, too little when the tank runs low. Aqua watches the soil, the tank and the rain, waters only when it should, and explains every decision. Around that, it keeps the farm map, the team and the neighbours in one app.

## ✨ Features

- 🌱 Soil, tank and rain sensors on an ESP32 board
- 💧 Smart watering that waits for the rain and protects the tank
- 🗺️ A farm map drawn from the farm's own data
- 🤖 An AI advisor that asks before it changes anything
- 🤝 Team, messages, water sharing and jobs with the neighbours
- 🌍 English, العربية and 日本語

## 🛠️ Tech

<p align="center">
<img src="https://skillicons.dev/icons?i=react,ts,vite,tailwind,python,fastapi,postgres,docker,arduino&theme=light" alt="React, TypeScript, Vite, Tailwind, Python, FastAPI, PostgreSQL, Docker, Arduino">
&nbsp;
<img src="https://cdn.simpleicons.org/espressif/E7352C" height="48" alt="ESP32" title="ESP32">
&nbsp;
<img src="https://cdn.simpleicons.org/leaflet/199900" height="48" alt="Leaflet" title="Leaflet">
&nbsp;
<img src="https://cdn.simpleicons.org/anthropic/191919" height="48" alt="Claude" title="Claude">
</p>

React and TypeScript for the app, FastAPI and PostgreSQL behind it, Claude for the advisor, and an ESP32 programmed with Arduino on the farm. Everything runs with Docker.

## 🎬 The ad

A 30 second film that shows the idea at a glance: the farm map, the sensors and the pump, the AI advisor, and the water market between neighbours.

https://github.com/user-attachments/assets/988fc8fd-7516-47db-8dd7-a0ce520a4358

## 📑 Presentation

The pitch deck from Kizuna Hackathon 2026. It walks through the problem, the four watering rules, how the parts fit together, the farm map, the advisor, water planning, the community and the real board.

<img src="docs/presentation/slides/slide-01.jpg" alt="AquaQissma presentation, slide 1" width="100%">

<details>
<summary><b>▶ Browse all 15 slides</b></summary>
<br>

<img src="docs/presentation/slides/slide-02.jpg" alt="Slide 2" width="100%">

<img src="docs/presentation/slides/slide-03.jpg" alt="Slide 3" width="100%">

<img src="docs/presentation/slides/slide-04.jpg" alt="Slide 4" width="100%">

<img src="docs/presentation/slides/slide-05.jpg" alt="Slide 5" width="100%">

<img src="docs/presentation/slides/slide-06.jpg" alt="Slide 6" width="100%">

<img src="docs/presentation/slides/slide-07.jpg" alt="Slide 7" width="100%">

<img src="docs/presentation/slides/slide-08.jpg" alt="Slide 8" width="100%">

<img src="docs/presentation/slides/slide-09.jpg" alt="Slide 9" width="100%">

<img src="docs/presentation/slides/slide-10.jpg" alt="Slide 10" width="100%">

<img src="docs/presentation/slides/slide-11.jpg" alt="Slide 11" width="100%">

<img src="docs/presentation/slides/slide-12.jpg" alt="Slide 12" width="100%">

<img src="docs/presentation/slides/slide-13.jpg" alt="Slide 13" width="100%">

<img src="docs/presentation/slides/slide-14.jpg" alt="Slide 14" width="100%">

<img src="docs/presentation/slides/slide-15.jpg" alt="Slide 15" width="100%">

</details>

Open "Browse all 15 slides" to go through it right here, or open it as a [PDF](docs/presentation/AquaQissma.pdf) or a [web page](docs/presentation/index.html).

## 🧭 App tour

A walk through the running app, screen by screen, in under two minutes:

1. **The farm:** the map drawn from the farm's own data, then its plants and animals.
2. **Water:** every source with its level, then what the plots need this week.
3. **Weather:** water now, water a little, or wait for the rain.
4. **The board:** a simulation of the controller's real rules: soil OK, watering, soaking, rain saves water, an empty tank blocks the pump.
5. **The advisor:** ask in plain words, and it prepares changes that wait for your approval.
6. **The community:** workers, messages, the water market and jobs.

https://github.com/user-attachments/assets/d82ea5c1-6e13-4ea3-99ba-c7ea99aa92a6

## 🔌 The board in action

The real board, filmed on a test plant. An ESP32 reads the soil, the tank, the rain and the air, and drives a small pump. Here it is run from a phone connected to the board's own Wi-Fi: live readings on screen, and the pump switched on and off by hand.

https://github.com/user-attachments/assets/3afa25f9-9e37-4c77-a3c4-d1d579e99736

More on the wiring in [`hardware`](hardware).

## 🏗️ Architecture

```mermaid
flowchart LR
    B["ESP32 board<br/>soil, tank, rain, air, pump"] -- "readings every minute" --> API
    API -- "pump orders" --> B
    W["Weather forecast"] --> API
    API["FastAPI backend<br/>decision engine"] <--> DB[("PostgreSQL")]
    API <--> AI["Claude<br/>advisor"]
    APP["React web app<br/>EN, AR, JA"] <--> API
```

The board sends its readings to the API. For each plot, the decision engine compares the soil moisture with the crop's target and checks the forecast, then answers **irrigate**, **light**, **wait** or **skip**, with the reason and the litres saved. If the board loses the server, it switches the pump off by itself. The standalone version runs its own watering rules with no internet at all.

### Keeping the AI safe

- The advisor never changes the farm by itself. It prepares **cards** (add a plot, start the pump, send a task), and each one runs only after the farmer approves it, through the same permission checks as a normal click.
- Text written by other users (the market, profiles, CVs) is wrapped as untrusted data, so it cannot give the model orders.
- The shared server key has a daily limit per user. Visitors can add their own key.
- A pump order from the AI is capped at 30 seconds.

## 🚀 Run it

You need Docker, and Node.js 20+ for the web app.

```bash
cp .env.example .env        # set the passwords and secrets
docker compose up -d        # PostgreSQL + the API on http://localhost:8000

cd web
npm install
npm run dev                 # the app on http://localhost:5173
```

Create an account in the app, then a farm. The AI features need a Claude API key, in `.env` or in the app's settings. No board? Run `firmware/simulated_device.py` to send fake readings.

## 🧪 Tests

59 tests cover the API, farm roles and permissions, the farm drawing reader, response speed and the AI safety rails. They run on a throwaway SQLite database.

```bash
pip install -r backend/requirements.txt pytest
pytest tests
```

## 📁 Project

| Folder | What is inside |
|---|---|
| [`hardware`](hardware) | The farm board and its wiring |
| [`firmware`](firmware) | ESP32 sketches and a simulated board |
| [`backend`](backend) | FastAPI server, watering rules, AI advisor |
| [`web`](web) | The farm app |
| [`site`](site) | The landing page |

## 👥 Team

Built in 2 days at Kizuna Hackathon 2026 (Tunisia × Japan), 21 and 22 November 2026.

| Member | Role |
|---|---|
| **Mohamed Dhia Aouina** ([@LumosDhia](https://github.com/LumosDhia)) | Lead developer: backend, decision engine, web app, farm map, deployment and tests |
| **Ahmed Amine Bousetta** ([@AAB6s](https://github.com/AAB6s)) | AI: the Claude advisor, worker assistant, CV and farm drawing reading, AI safety |
| **Mohamed Hedi Kaouech** ([@mohamed-hedi-kaouech](https://github.com/mohamed-hedi-kaouech)) | Hardware and firmware: the ESP32 board, its sketches, the simulated board and the device API |
| **Ilyess Dridi** ([@ilyessdridi](https://github.com/ilyessdridi)) | Icons, example settings, photo credits, translation and style fixes |

## 🎖️ Certificates of participation

Thank you to the Kizuna Hackathon 2026 organisers. Each of us received a certificate for taking part.

<table>
  <tr>
    <td width="50%"><img src="docs/media/certificates/mohamed-dhia-aouina.jpg" alt="Certificate: Mohamed Dhia Aouina" width="100%"></td>
    <td width="50%"><img src="docs/media/certificates/ahmed-amine-bousetta.jpg" alt="Certificate: Ahmed Amine Bousetta" width="100%"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/media/certificates/mohamed-hedi-kaouech.jpg" alt="Certificate: Mohamed Hedi Kaouech" width="100%"></td>
    <td width="50%"><img src="docs/media/certificates/ilyess-dridi.jpg" alt="Certificate: Ilyess Dridi" width="100%"></td>
  </tr>
</table>

## 📸 At the hackathon

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/media/team-kizuna-2026.jpg" alt="The Aqua team at work during Kizuna Hackathon 2026" width="100%"></td>
    <td width="50%" align="center"><img src="docs/media/team-breakfast-2026.jpg" alt="The Aqua team at breakfast during Kizuna Hackathon 2026" width="100%"></td>
  </tr>
</table>
