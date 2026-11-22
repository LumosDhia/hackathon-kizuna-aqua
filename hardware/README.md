# Aqua hardware

The farm board: an ESP32 that reads the soil, the tank, the rain and the air, and runs a water pump. It can water by itself, or take orders from a phone or from the Aqua website.

![The Aqua board on the test plant: breadboard with the ESP32, sensors and the round screen, the pump tube going into the yellow water tank](aqua-board.jpg)

*The test build: the soil probe sits in the pot, the pump draws from the yellow tank, and the round screen shows the mode (AUTO), tank 100%, soil 86%, 24 °C, 54% air humidity, no rain (DRY) and the pump (OFF).*

## Architecture

```mermaid
flowchart LR
    subgraph Sensors
        S[Soil probe]
        T[Tank level<br/>HC-SR04]
        R[Rain sensor]
        D[Air temperature<br/>and humidity, DHT11]
    end

    subgraph Board[ESP32]
        L[Read sensors<br/>every 3 s]
        A[Watering rules<br/>once a minute]
        W[Web page and API]
    end

    subgraph Outputs
        P[Relay and pump<br/>own power supply]
        F[Status LEDs<br/>and buzzer]
        G[Round screen]
    end

    subgraph Remote[Who can control it]
        Phone[Phone<br/>on the board's own Wi-Fi]
        Server[Aqua website<br/>over the farm Wi-Fi]
    end

    S --> L
    T --> L
    R --> L
    D --> L
    L --> A
    A --> P
    A --> F
    L --> G
    W --> P
    Phone <--> W
    Server <--> W
```

## Parts and wiring

| Part | Job | ESP32 pin |
|---|---|---|
| Capacitive soil probe | Soil moisture | GPIO 34 |
| Water sensor module | Rain | GPIO 35 |
| HC-SR04 ultrasonic sensor | Water level in the tank | Trigger GPIO 27, echo GPIO 18 through two 1 kΩ resistors (5 V to 3.3 V) |
| DHT11 | Air temperature and humidity | GPIO 4 |
| 5 V relay | Switches the pump | GPIO 26 |
| Mini DC pump | Waters the plant | Relay contacts, on its **own** power supply |
| Green, blue, red LEDs | Status | GPIO 25, 33, 32 |
| Buzzer | Alarm when the tank is empty | GPIO 23 |
| Round GC9A01 screen | Shows the readings on the board | Its sketch is not in this repository yet |

## How the board decides (Auto mode)

Every minute, the first rule that matches wins:

1. **Tank below 15%:** the pump is blocked, the red LED and the buzzer warn.
2. **Soil at 35% or more:** nothing to do.
3. **Watered less than 10 minutes ago:** wait, so the water can soak in before measuring again.
4. **Raining:** no watering, the water is saved.
5. **Air humidity 90% or more:** no watering, unless the soil is below 15%. Then a tiny 2-second emergency dose.
6. **Otherwise:** a normal 5-second dose, 50% longer when it is 35 °C or hotter.

If the soil probe gives impossible values, automatic watering stops until it is fixed.

In **Manual** mode nothing happens by itself: the pump runs only when someone presses **Water now**, for up to 30 s, or **Until Stop**, which stops by itself after 2 minutes.

The board works in two ways:

| Mode | How it connects | Sketch |
|---|---|---|
| **Standalone** | The board makes its own Wi-Fi network, `AquaFarm`. A phone joins it and opens the dashboard at `192.168.4.1`. No internet or router needed. | `firmware/aquafarm_standalone/` |
| **Connected** | The board joins the farm Wi-Fi, sends readings to the Aqua website and runs the pump when the website asks. | `firmware/aqua_device/` |
