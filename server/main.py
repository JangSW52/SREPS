"""SREPS gateway. Runs in deterministic demo mode unless LLM is configured.
Never put LLM/STT keys in EXPO_PUBLIC_ variables or the mobile app.
"""
import json
import os
from typing import Literal, Optional
from uuid import uuid4

import httpx
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pydantic import BaseModel, Field, model_validator

POSITIONS = ('front', 'outer_front', 'outer_back', 'back', 'inner_back', 'inner_front')

class Motor(BaseModel):
    position: Literal['front','outer_front','outer_back','back','inner_back','inner_front']
    intensity: int = Field(ge=0, le=100)

class Shoe(BaseModel):
    side: Literal['left','right']
    motors: list[Motor] = Field(min_length=6, max_length=6)

    @model_validator(mode='after')
    def valid(self):
        if {m.position for m in self.motors} != set(POSITIONS):
            raise ValueError('All six unique motor positions required')
        return self

class Command(BaseModel):
    duration_ms: int = Field(ge=50, le=10000)
    shoes: list[Shoe] = Field(min_length=2, max_length=2)

    @model_validator(mode='after')
    def valid(self):
        if {s.side for s in self.shoes} != {'left','right'}:
            raise ValueError('Exactly one left and one right shoe required')
        return self

class Request(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    current_command: Command
    pressure: dict[Literal['left','right'], list[float]] = Field(default_factory=dict)

    @model_validator(mode='after')
    def valid_pressure(self):
        for readings in self.pressure.values():
            if len(readings) != 6 or any(not (0 <= value <= 100) for value in readings):
                raise ValueError('Pressure must contain six normalized values per shoe')
        return self

class Reply(BaseModel):
    request_id: str
    explanation: str
    command: Command

class Telemetry(BaseModel):
    side: Literal['left', 'right']
    motors: list[Motor] = Field(min_length=6, max_length=6)
    timestamp: str

    @model_validator(mode='after')
    def valid(self):
        if {m.position for m in self.motors} != set(POSITIONS):
            raise ValueError('Expected six unique positions')
        return self

app = FastAPI(title='SREPS', version='0.1.0')

@app.get('/health')
def health():
    return {'status': 'ok', 'mode': 'llm' if os.getenv('SREPS_LLM_URL') else 'demo'}

def demo_command(text: str) -> Command:
    side = 'right' if '오른' in text or 'right' in text.lower() else 'left'
    position = 'front' if '앞' in text else 'back' if '뒤' in text else 'outer_front'
    return Command(duration_ms=600, shoes=[
        Shoe(side=s, motors=[
            Motor(position=p, intensity=60 if s==side and p==position else 0)
            for p in POSITIONS
        ]) for s in ('left','right')
    ])

SYSTEM = """You convert Korean or English natural-language requests into safe haptic shoe motor
setpoints. Return ONLY a JSON object with EXACT keys explanation and command.
command has duration_ms integer [50,10000], shoes array of one left and one right.
Every shoe has side and motors array with EXACTLY six unique objects containing
position and intensity integer [0,100]. Positions in this order:
front,outer_front,outer_back,back,inner_back,inner_front.
No extra keys. Never assume observed pressure is identical to haptic intensity.
If uncertain choose zero intensity and explain the uncertainty."""

async def generate(req: Request) -> Reply:
    url = os.getenv('SREPS_LLM_URL')
    if not url:
        return Reply(request_id=str(uuid4()), explanation='데모 패턴입니다. 실제 LLM 응답이 아닙니다.',
                     command=demo_command(req.text))
    if not url.startswith('https://'):
        raise HTTPException(status_code=503, detail='LLM URL must be HTTPS')
    model = os.getenv('SREPS_LLM_MODEL', 'haptic-model')
    body = {
        'model': model,
        'messages': [
            {'role':'system','content':SYSTEM},
            {'role':'user','content':json.dumps({
                'text':req.text, 'current_command':req.current_command.model_dump(), 'pressure':req.pressure
            }, ensure_ascii=False)}
        ],
        'temperature':0,
        'response_format':{'type':'json_object'}
    }
    headers = {'Content-Type':'application/json'}
    if os.getenv('SREPS_LLM_API_KEY'):
        headers['Authorization'] = 'Bearer ' + os.environ['SREPS_LLM_API_KEY']
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.post(url, headers=headers, json=body)
            response.raise_for_status()
            result = response.json()
        content = result['choices'][0]['message']['content']
        value = json.loads(content) if isinstance(content, str) else content
        command = Command.model_validate(value['command'])
        return Reply(request_id=str(uuid4()), explanation=str(value['explanation']), command=command)
    except (httpx.HTTPError, KeyError, ValueError, TypeError) as exc:
        # Do not expose upstream error bodies or secrets to a mobile client.
        raise HTTPException(status_code=502, detail='LLM response invalid or upstream unavailable') from exc

@app.post('/v1/commands', response_model=Reply)
async def commands(req: Request):
    return await generate(req)

@app.post('/v1/voice', response_model=Reply)
async def voice(audio: UploadFile=File(...), current_command: str=Form(...), pressure: str=Form('{}')):
    """An OpenAI-style STT multipart endpoint is optional; output then uses the same LLM contract."""
    url = os.getenv('SREPS_STT_URL')
    if not url:
        raise HTTPException(status_code=501, detail='STT endpoint not configured')
    if not url.startswith('https://'):
        raise HTTPException(status_code=503, detail='STT URL must be HTTPS')
    try:
        current = Command.model_validate_json(current_command)
        snapshot = json.loads(pressure)
        validated = Request(text='voice', current_command=current, pressure=snapshot)
    except ValueError:
        raise HTTPException(status_code=422, detail='Invalid current command')
    data = await audio.read(5_000_001)
    if len(data) > 5_000_000:
        raise HTTPException(status_code=413, detail='Audio exceeds 5 MB')
    headers = {}
    if os.getenv('SREPS_STT_API_KEY'):
        headers['Authorization'] = 'Bearer ' + os.environ['SREPS_STT_API_KEY']
    try:
        async with httpx.AsyncClient(timeout=40) as client:
            r = await client.post(url, headers=headers,
                data={'model':os.getenv('SREPS_STT_MODEL','whisper-1')},
                files={'file':(audio.filename or 'audio.m4a',data,audio.content_type or 'audio/mp4')})
            r.raise_for_status()
            text = str(r.json()['text'])
        return await generate(Request(text=text,current_command=current,pressure=validated.pressure))
    except (httpx.HTTPError, KeyError, ValueError, TypeError) as exc:
        raise HTTPException(status_code=502, detail='STT unavailable or invalid transcript') from exc

@app.post('/v1/telemetry')
def telemetry(event: Telemetry):
    # Validates input but does NOT store or claim to stream actual BLE values.
    return {'ok':True, 'received':len(event.motors)}
