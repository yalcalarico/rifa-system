// Requires the Firestore emulator: pnpm test:rules. Never points at production.
import {beforeAll,afterAll,beforeEach,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds,type RulesTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,writeBatch,runTransaction,serverTimestamp} from 'firebase/firestore';
let env:RulesTestEnvironment;
const prefix='rifaV1/data/raffles/test';
const r={title:'Prueba',cause:'Causa',price:800000,start:0,end:2,date:'A confirmar',rules:'Reglas',alias:'alias',whatsapp:'',prizes:['Premio'],status:'open'};
beforeAll(async()=>{env=await initializeTestEnvironment({projectId:'demo-rifa',firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});});
afterAll(async()=>{await env?.cleanup();});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'rifaV1/data/admins/team'),{enabled:true});await setDoc(doc(db,prefix),r);for(let n=0;n<3;n++)await setDoc(doc(db,`${prefix}/numbers/${n}`),{number:n,status:'available',revision:0,lastEventId:''});});});
it('público lee números, pero no participantes ni historial ni escribe',async()=>{const db=env.unauthenticatedContext().firestore();await assertSucceeds(getDoc(doc(db,`${prefix}/numbers/0`)));await assertFails(getDoc(doc(db,`${prefix}/entries/0`)));await assertFails(getDoc(doc(db,`${prefix}/audit/x`)));await assertFails(setDoc(doc(db,`${prefix}/numbers/0`),{status:'confirmed'}));});
it('usuario sin privilegios no puede autohabilitarse',async()=>{const db=env.authenticatedContext('stranger').firestore();await assertFails(setDoc(doc(db,'rifaV1/data/admins/stranger'),{enabled:true}));await assertFails(setDoc(doc(db,prefix),r));});
async function change(n:number,event:string,release=false,reason=''){
 const db=env.authenticatedContext('team').firestore();return runTransaction(db,async tx=>{const nr=doc(db,`${prefix}/numbers/${n}`),snap=await tx.get(nr),old=snap.data()!;if(old.status!==(release?'confirmed':'available'))throw Error('Ocupado');const status=release?'available':'confirmed',revision=old.revision+1;
 const entry={number:n,name:release?'':'Ana',contact:'',reference:'Pago',note:'',actor:'team',status,revision,eventId:event,updatedAt:serverTimestamp()};if(release)entry.reference='';
 tx.update(nr,{status,revision,lastEventId:event,updatedAt:serverTimestamp()});tx.set(doc(db,`${prefix}/entries/${n}`),entry);tx.set(doc(db,`${prefix}/audit/${event}`),{...entry,before:old.status,reason});});
}
it('requiere número, registro e historial juntos; permite confirmar y liberar',async()=>{const db=env.authenticatedContext('team').firestore();await assertFails(setDoc(doc(db,`${prefix}/numbers/0`),{number:0,status:'confirmed',revision:1,lastEventId:'fake',updatedAt:serverTimestamp()}));await assertSucceeds(change(0,'confirmed'));await assertFails(change(0,'release',true));await assertSucceeds(change(0,'release-ok',true,'Error de carga'));await assertFails(setDoc(doc(db,`${prefix}/audit/confirmed`),{name:'Otra persona'},{merge:true}));});
it('dos confirmaciones concurrentes tienen un solo ganador',async()=>{const results=await Promise.allSettled([change(0,'one'),change(0,'two')]);expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);});
it('cerrar la rifa bloquea cambios',async()=>{const db=env.authenticatedContext('team').firestore();await setDoc(doc(db,prefix),{...r,status:'closed'});await assertFails(change(0,'closed'));});
it('crea rifa y rango en un batch sin poder reiniciar números existentes',async()=>{const db=env.authenticatedContext('team').firestore(),b=writeBatch(db),p='rifaV1/data/raffles/new';b.set(doc(db,p),r);for(let n=0;n<3;n++)b.set(doc(db,`${p}/numbers/${n}`),{number:n,status:'available',revision:0,lastEventId:''});await assertSucceeds(b.commit());await assertSucceeds(change(0,'taken'));await assertFails(setDoc(doc(db,`${prefix}/numbers/0`),{number:0,status:'available',revision:0,lastEventId:''}));});
