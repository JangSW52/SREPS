import React from 'react';
import {Text} from 'react-native';
import {router} from 'expo-router';
import {Frame,Card,Button,Row,palette} from '../components/UI';
import {configured,connected} from '../src/ble';
export default function Settings(){return <Frame title="설정" back={false}>
 <Card title="기기 관리">
  <Row label="왼쪽 신발" value={connected('left')?'연결됨':'연결 안 됨'}/>
  <Row label="오른쪽 신발" value={connected('right')?'연결됨':'연결 안 됨'}/>
  <Row label="BLE UUID" value={configured()?'설정됨':'미설정'}/>
  <Button title="기기 연결 / 관리" onPress={()=>router.push('/devices')}/>
 </Card>
 <Card title="햅틱 테스트">
  <Text style={{color:palette.muted,marginBottom:10}}>압력 센서와 진동 출력은 분리된 채널입니다. 강도 설정과 실제 모터 출력은 펌웨어에 따라 다릅니다.</Text>
  <Button title="진동 출력 편집" onPress={()=>router.push('/editor')}/>
 </Card>
 <Card title="연구 데이터 및 안전">
  <Row label="압력 센서" value="양발 각 6채널"/>
  <Row label="진동 출력" value="하드웨어 검증 필요"/>
  <Row label="학습 서버" value="HTTPS API 사용"/>
  <Text style={{color:palette.muted,fontSize:11,marginTop:10,lineHeight:18}}>감지 규칙의 실시간 실행, 센서 보정, 연구 데이터 영구 저장, 비상 중지는 장치 및 펌웨어 규격 확인 후 구현해야 합니다. 현재 앱을 안전 검증된 제어 시스템으로 사용하지 마세요.</Text>
 </Card>
 </Frame>}
