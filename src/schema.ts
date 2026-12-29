import {z} from 'zod';
import {positions,Command,Reply} from './types';
const motor=z.object({position:z.enum(positions),intensity:z.number().finite().min(0).max(100)}).strict();
const shoe=z.object({side:z.enum(['left','right']),motors:z.array(motor).length(6)}).strict().refine(x=>new Set(x.motors.map(m=>m.position)).size===6,'Duplicate motor');
export const commandSchema=z.object({duration_ms:z.number().int().min(50).max(10000),shoes:z.array(shoe).length(2)}).strict().refine(x=>new Set(x.shoes.map(s=>s.side)).size===2,'Both shoes required');
export const replySchema=z.object({request_id:z.string().min(1),explanation:z.string(),command:commandSchema}).strict();
export const parseCommand=(x:unknown):Command=>commandSchema.parse(x);
export const parseReply=(x:unknown):Reply=>replySchema.parse(x);
