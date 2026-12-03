export type Raffle={id:string;title:string;cause:string;price:number;start:number;end:number;date:string;rules:string;alias:string;whatsapp:string;prizes:string[];status:'open'|'closed'};
export type Ticket={number:number;status:'available'|'confirmed';revision:number;lastEventId:string;updatedAt?:unknown};
export type Entry={number:number;name:string;contact:string;reference:string;note:string;actor:string;status:Ticket['status'];revision:number;eventId:string;updatedAt?:unknown};
export type Event=Entry & {id:string;reason:string;before:Ticket['status']};
export const money=(cents:number)=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(cents/100);
export const label=(n:number)=>String(n).padStart(3,'0');
export function validateRaffle(r:Raffle){
 if(!r.title.trim()||!r.cause.trim()||!r.rules.trim()||!r.prizes.length||r.prizes.length>10||r.prizes.some(p=>!p.trim()))throw Error('Completá título, causa, premios y reglas.');
 if(!Number.isSafeInteger(r.price)||r.price<=0||r.price>100000000)throw Error('Precio inválido (máximo $1.000.000).');
 if(!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<0||r.end>999||r.end<r.start||r.end-r.start>=300)throw Error('Usá entre 1 y 300 números, entre 000 y 999.');
 if(r.whatsapp&&!/^\d{10,15}$/.test(r.whatsapp))throw Error('WhatsApp: código de país y número, solo dígitos.');
 if(!r.date.trim())throw Error('Ingresá la fecha o “A confirmar”.');
}
export const initialTickets=(r:Raffle):Ticket[]=>Array.from({length:r.end-r.start+1},(_,i)=>({number:r.start+i,status:'available',revision:0,lastEventId:''}));
export function validateChange(tickets:Ticket[],selected:number[],release:boolean,name:string,reason:string){
 if(selected.length<1||selected.length>3||new Set(selected).size!==selected.length)throw Error('Seleccioná de 1 a 3 números distintos.');
 if(!release&&!name.trim())throw Error('Ingresá el participante.');
 if(release&&!reason.trim())throw Error('Ingresá el motivo de la liberación.');
 for(const n of selected){const t=tickets.find(t=>t.number===n);if(!t||t.status!==(release?'confirmed':'available'))throw Error(`El número ${label(n)} cambió. Volvé a seleccionarlo.`);}
}
export const sample:Raffle={id:'todos-por-una-causa',title:'Todos juntos por una causa',cause:'Acompañemos la lucha contra el cáncer. Con tu colaboración, hacemos la diferencia.',price:800000,start:0,end:149,date:'4 de diciembre · año y horario a confirmar',rules:'Quiniela nocturna. Antes de abrir las ventas se confirmarán jurisdicción, año, horario y reglas para ambos premios. Esta es una demostración con datos ficticios.',alias:'tu.colaboracion',whatsapp:'',prizes:['Sandwichera Oster','Cafetera espresso Suono'],status:'open'};
export function csv(entries:Entry[]){const cell=(v:unknown)=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';return '\uFEFF'+[['Número','Participante','Contacto','Referencia','Nota','Estado','Administrador'],...entries.filter(e=>e.status==='confirmed').map(e=>[label(e.number),e.name,e.contact,e.reference,e.note,e.status,e.actor])].map(r=>r.map(cell).join(',')).join('\r\n');}
