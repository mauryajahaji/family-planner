// In-browser stand-in for Supabase, for offline UI tests only.
(function(){
 const K='mockdb';const db=JSON.parse(localStorage.getItem(K)||'null')||{families:[],members:[],items:[],tv_pairing:[]};
 const save=()=>localStorage.setItem(K,JSON.stringify(db));
 let user=JSON.parse(localStorage.getItem('mockuser')||'null');const subs=[];
 const uid=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
 function q(table){const st={f:[],op:'select',vals:null,single:false,maybe:false,range:null};const api={
  select(){if(st.op==='select')st.op='select';st.ret=true;return api},eq(k,v){st.f.push([k,v]);return api},range(a,b){st.range=[a,b];return api},
  single(){st.single=true;return api},maybeSingle(){st.maybe=true;return api},
  insert(v){st.op='insert';st.vals=v;return api},update(v){st.op='update';st.vals=v;return api},delete(){st.op='delete';return api},
  then(ok,no){return Promise.resolve(run()).then(ok,no)}};
  function run(){const T=db[table];const m=r=>st.f.every(([k,v])=>r[k]===v);let rows;
   if(st.op==='insert'){const r=Object.assign({id:uid(),created_at:new Date().toISOString(),done:false,private:false,data:{}},st.vals);T.push(r);rows=[r];fire(table,'INSERT',r)}
   else if(st.op==='update'){rows=T.filter(m);rows.forEach(r=>{Object.assign(r,st.vals);fire(table,'UPDATE',r)})}
   else if(st.op==='delete'){rows=T.filter(m);rows.forEach(r=>{T.splice(T.indexOf(r),1);fire(table,'DELETE',r)})}
   else{rows=T.filter(m);if(st.range)rows=rows.slice(st.range[0],st.range[1]+1)}
   save();rows=JSON.parse(JSON.stringify(rows));
   if(st.single||st.maybe){if(!rows.length&&st.single)return{data:null,error:{message:'not found'}};return{data:rows[0]||null,error:null}}
   return{data:rows,error:null}}
  return api}
 function fire(table,ev,row){setTimeout(()=>subs.forEach(s=>{if(s.table===table)s.cb({eventType:ev,new:ev==='DELETE'?{}:row,old:row})}),10)}
 const rpc={
  create_family(a){const f={id:uid(),name:a.fam_name,invite_code:'AB12CD',settings:{}};db.families.push(f);db.members.push({user_id:user.id,family_id:f.id,name:a.my_name,role:'admin',color:a.my_color});return f.id},
  join_family(a){const f=db.families.find(x=>x.invite_code===a.code.toUpperCase());if(!f)throw{message:'Invite code not found'};db.members.push({user_id:user.id,family_id:f.id,name:a.my_name,role:'member',color:a.my_color});return f.id},
  tv_code(){const c=String(Math.floor(Math.random()*1e6)).padStart(6,'0');db.tv_pairing.push({code:c,user_id:user.id});return c},
  pair_tv(a){const p=db.tv_pairing.find(x=>x.code===a.code);if(!p)throw{message:'TV code not found or expired'};const me=db.members.find(m=>m.user_id===user.id);db.members.push({user_id:p.user_id,family_id:me.family_id,name:a.tv_name,role:'tv'});fire('members','INSERT',{})}};
 window.__mockdb=db;window.supabase={createClient(){return{
  from:q,
  rpc(n,a){try{const d=rpc[n](a||{});save();return Promise.resolve({data:d,error:null})}catch(e){return Promise.resolve({data:null,error:e})}},
  auth:{getSession:async()=>({data:{session:user?{user}:null}}),
   signInWithPassword:async({email})=>{user={id:'u-'+email,email};localStorage.setItem('mockuser',JSON.stringify(user));return{data:{session:{user},user},error:null}},
   signUp:async({email})=>{user={id:'u-'+email,email};localStorage.setItem('mockuser',JSON.stringify(user));return{data:{session:{user},user},error:null}},
   signInAnonymously:async()=>{user={id:'anon-'+uid()};localStorage.setItem('mockuser',JSON.stringify(user));return{data:{session:{user},user},error:null}},
   signOut:async()=>{user=null;localStorage.removeItem('mockuser');return{error:null}},onAuthStateChange(){}},
  channel(){const c={on(t,o,cb){subs.push({table:o.table,cb});return c},subscribe(cb){setTimeout(()=>cb&&cb('SUBSCRIBED'),5);return c}};return c},
  removeChannel(){},
  storage:{from:()=>({upload:async p=>({data:{path:p},error:null}),createSignedUrl:async()=>({data:{signedUrl:'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22><rect width=%2240%22 height=%2240%22 fill=%22%23e0458b%22/></svg>'},error:null})})}
 }}};
})();
