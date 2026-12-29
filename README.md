# SREPS · STEPS Haptic Shoe App

React Native / Expo app based on the existing [STEPS V2 Figma design](https://www.figma.com/design/P8nN0mN5XukcHZfM9ERNM9).

## Purpose
Two shoes, six perimeter pressure channels per shoe (front 1, back 1, inner side 2, outer side 2). The app provides a visual monitoring interface, independent haptic-output controls, text/voice input to an LLM gateway, structured JSON command validation and Bluetooth transport.

## Running
```bash
npm install
cp .env.example .env
npx expo run:android
```

Native BLE requires a development build; Expo Go is insufficient. For testing the example HTTP backend, run `pip install -r server/requirements.txt`, then `uvicorn server.main:app --host 0.0.0.0 --port 8000`. Set a reachable HTTPS URL in `.env`.

## Integration requirements
- The shoe firmware's BLE GATT service/characteristic UUIDs, packet framing and sensor notification format are not yet known. **Do not assume an actual shoe will accept the reference JSON packets.**
- The FastAPI demo endpoint returns a deterministic pattern, **not a real LLM response**; supply the actual LLM adapter and configure STT for voice.
- App shows no fabricated sensor readings or battery values. Motor setpoints are not pressure measurements.
- User audio may contain sensitive information: obtain consent and secure backend processing before production use.
- No LLM secret keys are embedded in the mobile app.

## Architecture
Voice/text -> React Native -> HTTPS gateway -> [LLM/STT adapter pending] -> validated JSON -> user preview -> BLE haptics
Pressure sensors -> BLE notifications -> app monitor -> optional telemetry gateway

All intensities are normalized 0–100. Implement device-specific intensity limits, duration caps, emergency stop and hardware ACK based on firmware requirements before wearable testing.
