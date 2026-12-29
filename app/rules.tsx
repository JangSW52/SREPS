import React from 'react';
import {Text,Alert} from 'react-native';
import {router} from 'expo-router';
import {Frame,Card,Button,Row,palette} from '../components/UI';
import {useStore} from '../src/state';
export default function Rules(){
 const {rules,setCommand,toggleRule,removeRule}=useStore();
 return <Frame title="규칙" back={false}>
  <Text style={{color:palette.muted,marginBottom:17}}>전체 {rules.length}개 · 활성 {rules.filter(x=>x.active).length}개</Text>
  {rules.length===0?<Card title="규칙이 없습니다">
   <Text style={{color:palette.muted,lineHeight:21}}>AI 학습에서 생성한 햅틱 출력을 규칙으로 저장할 수 있습니다. 규칙은 현재 앱 실행 중에만 보관되며, 센서 기반 자동 감지 기능은 아직 연결되지 않았습니다.</Text>
  </Card>:rules.map(rule=><Card key={rule.id} title={rule.name}>
   <Text style={{color:palette.muted,marginBottom:10}}>{rule.explanation}</Text>
   <Row label="활성 여부" value={rule.active?'활성 · 앱 내 설정':'비활성'}/>
   <Button title="패턴 불러와 편집" onPress={()=>{setCommand(rule.command);router.push('/editor')}}/>
   <Button title={rule.active?'비활성화':'활성화'} secondary onPress={()=>toggleRule(rule.id)}/>
   <Button title="규칙 삭제" secondary onPress={()=>Alert.alert('규칙 삭제','이 규칙을 삭제할까요?',[
    {text:'취소',style:'cancel'},{text:'삭제',style:'destructive',onPress:()=>removeRule(rule.id)}
   ])}/>
  </Card>)}
  <Button title="＋ 새 규칙 만들기" onPress={()=>router.push('/create')}/>
 </Frame>
}
