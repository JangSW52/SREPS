import {BleManager,State,Device} from 'react-native-ble-plx';import {Buffer} from 'buffer';
import {Command,Side,positions} from './types';import {parseCommand} from './schema';
const service=process.env.EXPO_PUBLIC_BLE_SERVICE_UUID||'', write=process.env.EXPO_PUBLIC_BLE_WRITE_UUID||'', notify=process.env.EXPO_PUBLIC_BLE_NOTIFY_UUID||'';
let manager:BleManager|undefined;const devices:Partial<Record<Side,Device>>={};
const get=()=>manager??(manager=new BleManager());
export const configured=()=>Boolean(service&&write);
export const connected=(s:Side)=>Boolean(devices[s]);
export async function scan(onDevice:(d:{id:string;name:string})=>void){if(!configured())throw new Error('펌웨어 BLE UUID를 먼저 설정하세요.');
if(await get().state()!==State.PoweredOn)throw new Error('Bluetooth가 꺼져 있거나 권한이 없습니다.');
get().startDeviceScan(null,null,(e,d)=>{if(d)onDevice({id:d.id,name:d.name||d.localName||'Unknown BLE'})});return ()=>get().stopDeviceScan();}
export async function connect(s:Side,id:string){devices[s]=await (await get().connectToDevice(id,{timeout:10000})).discoverAllServicesAndCharacteristics();}
export async function disconnect(s:Side){if(devices[s]){await get().cancelDeviceConnection(devices[s]!.id);delete devices[s]}}
export async function send(command:Command){parseCommand(command);if(!configured())throw new Error('BLE UUID 미설정');if(!devices.left||!devices.right)throw new Error('양쪽 신발 연결 필요');
for(const side of ['left','right'] as const){const shoe=command.shoes.find(x=>x.side===side)!;
const payload={version:1,duration_ms:command.duration_ms,intensities:positions.map(p=>shoe.motors.find(m=>m.position===p)!.intensity)};
const bytes=Buffer.from(JSON.stringify(payload),'utf8').toString('base64');
await devices[side]!.writeCharacteristicWithResponseForService(service,write,bytes)}
}
export function observePressure(side:Side,onSample:(values:number[])=>void){
// Firmware notification layout is unknown; deliberately fail instead of inventing sensor decoding.
throw new Error('센서 BLE Notify 특성의 바이너리 포맷이 필요합니다. 현재는 실측값을 표시하지 않습니다.');
}
