import {initialTickets,sample,validateChange,validateRaffle,type Raffle,type Ticket,type Entry,type Event} from './domain';
import {connect} from './firebase.js';
export type Identity={uid:string;name:string;admin:boolean}|null;
export type Form={name:string;contact:string;reference:string;note:string;reason:string};
export type Api=Awaited<ReturnType<typeof connect>>;
export const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,appId:import.meta.env.VITE_FIREBASE_APP_ID};
export const live=Object.values(config).every(Boolean),partial=Object.values(config).some(Boolean)&&!live;
type Demo={raffles:Raffle[];tickets:Record<string,Ticket[]>;entries:Record<string,Entry[]>;audit:Record<string,Event[]>};
const key='entre-todos-demo-v1';
export function demoRead():Demo{try{const d=JSON.parse(localStorage.getItem(key)||'null');if(d?.raffles?.length&&d.tickets&&d.entries&&d.audit)return d;}catch{}const tickets=initialTickets(sample).map(t=>({...t,status:([2,3,4,7,10,11,12,13,14,15,16,22,25,26,27,33,38,39,40,41,49,55,61,62,63,65,66,67,71,76,77,81,87,89,99,109,111,113,114,115,117,122,141,142].includes(t.number)?'confirmed':'available')as Ticket['status']}));return{raffles:[sample],tickets:{[sample.id]:tickets},entries:{},audit:{}};}
function write(d:Demo){localStorage.setItem(key,JSON.stringify(d));window.dispatchEvent(new CustomEvent('demo-change'));}
export function demoCreate(r:Raffle){validateRaffle(r);const d=demoRead();d.raffles.push(r);d.tickets[r.id]=initialTickets(r);write(d);}
export function demoClose(id:string,status:Raffle['status']){const d=demoRead();d.raffles=d.raffles.map(r=>r.id===id?{...r,status}:r);write(d);}
export function demoChange(id:string,selected:number[],release:boolean,form:Form,versions:number[]){const d=demoRead();if(d.raffles.find(r=>r.id===id)?.status!=='open')throw Error('La rifa está cerrada.');validateChange(d.tickets[id],selected,release,form.name,form.reason);selected.forEach((n,i)=>{if(d.tickets[id].find(t=>t.number===n)!.revision!==versions[i])throw Error('La disponibilidad cambió.');});for(const n of selected){const t=d.tickets[id].find(t=>t.number===n)!,before=t.status,eventId=crypto.randomUUID();t.status=release?'available':'confirmed';t.revision++;t.lastEventId=eventId;const entry:Entry={number:n,name:release?'':form.name,contact:release?'':form.contact,reference:release?'':form.reference,note:form.note,actor:'Demo',status:t.status,revision:t.revision,eventId,updatedAt:new Date().toISOString()};d.entries[id]=[...(d.entries[id]||[]).filter(e=>e.number!==n),entry];d.audit[id]=[{...entry,id:eventId,reason:form.reason,before},...(d.audit[id]||[])];}write(d);}
