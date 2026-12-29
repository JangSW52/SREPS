"""SREPS HTTP gateway skeleton. Demo JSON only; no connected LLM or STT."""
import os
from uuid import uuid4
from typing import Literal
from fastapi import FastAPI,UploadFile,File,Form,HTTPException
from pydantic import BaseModel,Field,model_validator
POSITIONS=['front','outer_front','outer_back','back','inner_back','inner_front']
class Motor(BaseModel):
 position:Literal['front','outer_front','outer_back','back','inner_back','inner_front']
 intensity:int=Field(ge=0,le=100)
class Shoe(BaseModel):
 side:Literal['left','right']
 motors:list[Motor]=Field(min_length=6,max_length=6)
 @model_validator(mode='after')
 def valid(self):
  if {m.position for m in self.motors}!=set(POSITIONS):raise ValueError('All unique positions required')
  return self
class Command(BaseModel):
 duration_ms:int=Field(ge=50,le=10000)
 shoes:list[Shoe]=Field(min_length=2,max_length=2)
 @model_validator(mode='after')
 def valid(self):
  if {s.side for s in self.shoes}!={'left','right'}:raise ValueError('Both shoes required')
  return self
class Request(BaseModel):
 text:str=Field(min_length=1,max_length=2000)
 current_command:Command
class Reply(BaseModel):
 request_id:str
 explanation:str
 command:Command
app=FastAPI(title='SREPS')
@app.get('/health')
def health():return {'status':'ok','mode':'demo'}
@app.post('/v1/commands',response_model=Reply)
def command(req:Request):
 if os.getenv('SREPS_MODE','demo')!='demo':raise HTTPException(status_code=501,detail='LLM adapter not configured')
 side='right' if '오른' in req.text or 'right' in req.text.lower() else 'left'
 pos='front' if '앞' in req.text else 'back' if '뒤' in req.text else 'outer_front'
 return Reply(request_id=str(uuid4()),explanation='데모 패턴입니다. LLM을 호출하지 않았습니다.',command=Command(duration_ms=600,shoes=[Shoe(side=s,motors=[Motor(position=p,intensity=60 if s==side and p==pos else 0) for p in POSITIONS]) for s in ('left','right')]))
@app.post('/v1/voice',response_model=Reply)
async def voice(audio:UploadFile=File(...),current_command:str=Form(...)):
 raise HTTPException(status_code=501,detail='Voice STT/LLM adapter not configured')
@app.post('/v1/telemetry')
def telemetry(payload:dict):return {'ok':True}
