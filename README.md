# SREPS · STEPS Smart Haptic Shoes

React Native (Expo SDK 54) prototype based on the [existing STEPS V2 Figma UI](https://www.figma.com/design/P8nN0mN5XukcHZfM9ERNM9). The original Figma includes many stages; this initial implementation covers the core home, monitor, natural-language/voice input, rules, settings, BLE pairing, and manual output editor screens. **It is not yet a full implementation of all 43 Figma flows.**

## System design: input → LLM → output

```text
Physical shoe (each side: 6 perimeter pressure sensors)
   └─ BLE GATT Notify → validate [0..100] normalized pressure arrays
       └─ React Native monitoring UI / latest pressure snapshot
User text or microphone recording
   └─ React Native app → HTTPS FastAPI gateway
       ├─ /v1/commands: text + current_command + pressure snapshot
       └─ /v1/voice: audio + current_command + pressure snapshot
           └─ Optional STT (OpenAI-compatible transcription endpoint)
               └─ Optional LLM (OpenAI-compatible chat/completions)
                   └─ Pydantic server validation
                       └─ validated command JSON
                           └─ Zod mobile validation → preview/edit/apply
                               └─ BLE GATT write → 6 haptic outputs per shoe
```

**Input and output are not the same thing:** pressure sensor readings are input; haptic vibration strengths are output. The visualizations show each shoe's six perimeter positions (front, back, inner side ×2, outer side ×2). Missing pressure readings show *not received* rather than made-up values.

## Implemented

- Korean UI with the core STEPS Figma navigation: **홈, 모니터, 학습, 규칙, 설정**
- Manual per-motor vibration strength setting (0–100%), both shoes
- BLE scanning, Android permission request, connect/disconnect, notification subscription and payload validator for a **reference** JSON pressure format
- Text command and microphone-recorded audio upload over HTTPS
- FastAPI gateway: optional STT and LLM proxy with JSON-output contract; deterministic demo response when LLM URL is absent
- Server-side Pydantic + mobile Zod command validation, UI preview, application to editor, temporary rule save
- No API keys in the mobile source code

## Known dependencies / not yet working

1. **Actual shoe firmware protocol required:** GATT service, write and notify UUIDs; pressure data encoding; haptic command encoding, packet framing, MTU and ACK/retry. The reference JSON pressure protocol is documented in `src/ble.ts`. For safety, output currently **rejects** long JSON packets instead of silently transmitting a possibly invalid command.
2. **LLM server information required:** `SREPS_LLM_URL`, model and optional API key. Without these, server returns deterministic demo patterns clearly marked as demo.
3. **Voice requires STT configuration:** `SREPS_STT_URL`, model and optional API key. Without STT configuration, voice endpoint returns HTTP 501.
4. Rules are **session-only**: persistence, user-programmable detection conditions, waveform/sequence scheduling, live detection, full demonstration-learning workflow, sensor calibration, hardware safety/stop mechanisms, background session history and all 43 design states require additional work.
5. App was committed to GitHub but was **not built or tested on an Android/iOS device** in this session. Do not use as a safety-critical wearable controller.

## Getting started on Windows (Android)

```bat
git clone https://github.com/JangSW52/SREPS.git
cd SREPS
npm install
copy .env.example .env
```

Edit `.env`, then build a native client after setting up Android SDK/Android Studio:

```bash
npx expo run:android
```

BLE native modules cannot run in Expo Go. For iOS builds use macOS and Xcode (or a configured EAS workflow).

Start the example API on a PC or server:

```bash
python -m pip install -r server/requirements.txt
python -m uvicorn server.main:app --host 0.0.0.0 --port 8000
```

Set `EXPO_PUBLIC_API_BASE_URL` in the mobile `.env` to an **HTTPS** domain that the phone can reach. Host the FastAPI service behind a secure HTTPS reverse proxy. **The HTTP gateway has no app authentication/rate limiting yet: do not expose it publicly with paid model keys until those are added.**

Set the following **only on the backend process environment** (not in the mobile `.env` deployed to users):

```text
SREPS_LLM_URL=https://your-llm-host.example/v1/chat/completions
SREPS_LLM_MODEL=your-model
SREPS_LLM_API_KEY=your-server-side-secret

SREPS_STT_URL=https://your-stt-host.example/v1/audio/transcriptions
SREPS_STT_MODEL=whisper-1
SREPS_STT_API_KEY=your-server-side-secret
```

LLM endpoint must support an OpenAI-compatible `chat/completions` body and `response_format: {"type":"json_object"}`. STT must support an OpenAI-compatible multipart transcription request. The gateway does not implement custom model providers.

## JSON contracts

**Request:** `POST /v1/commands`

```json
{
  "text": "왼발 앞쪽을 60%로 진동해 줘",
  "current_command": {
    "duration_ms": 500,
    "shoes": [
      {"side": "left", "motors": [{"position":"front","intensity":0},{"position":"outer_front","intensity":0},{"position":"outer_back","intensity":0},{"position":"back","intensity":0},{"position":"inner_back","intensity":0},{"position":"inner_front","intensity":0}]},
      {"side": "right", "motors": [{"position":"front","intensity":0},{"position":"outer_front","intensity":0},{"position":"outer_back","intensity":0},{"position":"back","intensity":0},{"position":"inner_back","intensity":0},{"position":"inner_front","intensity":0}]}
    ]
  },
  "pressure": {"left": [10, 15, 25, 30, 20, 12], "right": [12, 20, 23, 15, 11, 9]}
}
```

**LLM response payload:** `/v1/commands` and `/v1/voice` return the same validated structure:

```json
{
  "request_id": "generated-uuid",
  "explanation": "왼발 앞쪽에 진동을 적용합니다.",
  "command": {
    "duration_ms": 600,
    "shoes": [
      {"side":"left","motors":[{"position":"front","intensity":60},{"position":"outer_front","intensity":0},{"position":"outer_back","intensity":0},{"position":"back","intensity":0},{"position":"inner_back","intensity":0},{"position":"inner_front","intensity":0}]},
      {"side":"right","motors":[{"position":"front","intensity":0},{"position":"outer_front","intensity":0},{"position":"outer_back","intensity":0},{"position":"back","intensity":0},{"position":"inner_back","intensity":0},{"position":"inner_front","intensity":0}]}
    ]
  }
}
```

The server enforces two shoe objects, one per side, six **distinct** positions per shoe, output strength 0–100%, and duration 50–10,000 ms. Invalid LLM output is rejected. Pressure snapshots are optional and, when present, must contain six normalized values per supplied shoe. The BLE reference sensor notification is UTF-8 JSON `{"version":1,"pressure":[10,15,25,30,20,12]}`. **Do not assume the real firmware implements this format.**

For `/v1/voice`, send `multipart/form-data` containing `audio`, `current_command` (serialized JSON) and `pressure` (serialized JSON). It transcribes audio with configured STT and forwards text plus sensor snapshot to the LLM.

## Relevant code

- `app/`: Expo Router screens
- `components/Heatmap.tsx`: six-channel circular visualization on each shoe
- `src/ble.ts`: BLE device connection, incoming pressure notifications and outgoing vibration command
- `src/api.ts`: text / audio request transport to the backend
- `src/schema.ts`: strict output JSON validation
- `src/state.tsx`: client-side command/pressure/rules state
- `server/main.py`: FastAPI request validation, OpenAI-compatible STT and LLM adapters

## Safety

Test with firmware simulators and a bench setup before wearing the shoes. Set calibrated maximum output and duration limits; implement a physical stop, ACK, power/disconnect fail-safe, and sequence scheduling in firmware. For real deployments, add HTTPS, user authorization, input rate limits and data retention/consent policies. Never treat model-generated JSON as a safe final device command without hardware-layer constraints.
