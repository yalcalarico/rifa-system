// Official Firebase modular SDK. Pin the same version for all modules.
export async function connect(config){
 const base='https://www.gstatic.com/firebasejs/12.6.0/';
 const [a,f,h]=await Promise.all(['firebase-app.js','firebase-firestore.js','firebase-auth.js'].map(file=>import(/* @vite-ignore */ base+file)));
 const app=a.initializeApp(config),db=f.getFirestore(app),auth=h.getAuth(app);
 await h.setPersistence(auth,h.browserSessionPersistence);
 const raffle=id=>f.doc(db,'rifaV1','data','raffles',id), collection=(id,part)=>f.collection(raffle(id),part);
 return {
 authWatch(callback){return h.onAuthStateChanged(auth,async user=>{let admin=false;try{if(user)admin=(await f.getDoc(f.doc(db,'rifaV1','data','admins',user.uid))).data()?.enabled===true;}catch{}callback(user?{uid:user.uid,name:user.displayName||user.email,admin}:null);});},
 login:()=>h.signInWithPopup(auth,new h.GoogleAuthProvider()),logout:()=>h.signOut(auth),
 watchRaffles(callback,fail){return f.onSnapshot(f.collection(db,'rifaV1','data','raffles'),s=>callback(s.docs.map(d=>({...d.data(),id:d.id}))),fail);},
 watch(id,part,callback,fail){return f.onSnapshot(collection(id,part),{includeMetadataChanges:true},s=>callback(s.docs.map(d=>({...d.data(),id:d.id})),!s.metadata.fromCache),fail);},
 async create(r){const b=f.writeBatch(db);const {id,...data}=r;b.set(raffle(id),data);for(let n=r.start;n<=r.end;n++)b.set(f.doc(collection(id,'numbers'),String(n)),{number:n,status:'available',revision:0,lastEventId:''});await b.commit();},
 async close(id,status){await f.updateDoc(raffle(id),{status});},
 async change(id,selected,release,form,versions){if(!auth.currentUser)throw Error('Iniciá sesión.');const actor=auth.currentUser.uid;
 await f.runTransaction(db,async tx=>{const r=await tx.get(raffle(id));if(!r.exists()||r.data().status!=='open')throw Error('La rifa está cerrada.');
 const snapshots=await Promise.all(selected.map(n=>tx.get(f.doc(collection(id,'numbers'),String(n)))));
 snapshots.forEach((s,i)=>{if(!s.exists()||s.data().status!==(release?'confirmed':'available')||s.data().revision!==versions[i])throw Error('La disponibilidad cambió. Volvé a seleccionar los números.');});
 snapshots.forEach((s,i)=>{const n=selected[i],before=s.data(),event=f.doc(collection(id,'audit')),status=release?'available':'confirmed',revision=before.revision+1;
 const entry={number:n,name:release?'':form.name.trim(),contact:release?'':form.contact.trim(),reference:release?'':form.reference.trim(),note:form.note.trim(),actor,status,revision,eventId:event.id,updatedAt:f.serverTimestamp()};
 tx.update(s.ref,{status,revision,lastEventId:event.id,updatedAt:f.serverTimestamp()});tx.set(f.doc(collection(id,'entries'),String(n)),entry);tx.set(event,{...entry,before:before.status,reason:form.reason.trim()});});});}
 };
}
