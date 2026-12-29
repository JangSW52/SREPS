import React from 'react';
import {View,Text,Pressable,ScrollView,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router,usePathname} from 'expo-router';
export const palette={bg:'#F7F9FC',ink:'#16263E',muted:'#7C8899',blue:'#4567CA',line:'#E7ECF3',white:'#FFF'};
const tabs=[
 {path:'/',label:'홈',icon:'⌂'},
 {path:'/monitor',label:'모니터',icon:'◉'},
 {path:'/create',label:'학습',icon:'✦'},
 {path:'/rules',label:'규칙',icon:'▤'},
 {path:'/settings',label:'설정',icon:'⚙'},
] as const;
export function Frame({title,children,back=true}:{title:string;children:React.ReactNode;back?:boolean}){
 const pathname=usePathname();
 return <SafeAreaView style={{flex:1,backgroundColor:palette.bg}}>
  <ScrollView contentContainerStyle={{padding:20,paddingBottom:48}}>
   {back&&<Pressable onPress={()=>router.canGoBack()?router.back():router.replace('/')} style={{paddingBottom:20}}>
    <Text style={{color:palette.blue,fontWeight:'700'}}>‹ 뒤로</Text>
   </Pressable>}
   <Text style={s.title}>{title}</Text>{children}
  </ScrollView>
  {tabs.some(t=>t.path===pathname)&&<View style={s.nav}>
   {tabs.map(t=><Pressable accessibilityRole="tab" accessibilityState={{selected:pathname===t.path}}
    key={t.path} onPress={()=>router.replace(t.path)} style={s.navItem}>
    <Text style={[s.navIcon,{color:pathname===t.path?palette.blue:palette.muted}]}>{t.icon}</Text>
    <Text style={[s.navLabel,{color:pathname===t.path?palette.blue:palette.muted}]}>{t.label}</Text>
   </Pressable>)}
  </View>}
 </SafeAreaView>
}
export function Card({title,children}:{title:string;children:React.ReactNode}){return <View style={s.card}><Text style={s.cardTitle}>{title}</Text>{children}</View>}
export function Button({title,onPress,secondary=false,disabled=false}:{title:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}){return <Pressable disabled={disabled} onPress={onPress} style={[s.btn,secondary&&{backgroundColor:'white',borderWidth:1,borderColor:palette.blue},disabled&&{opacity:.4}]}><Text style={{fontWeight:'700',color:secondary?palette.blue:'white'}}>{title}</Text></Pressable>}
export function Row({label,value}:{label:string;value:string}){return <View style={s.row}><Text style={{color:palette.ink}}>{label}</Text><Text style={{color:palette.muted}}>{value}</Text></View>}
const s=StyleSheet.create({title:{fontSize:27,fontWeight:'800',color:palette.ink,marginBottom:17},card:{backgroundColor:'white',borderRadius:15,borderColor:palette.line,borderWidth:1,padding:15,marginBottom:13},cardTitle:{fontSize:15,fontWeight:'800',color:palette.ink,marginBottom:15},btn:{backgroundColor:palette.blue,borderRadius:12,alignItems:'center',paddingVertical:16,marginVertical:5},row:{flexDirection:'row',justifyContent:'space-between',paddingVertical:8,borderBottomColor:palette.line,borderBottomWidth:1},nav:{flexDirection:'row',height:68,backgroundColor:'#FFF',borderTopWidth:1,borderTopColor:palette.line},navItem:{flex:1,alignItems:'center',justifyContent:'center',gap:3},navIcon:{fontSize:21},navLabel:{fontSize:11,fontWeight:'700'}});
