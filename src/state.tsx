import React,{createContext,useContext,useState} from 'react';
import {Command,Side,Position,initial} from './types';
type Store={command:Command;setCommand:(c:Command)=>void;change:(s:Side,p:Position,n:number)=>void;pressure:Partial<Record<Side,number[]>>;setPressure:(s:Side,v:number[])=>void};
const C=createContext<Store|null>(null);
export function Provider({children}:{children:React.ReactNode}){const [command,setCommand]=useState(initial);const [pressure,setP]=useState<Partial<Record<Side,number[]>>>({});
const change=(s:Side,p:Position,n:number)=>setCommand(c=>({...c,shoes:c.shoes.map(x=>x.side!==s?x:{...x,motors:x.motors.map(m=>m.position===p?{...m,intensity:Math.round(Math.min(100,Math.max(0,n)))}:m)})}));
const setPressure=(s:Side,v:number[])=>setP(old=>({...old,[s]:v}));
return <C.Provider value={{command,setCommand,change,pressure,setPressure}}>{children}</C.Provider>}
export function useStore(){const x=useContext(C);if(!x)throw new Error('Missing Provider');return x}
