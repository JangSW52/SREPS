import {Command,Reply,Side} from './types';
import {parseReply} from './schema';
export type PressureSnapshot=Partial<Record<Side,number[]>>;
const base=(process.env.EXPO_PUBLIC_API_BASE_URL||'').replace(/\/$/,'');
function check(){if(!base.startsWith('https://'))throw new Error('HTTPS 서버 주소를 .env에 설정하세요.')}
export async function ask(text:string,current_command:Command,pressure:PressureSnapshot={}):Promise<Reply>{
 check();const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),15000);
 try{
  const res=await fetch(base+'/v1/commands',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,current_command,pressure}),signal:ctrl.signal});
  if(!res.ok)throw new Error('서버 HTTP '+res.status);
  return parseReply(await res.json());
 }finally{clearTimeout(timer)}
}
export async function askVoice(uri:string,current_command:Command,pressure:PressureSnapshot={}):Promise<Reply>{
 check();
 const fd=new FormData();
 fd.append('audio',{uri,name:'command.m4a',type:'audio/mp4'} as unknown as Blob);
 fd.append('current_command',JSON.stringify(current_command));
 fd.append('pressure',JSON.stringify(pressure));
 const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),30000);
 try{
  const r=await fetch(base+'/v1/voice',{method:'POST',body:fd,signal:ctrl.signal});
  if(!r.ok)throw new Error('음성 API HTTP '+r.status);
  return parseReply(await r.json());
 }finally{clearTimeout(timer)}
}
