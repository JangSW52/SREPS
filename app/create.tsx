import React,{useState} from 'react';
import {Text,TextInput,View,Alert,ActivityIndicator} from 'react-native';
import {router} from 'expo-router';
import {AudioModule,RecordingPresets,useAudioRecorder} from 'expo-audio';
import {Frame,Card,Button,palette} from '../components/UI';
import Heatmap from '../components/Heatmap';
import {useStore} from '../src/state';
import {ask,askVoice} from '../src/api';
import {Reply} from '../src/types';
import {send} from '../src/ble';
export default function Create(){
 const {command,setCommand,pressure,saveRule}=useStore();
 const [prompt,setPrompt]=useState('왼발 앞쪽을 60%로 0.6초 진동시켜 줘.');
 const [result,setResult]=useState<Reply|null>(null),[busy,setBusy]=useState(false),[recording,setRecording]=useState(false);
 const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY);
 const textRequest=async()=>{
  if(!prompt.trim())return;
  setBusy(true);
  try{setResult(await ask(prompt,command,pressure))}
  catch(e){Alert.alert('요청 실패',(e as Error).message)}
  finally{setBusy(false)}
 };
 const voiceRequest=async()=>{
  if(busy)return;
  try{
   if(!recording){
    const p=await AudioModule.requestRecordingPermissionsAsync();
    if(!p.granted)throw Error('마이크 권한이 필요합니다.');
    await recorder.prepareToRecordAsync();recorder.record();setRecording(true);
   } else {
    await recorder.stop();setRecording(false);
    if(!recorder.uri)throw Error('녹음 실패');
    setBusy(true);
    try{setResult(await askVoice(recorder.uri,command,pressure))}
    finally{setBusy(false)}
   }
  }catch(e){setRecording(false);setBusy(false);Alert.alert('음성 오류',(e as Error).message)}
 };
 return <Frame title="AI 햅틱 학습">
  <Card title="자연어로 진동 만들기">
   <TextInput multiline value={prompt} onChangeText={setPrompt}
    placeholder="원하는 진동을 설명하세요" style={{minHeight:120,textAlignVertical:'top',backgroundColor:palette.bg,borderRadius:12,padding:15,color:palette.ink}}/>
   <Button title="텍스트 명령 전송" disabled={busy} onPress={textRequest}/>
   <Button title={recording?'녹음 종료 및 서버 전송':'마이크로 말하기'} secondary disabled={busy} onPress={voiceRequest}/>
   {busy&&<ActivityIndicator color={palette.blue}/>}
   <Text style={{fontSize:11,color:palette.muted,marginTop:12}}>
    전송 시 현재 압력 센서값({Object.keys(pressure).length}/2 신발 수신)과 진동 설정이 함께 서버에 전달됩니다.
    음성 입력은 녹음 파일도 함께 보냅니다.
   </Text>
  </Card>
  {result&&<Card title="서버 JSON 결과">
   <Text style={{color:palette.ink,marginBottom:12}}>{result.explanation}</Text>
   <Text style={{color:palette.muted,fontSize:11}}>지속시간 {result.command.duration_ms}ms</Text>
   <View style={{flexDirection:'row',marginVertical:13}}>
    {result.command.shoes.map(s=><Heatmap key={s.side} side={s.side} values={s.motors.map(m=>m.intensity)}/>)}
   </View>
   <Button title="규칙으로 저장" onPress={()=>{saveRule(prompt.trim().slice(0,40)||'햅틱 규칙',result.explanation,result.command);Alert.alert('저장됨','현재 세션에 규칙을 저장했습니다.')}}/>
   <Button title="편집기에 적용" onPress={()=>{setCommand(result.command);router.push('/editor')}}/>
   <Button title="신발에 전송" secondary onPress={async()=>{
    try{await send(result.command);setCommand(result.command);Alert.alert('전송 완료')}
    catch(e){Alert.alert('전송 실패',(e as Error).message)}
   }}/>
  </Card>}
 </Frame>
}
