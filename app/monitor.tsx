import React,{useEffect,useState} from 'react';
import {Text,View} from 'react-native';
import {router} from 'expo-router';
import {Frame,Card,Button,Row,palette} from '../components/UI';
import Heatmap from '../components/Heatmap';
import {useStore} from '../src/state';
import {observePressure,connected} from '../src/ble';
export default function Monitor(){
 const {pressure,setPressure}=useStore();
 const [error,setError]=useState('');
 useEffect(()=>{
  const cleanup:(()=>void)[]=[];
  for(const side of ['left','right'] as const){
   if(!connected(side))continue;
   try{
    cleanup.push(observePressure(side,values=>setPressure(side,values),message=>setError(message)));
   }catch(e){setError((e as Error).message)}
  }
  return ()=>cleanup.forEach(fn=>fn());
 },[]);
 return <Frame title="모니터">
  <Card title="압력 히트맵">
   <Row label="센서 상태" value={pressure.left&&pressure.right?'양발 데이터 수신':'미수신 / 일부 수신'}/>
   <View style={{flexDirection:'row'}}>
    {(['left','right'] as const).map(side=>pressure[side]
     ?<Heatmap key={side} side={side} values={pressure[side]!} kind="pressure"/>
     :<View key={side} style={{flex:1,padding:15,alignItems:'center',justifyContent:'center'}}>
       <Text style={{color:palette.muted,fontSize:12}}>{side==='left'?'왼발':'오른발'} 센서 미수신</Text>
      </View>)}
   </View>
   <Row label="강도 범위" value="0–100% 정규화"/>
   {error?<Text style={{color:'#B75353',fontSize:12,marginTop:10}}>{error}</Text>:null}
   <Text style={{color:palette.muted,fontSize:11,marginTop:12}}>
    센서 데이터는 실제 BLE Notify 패킷이 검증에 성공했을 때만 표시합니다.
   </Text>
  </Card>
  <Card title="센서 활동">
   <Text style={{color:palette.muted}}>실시간 압력 시계열과 세션 저장은 후속 구현 항목입니다.</Text>
  </Card>
  <Button title="기기 연결" onPress={()=>router.push('/devices')}/>
 </Frame>
}
