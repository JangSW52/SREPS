import React,{createContext,useContext,useState} from 'react';
import {Command,Side,Position,initial} from './types';
export type SavedRule={id:string;name:string;explanation:string;command:Command;active:boolean};
type Store={command:Command;setCommand:(c:Command)=>void;change:(s:Side,p:Position,n:number)=>void;pressure:Partial<Record<Side,number[]>>;setPressure:(s:Side,v:number[])=>void;rules:SavedRule[];saveRule:(name:string,explanation:string,c:Command)=>void;removeRule:(id:string)=>void;toggleRule:(id:string)=>void};
const C=createContext<Store|null>(null);
export function Provider({children}:{children:React.ReactNode}){
 const [command,setCommand]=useState(initial);
 const [pressure,setP]=useState<Partial<Record<Side,number[]>>>({});
 const [rules,setRules]=useState<SavedRule[]>([]);
 const change=(s:Side,p:Position,n:number)=>setCommand(c=>({...c,shoes:c.shoes.map(x=>x.side!==s?x:{...x,motors:x.motors.map(m=>m.position===p?{...m,intensity:Math.round(Math.min(100,Math.max(0,n)))}:m)})}));
 const setPressure=(s:Side,v:number[])=>setP(old=>({...old,[s]:v}));
 const saveRule=(name:string,explanation:string,c:Command)=>setRules(old=>[{id:String(Date.now()),name,explanation,command:c,active:true},...old]);
 const removeRule=(id:string)=>setRules(old=>old.filter(x=>x.id!==id));
 const toggleRule=(id:string)=>setRules(old=>old.map(x=>x.id===id?{...x,active:!x.active}:x));
 return <C.Provider value={{command,setCommand,change,pressure,setPressure,rules,saveRule,removeRule,toggleRule}}>{children}</C.Provider>;
}
export function useStore(){const x=useContext(C);if(!x)throw new Error('Missing Provider');return x}
