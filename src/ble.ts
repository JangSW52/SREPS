import {BleManager,State,Device} from 'react-native-ble-plx';
import {Platform,PermissionsAndroid} from 'react-native';
import {Buffer} from 'buffer';
import {Command,Side,positions} from './types';
import {parseCommand} from './schema';
const service=process.env.EXPO_PUBLIC_BLE_SERVICE_UUID||'', write=process.env.EXPO_PUBLIC_BLE_WRITE_UUID||'';
let manager:BleManager|undefined;const devices:Partial<Record<Side,Device>>={};
const get=()=>manager??(manager=new BleManager());
export const configured=()=>Boolean(service&&write);
export const connected=(s:Side)=>Boolean(devices[s]);
async function permissions(){
 if(Platform.OS!=='android')return;
 const sdk=Number(Platform.Version);
 const required=sdk>=31?[
 PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
 PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
 ]:[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
 const result=await PermissionsAndroid.requestMultiple(required);
 if(required.some(p=>result[p]!==PermissionsAndroid.RESULTS.GRANTED))throw Error('Bluetooth 접근 권한이 필요합니다.');
}
export async function scan(onDevice:(d:{id:string;name:string})=>void){
 if(!configured())throw new Error('펌웨어 BLE UUID를 먼저 설정하세요.');
 await permissions();
 if(await get().state()!==State.PoweredOn)throw new Error('Bluetooth가 꺼져 있거나 권한이 없습니다.');
 get().startDeviceScan(null,null,(e,d)=>{if(d)onDevice({id:d.id,name:d.name||d.localName||'Unknown BLE'})});
 return ()=>get().stopDeviceScan();
}
export async function connect(s:Side,id:string){
 await permissions();
 devices[s]=await (await get().connectToDevice(id,{timeout:10000})).discoverAllServicesAndCharacteristics();
}
export async function disconnect(s:Side){
 if(devices[s]){await get().cancelDeviceConnection(devices[s]!.id);delete devices[s]}
}
export async function send(command:Command){
 parseCommand(command);
 if(!configured())throw new Error('BLE UUID 미설정');
 if(!devices.left||!devices.right)throw new Error('양쪽 신발 연결 필요');
 for(const side of ['left','right'] as const){
  const shoe=command.shoes.find(x=>x.side===side)!;
  const payload={version:1,duration_ms:command.duration_ms,intensities:positions.map(p=>shoe.motors.find(m=>m.position===p)!.intensity)};
  const bytes=Buffer.from(JSON.stringify(payload),'utf8');
  // GATT defaults often allow only 20-byte application data. Do not guess firmware
  // framing or silently split an unacknowledged protocol.
  if(bytes.length>20)throw new Error('BLE 패킷이 기본 MTU 크기를 초과합니다. 펌웨어의 인코딩·MTU 규격이 필요합니다.');
  await devices[side]!.writeCharacteristicWithResponseForService(service,write,bytes.toString('base64'));
 }
}
export function observePressure(_side:Side,_onSample:(values:number[])=>void):never{
 // Must be implemented against verified sensor notification framing.
 throw new Error('센서 Notify 바이너리 포맷 확인 전 실측 데이터를 수신할 수 없습니다.');
}
