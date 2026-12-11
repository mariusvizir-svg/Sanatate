'use strict';
/* Tensiunea Mea · fișier generat din src/ cu build.py. Nu-l edita direct. */

/* ===== src/core.js ===== */
/* Tensiunea Mea · core: date, ajutoare, clasificare TA, doze, aderență, statistici */
const $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),
esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
id=()=>crypto.randomUUID?crypto.randomUUID():Date.now()+''+Math.random(),
today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())},
nowT=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())},
addD=(s,k)=>{const[y,m,d]=s.split('-').map(Number),x=new Date(y,m-1,d+k);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())},
dts=(d,t)=>new Date(d+'T'+(t||'00:00')),dow=d=>dts(d).getDay(),
fmtD=d=>{const[y,m,x]=d.split('-');return x+'.'+m+'.'+y},fmtS=d=>{const[,m,x]=d.split('-');return x+'.'+m},
DOWN=['Dum','Lun','Mar','Mie','Joi','Vin','Sâm'],DORD=[1,2,3,4,5,6,0],
avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,r0=Math.round,r1=x=>Math.round(x*10)/10,
sd=a=>{if(a.length<2)return 0;const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)))},
mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m},hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return pad(Math.floor(m/60))+':'+pad(m%60)};
let data=window.__DATA__||{};
data={patients:[],bp:[],meds:[],intakes:[],vit:[],life:[],dx:[],labs:[],docs:[],visits:[],prev:[],appts:[],settings:{},lastBackup:null,...data};
['patients','bp','meds','intakes','vit','life','dx','labs','docs','visits','prev','appts'].forEach(k=>{if(!Array.isArray(data[k]))data[k]=[]});if(!data.settings||typeof data.settings!=='object')data.settings={};
let tab='home',pid=null,toastT=0;
try{pid=localStorage.getItem('tm-pid')}catch{}
if(!data.patients.some(p=>p.id===pid))pid=data.patients[0]?.id||null;
const setPid=v=>{pid=v;try{localStorage.setItem('tm-pid',v||'')}catch{}},
P=(i=pid)=>data.patients.find(p=>p.id===i),
save=()=>{Store.save(data).catch(()=>alert('Nu s-au putut salva datele! Fă imediat un backup din Setări.'));render()};
/* ---- clasificare (ESC/ESH 2018, orientativ) ---- */
const CATS=[
 {k:'low',n:'Tensiune mică',c:'#4f8cff',d:'Sub 90 / 60 mmHg. Dacă ai amețeli sau leșin, anunță medicul.'},
 {k:'opt',n:'Optimă',c:'#16a37a',d:'Sub 120 / 80 mmHg.'},
 {k:'norm',n:'Normală',c:'#4cb782',d:'120–129 / 80–84 mmHg.'},
 {k:'hn',n:'Normal-înaltă',c:'#d9a50f',d:'130–139 / 85–89 mmHg.'},
 {k:'g1',n:'Hipertensiune gr. 1',c:'#f08c2e',d:'140–159 / 90–99 mmHg.'},
 {k:'g2',n:'Hipertensiune gr. 2',c:'#e5484d',d:'160–179 / 100–109 mmHg.'},
 {k:'g3',n:'Hipertensiune gr. 3',c:'#a3172a',d:'180 / 110 mmHg sau peste.'}];
const lv=(x,a)=>a.filter(t=>x>=t).length,
catIdx=(s,d)=>{const i=Math.max(lv(s,[120,130,140,160,180])+1,lv(d,[80,85,90,100,110])+1);return i===1&&(s<90||d<60)?0:i},
catOf=(s,d)=>CATS[catIdx(s,d)],isCrisis=x=>x.sys>=180||x.dia>=120,
bpAt=x=>dts(x.date,x.time),
pbp=(p,from='0000-00-00',to='9999-12-31')=>data.bp.filter(x=>x.pid===p&&x.date>=from&&x.date<=to).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),
tgt=p=>({sys:+(P(p)?.sys)||130,dia:+(P(p)?.dia)||80}),
inTgt=(x,p)=>{const t=tgt(p);return x.sys<t.sys&&x.dia<t.dia},
BUCK=[['Dimineața','05:00–10:59',5,11],['Ziua','11:00–16:59',11,17],['Seara','17:00–22:59',17,23],['Noaptea','23:00–04:59',23,29]],
buck=t=>{let h=+t.slice(0,2);if(h<5)h+=24;return BUCK.findIndex(b=>h>=b[2]&&h<b[3])};
function bpStats(a,p){const n=a.length,s=a.map(x=>x.sys),d=a.map(x=>x.dia),pl=a.map(x=>+x.pulse).filter(Boolean);
 return{n,sys:avg(s),dia:avg(d),pulse:avg(pl),pn:pl.length,smin:n?Math.min(...s):0,smax:n?Math.max(...s):0,dmin:n?Math.min(...d):0,dmax:n?Math.max(...d):0,sdS:sd(s),
 inT:a.filter(x=>inTgt(x,p)).length,hi:a.filter(x=>x.sys>=140||x.dia>=90).length,crisis:a.filter(isCrisis).length,low:a.filter(x=>catIdx(x.sys,x.dia)===0).length,
 cats:CATS.map((c,i)=>a.filter(x=>catIdx(x.sys,x.dia)===i).length),days:new Set(a.map(x=>x.date)).size}}
/* ---- doze și aderență ---- */
const GRACE=60,
activeOn=(m,d)=>!m.prn&&d>=(m.start||'0000-00-00')&&(!m.end||d<=m.end)&&(!m.days||!m.days.length||m.days.includes(dow(d))),
slotsOn=(p,d)=>{const o=[];data.meds.filter(m=>m.pid===p).forEach(m=>{if(activeOn(m,d))(m.times||[]).forEach(t=>o.push({m,d,t}))});return o.sort((a,b)=>a.t.localeCompare(b.t)||a.m.name.localeCompare(b.m.name))},
intakeOf=s=>data.intakes.find(i=>i.medId===s.m.id&&i.date===s.d&&i.slot===s.t),
state=(s,now=new Date())=>{const i=intakeOf(s);if(i)return i.status;if(s.m.from&&s.d+'T'+s.t<s.m.from)return'na';const df=(now-dts(s.d,s.t))/6e4;return df<-30?'up':df<=GRACE?'due':'miss'};
function adh(p,from,to,medId){const t=today(),end=to<t?to:t,r={exp:0,taken:0,skip:0,miss:0,ontime:0,dl:[],by:{},slot:{},days:{}};
 for(let d=from;d<=end;d=addD(d,1)){let all=0,ok=0;for(const s of slotsOn(p,d)){if(medId&&s.m.id!==medId)continue;const st=state(s);if(st==='up'||st==='na'||st==='due')continue;
  r.exp++;all++;const b=r.by[s.m.id]=r.by[s.m.id]||{exp:0,taken:0,skip:0,miss:0},sl=r.slot[s.t]=r.slot[s.t]||{exp:0,taken:0,dl:[]};b.exp++;sl.exp++;
  if(st==='taken'){r.taken++;b.taken++;sl.taken++;ok++;const i=intakeOf(s);if(i&&i.at){let df=mins(i.at)-mins(s.t);if(df<-720)df+=1440;if(df>720)df-=1440;r.dl.push(df);sl.dl.push(df);if(Math.abs(df)<=GRACE)r.ontime++}}
  else if(st==='skipped'){r.skip++;b.skip++}else{r.miss++;b.miss++}}
  if(all)r.days[d]=ok===all}
 r.pct=r.exp?r.taken/r.exp*100:null;return r}
function setIntake(s,status){const old=intakeOf(s),m=s.m;data.intakes=data.intakes.filter(i=>i!==old);if(old&&old.status==='taken'&&m.stock!=null)m.stock++;if(status==='taken'&&m.stock!=null)m.stock=Math.max(0,m.stock-1);if(status){data.intakes.push({id:id(),pid:s.m.pid,medId:s.m.id,date:s.d,slot:s.t,at:s.d===today()?nowT():s.t,status})}}
const stockDays=m=>{if(m.stock==null||m.stock===''||m.prn)return null;const pd=(m.times||[]).length*((m.days&&m.days.length)?m.days.length:7)/7;return pd>0?Math.floor(+m.stock/pd):null},
lowStock=p=>data.meds.filter(m=>m.pid===p&&m.stock!=null&&m.stock!==''&&(!m.end||m.end>=today())).map(m=>({m,days:m.prn?null:(stockDays(m)??999)})).filter(x=>x.m.prn?x.m.stock<=3:x.days<=7),
backupDue=()=>['bp','meds','dx','labs','docs','visits','prev','appts'].reduce((s,k)=>s+(data[k]||[]).length,0)>=5&&(!data.lastBackup||(dts(today())-dts(data.lastBackup))/864e5>=7);
const ST={taken:['✔ Luată','good'],skipped:['Sărită','mid'],miss:['Ratată','hot'],due:['Acum','due'],up:['Urmează',''],na:['—','']};
/* ---- corelații TA ↔ pastile ---- */
function corr(p,from,to){const bps=pbp(p,from,to),ints=data.intakes.filter(i=>i.pid===p&&i.status==='taken'&&i.at).map(i=>dts(i.date,i.at)),B=[[0,2,'0–2 ore după pastilă'],[2,4,'2–4 ore'],[4,8,'4–8 ore'],[8,Infinity,'peste 8 ore / fără pastilă']],g=B.map(()=>[]);
 bps.forEach(x=>{const t=bpAt(x);let best=Infinity;ints.forEach(it=>{const h=(t-it)/36e5;if(h>=0&&h<best)best=h});const k=B.findIndex(b=>best>=b[0]&&best<b[1]);if(k>=0)g[k].push(x)});
 const ad=adh(p,from,to),good=[],bad=[];bps.forEach(x=>{if(!(x.date in ad.days))return;(ad.days[x.date]?good:bad).push(x)});
 return{B,g,good,bad}}
/* ---- concluzii automate ---- */
function insights(p,from,to){const a=pbp(p,from,to),o=[],s=bpStats(a,p),pt=P(p),t=tgt(p);
 if(!a.length){o.push(['warn','Nu există măsurători în perioada aleasă.']);return o}
 const c=catOf(s.sys,s.dia);o.push([catIdx(s.sys,s.dia)<=3&&catIdx(s.sys,s.dia)>0?'good':'',`Media perioadei este <b>${r0(s.sys)}/${r0(s.dia)} mmHg</b> (${c.n.toLowerCase()}), din ${s.n} măsurători în ${s.days} zile.`]);
 const pc=r0(s.inT/s.n*100);o.push([pc>=70?'good':pc>=40?'':'warn',`<b>${pc}%</b> din măsurători sunt sub ținta ${t.sys}/${t.dia}.`]);
 if(s.n>=6){const h=Math.floor(a.length/2),m1=avg(a.slice(0,h).map(x=>x.sys)),m2=avg(a.slice(h).map(x=>x.sys)),df=m2-m1;if(Math.abs(df)>=5)o.push([df<0?'good':'warn',`Tendință: sistolica ${df<0?'a scăzut':'a crescut'} cu ~${r0(Math.abs(df))} mmHg între prima și a doua jumătate a perioadei.`]);else o.push(['','Tendință: valorile sunt stabile (diferență sub 5 mmHg între jumătăți).'])}
 const bk=BUCK.map((_,i)=>a.filter(x=>buck(x.time)===i)),mo=bk[0],ev=bk[2];if(mo.length>=3&&ev.length>=3){const d=avg(mo.map(x=>x.sys))-avg(ev.map(x=>x.sys));if(Math.abs(d)>=8)o.push(['',`Dimineața sistolica medie este cu ~${r0(Math.abs(d))} mmHg ${d>0?'mai mare':'mai mică'} decât seara.`])}
 if(s.n>=5&&s.sdS>=15)o.push(['warn',`Variabilitate mare a sistolicei (abatere standard ${r0(s.sdS)} mmHg). Merită discutat cu medicul.`]);
 if(s.crisis)o.push(['warn',`<b>${s.crisis}</b> ${s.crisis===1?'valoare':'valori'} ≥ 180/120 mmHg. Dacă se repetă sau apar simptome, contactează medicul urgent.`]);else if(s.hi)o.push(['warn',`${s.hi} ${s.hi===1?'valoare':'valori'} ≥ 140/90 mmHg în perioadă.`]);
 if(s.low)o.push(['warn',`${s.low} ${s.low===1?'valoare scăzută':'valori scăzute'} (sub 90/60). Anunță medicul dacă ai amețeli.`]);
 const ad=adh(p,from,to);if(ad.exp){const pc=r0(ad.pct);o.push([pc>=90?'good':pc>=75?'':'warn',`Aderență la tratament: <b>${pc}%</b> (${ad.taken} luate din ${ad.exp} programate${ad.miss?`, ${ad.miss} ratate`:''}).`]);
  const w=Object.entries(ad.by).filter(([,b])=>b.exp>=3).map(([i,b])=>[i,b.taken/b.exp]).sort((x,y)=>x[1]-y[1])[0];if(w&&w[1]<.8)o.push(['warn',`Cele mai multe doze ratate: <b>${esc(data.meds.find(m=>m.id===w[0])?.name||'?')}</b> (${r0(w[1]*100)}% luate).`])}
 const cr=corr(p,from,to);if(cr.good.length>=3&&cr.bad.length>=3){const d=avg(cr.bad.map(x=>x.sys))-avg(cr.good.map(x=>x.sys));if(Math.abs(d)>=5)o.push(['',`În zilele cu toate dozele luate, sistolica medie a fost ${r0(avg(cr.good.map(x=>x.sys)))}, iar în zilele cu doze ratate ${r0(avg(cr.bad.map(x=>x.sys)))} mmHg (diferență ${r0(Math.abs(d))}). Indicativ, nu dovedește o cauză.`])}
 const days=Math.round((dts(to)-dts(from))/864e5)+1,last=pbp(p).slice(-1)[0];if(last&&today()>last.date){const k=Math.round((dts(today())-dts(last.date))/864e5);if(k>=3)o.push(['warn',`Ultima măsurătoare a fost acum ${k} zile.`])}
 if(typeof wstats==='function'){const w=wstats(p,from,to),wk=Math.max(1,w.days/7),gl=goals(p);if(lf(p,null,from,to).length){
  if(w.actMin||gl.act){const av=w.actMin/wk;o.push([av>=gl.act?'good':'',`Mișcare: în medie <b>${r0(av)} min/săptămână</b> față de obiectivul de ${gl.act} min (${w.actDays} zile active).`])}
  if(w.alcN){const av=w.alcU/wk;o.push([av>gl.alc?'warn':'',`Alcool: în medie <b>${r1(av)} unități/săptămână</b> (limita ta: ${gl.alc}).`])}
  if(w.sleepN)o.push([w.sleep<6?'warn':'',`Somn: în medie ${r1(w.sleep)} ore pe noapte.`]);if(w.sym)o.push(['warn',`${w.sym} simptome notate (${w.symT.slice(0,3).join(', ')}).`])}
  const wg=wtGoal(p);if(wg&&wg.cur)o.push([Math.abs(wg.rem)<=.3?'good':'',`Greutate: ${wg.cur} kg, ținta ${wg.to} kg (${Math.abs(wg.rem)<=.3?'atinsă':'mai ai '+Math.abs(wg.rem)+' kg'}).`])}
 return o}

const TAGS=[['cafea','☕ Cafea'],['stres','😣 Stres'],['efort','🏃 După efort'],['sare','🧂 Mâncare sărată'],['alcool','🍷 Alcool'],['fumat','🚬 Fumat'],['durere','🤕 Durere de cap'],['ameteli','💫 Amețeală'],['somn','😴 Somn slab'],['uitat','💊 Pastilă uitată'],['medic','🏥 La medic'],['frig','🥶 Frig']],
tagL=k=>(TAGS.find(t=>t[0]===k)||[0,k])[1],
tagRow=x=>(x.tags||[]).length?' · '+x.tags.map(tagL).join(' '):'',
tagFx=(p,from,to)=>{const L=pbp(p,from,to),o=[];TAGS.forEach(([k,n])=>{const a=L.filter(x=>(x.tags||[]).includes(k)),b=L.filter(x=>!(x.tags||[]).includes(k));if(a.length>=3&&b.length>=3){const sa=avg(a.map(x=>x.sys)),sb=avg(b.map(x=>x.sys));o.push({k,n,na:a.length,nb:b.length,as:sa,bs:sb,ad:avg(a.map(x=>x.dia)),bd:avg(b.map(x=>x.dia)),d:sa-sb})}});return o.sort((x,y)=>Math.abs(y.d)-Math.abs(x.d))};

/* ===== src/files.js ===== */
/* Tensiunea Mea · fișiere (poze/PDF) criptate AES-256-GCM cu o cheie proprie (data.fk),
   păstrate în IndexedDB separat. Cheia stă în datele aplicației: cu parolă activă, e criptată și ea. */
const Files=(()=>{
const DBN='tensiunea-mea-files',TE=new TextEncoder();let db=null,dbp=null,ck=null,cf='';
const b64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)},ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const open=()=>dbp||(dbp=new Promise(r=>{const tm=setTimeout(()=>r(null),4000);try{const q=indexedDB.open(DBN,1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>{clearTimeout(tm);db=q.result;r(db)};q.onerror=q.onblocked=()=>{clearTimeout(tm);r(null)}}catch{r(null)}}));
const tx=async(mode,fn)=>{const d=await open();if(!d)throw new Error('Stocarea pozelor nu este disponibilă în acest browser.');return new Promise((res,rej)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>res(r&&r.result!==undefined?r.result:null);t.onerror=t.onabort=()=>rej(t.error||new Error('IndexedDB'))})};
const key=async(create)=>{if(!data.fk){if(!create)throw new Error('Nu există cheie de fișiere');data.fk=b64(crypto.getRandomValues(new Uint8Array(32)));await Store.save(data)}
 if(!ck||cf!==data.fk){ck=await crypto.subtle.importKey('raw',ub(data.fk),'AES-GCM',false,['encrypt','decrypt']);cf=data.fk}return ck};
const enc=async u8=>{const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(true),u8);return{iv,ct}};
const dec=async r=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv},await key(false),r.ct));
const img=file=>new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Imaginea nu poate fi citită. Încearcă o poză JPEG sau PNG.'))};i.src=u});
const shrink=(i,max,q)=>new Promise((res,rej)=>{const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),w=Math.max(1,Math.round(i.naturalWidth*k)),h=Math.max(1,Math.round(i.naturalHeight*k)),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(i,0,0,w,h);c.toBlob(b=>b?res({b,w,h}):rej(new Error('Nu am putut comprima imaginea')),'image/jpeg',q)});
const buf=b=>b.arrayBuffer?b.arrayBuffer():new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsArrayBuffer(b)});
const put=(k,v)=>tx('readwrite',o=>o.put(v,k)),get=k=>tx('readonly',o=>o.get(k)),del=k=>tx('readwrite',o=>o.delete(k));
return{
 async add(file,pid){if(file.size>25e6)throw new Error('Fișier prea mare (maxim 25 MB).');const id=crypto.randomUUID?crypto.randomUUID():Date.now()+''+Math.random(),isPdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name);
  if(isPdf){await put('b:'+id,{...(await enc(new Uint8Array(await buf(file)))),mime:'application/pdf'});return{id,name:file.name||'document.pdf',mime:'application/pdf',size:file.size,pdf:true}}
  const isImg=/^image\//.test(file.type)||/\.(jpe?g|png|gif|webp|bmp)$/i.test(file.name||'');let im=null;if(isImg){try{im=await img(file)}catch{im=null}}
  if(!im){const ext=((file.name||'').match(/\.([a-z0-9]{1,5})$/i)||[,'fișier'])[1].toLowerCase(),mime=file.type||'application/octet-stream';await put('b:'+id,{...(await enc(new Uint8Array(await buf(file)))),mime});return{id,name:file.name||('document.'+ext),mime,size:file.size,gen:true,ext}}
  const m=await shrink(im,1800,.78),t=await shrink(im,260,.7);
  await put('b:'+id,{...(await enc(new Uint8Array(await buf(m.b)))),mime:'image/jpeg'});await put('t:'+id,{...(await enc(new Uint8Array(await buf(t.b)))),mime:'image/jpeg'});
  return{id,name:(file.name||'poza').replace(/\.[^.]+$/,'')+'.jpg',mime:'image/jpeg',size:m.b.size,w:m.w,h:m.h}},
 async blob(id,thumb){const r=await get((thumb?'t:':'b:')+id);if(!r)return null;return new Blob([await dec(r)],{type:r.mime||'image/jpeg'})},
 async url(id,thumb){const b=await this.blob(id,thumb);return b?URL.createObjectURL(b):null},
 async dataUrl(id){const b=await this.blob(id);if(!b)return null;return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})},
 async remove(ids){for(const id of [].concat(ids)){try{await del('b:'+id);await del('t:'+id)}catch{}}},
 async exportAll(){const d=await open();if(!d)return[];const keys=await tx('readonly',o=>o.getAllKeys()),out=[];for(const k of keys){const r=await get(k);if(r)out.push({k,mime:r.mime,iv:b64(r.iv),ct:b64(r.ct)})}return out},
 async importAll(a){for(const x of a)await put(x.k,{mime:x.mime,iv:ub(x.iv),ct:ub(x.ct).buffer})},
 async count(){try{return(await tx('readonly',o=>o.count()))||0}catch{return 0}},
 async clear(){await tx('readwrite',o=>o.clear())}}})();

/* ===== src/health.js ===== */
/* Tensiunea Mea · indici de sănătate, catalog analize (valori orientative, adulți) */
const age=(p,on=today())=>{if(!p||!p.born)return null;const[y,m,d]=p.born.split('-').map(Number),[Y,M,D]=on.split('-').map(Number);let a=Y-y;if(M<m||(M===m&&D<d))a--;return a>=0&&a<130?a:null},
vlast=(p,k)=>vall(p,k).slice(-1)[0],
vall=(p,k)=>data.vit.filter(x=>x.pid===p&&x.k===k).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||''))),
pname=p=>p?((p.first||p.last)?[p.first,p.last].filter(Boolean).join(' '):p.name):'',
SEX={M:'Masculin',F:'Feminin'};
const VK={weight:['Greutate','kg',20,350],waist:['Circumferința taliei','cm',40,200],glucose:['Glicemie','mg/dL',20,600],temp:['Temperatură','°C',33,43],spo2:['Saturație O₂','%',50,100]};
function indices(p){const P_=P(p);if(!P_)return null;const h=+P_.height||0,wv=vlast(p,'weight'),w=wv?+wv.v:(+P_.weight||0),a=age(P_),sx=P_.sex,o={h,w,a,sx,items:[]},it=(n,v,u,c,note)=>o.items.push({n,v,u,c,note});
 if(h&&w){const bmi=w/((h/100)**2),cl=bmi<18.5?['Subponderal','mid']:bmi<25?['Greutate normală','good']:bmi<30?['Supraponderal','mid']:bmi<35?['Obezitate gr. 1','hot']:bmi<40?['Obezitate gr. 2','hot']:['Obezitate gr. 3','hot'];o.bmi=bmi;it('IMC (indice de masă corporală)',r1(bmi),'kg/m²',cl,'Normal: 18,5–24,9. Pentru adulți; nu e valabil pentru copii, sarcină sau sportivi cu masă musculară mare.');
  const bsa=Math.sqrt(h*w/3600);it('Suprafață corporală (Mosteller)',(Math.round(bsa*100)/100).toString().replace('.',','),'m²',null,'');
  const inch=h/2.54-60;if(sx&&inch>-60){const id=(sx==='M'?50:45.5)+2.3*inch;it('Greutate ideală (Devine)',r1(id),'kg',null,`Diferență față de actuală: ${r1(w-id)>0?'+':''}${r1(w-id)} kg. Orientativ.`)}
  if(sx&&a!=null){const bmr=10*w+6.25*h-5*a+(sx==='M'?5:-161);it('Metabolism bazal (Mifflin-St Jeor)',r0(bmr),'kcal/zi',null,`Necesar zilnic estimat: ~${r0(bmr*1.2)} kcal (sedentar) – ~${r0(bmr*1.55)} kcal (activ moderat).`)}}
 const wa=vlast(p,'waist');if(wa){const c=+wa.v;if(h){const r=c/h,cl=r<.5?['Sub 0,5: risc scăzut','good']:r<.6?['0,5–0,59: risc crescut','mid']:['Peste 0,6: risc mare','hot'];it('Raport talie / înălțime',(Math.round(r*100)/100).toString().replace('.',','),'',cl,'Valoarea sub 0,5 este un reper larg folosit pentru adulți.')}
  if(sx){const lim=sx==='M'?[94,102]:[80,88],cl=c<lim[0]?['Sub limită','good']:c<lim[1]?['Risc crescut','mid']:['Risc mare','hot'];it('Circumferința taliei',c,'cm',cl,`Limite (IDF/OMS): ${lim[0]} cm risc crescut, ${lim[1]} cm risc mare (${sx==='M'?'bărbați':'femei'}).`)}}
 const b=pbp(p,addD(today(),-29),today());if(b.length){const s=avg(b.map(x=>x.sys)),d=avg(b.map(x=>x.dia)),mapv=(s+2*d)/3,pp=s-d;it('Tensiune arterială medie (30 zile)',r0(mapv),'mmHg',mapv>=70&&mapv<=100?['În interval','good']:['În afara 70–100','mid'],'MAP = (sistolică + 2×diastolică) / 3. Interval orientativ 70–100 mmHg.');it('Tensiune pulsatilă (30 zile)',r0(pp),'mmHg',pp>=30&&pp<=50?['Obișnuită','good']:pp>60?['Mare','mid']:null,'Sistolică minus diastolică. Valori persistent peste 60 se discută cu medicul.')}
 const cr=data.labs.filter(x=>x.pid===p&&/creatinin/i.test(x.t)&&!/urinar|raport|clearance|clear/i.test(x.t)&&Number.isFinite(+x.v)).sort((x,y)=>x.date.localeCompare(y.date)).slice(-1)[0];
 if(cr&&sx&&a!=null){const k=sx==='F'?.7:.9,al=sx==='F'?-.241:-.302,sc=+cr.v,eg=142*Math.min(sc/k,1)**al*Math.max(sc/k,1)**-1.2*.9938**a*(sx==='F'?1.012:1),st=eg>=90?['G1 (normal)','good']:eg>=60?['G2 (ușor scăzut)','good']:eg>=45?['G3a','mid']:eg>=30?['G3b','hot']:eg>=15?['G4','hot']:['G5','hot'];it('eGFR (CKD-EPI 2021)',r0(eg),'mL/min/1,73m²',st,`Din creatinina ${sc} mg/dL (${fmtD(cr.date)}). Estimare, nu înlocuiește evaluarea medicului.`)}
 return o}
/* nume, unitate, [min,max] bărbați, [min,max] femei */
const LABS=[['Glicemie à jeun','mg/dL',[70,100],[70,100]],['Hemoglobină glicată (HbA1c)','%',[4,5.6],[4,5.6]],['Colesterol total','mg/dL',[null,200],[null,200]],['LDL colesterol','mg/dL',[null,100],[null,100]],['HDL colesterol','mg/dL',[40,null],[50,null]],['Trigliceride','mg/dL',[null,150],[null,150]],
['Hemoglobină','g/dL',[13.5,17.5],[12,16]],['Hematocrit','%',[41,53],[36,46]],['Leucocite','10³/µL',[4,10],[4,10]],['Trombocite','10³/µL',[150,400],[150,400]],['Eritrocite','10⁶/µL',[4.5,5.9],[4,5.2]],
['Creatinină','mg/dL',[.7,1.3],[.6,1.1]],['Uree','mg/dL',[15,45],[15,45]],['Acid uric','mg/dL',[3.4,7],[2.4,6]],['TGO (AST)','U/L',[null,40],[null,32]],['TGP (ALT)','U/L',[null,41],[null,33]],['GGT','U/L',[null,60],[null,40]],['Bilirubină totală','mg/dL',[.2,1.2],[.2,1.2]],
['Sodiu','mmol/L',[136,145],[136,145]],['Potasiu','mmol/L',[3.5,5.1],[3.5,5.1]],['Calciu','mg/dL',[8.6,10.2],[8.6,10.2]],['Magneziu','mg/dL',[1.7,2.4],[1.7,2.4]],['Fier seric','µg/dL',[65,175],[50,170]],['Feritină','ng/mL',[30,400],[13,150]],
['TSH','µUI/mL',[.4,4],[.4,4]],['FT4','ng/dL',[.9,1.7],[.9,1.7]],['Vitamina D (25-OH)','ng/mL',[30,100],[30,100]],['Vitamina B12','pg/mL',[200,900],[200,900]],['Proteina C reactivă (CRP)','mg/L',[null,5],[null,5]],['VSH','mm/h',[null,15],[null,20]],['INR','',[.8,1.2],[.8,1.2]],['PSA total','ng/mL',[null,4],[null,null]],
['Neutrofile %','%',[50,70],[50,70]],['Limfocite %','%',[20,40],[20,40]],['Monocite %','%',[3,12],[3,12]],['Eozinofile %','%',[0,5],[0,5]],['Bazofile %','%',[0,1],[0,1]],
['Neutrofile (abs.)','10⁹/L',[3,7],[3,7]],['Limfocite (abs.)','10⁹/L',[0.8,4],[0.8,4]],['Monocite (abs.)','10⁹/L',[0.12,1.2],[0.12,1.2]],['Eozinofile (abs.)','10⁹/L',[0,0.7],[0,0.7]],['Bazofile (abs.)','10⁹/L',[0,0.1],[0,0.1]],
['VEM (MCV)','fL',[81,103],[81,103]],['HEM (MCH)','pg',[27,35],[27,35]],['CHEM (MCHC)','g/dL',[32,36],[32,36]],
['eGFR (CKD-EPI)','mL/min/1,73m²',[90,null],[90,null]],['Albumină urinară','mg/L',[null,20],[null,20]],['Creatinină urinară','mg/dL',[40,278],[40,278]]];
const labDef=(name,sx)=>{const e=LABS.find(x=>x[0]===name);if(!e)return null;const r=sx==='F'?e[3]:e[2];return{u:e[1],lo:r[0],hi:r[1]}},
labFlag=x=>{const v=+x.v;if(!Number.isFinite(v))return null;if(x.lo!=null&&x.lo!==''&&v<+x.lo)return'L';if(x.hi!=null&&x.hi!==''&&v>+x.hi)return'H';return'N'},
labRef=x=>x.lo!=null&&x.lo!==''&&x.hi!=null&&x.hi!==''?`${x.lo}–${x.hi}`:x.hi!=null&&x.hi!==''?`< ${x.hi}`:x.lo!=null&&x.lo!==''?`> ${x.lo}`:'';
const DOCK={analiza:'Analize',trimitere:'Bilet de trimitere',reteta:'Rețetă',scrisoare:'Scrisoare medicală',imagistica:'Imagistică / ecografie',externare:'Externare',altul:'Alt document'},
REFS={de:['De programat','mid'],pr:['Programat','due'],ef:['Efectuat','good'],ex:['Expirat','hot']};

/* ===== src/ui.js ===== */
/* Tensiunea Mea · ajutoare UI: dialog, toast, grafice SVG */
function toast(msg,undo){document.querySelector('.toast')?.remove();const t=document.createElement('div');t.className='toast';t.innerHTML=`<span>${esc(msg)}</span>`+(undo?'<button>Anulează</button>':'');document.body.appendChild(t);
 if(undo)t.querySelector('button').onclick=()=>{t.remove();undo()};clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),undo?6000:2600)}
const snapData=()=>JSON.stringify(data),restoreData=j=>{const o=JSON.parse(j);Object.keys(data).forEach(k=>delete data[k]);Object.assign(data,o);if(!P())setPid(data.patients[0]?.id||null);save()};
function ask(title,fields,cb,okText='Salvează',cancelText='Anulează',init){const d=document.createElement('dialog');
 const f=x=>{const v=x.v??'';if(x.t==='select')return`<label class="${x.w?'w':''}">${x.l}<select name="${x.n}">${x.o.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  if(x.t==='area')return`<label class="w">${x.l}<textarea name="${x.n}" rows="2">${esc(v)}</textarea></label>`;
  if(x.t==='tags')return`<div class="w"><small class="mu">${x.l}</small><div class="seg dseg tags" style="margin-top:6px">${TAGS.map(([k,n])=>`<label class="dchk"><input type="checkbox" name="tg_${k}"${(v||[]).includes(k)?' checked':''}><span>${n}</span></label>`).join('')}</div></div>`;
  if(x.t==='days')return`<div class="w"><small class="mu">${x.l}</small><div class="seg dseg" style="margin-top:6px">${DORD.map(i=>`<label class="dchk"><input type="checkbox" name="d${i}"${(v||[0,1,2,3,4,5,6]).includes(i)?' checked':''}><span>${DOWN[i]}</span></label>`).join('')}</div></div>`;
  if(x.t==='times'){const a=v||[];return`<div class="w"><small class="mu">${x.l}</small><div class="tms">${[0,1,2,3,4,5].map(i=>`<input type="time" name="t${i}" value="${a[i]||''}">`).join('')}</div></div>`}
  if(x.t==='file')return`<label class="w">${x.l}<input type="file" name="${x.n}" multiple></label>`;
  if(x.t==='check')return`<label class="w ckl"><input type="checkbox" name="${x.n}"${v?' checked':''}> <span>${x.l}</span></label>`;
  return`<label class="${x.w?'w':''}">${x.l}<input name="${x.n}" type="${x.t||'text'}" value="${esc(v)}"${x.step?` step="${x.step}"`:''}${x.min!=null?` min="${x.min}"`:''}${x.max!=null?` max="${x.max}"`:''}${x.im?` inputmode="${x.im}"`:''}${x.ph?` placeholder="${esc(x.ph)}"`:''}${x.req?' required':''}${x.list?` list="dl_${x.n}" autocomplete="off"`:''}>${x.list?`<datalist id="dl_${x.n}">${x.list.map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`:''}</label>`};
 d.innerHTML=`<form method="dialog"><h2>${esc(title)}</h2><div class="form">${fields.map(f).join('')}</div><div class="acts"><button type="button" class="btn s" value="x">${esc(cancelText)}</button><button class="btn">${okText}</button></div></form>`;
 document.body.appendChild(d);d.showModal();d.querySelector('[value=x]').onclick=()=>{d.close();d.remove()};
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),v=Object.fromEntries(fd);v.days=DORD.filter(i=>fd.has('d'+i));fields.filter(x=>x.t==='file').forEach(x=>v[x.n]=fd.getAll(x.n).filter(f=>f&&f.size));v.times=[...new Set([0,1,2,3,4,5].map(i=>fd.get('t'+i)).filter(Boolean))].sort();
  fields.filter(x=>x.t==='check').forEach(x=>v[x.n]=fd.has(x.n));if(cb(v)===false)return;d.close();d.remove()};d.addEventListener('close',()=>d.remove());if(init)init(d)}
/* ---- grafice ---- */
const nice=(a,b)=>[Math.floor(a/10)*10,Math.ceil(b/10)*10];
function lineSvg({series,x0,x1,lines=[],y0,y1,h=230,xl=[],vl=[],xfmt,xlab}){const W=380,L=34,R=8,T=12,B=26,all=series.flatMap(s=>s.pts.map(p=>p[1])).concat(lines.map(l=>l.y));
 if(!all.length)return'';let[a,b]=nice(Math.min(...all)-4,Math.max(...all)+4);if(y0!=null)a=y0;if(y1!=null)b=y1;const X=x=>L+(x-x0)/Math.max(1,x1-x0)*(W-L-R),Y=y=>T+(1-(y-a)/(b-a))*(h-T-B);
 let s=`<svg viewBox="0 0 ${W} ${h}" class="ch" role="img">`;const st=b-a>80?20:10;for(let y=Math.ceil(a/st)*st;y<=b;y+=st)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(y)}" y2="${Y(y)}" class="gl"/><text x="${L-6}" y="${Y(y)+4}" text-anchor="end" class="tl">${y}</text>`;
 xl.forEach(([x,t],i)=>{s+=`<text x="${X(x)}" y="${h-8}" text-anchor="${i===0?'start':i===xl.length-1?'end':'middle'}" class="tl">${esc(t)}</text>`});
 vl.forEach(([x,t])=>{s+=`<line x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${h-B}" class="vl"/><text x="${X(x)+3}" y="${T+9}" class="tl vt">${esc(t)}</text>`});
 lines.forEach(l=>{s+=`<line x1="${L}" x2="${W-R}" y1="${Y(l.y)}" y2="${Y(l.y)}" stroke="${l.c}" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W-R}" y="${Y(l.y)-4}" text-anchor="end" class="tl" fill="${l.c}">${esc(l.t||'')}</text>`});
 series.forEach(se=>{if(se.line&&se.pts.length>1)s+=`<polyline fill="none" stroke="${se.c}" stroke-width="${se.w||2}" stroke-opacity="${se.o||.55}" stroke-linejoin="round" points="${se.pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}"/>`;
  const r=se.pts.length>120?2.2:se.r||4;se.pts.forEach(p=>{s+=`<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${r}" fill="${p[2]||se.c}" opacity="${se.po||1}"><title>${esc(p[3]||'')}</title></circle>`})});
 return s+'</svg>'}
const xTicks=(from,to,n=5)=>{const a=dts(from).getTime(),b=dts(to,'23:59').getTime(),o=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;o.push([t,fmtS(addD(from,Math.round((t-a)/864e5)))])}return o};
function bpChart(a,p,from,to){const t=tgt(p),x0=dts(from).getTime(),x1=dts(to,'23:59').getTime(),pt=x=>bpAt(x).getTime(),tt=x=>`${fmtD(x.date)} ${x.time} · ${x.sys}/${x.dia}`+(x.pulse?` · puls ${x.pulse}`:'');
 return lineSvg({x0,x1,xl:xTicks(from,to),lines:[{y:t.sys,c:'#16a37a',t:'țintă '+t.sys},{y:t.dia,c:'#16a37a',t:'țintă '+t.dia}],series:[{c:'#e5484d',line:1,pts:a.map(x=>[pt(x),x.sys,catOf(x.sys,x.dia).c,'Sistolică '+tt(x)])},{c:'#4f8cff',line:1,r:3,po:.85,pts:a.map(x=>[pt(x),x.dia,catOf(x.sys,x.dia).c,'Diastolică '+tt(x)])}]})}
function pulseChart(a,from,to){const b=a.filter(x=>+x.pulse);return lineSvg({x0:dts(from).getTime(),x1:dts(to,'23:59').getTime(),xl:xTicks(from,to),series:[{c:'#d946a8',line:1,pts:b.map(x=>[bpAt(x).getTime(),+x.pulse,null,`${fmtD(x.date)} ${x.time} · puls ${x.pulse}`])}],h:170})}
function hourChart(a,p){const sl=new Map();data.meds.filter(m=>m.pid===p&&!m.prn).forEach(m=>(m.times||[]).forEach(t=>sl.set(t,(sl.get(t)||0)+1)));
 return lineSvg({x0:0,x1:1440,xl:[0,4,8,12,16,20,24].map(h=>[h*60,h+':00']),vl:[...sl.keys()].map(t=>[mins(t),t]),series:[{c:'#e5484d',pts:a.map(x=>[mins(x.time),x.sys,catOf(x.sys,x.dia).c,`${fmtD(x.date)} ${x.time} · ${x.sys}/${x.dia}`])}]})}
const chip=c=>`<span class="chip" style="background:${c.c}22;color:${c.c}">${esc(c.n)}</span>`,
bpChip=x=>chip(catOf(x.sys,x.dia)),
pctCls=p=>p==null?'':p>=90?'ok':p>=75?'':'er',
bar=(p,c)=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p||0))}%;${c?'background:'+c:''}"></i></div>`,
ago=(d,t)=>{const m=Math.round((Date.now()-dts(d,t).getTime())/6e4);if(m<1)return'chiar acum';if(m<60)return`acum ${m} min`;if(m<1440)return`acum ${Math.floor(m/60)} h`;const z=Math.floor(m/1440);return z===1?'ieri':`acum ${z} zile`},
dl=(name,txt,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},500)},
csvq=v=>'"'+String(v??'').replace(/"/g,'""')+'"';

/* ===== src/screens.js ===== */
/* Tensiunea Mea · ecrane: Acasă, Măsurare, Istoric, Pastile, Setări */
const ARM={st:'brațul stâng',dr:'brațul drept'},POS={sed:'șezând',cul:'culcat',pic:'în picioare'},
NAV=[['home','Acasă'],['add','Tensiune'],['meds','Pastile'],['life','Activitate'],['food','Mâncare și meniu'],['dosar','Dosar'],['rep','Rapoarte'],['set','Setări']],
IC=p=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`,
ICON={menu:IC('<path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/>'),food:IC('<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M16 3c-2 2-2 7 0 9v9"/>'),life:IC('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),dosar:IC('<path d="M4 4h10l6 6v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M14 4v6h6"/><path d="M9 15h6M12 12v6"/>'),home:IC('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),add:IC('<path d="M12 21s-7-4.4-9.3-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.3 12C19 16.6 12 21 12 21z"/><path d="M7 12h3l1.5-2.5 2 5 1.5-2.5H17"/>'),hist:IC('<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'),meds:IC('<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.5 8.2l5 7.6" transform="rotate(0)"/>'),rep:IC('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),set:IC('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')};
let histMode='bp',histDays=30,planDate=today(),snaps=[],snapsKey='',stor=null,healthRes=null;
const DISC='Aplicația ajută la ținerea evidenței și nu înlocuiește medicul. Nu schimba tratamentul pe baza ei fără acordul medicului. · V7.41.0',
CRISIS='Valoare foarte mare (≥ 180/120 mmHg). Stai jos, liniștit, și măsoară din nou după 5 minute. Dacă valoarea se menține sau ai dureri în piept, lipsă de aer, slăbiciune, tulburări de vorbire sau de vedere, sună la 112. Anunță medicul.';
const onboard=()=>`<div class="card"><h2>Bun venit 👋</h2><p class="mu" style="margin-top:0">Adaugă primul pacient (tu sau o rudă). Poți avea mai mulți pacienți, fiecare cu propriile măsurători, pastile și rapoarte. Datele rămân doar pe acest telefon.</p><form id="pf" class="form"><label>Prenume<input name="first" required placeholder="ex. Maria"></label><label>Nume<input name="last" placeholder="ex. Popescu"></label><label>Sex<select name="sex"><option value="">—</option><option value="M">Masculin</option><option value="F">Feminin</option></select></label><label>Data nașterii<input name="born" type="date"></label><label>Înălțime (cm)<input name="height" type="number" inputmode="numeric"></label><label>Greutate (kg)<input name="weight" type="number" step="0.1" inputmode="decimal"></label><label>Țintă sistolică<input name="sys" type="number" value="130" min="90" max="180" inputmode="numeric"></label><label>Țintă diastolică<input name="dia" type="number" value="80" min="50" max="110" inputmode="numeric"></label><div class="w"><button class="btn">Începe</button></div></form><small class="mu" style="display:block;margin-top:10px">${DISC}</small></div>`;
const doseRows=(sl,d)=>sl.length?sl.map(s=>{const st=state(s),[lb,cl]=ST[st],k=`${s.m.id}|${s.t}|${s.d}`,i=intakeOf(s);
 return`<div class="row dose ${st}"><div class="tm">${s.t}</div><span style="flex:1;min-width:0">${esc(s.m.name)} <small>${esc(s.m.dose||'')}${i&&i.status==='taken'&&i.at&&i.at!==s.t?' · luată la '+i.at:''}</small></span>${st==='taken'||st==='skipped'?`<span class="chip ${cl}">${lb}</span><button class="btn s m" data-unset="${k}">↺</button>`:st==='na'?'<small>înainte de început</small>':`<span class="chip ${cl}">${lb}</span><button class="btn m" data-take="${k}">Luată</button><button class="btn s m" data-skip="${k}">Sar</button>`}</div>`}).join(''):'<div class="empty">Nicio doză programată în această zi.</div>';
const bpRow=(x,ed=true)=>`<div class="row"><div><b class="big2" style="color:${catOf(x.sys,x.dia).c}">${x.sys}/${x.dia}</b> ${bpChip(x)}<small>${fmtD(x.date)} ${x.time}${x.pulse?' · puls '+x.pulse:''} · ${ARM[x.arm]||''} · ${POS[x.pos]||''}${tagRow(x)}${x.note?' · '+esc(x.note):''}</small></div>${ed?`<div class="ac"><button class="btn s m" data-ebp="${x.id}">Editează</button><button class="btn d" data-dbp="${x.id}" aria-label="Șterge">✕</button></div>`:''}</div>`;
const spark=(a,w=220,h=56)=>{if(a.length<2)return'';const mn=Math.min(...a),mx=Math.max(...a),X=i=>i/(a.length-1)*w,Y=v=>h-4-(v-mn)/Math.max(1,mx-mn)*(h-8);return`<svg class="spk" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${a.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}"/></svg>`};
const TS=()=>`<div class="seg tseg"><button class="${tab==='add'?'on':''}" data-go="add">Măsurare nouă</button><button class="${tab==='hist'?'on':''}" data-go="hist">Istoric</button></div>`;
const V={
home(){if(!P())return onboard();const a=pbp(pid),last=a.slice(-1)[0],t=today(),w=pbp(pid,addD(t,-6),t),ws=bpStats(w,pid),ad=adh(pid,addD(t,-6),t),sl=slotsOn(pid,t),nm=pbp(pid,t,t).length,prn=data.meds.filter(m=>m.pid===pid&&m.prn);
 const hot=last&&isCrisis(last)&&Date.now()-bpAt(last)<864e5;
 const ls=lowStock(pid),up=upcoming(pid).filter(u=>(dts(u.date)-dts(t))/864e5<=14),trd=data.docs.filter(d=>d.pid===pid&&d.kind==='trimitere'&&refState(d)==='de').length;

 const tl=[['add','Tensiune',last?last.sys+'/'+last.dia:'Măsoară','#0a6a8a'],['meds','Pastile',sl.length?sl.length+' azi':'—','#7c4dcc'],['life','Activitate',wstats(pid,addD(t,-6),t).actMin+' min / 7 zile','#16a37a'],['food','Mâncare și meniu',(n=>n?n+(n===1?' masă azi':' mese azi')+' · plan':'Mese, plan, frigider')(data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.date===t).length),'#d97706'],['dosar','Dosar',(n=>n===1?'1 document':n+' documente')(data.docs.filter(d=>d.pid===pid).length),'#e0791f'],['rep','Rapoarte','PDF și grafice','#c2410c']];
 return`${scoreCard()}${trendCards()}${docCard()}${apptHome()}${recentTimeline()}${trd?`<div class="warn">🏥 ${trd} ${trd===1?'bilet de trimitere':'bilete de trimitere'} de programat <button class="btn s m" data-go="dosar" data-dt="doc">Vezi</button></div>`:''}<div class="tiles">${tl.map(([k,n,s,c])=>`<button class="tile" data-go="${k}" style="background:linear-gradient(150deg,${c},${c}cc)"><span class="tic">${ICON[k]}</span><b>${n}</b><small>${esc(s)}</small></button>`).join('')}</div>${hot?`<div class="warn hot">${CRISIS}</div>`:''}${backupDue()?`<div class="warn bk ${bAge()==null||bAge()>=14?'bkr':''}">💾 ${data.lastBackup?'Ultimul backup: acum '+bAge()+' zile.':'Nu ai făcut încă niciun backup.'} Fă unul acum și salvează-l în Fișiere / iCloud Drive. <button class="btn s m" data-act="backupfull">Backup acum</button></div>`:''}${ls.length?`<div class="warn">💊 ${ls.map(x=>`${esc(x.m.name)}: ${x.m.stock} rămase${x.m.prn?'':' (~'+x.days+' zile)'}`).join(' · ')}. Reînnoiește rețeta din timp.</div>`:''}
${todayCard()}${famCard()}
<div class="hero">${last?`<small>Ultima măsurătoare · ${ago(last.date,last.time)}</small><b>${last.sys}/${last.dia} <em>mmHg</em></b><div><span class="hchip">${esc(catOf(last.sys,last.dia).n)}</span>${last.pulse?`<span>♥ ${last.pulse} bpm</span>`:''}<span>${fmtD(last.date)} ${last.time}</span></div>${spark(a.slice(-14).map(x=>x.sys))}`:`<small>Încă nicio măsurătoare</small><b>—/—</b><div><span>Apasă „Măsurare” ca să adaugi prima valoare.</span></div>`}</div>
<div class="grid"><div class="card kpi"><small>Media 7 zile</small><b>${ws.n?r0(ws.sys)+'/'+r0(ws.dia):'—'}</b></div><div class="card kpi"><small>Sub țintă (7 zile)</small><b class="${ws.n&&ws.inT/ws.n>=.7?'ok':''}">${ws.n?r0(ws.inT/ws.n*100)+'%':'—'}</b></div><div class="card kpi"><small>Pastile luate (7 zile)</small><b class="${pctCls(ad.pct)}">${ad.exp?r0(ad.pct)+'%':'—'}</b></div><div class="card kpi"><small>Măsurători azi</small><b>${nm}</b></div></div>
${weekCard()}${lifeCard()}<div class="card"><h2>Ultimele măsurători</h2>${a.length?a.slice(-5).reverse().map(x=>bpRow(x,false)).join(''):'<div class="empty">Nicio măsurătoare.</div>'}<div class="acts2"><button class="btn s" data-go="hist">Tot istoricul</button><button class="btn s" data-go="rep">Rapoarte</button><button class="btn s" data-emerg="1">🆘 Card urgență</button></div></div>
<small class="mu">${DISC}</small>`},
add(){if(!P())return onboard();return`<div class="card bpcam"><h2>📷 Citește din poză</h2><p class="mu" style="margin-top:0">Fotografiază ecranul tensiometrului, cu cifrele drepte și fără reflexii. Valorile se completează singure, tu le verifici și salvezi.</p><div class="acts2"><label class="btn bpc-big">📷 Fă o poză<input type="file" id="bpCam" accept="image/*" capture="environment" hidden></label><label class="btn s bpc-big">🖼 Din galerie<input type="file" id="bpGal" accept="image/*" hidden></label></div><div id="bpMsg" class="bpmsg" hidden></div></div>
<div class="card"><h2>Măsurare nouă · ${esc(P().name)}</h2><form id="bf" class="form"><label>Sistolică (mare)<input name="sys" type="number" inputmode="numeric" min="50" max="300" required class="bigin" autofocus></label><label>Diastolică (mică)<input name="dia" type="number" inputmode="numeric" min="30" max="200" required class="bigin"></label><label>Puls (opțional)<input name="pulse" type="number" inputmode="numeric" min="20" max="250"></label><label>Data<input name="date" type="date" value="${today()}" required></label><label>Ora<input name="time" type="time" value="${nowT()}" required></label>
<label>Braț<select name="arm"><option value="st">Stâng</option><option value="dr">Drept</option></select></label><label>Poziție<select name="pos"><option value="sed">Șezând</option><option value="cul">Culcat</option><option value="pic">În picioare</option></select></label><div class="w"><small class="mu">Ce s-a întâmplat înainte? (opțional)</small><div class="seg dseg tags" style="margin-top:6px">${TAGS.map(([k,n])=>`<label class="dchk"><input type="checkbox" name="tg_${k}"><span>${n}</span></label>`).join('')}</div></div><label class="w">Notă (opțional)<input name="note" placeholder="ex. după plimbare"></label><details class="w"><summary>A doua măsurătoare (se salvează media)</summary><div class="form"><label>Sistolică 2<input name="sys2" type="number" inputmode="numeric" min="50" max="300"></label><label>Diastolică 2<input name="dia2" type="number" inputmode="numeric" min="30" max="200"></label><label>Puls 2<input name="pulse2" type="number" inputmode="numeric" min="20" max="250"></label></div></details><div id="pv" class="w pv">Introdu valorile ca să vezi încadrarea.</div><div class="w"><button class="btn">Salvează măsurătoarea</button></div></form></div>
<div class="card"><h2>Cum măsori corect</h2><div class="ins"><div class="in2"><i>1</i><span>Stai jos 5 minute, liniștit, fără să vorbești.</span></div><div class="in2"><i>2</i><span>Spatele sprijinit, picioarele pe podea, brațul la nivelul inimii.</span></div><div class="in2"><i>3</i><span>Fără cafea, fumat sau efort cu 30 de minute înainte.</span></div><div class="in2"><i>4</i><span>Măsoară de 2 ori la 1–2 minute distanță și notează ambele valori sau media.</span></div></div></div>`},
hist(){if(!P())return onboard();const f=histDays?addD(today(),-(histDays-1)):'0000-00-00',t=today(),a=pbp(pid,f,t).reverse(),ins=data.intakes.filter(i=>i.pid===pid&&i.date>=f&&i.date<=t).sort((x,y)=>(y.date+(y.at||'')).localeCompare(x.date+(x.at||'')));
 const seg=`<div class="seg sc"><button class="${histMode==='bp'?'on':''}" data-hm="bp">Tensiune</button><button class="${histMode==='in'?'on':''}" data-hm="in">Pastile luate</button></div> <div class="seg sc" style="margin-top:8px">${[[7,'7 zile'],[30,'30 zile'],[90,'90 zile'],[0,'Tot']].map(([d,n])=>`<button class="${histDays===d?'on':''}" data-hd="${d}">${n}</button>`).join('')}</div>`;
 if(histMode==='bp')return`<div class="card">${seg}<div class="sumline"><span>${a.length} măsurători</span>${a.length?`<span>medie ${r0(avg(a.map(x=>x.sys)))}/${r0(avg(a.map(x=>x.dia)))}</span>`:''}</div>${a.map(x=>bpRow(x)).join('')||'<div class="empty">Nicio măsurătoare în perioada aleasă.</div>'}</div>`;
 return`<div class="card">${seg}<div class="sumline"><span>${ins.length} înregistrări</span></div>${ins.map(i=>{const m=data.meds.find(x=>x.id===i.medId);return`<div class="row"><div>${esc(m?m.name:'(șters)')} <small>${esc(m?.dose||'')}</small><small>${fmtD(i.date)} · ${i.prn?'la nevoie'+(i.qty&&i.qty!==1?' · '+i.qty+' unități':''):'programat '+i.slot}${i.status==='taken'?' · luată la '+i.at:''}${i.note?' · '+esc(i.note):''}</small></div><div class="ac"><span class="chip ${i.status==='taken'?'good':'mid'}">${i.status==='taken'?'Luată':'Sărită'}</span><button class="btn d" data-din="${i.id}" aria-label="Șterge">✕</button></div></div>`}).join('')||'<div class="empty">Nicio înregistrare.</div>'}</div>`},
meds(){if(!P())return onboard();const ms=data.meds.filter(m=>m.pid===pid),t=today(),cur=ms.filter(m=>!m.prn&&(!m.end||m.end>=t)),by={};
 cur.forEach(m=>(m.times||[]).forEach(h=>(by[h]=by[h]||[]).push(m)));const hrs=Object.keys(by).sort(),sl=slotsOn(pid,planDate);
 const dn=m=>!m.days||m.days.length===0||m.days.length===7?'zilnic':DORD.filter(i=>m.days.includes(i)).map(i=>DOWN[i]).join(', ');
 return`<div class="card"><h2>🕒 Orar: ce pastile la ce oră</h2>${hrs.map(h=>`<div class="row"><div class="tm big">${h}</div><div style="flex:1">${by[h].map(m=>`<div>${esc(m.name)} <small style="display:inline">${esc(m.dose||'')}${dn(m)!=='zilnic'?' · '+dn(m):''}</small></div>`).join('')}</div></div>`).join('')||'<div class="empty">Adaugă un medicament cu ore ca să apară orarul.</div>'}</div>
<div class="card"><h2>Plan pe zi</h2><div class="daynav"><button class="btn s m" data-pd="-1">‹</button><b>${planDate===t?'Azi':fmtD(planDate)} <small class="mu">${DOWN[dow(planDate)]}</small></b><button class="btn s m" data-pd="1">›</button>${planDate!==t?'<button class="btn s m" data-pd="0">Azi</button>':''}</div>${doseRows(sl,planDate)}</div>
<div class="card"><h2>Medicamente <button class="btn m" data-med="new" style="float:right">＋ Adaugă</button></h2>${ms.map(m=>`<div class="row"><div><b>${esc(m.name)}</b> ${esc(m.dose||'')}${m.prn?' <span class="chip mid">la nevoie</span>':''}${m.end&&m.end<t?' <span class="chip">oprit</span>':''}<small>${m.prn?'doză la nevoie':(m.times||[]).join(' · ')+' · '+dn(m)}</small>${m.stock!=null&&m.stock!==''?`<small>Rămase: <b>${m.stock}</b> pastile${stockDays(m)!=null?` · ajung ~${stockDays(m)} zile (până la ${fmtD(addD(t,stockDays(m)))})`:''}</small>`:''}<small>din ${fmtD(m.start)}${m.end?' până la '+fmtD(m.end):''}${m.note?' · '+esc(m.note):''}</small></div><div class="ac"><button class="btn s m" data-med="${m.id}">Editează</button><button class="btn d" data-dmed="${m.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Niciun medicament adăugat.</div>'}</div>
<div class="card"><h2>🔔 Memento în Calendar</h2><p class="mu" style="margin-top:0">iPhone nu permite notificări locale pentru aplicații web fără server. Exportă pastilele și măsurătorile ca evenimente repetate cu alarmă și deschide fișierul .ics în Calendar.</p><button class="btn" data-ics="1">Exportă .ics</button></div>`},
set(){Store.list().then(l=>{const j=JSON.stringify(l);if(j!==snapsKey){snapsKey=j;snaps=l;if(tab==='set')render()}});if(!stor)Store.estimate().then(e=>{stor=e;if(tab==='set')render()});const sc=Store.getSec(),nt=Store.notes(),SL={none:'Fără blocare',pass:'Parolă + criptare',face:'Face ID'};
 return`<div class="card"><h2>👥 Pacienți <button class="btn m" data-pat="new" style="float:right">＋ Adaugă</button></h2>${data.patients.map(p=>`<div class="row"><div><b>${esc(p.name)}</b>${p.id===pid?' <span class="chip good">activ</span>':''}<small>${p.born?'născut '+fmtD(p.born)+' · ':''}țintă ${p.sys||130}/${p.dia||80} · ${data.bp.filter(x=>x.pid===p.id).length} măsurători</small></div><div class="ac"><button class="btn s m" data-pat="${p.id}">Editează</button><button class="btn d" data-dpat="${p.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Niciun pacient.</div>'}</div>
<div class="card"><h2>🔐 Securitate</h2><div class="row"><span>Blocare<small>${sc.mode==='pass'?'datele sunt criptate (AES-256)':sc.mode==='face'?'acces cu Face ID, parolă de rezervă':'oricine deschide aplicația vede datele'}</small></span><b>${SL[sc.mode]}</b></div>
${sc.mode==='none'?'<div class="acts2"><button class="btn" data-sec="pass">Activează parola</button><button class="btn s" data-sec="face">Activează Face ID</button></div>':`<div class="acts2">${sc.mode==='pass'?'<button class="btn s" data-sec="chg">Schimbă parola</button>':''}<button class="btn s" data-sec="lock">Blochează acum</button><button class="btn d" data-sec="off">Dezactivează</button></div><label style="margin-top:12px">Blocare automată<select id="lockafter">${[[0,'imediat ce ieși din aplicație'],[30,'după 30 de secunde'],[60,'după 1 minut'],[300,'după 5 minute'],[-1,'niciodată']].map(([v,n])=>`<option value="${v}"${sc.lockAfter===v?' selected':''}>${n}</option>`).join('')}</select></label>`}
<small class="mu" style="display:block;margin-top:10px">Datele medicale sunt sensibile: activează blocarea. Parola criptează datele (fără ea nu le poți citi, deci păstrează backup JSON). Face ID blochează accesul, dar nu criptează. Necesită HTTPS (GitHub Pages) și iOS 16+.</small></div>
<div class="card"><h2>💾 Stocare și integritate</h2><div class="row"><span>Stocare persistentă<small>cere browserului să nu șteargă datele</small></span><b class="${stor&&stor.persisted?'ok':'er'}">${stor?(stor.persisted?'Da':'Nu'):'…'}</b></div><div class="row"><span>Spațiu folosit</span><b>${stor?(stor.usage/1024).toFixed(0)+' KB':'…'}</b></div><div class="acts2"><button class="btn" data-sec="health">Verifică stocarea</button><button class="btn s" data-sec="persist">Cere stocare persistentă</button></div>${healthRes?healthRes.map(r=>`<div class="row"><span>${r.ok===true?'✅':r.ok===false?'❌':'ℹ️'} ${esc(r.l||'')}<small>${esc(r.d||'')}</small></span></div>`).join(''):''}${nt.length?`<div class="warn" style="margin-top:10px">${nt.map(esc).join('<br>')}</div>`:''}</div>
<div class="card"><h2>🕘 Instantanee automate</h2><small class="mu">Unul pe zi, ultimele 20. Conțin datele, nu și pozele. Se creează și înainte de import sau restaurare.</small>${snaps.map(s=>`<div class="row"><div>${esc(s.label)} · ${new Date(s.savedAt).toLocaleString('ro-RO')}<small>${s.n??'?'} pacienți${s.enc?' · criptat':''}</small></div><button class="btn s m" data-snap="${esc(s.k)}">Restaurează</button></div>`).join('')||'<div class="empty">Niciun instantaneu încă.</div>'}</div>
${spSettings()}${dataCard()}<div class="card"><h2>Import și export</h2><div class="acts2"><button class="btn s" data-act="backup">Doar datele (fără poze)</button><label class="btn s" style="cursor:pointer">Importă backup<input id="imp" type="file" accept=".json,application/json" hidden></label><label class="btn s" style="cursor:pointer">Importă tensiuni din CSV<input id="csvf" type="file" accept=".csv,text/csv,text/plain" hidden></label></div><small class="mu" style="display:block;margin-top:8px">CSV: coloane data, ora, sistolică, diastolică, puls (cu sau fără antet). Aplicația spune ce a găsit înainte să importe. <b>Nu urca backup-ul pe GitHub.</b></small></div>
<div class="card"><h2>Aspect</h2><div class="acts2"><button class="btn s" id="theme2">🌓 Schimbă tema</button></div><small class="mu" style="display:block;margin-top:10px">${DISC} În caz de urgență sună la 112.</small><small class="mu" style="display:block;margin-top:6px">Sănătate · V5.3.1 · date doar pe acest telefon</small></div>`}};

/* ===== src/dosar.js ===== */
/* Tensiunea Mea · Dosar medical: profil, indici, diagnostice, analize, documente (poze), consultații */
let docQ='',dosTab='sum',labSel='',labGrp='date',labRedo=false,vitSel='weight';const dUrls=[],
DT=[['prog','Programări'],['exp','Tipărește'],['sum','Rezumat'],['prof','Profil'],['time','Cronologie'],['idx','Indici'],['dx','Diagnostice'],['lab','Analize'],['doc','Documente'],['vis','Consultații'],['prev','Prevenție']],
BLOOD=['','0 (I) Rh+','0 (I) Rh−','A (II) Rh+','A (II) Rh−','B (III) Rh+','B (III) Rh−','AB (IV) Rh+','AB (IV) Rh−'];
const kv=(l,v)=>v?`<div class="row"><span class="mu">${l}</span><b style="white-space:normal;text-align:right">${esc(v)}</b></div>`:'',
sexL=s=>SEX[s]||'';
function hydrate(){dUrls.splice(0).forEach(u=>URL.revokeObjectURL(u));document.querySelectorAll('img[data-th]').forEach(async im=>{try{const u=await Files.url(im.dataset.th,true);if(u){dUrls.push(u);im.src=u}}catch{}})}
const upcoming=p=>{const t=today(),o=[];data.appts.filter(a=>a.pid===p&&!a.done&&a.date>=t).forEach(a=>o.push({date:a.date,time:a.time||'',title:(AK[a.kind]||AK.alta)[0]+' '+a.title,sub:[a.place,a.doctor].filter(Boolean).join(' · '),aid:a.id}));data.docs.filter(d=>d.pid===p&&d.kind==='trimitere'&&d.appt&&d.appt>=t&&d.refst!=='ef').forEach(d=>o.push({date:d.appt,time:d.apptT||'',title:'Programare: '+(d.spec||d.title),sub:d.doctor||''}));

 data.visits.filter(v=>v.pid===p&&v.planned&&v.date>=t).forEach(v=>o.push({date:v.date,time:v.time||'',title:'Vizită: '+(v.spec||v.doctor||'medic'),sub:v.doctor||''}));
 data.visits.filter(v=>v.pid===p&&!v.planned&&v.next&&v.next>=t).forEach(v=>o.push({date:v.next,time:'',title:'Control: '+(v.spec||v.doctor||'consultație'),sub:v.doctor||''}));return o.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))};
const refState=d=>d.refst==='ef'?'ef':d.valid&&d.valid<today()&&d.refst!=='pr'?'ex':d.refst||'de';
const DOS={
prof(){const p=P(),a=age(p),w=vlast(pid,'weight'),dxa=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat'),ms=data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=today())),filled=p.sex||p.born||p.height||p.doctor||p.blood;
 return`<div class="card"><h2>${esc(pname(p))} <button class="btn m" data-pat="${p.id}" style="float:right">Editează</button></h2>${filled?kv('Sex',sexL(p.sex))+kv('Data nașterii',p.born?fmtD(p.born)+(a!=null?` (${a} ani)`:''):'')+kv('Înălțime',p.height?p.height+' cm':'')+kv('Greutate',w?`${w.v} kg (${fmtD(w.date)})`:'')+kv('Grupa de sânge',p.blood)+kv('Medic de familie',[p.doctor,p.dphone].filter(Boolean).join(' · '))+kv('Asigurare',p.ins)+kv('Contact de urgență',[p.ec,p.ecp].filter(Boolean).join(' · ')):'<div class="empty">Completează profilul (sex, data nașterii, înălțime, greutate) ca să se calculeze indicii de sănătate.</div>'}</div>
${p.allergies?`<div class="warn hot">⚠ Alergii / intoleranțe: ${esc(p.allergies)}</div>`:''}
<div class="card"><h2>Afecțiuni active</h2>${dxa.map(x=>`<div class="row"><span>${esc(x.name)}${x.code?` <small style="display:inline">(${esc(x.code)})</small>`:''}<small>${x.date?'din '+fmtD(x.date):''}</small></span></div>`).join('')||'<div class="empty">Niciun diagnostic activ. Adaugă din fila Diagnostice.</div>'}</div>
<div class="card"><h2>Tratament curent</h2>${ms.map(m=>`<div class="row"><span>${esc(m.name)} <small style="display:inline">${esc(m.dose||'')}</small><small>${(m.times||[]).join(' · ')}</small></span></div>`).join('')||'<div class="empty">Niciun medicament activ.</div>'}</div>
<div class="card"><h2>🆘 Fișă de urgență</h2><p class="mu" style="margin-top:0">O pagină cu datele esențiale (alergii, afecțiuni, tratament, contacte). Util la medic sau la UPU.</p><div class="acts2"><button class="btn" data-pdf="emerg">Descarcă PDF</button></div></div>`},
idx(){const o=indices(pid),k=VK[vitSel],pts=vall(pid,vitSel);let ch='';
 if(pts.length){const f=pts[0].date,t=pts.length>1?pts[pts.length-1].date:addD(f,1);ch=lineSvg({x0:dts(f).getTime(),x1:dts(t,'23:59').getTime(),xl:xTicks(f,t),h:200,series:[{c:'#0a6a8a',line:1,r:4,o:.7,pts:pts.map(x=>[dts(x.date,x.time||'12:00').getTime(),+x.v,'#0a6a8a',`${fmtD(x.date)} · ${x.v} ${k[1]}`])}]})}
 return`<div class="grid">${o.items.map(i=>`<div class="card kpi"><small>${i.n}</small><b>${i.v} <small style="display:inline">${i.u}</small></b>${i.c?`<span class="chip ${i.c[1]}" style="margin:6px 0 0">${i.c[0]}</span>`:''}${i.note?`<small style="display:block;margin-top:6px">${i.note}</small>`:''}</div>`).join('')}</div>${o.items.length?'':`<div class="card"><div class="empty">Pentru indici, completează în Profil: sex, data nașterii, înălțime și greutate (și talia, dacă o știi).</div></div>`}
<div class="card"><h2>Măsurători corporale <button class="btn m" data-vit="new" style="float:right">＋ Adaugă</button></h2><div class="seg sc">${Object.entries(VK).map(([a,b])=>`<button class="${vitSel===a?'on':''}" data-vk="${a}">${b[0]}</button>`).join('')}</div><div style="margin-top:12px">${ch||'<div class="empty">Nicio înregistrare pentru această măsurătoare.</div>'}</div>${pts.slice(-6).reverse().map(x=>`<div class="row"><span><b>${x.v} ${k[1]}</b><small>${fmtD(x.date)} ${x.time||''}${x.note?' · '+esc(x.note):''}</small></span><button class="btn d" data-dvit="${x.id}" aria-label="Șterge">✕</button></div>`).join('')}</div><small class="mu">Indici orientativi pentru adulți. Nu înlocuiesc evaluarea medicului.</small>`},
dx(){const l=data.dx.filter(x=>x.pid===pid).sort((a,b)=>(a.status==='rezolvat')-(b.status==='rezolvat')||(b.date||'').localeCompare(a.date||''));
 return`<div class="card"><h2>Diagnostice <button class="btn m" data-dx="new" style="float:right">＋ Adaugă</button></h2><small class="mu">Introdu diagnosticele primite de la medic. Aplicația nu pune diagnostice.</small>${l.map(x=>`<div class="row"><div><b>${esc(x.name)}</b>${x.code?` <small style="display:inline">(${esc(x.code)})</small>`:''} <span class="chip ${x.status==='rezolvat'?'good':'mid'}">${x.status==='rezolvat'?'Rezolvat':'Activ'}</span><small>${x.date?fmtD(x.date):''}${x.doctor?' · '+esc(x.doctor):''}</small>${x.note?`<small>${esc(x.note)}</small>`:''}</div><div class="ac"><button class="btn s m" data-dx="${x.id}">Editează</button><button class="btn d" data-ddx="${x.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Niciun diagnostic.</div>'}</div>`},
lab(){const l0=data.labs.filter(x=>x.pid===pid),nRedo=l0.filter(x=>x.redo).length,l=labRedo?l0.filter(x=>x.redo):l0,names=[...new Set(l.map(x=>x.t))].sort(),dates=[...new Set(l.map(x=>x.date))].sort().reverse(),last=dates[0],out=l.filter(x=>x.date===last&&labFlag(x)!=='N'&&labFlag(x));
 const lr=x=>{const f=labFlag(x);return f==='H'?['↑ crescut','hot']:f==='L'?['↓ scăzut','hot']:f==='N'?['în limite','good']:['','']},row=x=>{const[tx,cl]=lr(x);return`<div class="row lrw${x.redo?' rd':''}"><label class="lck"><input type="checkbox" data-lredo="${x.id}"${x.redo?' checked':''} aria-label="De refăcut"></label><div><b>${esc(x.t)}</b><small>Referință ${labRef(x)||'—'} ${esc(x.u||'')}</small></div><div class="ac"><span><b>${x.v}</b> <small style="display:inline">${esc(x.u||'')}</small></span>${tx?`<span class="chip ${cl}">${tx}</span>`:''}<button class="btn s m" data-lab="${x.id}">✎</button><button class="btn d" data-dlab="${x.id}" aria-label="Șterge">✕</button></div></div>`};
 let trend='';if(labSel&&names.includes(labSel)){const pts=l.filter(x=>x.t===labSel&&Number.isFinite(+x.v)).sort((a,b)=>a.date.localeCompare(b.date)),f=pts[0].date,t=pts.length>1?pts[pts.length-1].date:addD(f,1),z=pts[pts.length-1],ln=[];if(z.lo!==''&&z.lo!=null)ln.push({y:+z.lo,c:'#16a37a',t:'min'});if(z.hi!==''&&z.hi!=null)ln.push({y:+z.hi,c:'#16a37a',t:'max'});
  trend=`<div class="card"><h2>${esc(labSel)}</h2>${lineSvg({x0:dts(f).getTime(),x1:dts(t,'23:59').getTime(),xl:xTicks(f,t),h:200,lines:ln,series:[{c:'#0a6a8a',line:1,pts:pts.map(x=>[dts(x.date,'12:00').getTime(),+x.v,labFlag(x)==='N'?'#16a37a':'#e5484d',`${fmtD(x.date)} · ${x.v} ${x.u||''}`])}]})}<small class="mu">Liniile verzi arată intervalul de referință. Punctele roșii sunt în afara lui.</small></div>`}
 return`<div class="card"><h2>Analize de laborator <button class="btn m" data-lab="new" style="float:right">＋ Adaugă</button></h2><small class="mu">Tastează valorile din buletin. Intervalele sunt orientative (adulți); fiecare laborator are ale lui, le poți edita.</small>
${names.length?`<label style="margin-top:10px">Arată după<select id="lsel"><option value="">Pe date de recoltare</option>${names.map(n=>`<option value="${esc(n)}"${labSel===n?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}</div>

<div class="card lctl"><div class="seg sc"><button class="${labGrp==='date'?'on':''}" data-lgrp="date">Grupat pe dată</button><button class="${labGrp==='tip'?'on':''}" data-lgrp="tip">Grupat pe tip</button></div>
<div class="acts2" style="margin:0 0 8px"><button class="btn s m" data-lall="all">☑ Bifează toate</button><button class="btn s m" data-lall="none">☐ Debifează toate</button><button class="btn s m" data-lall="out">⚠ Doar în afara limitelor</button></div>
<label class="chk2"><input type="checkbox" data-lrf${labRedo?' checked':''}> Arată doar analizele de refăcut <b>(${nRedo})</b></label>
<small class="mu">Bifează ✔ din stânga fiecărei analize pe care vrei să o refaci. Se debifează singure când adaugi o valoare mai nouă la același tip.</small>
<div class="acts2"><button class="btn" data-lpdf>📄 Listă PDF</button><button class="btn s" data-lcopy>📋 Copiază lista</button></div></div>
${out.length&&!labSel?`<div class="warn">Ultima analiză (${fmtD(last)}): ${out.length} ${out.length===1?'valoare în afara':'valori în afara'} intervalului: ${out.map(x=>esc(x.t)).join(', ')}. Discută cu medicul.</div>`:''}${trend}
${labSel?`<div class="card"><h2>Istoric</h2>${l.filter(x=>x.t===labSel).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>{const[tx,cl]=lr(x);return`<div class="row"><span>${fmtD(x.date)}<small>${esc(x.lab||'')}</small></span><div class="ac"><span><b>${x.v}</b> <small style="display:inline">${esc(x.u||'')}</small></span>${tx?`<span class="chip ${cl}">${tx}</span>`:''}<button class="btn s m" data-lab="${x.id}">✎</button><button class="btn d" data-dlab="${x.id}" aria-label="Șterge">✕</button></div></div>`}).join('')}</div>`:labGrp==='tip'?names.map(n=>`<div class="card"><h2>${esc(n)} <small class="mu" style="font-weight:500">${l.filter(x=>x.t===n).length} ${l.filter(x=>x.t===n).length===1?'rezultat':'rezultate'}</small></h2>${l.filter(x=>x.t===n).sort((a,b)=>b.date.localeCompare(a.date)).map(x=>{const[tx,cl]=lr(x);return`<div class="row lrw${x.redo?' rd':''}"><label class="lck"><input type="checkbox" data-lredo="${x.id}"${x.redo?' checked':''} aria-label="De refăcut"></label><span>${fmtD(x.date)}<small>${esc(x.lab||'')} · ref. ${labRef(x)||'—'}</small></span><div class="ac"><span><b>${x.v}</b> <small style="display:inline">${esc(x.u||'')}</small></span>${tx?`<span class="chip ${cl}">${tx}</span>`:''}<button class="btn s m" data-lab="${x.id}">✎</button><button class="btn d" data-dlab="${x.id}" aria-label="Șterge">✕</button></div></div>`}).join('')}</div>`).join('')||'<div class="card"><div class="empty">Nicio analiză.</div></div>':dates.map(d=>`<div class="card"><h2>${fmtD(d)} <small class="mu" style="font-weight:500">${esc([...new Set(l.filter(x=>x.date===d).map(x=>x.lab).filter(Boolean))].join(', '))}</small></h2><div class="acts2" style="margin:0 0 6px"><button class="btn s m" data-lall="d:${d}">${l.filter(x=>x.date===d).every(x=>x.redo)?'☐ Debifează tot':'☑ Bifează toată recoltarea'}</button></div>${l.filter(x=>x.date===d).map(row).join('')}</div>`).join('')||'<div class="card"><div class="empty">Nicio analiză introdusă.</div></div>'}`},
doc(){const ds=data.docs.filter(x=>x.pid===pid&&(!docQ||(x.title+' '+(x.note||'')+' '+(x.text||'')+' '+(x.doctor||'')+' '+(x.spec||'')).toLowerCase().includes(docQ.toLowerCase()))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')),tr=ds.filter(x=>x.kind==='trimitere'),up=upcoming(pid);
 const card=x=>`<div class="card"><h2 style="margin-bottom:6px">${esc(x.title)} <span class="chip mid">${DOCK[x.kind]||''}</span>${x.kind==='trimitere'?` <span class="chip ${REFS[refState(x)][1]}">${REFS[refState(x)][0]}</span>`:''}</h2><small class="mu">${x.date?fmtD(x.date):''}${x.doctor?' · '+esc(x.doctor):''}${x.kind==='trimitere'?[x.spec&&' · '+esc(x.spec),x.valid&&' · valabil până la '+fmtD(x.valid),x.appt&&' · programat '+fmtD(x.appt)+(x.apptT?' '+x.apptT:'')].filter(Boolean).join(''):''}</small>${x.note?`<p style="margin:6px 0">${esc(x.note)}</p>`:''}${x.text?`<details class="ocrd"${docQ?' open':''}><summary>📄 Text din document</summary><pre>${esc(x.text)}</pre></details>`:''}
 ${(x.files||[]).length?`<div class="thumbs">${x.files.map((f,i)=>f.pdf||f.gen?`<button class="th pdf" data-view="${x.id}|${i}">${f.pdf?'PDF':esc((f.ext||'fișier').toUpperCase())}<small>${esc(f.name)}</small></button>`:`<button class="th" data-view="${x.id}|${i}"><img data-th="${f.id}" alt="${esc(f.name)}"></button>`).join('')}</div>`:''}<div class="acts2"><button class="btn s m" data-doc="${x.id}">Editează / adaugă poze</button>${(x.files||[]).length?`<button class="btn s m" data-ocr="${x.id}">${x.text?'Citește din nou':'Citește textul'}</button>`:''}${x.text?`<button class="btn s m" data-dlabs="${x.id}">Valori → Analize</button>`:''}<button class="btn d" data-ddoc="${x.id}" aria-label="Șterge">✕</button></div></div>`;
 return`<div class="card"><h2>Documente <button class="btn m" data-doc="new" style="float:right">＋ Adaugă</button></h2><input id="dq" type="search" placeholder="Caută în documente (titlu sau text din poze)" value="${esc(docQ)}" style="margin:4px 0 10px"><p class="mu" style="margin:0 0 8px">Fotografiază sau alege din galerie: analize, bilete de trimitere, rețete, scrisori medicale, ecografii. Pozele se salvează <b>criptat, doar pe acest telefon</b>.</p>
 ${up.length?`<b>Programări următoare</b>${up.map(u=>`<div class="row"><span>${esc(u.title)}<small>${esc(u.sub)}</small></span><b>${fmtD(u.date)}${u.time?' '+u.time:''}</b></div>`).join('')}`:''}${tr.some(x=>refState(x)==='de')?`<div class="warn" style="margin-top:10px">Ai ${tr.filter(x=>refState(x)==='de').length} bilet(e) de trimitere de programat.</div>`:''}</div>${ds.map(card).join('')||'<div class="card"><div class="empty">Niciun document.</div></div>'}`},
vis(){const l=data.visits.filter(x=>x.pid===pid&&!x.planned).sort((a,b)=>b.date.localeCompare(a.date));
 return`<div class="card"><h2>Consultații <button class="btn m" data-vis="new" style="float:right">＋ Adaugă</button></h2><small class="mu">Notează ce ți-a spus medicul: motiv, concluzii, recomandări, când e următorul control.</small>${l.map(x=>`<div class="row"><div><b>${fmtD(x.date)}</b> ${x.spec?`<span class="chip mid">${esc(x.spec)}</span>`:''}<small>${esc(x.doctor||'')}${x.reason?' · '+esc(x.reason):''}</small>${x.concl?`<small style="white-space:pre-wrap;color:var(--tx)">${esc(x.concl)}</small>`:''}${x.next?`<small>Următorul control: <b>${fmtD(x.next)}</b></small>`:''}</div><div class="ac"><button class="btn s m" data-vis="${x.id}">Editează</button><button class="btn d" data-dvis="${x.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Nicio consultație notată.</div>'}</div>`}};
V.dosar=()=>{if(!P())return onboard();return`${DOS[dosTab]()}<small class="mu" style="display:block;margin-top:12px">${DISC}</small>`};
/* ---- formulare ---- */
function labForm(x,carry){const o=x||carry||{},sx=P().sex;ask(x?'Editează analiza':'Analiză nouă',[{n:'date',l:'Data recoltării',t:'date',v:o.date||today(),req:1},{n:'lab',l:'Laborator (opțional)',v:o.lab||''},
 {n:'t',l:'Analiza',t:'select',v:x&&!LABS.some(a=>a[0]===x.t)?'':(x?x.t:LABS[0][0]),w:1,o:[...LABS.map(a=>[a[0],a[0]]),['','Altă analiză (scrie numele mai jos)']]},{n:'tc',l:'Nume analiză (dacă ai ales „Altă analiză”)',v:x&&!LABS.some(a=>a[0]===x.t)?x.t:'',w:1},
 {n:'v',l:'Valoare',t:'number',step:'any',v:x?x.v:'',req:1,im:'decimal'},{n:'u',l:'Unitate',v:x?x.u:(labDef(LABS[0][0],sx)||{}).u||''},{n:'lo',l:'Minim referință',t:'number',step:'any',v:x?x.lo:(labDef(LABS[0][0],sx)||{}).lo??'',im:'decimal'},{n:'hi',l:'Maxim referință',t:'number',step:'any',v:x?x.hi:(labDef(LABS[0][0],sx)||{}).hi??'',im:'decimal'},{n:'sp',l:'Specialitate (secțiunea din Dosar)',t:'select',v:o.sp!==undefined?o.sp:(x?'':dosSp),o:spOpts()}],v=>{
 const t=v.t||(v.tc||'').trim();if(!t){alert('Alege sau scrie numele analizei.');return false}if(!Number.isFinite(+v.v)||v.v===''){alert('Introdu valoarea numerică.');return false}
 const e=x||{id:id(),pid};Object.assign(e,{date:v.date,lab:(v.lab||'').trim(),t,v:+v.v,u:(v.u||'').trim(),lo:v.lo===''?'':+v.lo,hi:v.hi===''?'':+v.hi,sp:v.sp||''});if(!x)data.labs.push(e);data.labs.forEach(o=>{if(o.redo&&o.pid===e.pid&&o.t===e.t&&o.id!==e.id&&o.date<e.date)delete o.redo});save();if(!x)setTimeout(()=>labForm(null,{date:v.date,lab:v.lab}),250);else toast('Salvat')},x?'Salvează':'Salvează și adaugă următoarea',x?'Anulează':'Gata',d=>{const f=d.querySelector('form'),fill=()=>{const n=f.t.value,e=labDef(n,sx);if(e){f.u.value=e.u;f.lo.value=e.lo??'';f.hi.value=e.hi??''}};if(!x)f.t.addEventListener('change',fill);if(!x)fill()})}
const FILEF={n:'files',l:'Fișiere: poze, PDF, Word, text… (orice document)',t:'file'};
function docForm(x){const o=x||{};ask(x?'Editează documentul':'Document nou',[{n:'kind',l:'Tip',t:'select',v:o.kind||'analiza',o:Object.entries(DOCK)},{n:'title',l:'Titlu',v:o.title||'',w:1,ph:'ex. Analize sânge noiembrie'},{n:'date',l:'Data',t:'date',v:o.date||today()},{n:'doctor',l:'Medic / unitate',v:o.doctor||''},
 {n:'spec',l:'Specialitate (bilet de trimitere)',v:o.spec||'',ph:'ex. Cardiologie'},{n:'refst',l:'Stare (bilet de trimitere)',t:'select',v:o.refst||'de',o:[['de','De programat'],['pr','Programat'],['ef','Efectuat']]},{n:'valid',l:'Valabil până la',t:'date',v:o.valid||''},{n:'appt',l:'Data programării',t:'date',v:o.appt||''},{n:'apptT',l:'Ora programării',t:'time',v:o.apptT||''},{n:'note',l:'Notă',t:'area',v:o.note||''},{n:'text',l:'Text din document (se completează prin OCR, poți corecta)',t:'area',v:o.text||''},{n:'ocr',l:'Citește automat textul din poze (OCR)',t:'check',v:!x},{n:'sp',l:'Specialitate (secțiunea din Dosar)',t:'select',v:o.sp!==undefined?o.sp:(x?'':dosSp),o:spOpts()},FILEF],v=>{
 const d=x||{id:id(),pid,files:[]};Object.assign(d,{kind:v.kind,title:(v.title||'').trim()||DOCK[v.kind],date:v.date,doctor:(v.doctor||'').trim(),spec:(v.spec||'').trim(),refst:v.refst,valid:v.valid||'',appt:v.appt||'',apptT:v.apptT||'',note:(v.note||'').trim(),text:(v.text||'').trim(),sp:v.sp||''});if(!x)data.docs.push(d);
 save();if(v.files.length){toast(`Se adaugă ${v.files.length} fișier(e)…`);(async()=>{let n=0;for(const f of v.files){try{d.files.push(await Files.add(f,pid));n++}catch(e){alert('Nu am putut adăuga '+f.name+': '+(e.message||e))}}save();toast(n?`${n} fișier(e) adăugate, criptat`:'Nu s-a adăugat niciun fișier');if(n&&v.ocr)await ocrDoc(d)})()}})}
async function viewDoc(did,i){const x=data.docs.find(d=>d.id===did);if(!x||!x.files[i])return;const f=x.files[i],b=await Files.blob(f.id);if(!b)return alert('Fișierul nu a putut fi citit (cheia sau memoria locală lipsesc).');const u=URL.createObjectURL(b),dg=document.createElement('dialog');dg.className='viewer';
 dg.innerHTML=`<h2>${esc(x.title)} <small class="mu">${i+1}/${x.files.length}</small></h2>${f.pdf?`<p><a class="btn" href="${u}" target="_blank" rel="noopener">Deschide PDF</a></p>`:f.gen?`<p><b>${esc(f.name)}</b><br><small class="mu">${Math.round((f.size||0)/1024)} KB · ${esc(f.mime||'')}</small></p><p><a class="btn" href="${u}" download="${esc(f.name)}">Descarcă / deschide fișierul</a></p>`:`<img src="${u}" alt="${esc(f.name)}" class="vimg">`}<div class="acts2"><button class="btn s m" data-a="p"${i?'':' disabled'}>‹</button><button class="btn s m" data-a="n"${i<x.files.length-1?'':' disabled'}>›</button><button class="btn s m" data-a="s">Salvează / trimite</button><button class="btn d" data-a="d">Șterge poza</button><button class="btn" data-a="c">Închide</button></div>`;document.body.appendChild(dg);dg.showModal();
 const end=()=>{URL.revokeObjectURL(u);dg.close();dg.remove()};dg.addEventListener('close',()=>{URL.revokeObjectURL(u);dg.remove()});
 dg.onclick=async e=>{const a=e.target.dataset?.a;if(!a)return;if(a==='c')end();else if(a==='p'){end();viewDoc(did,i-1)}else if(a==='n'){end();viewDoc(did,i+1)}
  else if(a==='s'){const file=new File([b],f.name,{type:f.mime||b.type});try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:x.title});else dl(f.name,b,b.type)}catch{}}
  else if(a==='d'){if(!confirm('Ștergi definitiv această poză? Nu se mai poate recupera.'))return;await Files.remove(f.id);x.files.splice(i,1);end();save()}}}
const dxForm=x=>{const o=x||{};ask(x?'Editează diagnosticul':'Diagnostic nou',[{n:'name',l:'Diagnostic',v:o.name||'',req:1,w:1,ph:'ex. Hipertensiune arterială esențială'},{n:'code',l:'Cod (opțional)',v:o.code||'',ph:'ex. I10'},{n:'date',l:'Din data',t:'date',v:o.date||today()},{n:'status',l:'Stare',t:'select',v:o.status||'activ',o:[['activ','Activ'],['rezolvat','Rezolvat']]},{n:'doctor',l:'Medic',v:o.doctor||''},{n:'note',l:'Notă',t:'area',v:o.note||''},{n:'sp',l:'Specialitate (secțiunea din Dosar)',t:'select',v:o.sp!==undefined?o.sp:(x?'':dosSp),o:spOpts()}],v=>{if(!v.name.trim())return false;const e=x||{id:id(),pid};Object.assign(e,{name:v.name.trim(),code:(v.code||'').trim(),date:v.date,status:v.status,doctor:(v.doctor||'').trim(),note:(v.note||'').trim(),sp:v.sp||''});if(!x)data.dx.push(e);save()})},
visForm=x=>{const o=x||{};ask(x?'Editează consultația':'Consultație nouă',[{n:'date',l:'Data',t:'date',v:o.date||today(),req:1},{n:'doctor',l:'Medic',v:o.doctor||(P().doctor||'')},{n:'spec',l:'Specialitate',v:o.spec||'',ph:'ex. Medicină de familie'},{n:'next',l:'Următorul control (opțional)',t:'date',v:o.next||''},{n:'reason',l:'Motivul consultației',v:o.reason||'',w:1},{n:'concl',l:'Concluzii / recomandări / tratament',t:'area',v:o.concl||''},{n:'sp',l:'Specialitate (secțiunea din Dosar)',t:'select',v:o.sp!==undefined?o.sp:(x?'':dosSp),o:spOpts()}],v=>{const e=x||{id:id(),pid};Object.assign(e,{date:v.date,doctor:(v.doctor||'').trim(),spec:(v.spec||'').trim(),next:v.next||'',reason:(v.reason||'').trim(),concl:(v.concl||'').trim(),sp:v.sp||''});if(!x)data.visits.push(e);save()})},
vitForm=()=>{ask('Măsurătoare corporală',[{n:'k',l:'Ce măsori',t:'select',v:vitSel,o:Object.entries(VK).map(([a,b])=>[a,b[0]+' ('+b[1]+')'])},{n:'v',l:'Valoare',t:'number',step:'any',im:'decimal',req:1},{n:'date',l:'Data',t:'date',v:today()},{n:'time',l:'Ora',t:'time',v:nowT()},{n:'note',l:'Notă',w:1}],v=>{const k=VK[v.k],n=+v.v;if(!(n>=k[2]&&n<=k[3])){alert(`Valoare nerealistă pentru ${k[0].toLowerCase()} (${k[2]}–${k[3]} ${k[1]}).`);return false}data.vit.push({id:id(),pid,k:v.k,v:n,date:v.date,time:v.time,note:(v.note||'').trim()});vitSel=v.k;save()})};
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset,sn=snapData(),fd=(arr,i)=>data[arr].find(x=>x.id===i);
 if(d.dt){if(d.dt==='sum')dosSp='';dosTab=d.dt;render()}else if(d.vk){vitSel=d.vk;render()}else if(d.ls!==undefined){labSel=d.ls;render()}
 else if(d.vit)vitForm();else if(d.dvit){data.vit=data.vit.filter(x=>x.id!==d.dvit);save();toast('Șters',()=>restoreData(sn))}
 else if(d.dx)dxForm(d.dx==='new'?null:fd('dx',d.dx));else if(d.ddx){data.dx=data.dx.filter(x=>x.id!==d.ddx);save();toast('Diagnostic șters',()=>restoreData(sn))}
 else if(d.lab)labForm(d.lab==='new'?null:fd('labs',d.lab));else if(d.dlab){data.labs=data.labs.filter(x=>x.id!==d.dlab);save();toast('Analiză ștearsă',()=>restoreData(sn))}
 else if(d.vis)visForm(d.vis==='new'?null:fd('visits',d.vis));else if(d.dvis){data.visits=data.visits.filter(x=>x.id!==d.dvis);save();toast('Consultație ștearsă',()=>restoreData(sn))}
 else if(d.doc)docForm(d.doc==='new'?null:fd('docs',d.doc));
 else if(d.ddoc){const x=fd('docs',d.ddoc);if(!confirm(`Ștergi „${x.title}”${x.files.length?` și cele ${x.files.length} fișiere atașate (definitiv)`:''}?`))return;Files.remove(x.files.map(f=>f.id));data.docs=data.docs.filter(y=>y!==x);save();toast('Document șters')}
 else if(d.ocr){const x=fd('docs',d.ocr);if(x)ocrDoc(x,!!x.text)}else if(d.dlabs){const x=fd('docs',d.dlabs);if(x)labsDialog(x)}else if(d.view){const[a,b]=d.view.split('|');viewDoc(a,+b)}});

/* ===== src/profile.js ===== */
/* Tensiunea Mea · profil detaliat (pagină cu secțiuni) */
let profEdit=null;
const BLOODS=BLOOD,YN=[['','—'],['nu','Nefumător'],['fost','Fost fumător'],['da','Fumător']],
FAM=[['hta','Hipertensiune'],['diab','Diabet'],['infarct','Infarct'],['avc','AVC'],['colest','Colesterol mare'],['cancer','Cancer'],['rinichi','Boli de rinichi']],
PSEC=[['👤 Date personale',[['first','Prenume'],['last','Nume'],['sex','Sex','select',[['','—'],['M','Masculin'],['F','Feminin']]],['born','Data nașterii','date'],['phone','Telefon','tel'],['email','E-mail','email'],['city','Localitate'],['job','Ocupație']]],
['📏 Corp',[['height','Înălțime (cm)','number'],['weight','Greutate actuală (kg)','number'],['waist','Circumferința taliei (cm)','number'],['blood','Grupa de sânge','select',BLOODS.map(b=>[b,b||'—'])]]],
['🏃 Stil de viață',[['smoke','Fumat','select',YN],['cig','Țigări pe zi','number'],['alc','Consum de alcool','select',[['','—'],['deloc','Deloc'],['ocazional','Ocazional'],['moderat','Moderat (săptămânal)'],['frecvent','Frecvent (zilnic)']]],['act','Activitate fizică','select',[['','—'],['sed','Sedentar'],['usor','Ușoară (1–2 ori/săpt.)'],['mod','Moderată (3–4 ori/săpt.)'],['int','Intensă (5+ ori/săpt.)']]],['coffee','Cafele pe zi','number'],['sleep','Somn mediu (ore)','number'],['diet','Alimentație / dietă','area']]],
['🩺 Istoric medical',[['allergies','Alergii','area'],['intol','Intoleranțe la medicamente','area'],['chronic','Boli cronice (text liber)','area'],['surg','Operații / spitalizări','area'],['supp','Suplimente / alte medicamente','area']]],
['🧬 Antecedente familiale',[['fam','Rude apropiate cu:','fam'],['famnote','Detalii','area']]],
['📞 Contacte',[['doctor','Medic de familie'],['dphone','Telefon medic','tel'],['clinic','Cabinet / adresă'],['dprog','Program cabinet (ex. L–V 8–14)'],['dmail','E-mail medic','email'],['spec','Medic specialist'],['sphone','Telefon specialist','tel'],['pharm','Farmacie'],['ins','Asigurare (CNAS / privată)'],['ec','Contact de urgență'],['ecr','Relație'],['ecp','Telefon urgență','tel']]],
['🎯 Ținte și memento',[['sys','Țintă tensiune sistolică','number'],['dia','Țintă tensiune diastolică','number'],['remind','Ore memento măsurare (.ics)','times']]],
['📝 Note',[['notes','Note','area']]]];
const OPT={act:{sed:'Sedentar',usor:'Ușoară',mod:'Moderată',int:'Intensă'},alc:{deloc:'Deloc',ocazional:'Ocazional',moderat:'Moderat',frecvent:'Frecvent'},smoke:{nu:'Nefumător',fost:'Fost fumător',da:'Fumător'}};
const pcur=p=>({...p,weight:(vlast(p.id,'weight')||{}).v||'',waist:(vlast(p.id,'waist')||{}).v||''}),
fld=(f,p)=>{const[k,l,t,o]=f,v=p[k]??'';if(t==='select')return`<label>${l}<select name="${k}">${o.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
 if(t==='area')return`<label class="w">${l}<textarea name="${k}" rows="2">${esc(v)}</textarea></label>`;
 if(t==='fam')return`<div class="w"><small class="mu">${l}</small><div class="seg dseg" style="margin-top:6px">${FAM.map(([a,b])=>`<label class="dchk"><input type="checkbox" name="fam_${a}"${(p.fam||[]).includes(a)?' checked':''}><span>${b}</span></label>`).join('')}</div></div>`;
 if(t==='times')return`<div class="w"><small class="mu">${l}</small><div class="tms">${[0,1,2,3,4,5].map(i=>`<input type="time" name="t${i}" value="${(p.remind||[])[i]||''}">`).join('')}</div></div>`;
 return`<label>${l}<input name="${k}" type="${t||'text'}" value="${esc(v)}"${t==='number'?' step="any" inputmode="decimal"':''}${k==='first'?' required':''}></label>`};
const FILLK=['first','last','sex','born','height','weight','waist','blood','smoke','alc','act','sleep','doctor','ec','ecp'];
const fillPct=p=>{const c=pcur(p);return Math.round(FILLK.filter(k=>c[k]!==''&&c[k]!=null).length/FILLK.length*100)};
function savePat(p,v){const s=k=>(v[k]??'').toString().trim(),n=k=>v[k]===''||v[k]==null?'':+v[k];
 ['first','last','phone','email','city','job','diet','allergies','intol','chronic','surg','supp','famnote','doctor','dphone','clinic','dprog','dmail','spec','sphone','pharm','ins','ec','ecr','ecp','notes','born','sex','blood','smoke','alc','act'].forEach(k=>{if(k in v)p[k]=s(k)});
 p.name=[p.first,p.last].filter(Boolean).join(' ')||s('name')||'Pacient';
 ['height','cig','coffee','sleep'].forEach(k=>{if(k in v)p[k]=n(k)});
 if('sys' in v){p.sys=Math.min(180,Math.max(90,+v.sys||130));p.dia=Math.min(110,Math.max(50,+v.dia||80))}
 if(v.times)p.remind=v.times;if(v.fam)p.fam=v.fam;
 [['weight','weight',20,350],['waist','waist',40,200]].forEach(([a,k,lo,hi])=>{if(v[a]){const x=+v[a],l=vlast(p.id,k);if(x>=lo&&x<=hi&&(!l||+l.v!==x))data.vit.push({id:id(),pid:p.id,k,v:x,date:today(),time:nowT()})}})}
const kvs=(l,v)=>v!==''&&v!=null&&v!==undefined?kv(l,String(v)):'';
function profView(){const p=P(),c=pcur(p),a=age(p),pc=fillPct(p),ix=indices(pid),fam=(p.fam||[]).map(k=>FAM.find(f=>f[0]===k)[1]).join(', ');
 const sec=(t,body)=>body.trim()?`<div class="card"><h2>${t}</h2>${body}</div>`:'';
 return`<div class="card pfh"><div class="av">${esc((pname(p)[0]||'?').toUpperCase())}</div><div style="flex:1;min-width:0"><h2 style="margin:0">${esc(pname(p))}</h2><small class="mu">${[SEX[p.sex],a!=null?a+' ani':'',p.blood].filter(Boolean).join(' · ')||'Profil necompletat'}</small></div><button class="btn m" data-pat="${p.id}">Editează</button></div>
<div class="card"><div class="row" style="border:0;padding:0"><span>Profil completat</span><b>${pc}%</b></div>${bar(pc)}${pc<80?`<small class="mu" style="display:block;margin-top:8px">Cu cât completezi mai mult, cu atât rapoartele și indicii sunt mai exacte.</small>`:''}</div>
${p.allergies||p.intol?`<div class="warn hot">⚠ ${[p.allergies&&'Alergii: '+esc(p.allergies),p.intol&&'Intoleranțe medicamente: '+esc(p.intol)].filter(Boolean).join(' · ')}</div>`:''}
${sec('Date personale',kvs('Data nașterii',p.born?fmtD(p.born)+(a!=null?` (${a} ani)`:''):'')+kvs('Telefon',p.phone)+kvs('E-mail',p.email)+kvs('Localitate',p.city)+kvs('Ocupație',p.job))}
${sec('Corp',kvs('Înălțime',c.height?c.height+' cm':'')+kvs('Greutate',c.weight?c.weight+' kg':'')+kvs('Talie',c.waist?c.waist+' cm':'')+kvs('IMC',ix&&ix.bmi?r1(ix.bmi)+' kg/m²':''))}
${sec('Stil de viață',kvs('Fumat',(OPT.smoke[p.smoke]||'')+(p.smoke==='da'&&p.cig?` (${p.cig}/zi)`:''))+kvs('Alcool',OPT.alc[p.alc])+kvs('Activitate fizică',OPT.act[p.act])+kvs('Cafele pe zi',p.coffee)+kvs('Somn mediu',p.sleep?p.sleep+' ore':'')+kvs('Alimentație',p.diet))}
${sec('Istoric medical',kvs('Boli cronice',p.chronic)+kvs('Operații / spitalizări',p.surg)+kvs('Suplimente',p.supp)+kvs('Antecedente familiale',fam+(p.famnote?' · '+p.famnote:'')))}
${sec('Contacte',kvs('Medic de familie',[p.doctor,p.dphone].filter(Boolean).join(' · '))+kvs('Cabinet',p.clinic)+kvs('Specialist',[p.spec,p.sphone].filter(Boolean).join(' · '))+kvs('Farmacie',p.pharm)+kvs('Asigurare',p.ins)+kvs('Contact urgență',[p.ec,p.ecr&&'('+p.ecr+')',p.ecp].filter(Boolean).join(' ')))}
${sec('Note',p.notes?`<p style="margin:0;white-space:pre-wrap">${esc(p.notes)}</p>`:'')}
<div class="card"><h2>Afecțiuni active (din Diagnostice)</h2>${data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat').map(x=>`<div class="row"><span>${esc(x.name)}${x.code?` <small style="display:inline">(${esc(x.code)})</small>`:''}</span></div>`).join('')||'<div class="empty">Niciun diagnostic activ.</div>'}</div>
<div class="card"><h2>Tratament curent (din Pastile)</h2>${data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=today())).map(m=>`<div class="row"><span>${esc(m.name)} <small style="display:inline">${esc(m.dose||'')}</small><small>${(m.times||[]).join(' · ')}</small></span></div>`).join('')||'<div class="empty">Niciun medicament activ.</div>'}</div>
<div class="card"><h2>🆘 Fișă de urgență</h2><p class="mu" style="margin-top:0">O pagină cu datele esențiale. Util la medic sau la UPU.</p><div class="acts2"><button class="btn" data-pdf="emerg">Descarcă PDF</button></div></div>`}
function profForm(){const d=profEdit==='new'?{sys:130,dia:80}:pcur(P());return`<form id="pff" class="pform"><div class="card"><h2>${profEdit==='new'?'Pacient nou':'Editează profilul'}</h2><small class="mu">Completează ce știi, restul rămâne gol. Poți reveni oricând.</small></div>${PSEC.map(([t,fs],i)=>`<details class="card"${i<3?' open':''}><summary>${t}</summary><div class="form">${fs.map(f=>fld(f,d)).join('')}</div></details>`).join('')}<div class="stickyact"><button type="button" class="btn s" data-pcancel="1">Anulează</button><button class="btn">Salvează profilul</button></div></form>`}
DOS.prof=()=>profEdit?profForm():profView();
function editPat(i){profEdit=i;hubs.dosar=0;tab='dosar';dosTab='prof';render();scrollTo(0,0)}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.pat){editPat(t.dataset.pat)}else if(t.dataset.pcancel){profEdit=null;render()}});
document.addEventListener('submit',e=>{if(e.target.id!=='pff')return;e.preventDefault();const fd=new FormData(e.target),v={};for(const[k,x]of fd.entries())v[k]=x;v.fam=FAM.map(f=>f[0]).filter(k=>fd.has('fam_'+k));v.times=[...new Set([0,1,2,3,4,5].map(i=>fd.get('t'+i)).filter(Boolean))].sort();
 if(!(v.first||'').trim()&&!(v.last||'').trim())return alert('Completează cel puțin prenumele.');
 for(const[k,lo,hi,n]of[['height',50,250,'Înălțime'],['weight',20,350,'Greutate'],['waist',40,200,'Talie'],['sleep',1,16,'Somn'],['cig',0,100,'Țigări'],['coffee',0,30,'Cafele']])if(v[k]&&!(+v[k]>=lo&&+v[k]<=hi))return alert(`${n}: valoare nerealistă (${lo}–${hi}).`);
 let p=profEdit==='new'?null:P(profEdit);const isNew=!p;if(isNew)p={id:id()};savePat(p,v);if(isNew){data.patients.push(p);setPid(p.id)}profEdit=null;save();toast('Profil salvat')});

/* ===== src/life.js ===== */
/* Tensiunea Mea · Sănătate: obiective și jurnal de stil de viață (activitate, alcool, apă, somn, simptome) */
let lifeTab='ov',logKind='',goalEdit=false;
const ACT=[['Mers',3.5],['Alergare',9],['Ciclism',7],['Înot',6],['Sală / forță',5],['Tenis',7],['Fotbal',7],['Yoga / stretching',2.5],['Dans',5],['Drumeție',6],['Grădină / treburi casă',3.5],['Alt sport',4]],
ALC=[['Bere',5,500,[['Sticlă 330 ml',330],['Sticlă / doză 500 ml',500],['Halbă 500 ml',500],['Halbă mică 300 ml',300]]],['Vin',12,150,[['Pahar mic 100 ml',100],['Pahar 150 ml',150],['Pahar mare 200 ml',200],['Sticlă 750 ml',750]]],['Spirtoase (votcă, whisky…)',40,50,[['Shot 40 ml',40],['Pahar 50 ml',50],['Shot dublu 80 ml',80],['Sticlă 700 ml',700]]],['Țuică / palincă',50,50,[['Păhărel 50 ml',50],['Păhărel 100 ml',100],['Sticlă 500 ml',500]]],['Șampanie / spumant',12,150,[['Flută 125 ml',125],['Pahar 150 ml',150],['Sticlă 750 ml',750]]],['Cidru',4.5,330,[['Sticlă 330 ml',330],['Sticlă 500 ml',500]]],['Cocktail',10,200,[['Pahar 200 ml',200],['Pahar 250 ml',250]]],['Altceva',10,200,[]]],
SYM=['Amețeală','Dureri de cap','Palpitații','Dureri în piept','Lipsă de aer','Oboseală','Vedere încețoșată','Umflarea picioarelor','Greață','Altceva'],
INT={1:'Ușoară',2:'Moderată',3:'Intensă'},
LK={act:['🏃','Activitate'],alc:['🍷','Alcool'],water:['💧','Apă'],sleep:['😴','Somn'],steps:['👣','Pași'],smoke:['🚬','Țigări'],cafe:['☕','Cafea'],sym:['🩹','Simptome']};
const goals=p=>{const g=(P(p)||{}).goals||{};return{wt:g.wt||null,waist:g.waist||'',act:g.act||150,alc:g.alc!=null&&g.alc!==''?+g.alc:(P(p)&&P(p).sex==='F'?7:14),water:g.water||2000,sleep:g.sleep||7.5,steps:g.steps||8000,cig:g.cig!=null&&g.cig!==''?+g.cig:0,coffee:g.coffee||3}};
const lf=(p,k,from='0000-00-00',to='9999-12-31')=>data.life.filter(x=>x.pid===p&&(!k||x.k===k)&&x.date>=from&&x.date<=to),
units=(ml,abv)=>Math.round((ml*abv/100*.789)/10*10)/10,
met=(t)=>(ACT.find(a=>a[0]===t)||[0,4])[1],
kcalOf=(t,m,i,p)=>{const w=+((vlast(p,'weight')||{}).v||(P(p)||{}).weight||70);return Math.round(met(t)*({1:.8,2:1,3:1.25}[i]||1)*w*m/60)};
function wstats(p,from,to){const L=lf(p,null,from,to),days=Math.round((dts(to)-dts(from))/864e5)+1,S=k=>L.filter(x=>x.k===k),sm=(a,f)=>a.reduce((s,x)=>s+(+x[f]||0),0),dist=(a)=>new Set(a.map(x=>x.date)).size;
 const act=S('act'),alc=S('alc'),wa=S('water'),sl=S('sleep'),st=S('steps'),sk=S('smoke'),ca=S('cafe'),sy=S('sym');
 return{days,actMin:sm(act,'m'),actKcal:sm(act,'kcal'),actDays:dist(act),alcU:r1(sm(alc,'u')),alcN:alc.length,alcDays:dist(alc),water:wa.length?sm(wa,'q')/dist(wa):0,waterD:dist(wa),sleep:sl.length?avg(sl.map(x=>+x.h)):0,sleepN:sl.length,steps:st.length?sm(st,'n')/dist(st):0,stepsN:st.length,cig:sm(sk,'n'),cafe:ca.length?sm(ca,'n')/dist(ca):0,cafeN:ca.length,sym:sy.length,symT:[...new Set(sy.map(x=>x.t))]}}
function weekRows(p,from,to){const o=[];for(let a=from;a<=to;a=addD(a,7)){const b=addD(a,6)>to?to:addD(a,6);o.push({a,b,...wstats(p,a,b)})}return o}
const wkTo=()=>today(),wkFrom=()=>addD(today(),-6),
gbar=(v,max,inv)=>{const pc=max?Math.min(100,v/max*100):0,bad=inv?v>max:false;return`<div class="bar"><i style="width:${pc}%;${bad?'background:var(--er)':pc>=100&&!inv?'background:var(--ok)':''}"></i></div>`};
function wtGoal(p){const g=goals(p).wt;if(!g||!g.to)return null;const w=vall(p,'weight'),cur=w.length?+w[w.length-1].v:+((P(p)||{}).weight||0),from=+g.from||(w.length?+w[0].v:cur);if(!cur)return{g,cur:0,from,to:+g.to};
 const tot=from-g.to,done=from-cur,pc=tot?Math.max(0,Math.min(100,done/tot*100)):100,rem=r1(cur-g.to);let eta='';const r=w.filter(x=>x.date>=addD(today(),-60));if(r.length>=2){const a=dts(r[0].date).getTime(),b=dts(r[r.length-1].date).getTime(),dw=(+r[r.length-1].v)-(+r[0].v),wk=dw/Math.max(1,(b-a)/6048e5);if(g.to<cur&&wk<-.05)eta=`La ritmul actual (${r1(wk)} kg/săpt.) ajungi în ~${Math.ceil(rem/-wk)} săptămâni.`;else if(g.to>cur&&wk>.05)eta=`La ritmul actual (+${r1(wk)} kg/săpt.) ajungi în ~${Math.ceil(-rem/wk)} săptămâni.`;else eta='Greutatea este stabilă în ultimele săptămâni.'}
 return{g,cur,from,to:+g.to,pc,rem,eta}}
function lifeCard(){if(!P())return'';const gl=goals(pid),s=wstats(pid,wkFrom(),wkTo()),wg=wtGoal(pid),has=lf(pid).length||wg;if(!has)return`<div class="card"><h2>🎯 Obiective și stil de viață</h2><p class="mu" style="margin-top:0">Notează activitatea fizică, alcoolul, apa și somnul și setează obiective (greutate dorită, minute de mișcare).</p><button class="btn s" data-go="life">Deschide Sănătate</button></div>`;
 const it=(n,v,m,u,inv)=>`<div style="margin:10px 0"><div class="row" style="border:0;padding:0"><span>${n}</span><b>${v} / ${m} ${u}</b></div>${gbar(v,m,inv)}</div>`;
 return`<div class="card"><h2>🎯 Obiective (ultimele 7 zile)</h2>${it('Activitate fizică',s.actMin,gl.act,'min')}${it('Alcool',s.alcU,gl.alc,'unități',1)}${s.waterD?it('Apă (medie/zi)',r0(s.water),gl.water,'ml'):''}${wg&&wg.cur?`<div style="margin:10px 0"><div class="row" style="border:0;padding:0"><span>Greutate dorită</span><b>${wg.cur} → ${wg.to} kg</b></div>${bar(wg.pc)}</div>`:''}<button class="btn s m" data-go="life">Detalii</button></div>`}
function lifeCorr(p,from,to){const bp=pbp(p,from,to),day={};bp.forEach(x=>(day[x.date]=day[x.date]||[]).push(x));const dv=d=>day[d]?{s:avg(day[d].map(x=>x.sys)),d:avg(day[d].map(x=>x.dia))}:null,out=[],grp=(label,fa,fb,la,lb)=>{const A=[],B=[];Object.keys(day).forEach(d=>{const v=dv(d);(fa(d)?A:fb(d)?B:[]).push(v)});if(A.length||B.length)out.push({label,la,lb,A:A.length,B:B.length,as:A.length?avg(A.map(x=>x.s)):null,ad:A.length?avg(A.map(x=>x.d)):null,bs:B.length?avg(B.map(x=>x.s)):null,bd:B.length?avg(B.map(x=>x.d)):null})};
 const actD=new Set(lf(p,'act').filter(x=>+x.m>=20).map(x=>x.date)),alc=d=>lf(p,'alc',d,d).reduce((s,x)=>s+(+x.u||0),0),sl=d=>{const e=lf(p,'sleep',d,d)[0];return e?+e.h:null};
 grp('Mișcare (≥20 min în ziua măsurării)',d=>actD.has(d),d=>!actD.has(d),'cu mișcare','fără mișcare');
 grp('Alcool în ziua precedentă (≥2 unități)',d=>alc(addD(d,-1))>=2,d=>alc(addD(d,-1))<2,'după alcool','fără alcool');
 grp('Somn în noaptea precedentă',d=>sl(d)!=null&&sl(d)<6,d=>sl(d)!=null&&sl(d)>=7,'sub 6 ore','7 ore sau mai mult');
 const wsum=p=>{};return out}
/* ---- ecran ---- */
const LT=[['ov','Rezumat'],['goal','Obiective'],['log','Jurnal']];
function lifeOv(){const gl=goals(pid),s=wstats(pid,wkFrom(),wkTo()),wg=wtGoal(pid),t=today(),days=[];for(let i=6;i>=0;i--)days.push(addD(t,-i));const dm=days.map(d=>lf(pid,'act',d,d).reduce((s,x)=>s+(+x.m||0),0)),mx=Math.max(30,...dm);
 const row=(ic,n,v,u,max,inv,note)=>`<div style="margin:12px 0"><div class="row" style="border:0;padding:0"><span>${ic} ${n}${note?`<small>${note}</small>`:''}</span><b>${v}${max!=null?` / ${max}`:''} ${u}</b></div>${max!=null?gbar(typeof v==='number'?v:0,max,inv):''}</div>`;
 return`<div class="card"><h2>Adaugă rapid</h2><div class="acts2"><button class="btn m" data-lf="act">🏃 Activitate</button><button class="btn m" data-lf="water250">💧 +250 ml</button><button class="btn m" data-lf="alc">🍷 Alcool</button><button class="btn m" data-lf="sleep">😴 Somn</button><button class="btn m" data-lf="sym">🩹 Simptom</button></div></div>
<div class="card"><h2>Ultimele 7 zile</h2>${row('🏃','Activitate fizică',s.actMin,'min',gl.act,0,`${s.actDays} zile active · ~${s.actKcal} kcal`)}${row('🍷','Alcool',s.alcU,'unități',gl.alc,1,`${s.alcN} băuturi · 1 unitate = 10 g alcool pur`)}${row('💧','Apă (medie pe zi)',r0(s.water),'ml',gl.water,0,s.waterD?'':'nenotată')}${row('😴','Somn (medie)',s.sleep?r1(s.sleep):'—','ore',gl.sleep,0,s.sleepN?'':'nenotat')}${row('👣','Pași (medie pe zi)',r0(s.steps),'',gl.steps,0,s.stepsN?'':'nenotați')}${row('☕','Cafea (medie pe zi)',r1(s.cafe),'cești',gl.coffee,1,'')}${s.cig?row('🚬','Țigări',s.cig,'',null):''}${row('🩹','Simptome notate',s.sym,'',null,0,s.symT.join(', '))}</div>
<div class="card"><h2>Minute de mișcare pe zi</h2><div class="cols">${dm.map((m,i)=>`<div><i style="height:${Math.max(3,m/mx*100)}px;background:${m>=30?'var(--ok)':'var(--ac)'}"></i><span>${DOWN[dow(days[i])]}</span></div>`).join('')}</div><small class="mu">Verde: 30 min sau mai mult. Reperul OMS pentru adulți este de cel puțin 150 min/săptămână de activitate moderată.</small></div>
${wg?`<div class="card"><h2>⚖️ Greutate dorită</h2><div class="row" style="border:0"><span>Început<small>${wg.from} kg</small></span><span>Acum<small><b>${wg.cur||'—'} kg</b></small></span><span>Țintă<small>${wg.to} kg${wg.g.by?' · până la '+fmtD(wg.g.by):''}</small></span></div>${bar(wg.pc||0)}<p style="margin:10px 0 0">${wg.cur?(Math.abs(wg.rem)<=.3?'🎉 Ai atins ținta.':`Mai ai <b>${Math.abs(wg.rem)} kg</b> ${wg.rem>0?'de slăbit':'de luat'}.`):'Adaugă greutatea actuală în Dosar → Indici.'} ${wg.eta||''}</p></div>`:'<div class="card"><h2>⚖️ Greutate dorită</h2><p class="mu" style="margin-top:0">Nu ai setat încă o țintă de greutate.</p><button class="btn s" data-lt="goal">Setează obiective</button></div>'}`}
function lifeGoal(){const g=goals(pid),w=g.wt||{},cur=vlast(pid,'weight');return`<form id="gf" class="pform"><div class="card"><h2>Obiective pentru ${esc(pname(P()))}</h2><small class="mu">Limitele sunt orientative. Discută cu medicul ținte potrivite pentru tine.</small></div>
<div class="card"><h2>⚖️ Corp</h2><div class="form"><label>Greutate dorită (kg)<input name="wt" type="number" step="0.1" value="${w.to||''}" inputmode="decimal"></label><label>Până la data<input name="by" type="date" value="${w.by||''}"></label><label>Talie dorită (cm)<input name="waist" type="number" value="${g.waist||''}" inputmode="decimal"></label><div class="w mu">${cur?`Greutatea de pornire este cea actuală (${cur.v} kg), dacă nu ai mai setat înainte.`:'Adaugă o greutate în Dosar ca să urmărești progresul.'}</div></div></div>
<div class="card"><h2>🏃 Stil de viață</h2><div class="form"><label>Mișcare (minute / săptămână)<input name="act" type="number" value="${g.act}" inputmode="numeric"></label><label>Alcool maxim (unități / săptămână)<input name="alc" type="number" step="0.5" value="${g.alc}" inputmode="decimal"></label><label>Apă (ml / zi)<input name="water" type="number" value="${g.water}" inputmode="numeric"></label><label>Somn (ore / noapte)<input name="sleep" type="number" step="0.25" value="${g.sleep}" inputmode="decimal"></label><label>Pași pe zi<input name="steps" type="number" value="${g.steps}" inputmode="numeric"></label><label>Cafea maxim (cești / zi)<input name="coffee" type="number" value="${g.coffee}" inputmode="numeric"></label><label>Țigări maxim (pe zi)<input name="cig" type="number" value="${g.cig}" inputmode="numeric"></label></div></div>
<div class="stickyact"><button type="button" class="btn s" data-lt="ov">Anulează</button><button class="btn">Salvează obiectivele</button></div></form>`}
function lifeLog(){const f=addD(today(),-59),l=lf(pid,logKind||null,f).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
 const desc=x=>x.k==='act'?`${esc(x.t)} · ${x.m} min · ${INT[x.i]||''} · ~${x.kcal||0} kcal`:x.k==='alc'?`${esc(x.t)}${x.n>1?` · ${x.n} × ${x.per} ml`:''} · ${x.q} ml (${x.abv}%) · ${x.u} unități · ${x.g!=null?x.g:Math.round(x.q*x.abv/100*.789)} g alcool pur`:x.k==='water'?`${x.q} ml`:x.k==='sleep'?`${x.h} ore${x.qu?' · calitate '+x.qu+'/5':''}`:x.k==='steps'?`${x.n} pași`:x.k==='smoke'?`${x.n} țigări`:x.k==='cafe'?`${x.n} cești`:`${esc(x.t)} · ${['','ușor','moderat','sever'][x.sev||1]}`;
 return`<div class="card"><div class="seg sc"><button class="${logKind?'':'on'}" data-lk="">Toate</button>${Object.entries(LK).map(([k,v])=>`<button class="${logKind===k?'on':''}" data-lk="${k}">${v[0]} ${v[1]}</button>`).join('')}</div><div class="sumline"><span>${l.length} înregistrări (60 de zile)</span></div>${l.map(x=>`<div class="row"><div>${LK[x.k][0]} <b>${LK[x.k][1]}</b><small>${fmtD(x.date)} ${x.time||''} · ${desc(x)}${x.note?' · '+esc(x.note):''}</small></div><div class="ac"><button class="btn s m" data-lf="e:${x.id}">✎</button><button class="btn d" data-dlf="${x.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Nicio înregistrare. Folosește butonul ＋.</div>'}</div>`}
V.life=()=>{if(!P())return onboard();return`${lifeTab==='goal'?lifeGoal():lifeTab==='log'?lifeLog():lifeOv()}<small class="mu" style="display:block;margin-top:12px">${DISC}</small>`};
/* ---- formulare ---- */
function lifeForm(kind,x){const o=x||{},D={id:o.date||today()},base=[{n:'date',l:'Data',t:'date',v:o.date||today(),req:1},{n:'time',l:'Ora',t:'time',v:o.time||nowT()}];let F,mk,title;
 if(kind==='act'){title='Activitate fizică';F=[{n:'t',l:'Ce ai făcut',t:'select',v:o.t||'Mers',w:1,o:ACT.map(a=>[a[0],a[0]])},{n:'m',l:'Minute',t:'number',v:o.m||30,req:1,im:'numeric',min:1,max:600},{n:'i',l:'Intensitate',t:'select',v:o.i||2,o:Object.entries(INT)},...base,{n:'note',l:'Notă',v:o.note||'',w:1}];mk=v=>({t:v.t,m:+v.m,i:+v.i,kcal:kcalOf(v.t,+v.m,+v.i,pid)})}
 else if(kind==='alc'){title='Băutură alcoolică';F=[{n:'t',l:'Băutură',t:'select',v:o.t||'Bere',w:1,o:ALC.map(a=>[a[0],a[0]])},{n:'pc',l:'Porție (alege sau scrie mai jos)',t:'select',v:'',w:1,o:[['','Altă mărime']]},{n:'per',l:'Volum exact / porție (ml)',t:'number',step:'any',v:o.per||o.q||500,req:1,im:'decimal',min:5,max:3000},{n:'n',l:'Număr de porții',t:'number',step:'0.5',v:o.n||1,req:1,im:'decimal',min:.5,max:50},{n:'abv',l:'Alcool exact (% vol.)',t:'number',v:o.abv||5,step:'any',im:'decimal',min:.5,max:96},...base,{n:'note',l:'Marcă / notă (ex. Ursus, Chardonnay)',v:o.note||'',w:1}];mk=v=>{const per=+v.per,n=+v.n||1,q=Math.round(per*n),abv=+v.abv;return{t:v.t,per,n,q,abv,u:units(q,abv),g:Math.round(q*abv/100*.789)}}}
 else if(kind==='water'){title='Apă băută';F=[{n:'q',l:'Cantitate (ml)',t:'number',v:o.q||250,req:1,im:'numeric',min:10,max:5000},...base];mk=v=>({q:+v.q})}
 else if(kind==='sleep'){title='Somn';F=[{n:'h',l:'Ore dormite',t:'number',step:'0.25',v:o.h||7.5,req:1,im:'decimal',min:.5,max:24},{n:'qu',l:'Calitate',t:'select',v:o.qu||3,o:[[1,'1 · foarte slabă'],[2,'2 · slabă'],[3,'3 · medie'],[4,'4 · bună'],[5,'5 · excelentă']]},{n:'date',l:'Data trezirii',t:'date',v:o.date||today(),req:1},{n:'note',l:'Notă',v:o.note||'',w:1}];mk=v=>({h:+v.h,qu:+v.qu})}
 else if(kind==='steps'){title='Pași';F=[{n:'n',l:'Număr de pași',t:'number',v:o.n||'',req:1,im:'numeric',min:1,max:100000},{n:'date',l:'Data',t:'date',v:o.date||today()}];mk=v=>({n:+v.n})}
 else if(kind==='smoke'){title='Țigări fumate';F=[{n:'n',l:'Număr',t:'number',v:o.n||1,req:1,im:'numeric',min:1,max:100},...base];mk=v=>({n:+v.n})}
 else if(kind==='cafe'){title='Cafea / băuturi cu cofeină';F=[{n:'n',l:'Număr de cești',t:'number',v:o.n||1,req:1,im:'numeric',min:1,max:30},...base];mk=v=>({n:+v.n})}
 else{title='Simptom';F=[{n:'t',l:'Simptom',t:'select',v:o.t||SYM[0],w:1,o:SYM.map(s=>[s,s])},{n:'tc',l:'Alt simptom (dacă ai ales „Altceva”)',v:'',w:1},{n:'sev',l:'Intensitate',t:'select',v:o.sev||1,o:[[1,'Ușor'],[2,'Moderat'],[3,'Sever']]},...base,{n:'note',l:'Notă (ce făceai, când a apărut)',t:'area',v:o.note||''}];mk=v=>({t:v.t==='Altceva'&&(v.tc||'').trim()?v.tc.trim():v.t,sev:+v.sev})}
 ask((x?'Editează: ':'')+title,F,v=>{if(v.date&&v.date>today()){alert('Data nu poate fi în viitor.');return false}const e=x||{id:id(),pid,k:kind};Object.assign(e,{date:v.date,time:v.time||e.time||'',note:(v.note||'').trim()},mk(v));if(!x)data.life.push(e);save();toast('Salvat')},'Salvează','Anulează',d=>{if(kind==='alc'){const f=d.querySelector('form'),sum=document.createElement('small');sum.className='mu';sum.style.cssText='display:block;margin:6px 2px 0;font-weight:650;color:var(--tx)';f.querySelector('.form').insertAdjacentElement('afterend',sum);
 const A=()=>ALC.find(a=>a[0]===f.t.value)||ALC[ALC.length-1],opts=()=>{f.pc.innerHTML=A()[3].map(([l,m])=>`<option value="${m}">${l}</option>`).join('')+'<option value="">Altă mărime (introduc eu)</option>'},
 sync=()=>{const m=[...f.pc.options].find(o=>o.value&&+o.value===+f.per.value);f.pc.value=m?m.value:''},
 calc=()=>{const per=+f.per.value||0,n=+f.n.value||0,abv=+f.abv.value||0,q=Math.round(per*n);sum.innerHTML=`Total: <b>${q} ml</b> · <b>${units(q,abv)}</b> unități · ${Math.round(q*abv/100*.789)} g alcool pur`};
 f.t.addEventListener('change',()=>{opts();const a=A();f.abv.value=a[1];f.per.value=a[2];sync();calc()});
 f.pc.addEventListener('change',()=>{if(f.pc.value)f.per.value=f.pc.value;calc()});
 ['per','n','abv'].forEach(k=>f[k].addEventListener('input',()=>{if(k==='per')sync();calc()}));
 opts();if(!x){const a=A();f.abv.value=a[1];f.per.value=a[2]}sync();calc()}})}
function quickSheet(){if(!P())return;const dg=document.createElement('dialog');dg.className='sheet';const Q=[['❤️','Tensiune','go:add'],['⚖️','Greutate','vit'],['🏃','Activitate','lf:act'],['🍷','Alcool','lf:alc'],['💧','Apă +250 ml','lf:water250'],['😴','Somn','lf:sleep'],['🩹','Simptom','lf:sym'],['🧪','Analiză','lab'],['📄','Document','doc'],['👩‍⚕️','Consultație','vis'],['💊','Pastile azi','go:meds'],['☕','Cafea','lf:cafe']];
 dg.innerHTML=`<h2 style="margin:0 0 12px">Adaugă rapid</h2><div class="qgrid">${Q.map(([i,n,a])=>`<button class="qb" data-q="${a}"><b>${i}</b>${n}</button>`).join('')}</div><div class="acts" style="margin-top:14px"><button class="btn s" data-q="x">Închide</button></div>`;document.body.appendChild(dg);dg.showModal();
 dg.onclick=e=>{const b=e.target.closest('[data-q]');if(!b&&e.target===dg){dg.close();dg.remove();return}if(!b)return;const a=b.dataset.q;dg.close();dg.remove();if(a==='x')return;if(a.startsWith('go:')){tab=a.slice(3);render();scrollTo(0,0)}else if(a==='vit'){vitSel='weight';vitForm()}else if(a==='lab')labForm();else if(a==='doc')docForm();else if(a==='vis')visForm();else if(a.startsWith('lf:'))lfAct(a.slice(3))};dg.addEventListener('close',()=>dg.remove())}
function lfAct(a){if(a==='water250'){data.life.push({id:id(),pid,k:'water',date:today(),time:nowT(),q:250});save();toast('+250 ml apă',()=>{data.life.pop();save()})}else lifeForm(a)}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset,sn=snapData();
 if(d.lt){lifeTab=d.lt;render()}else if(d.lk!==undefined){logKind=d.lk;render()}
 else if(d.lf){if(d.lf.startsWith('e:')){const x=data.life.find(y=>y.id===d.lf.slice(2));lifeForm(x.k,x)}else lfAct(d.lf)}
 else if(d.dlf){data.life=data.life.filter(x=>x.id!==d.dlf);save();toast('Înregistrare ștearsă',()=>restoreData(sn))}});
document.addEventListener('submit',e=>{if(e.target.id!=='gf')return;e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),p=P(),old=goals(pid).wt,cur=vlast(pid,'weight'),n=k=>v[k]===''?'':+v[k];
 const bad=[['act',0,3000],['alc',0,200],['water',0,8000],['sleep',3,14],['steps',0,60000],['coffee',0,30],['cig',0,100],['wt',20,350],['waist',40,200]].find(([k,lo,hi])=>v[k]!==''&&!(+v[k]>=lo&&+v[k]<=hi));if(bad)return alert('Valoare nerealistă la: '+bad[0]);
 p.goals={wt:v.wt?{to:+v.wt,by:v.by||'',from:old&&old.from?old.from:(cur?+cur.v:'')}:null,waist:n('waist'),act:n('act'),alc:n('alc'),water:n('water'),sleep:n('sleep'),steps:n('steps'),coffee:n('coffee'),cig:n('cig')};lifeTab='ov';save();toast('Obiective salvate')});

function weekCard(){if(!P())return'';const t=today(),a=addD(t,-6),b=addD(t,-13),c=addD(t,-7),L1=pbp(pid,a,t),L0=pbp(pid,b,c);if(!L1.length&&!L0.length)return'';
 const s1=bpStats(L1,pid),s0=bpStats(L0,pid),a1=adh(pid,a,t),a0=adh(pid,b,c),w1=wstats(pid,a,t),w0=wstats(pid,b,c);
 const ar=(n,o,inv,u)=>{if(n==null||o==null||!isFinite(n)||!isFinite(o))return'';const d=n-o;if(Math.abs(d)<.5)return'<span class="chip mid">= la fel</span>';const good=inv?d<0:d>0;return`<span class="chip ${good?'good':'hot'}">${d>0?'▲':'▼'} ${Math.abs(r0(d))}${u||''}</span>`};
 const row=(n,v,x)=>`<div class="row"><span>${n}</span><span><b>${v}</b> ${x}</span></div>`;
 return`<div class="card"><h2>📅 Ultimele 7 zile vs. cele dinainte</h2>
 ${L1.length?row('Tensiune medie',r0(s1.sys)+'/'+r0(s1.dia),L0.length?ar(s1.sys,s0.sys,1,' mmHg'):''):row('Tensiune medie','—','')}
 ${row('Măsurători',L1.length,L0.length?ar(L1.length,L0.length,0):'')}
 ${a1.exp?row('Aderență pastile',r0(a1.pct)+'%',a0.exp?ar(a1.pct,a0.pct,0,'%'):''):''}
 ${w1.actMin||w0.actMin?row('Mișcare',w1.actMin+' min',ar(w1.actMin,w0.actMin,0,' min')):''}
 ${w1.sleepN?row('Somn mediu',r1(w1.sleep)+' h',w0.sleepN?ar(w1.sleep,w0.sleep,0,' h'):''):''}
 </div>`}

/* ===== src/today.js ===== */
/* Sănătate · pagina Azi: listă zilnică, inel de progres, serie, mesajul zilei, familia */
const GREET=()=>{const h=new Date().getHours();return h<5?'Noapte bună':h<12?'Bună dimineața':h<18?'Bună ziua':'Bună seara'},
streak=p=>{const t=today();let n=0;for(let i=0;i<120;i++){const d=addD(t,-i),sl=slotsOn(p,d).filter(s=>state(s)!=='na');if(!sl.length)continue;
  const all=sl.every(s=>state(s)==='taken');if(i===0){if(all)n++;else if(sl.some(s=>{const q=state(s);return q==='miss'||q==='skipped'}))break;continue}
  if(all)n++;else break}return n},
ring=(a,b)=>{const c=2*Math.PI*26,f=b?Math.min(1,a/b):0;return`<svg class="pring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">${b?r0(f*100)+'%':'—'}</text></svg>`};
function dayMsg(){const t=today();let ins=[];try{ins=insights(pid,addD(t,-13),t)}catch{}const w=ins.find(x=>x[0]==='warn')||ins.find(x=>x[0]==='good')||ins[0];return w?[w[0]==='warn'?'warn':'',w[1]]:null}
function todayCard(){if(!P())return'';const t=today(),p=P(),g=goals(pid),sl=slotsOn(pid,t).filter(s=>state(s)!=='na'),prn=data.meds.filter(m=>m.pid===pid&&m.prn),nm=pbp(pid,t,t),
 tr=!!((p.remind||[]).length||pbp(pid).length),lifeOn=!!(p.goals||lf(pid).length),ws=wstats(pid,t,t),wt=Math.max(10,Math.round(g.act/7));
 let done=0,total=0;sl.forEach(s=>{total++;if(state(s)==='taken')done++});if(tr){total++;if(nm.length)done++}if(lifeOn){total+=2;if(ws.water>=g.water)done++;if(ws.actMin>=wt)done++}
 const sk=streak(pid),msg=dayMsg(),ap=upcoming(pid).filter(u=>u.date===t),pv=prevDue(pid,30),first=p.first||(pname(p)||'').split(' ')[0];
 return`<div class="card today"><div class="tdh"><div class="ringw">${ring(done,total)}</div><div><h2>${GREET()}${first?', '+esc(first):''}</h2><small class="mu">${DOWN[dow(t)]}, ${fmtD(t)} · ${total?`${done} din ${total} făcute`:'nimic programat'}</small>${sk>=2?`<div style="margin-top:6px"><span class="chip good">🔥 ${sk} zile la rând cu toate pastilele</span></div>`:''}</div></div>
 ${msg?`<div class="dmsg ${msg[0]}">${msg[1]}</div>`:''}
 ${sl.length?`<h3 class="sh">💊 Pastile</h3>${doseRows(sl,t)}`:''}${prn.length?`<div class="acts2" style="margin-top:8px">${prn.map(m=>`<button class="btn s m" data-prn="${m.id}">＋ ${esc(m.name)} (la nevoie)</button>`).join('')}</div>`:''}
 ${tr?`<h3 class="sh">❤️ Tensiune</h3><div class="row"><div>${nm.length?`<b class="big2" style="color:${catOf(nm[nm.length-1].sys,nm[nm.length-1].dia).c}">${nm[nm.length-1].sys}/${nm[nm.length-1].dia}</b> ${bpChip(nm[nm.length-1])}<small>${nm.length} ${nm.length===1?'măsurătoare':'măsurători'} azi</small>`:'<b>Încă nu te-ai măsurat azi</b>'}</div><button class="btn ${nm.length?'s ':''}m" data-go="add" data-nohub="1">${nm.length?'Încă una':'Măsoară'}</button></div>`:''}
 ${lifeOn?`<h3 class="sh">🎯 Obiective de azi</h3><div class="row"><div>💧 Apă<small>${r0(ws.water)} / ${g.water} ml</small>${gbar(ws.water,g.water)}</div><button class="btn s m" data-lf="water250">+250 ml</button></div><div class="row"><div>🏃 Mișcare<small>${ws.actMin} / ${wt} min</small>${gbar(ws.actMin,wt)}</div><button class="btn s m" data-lf="act">Adaugă</button></div>`:''}
 ${ap.length?`<h3 class="sh">📅 Programări azi</h3>${ap.map(u=>`<div class="row"><span>${esc(u.title)}<small>${esc(u.sub)}</small></span><b>${u.time||''}</b></div>`).join('')}`:''}
 ${pv.length?`<h3 class="sh">🛡️ Prevenție</h3>${pv.slice(0,3).map(o=>`<div class="row"><span>${esc(o.x.name)}<small>${o.n<t?'termen depășit':'scadent'} ${fmtD(o.n)}</small></span><button class="btn s m" data-dt="prev" data-go="dosar">Vezi</button></div>`).join('')}`:''}
 ${!sl.length&&!tr&&!lifeOn?'<div class="empty">Adaugă o măsurătoare sau o pastilă ca să-ți construiești ziua.</div>':''}</div>`}
function famCard(){if(data.patients.length<2)return'';const t=today();return`<div class="card"><h2>👥 Familia</h2>${data.patients.map(p=>{const l=pbp(p.id).slice(-1)[0],sl=slotsOn(p.id,t).filter(s=>state(s)!=='na'),dn=sl.filter(s=>state(s)==='taken').length,ms=sl.filter(s=>state(s)==='miss').length;
 return`<div class="row"><div><b>${esc(pname(p))}</b>${p.id===pid?' <span class="chip mid">selectat</span>':''}<small>${l?`TA ${l.sys}/${l.dia} · ${ago(l.date,l.time)}`:'fără măsurători'} · pastile ${dn}/${sl.length}${ms?` · <b style="color:var(--er)">${ms} ratate</b>`:''}</small></div>${p.id===pid?'':`<button class="btn s m" data-fam="${p.id}">Deschide</button>`}</div>`}).join('')}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fam]');if(!b)return;setPid(b.dataset.fam);render();scrollTo(0,0)});

/* ===== src/ocr.js ===== */
/* Tensiunea Mea · OCR local (tesseract.js, limba română) + extragere valori de analize din text */
const Ocr=(()=>{let w=null;const base=()=>new URL('.',location.href).href.replace(/\/$/,'');
 const get=async onp=>{if(w)return w;await loadJs('tesseract.min.js');const b=base();w=await Tesseract.createWorker('ron',1,{workerPath:b+'/worker.min.js',corePath:b,langPath:b,gzip:true,workerBlobURL:false,cacheMethod:'none',logger:m=>onp&&onp(m)});return w};
 return{async run(blob,onp,psm){const k=await get(onp);if(psm!==undefined)await k.setParameters({tessedit_pageseg_mode:String(psm),preserve_interword_spaces:'1'});const r=await k.recognize(blob);return(r.data.text||'').trim()},async stop(){if(w){try{await w.terminate()}catch{}w=null}}}})();

/* pregătirea pozei pentru citire: gri, mărire, prag adaptiv (elimină umbrele) */
async function prepImg(blob,mode){const bm=await createImageBitmap(blob),mx=2800,sc=Math.min(2,mx/Math.max(bm.width,bm.height)),W=Math.round(bm.width*sc),H=Math.round(bm.height*sc),cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d',{willReadFrequently:true});cx.imageSmoothingQuality='high';cx.drawImage(bm,0,0,W,H);bm.close&&bm.close();
 if(mode==='none')return new Promise(r=>cv.toBlob(r,'image/png'));
 const im=cx.getImageData(0,0,W,H),d=im.data,g=new Uint8Array(W*H);for(let i=0,j=0;i<d.length;i+=4,j++)g[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;
 if(mode==='gray'){let lo=255,hi=0;const h=new Uint32Array(256);g.forEach(v=>h[v]++);let c=0;const n=g.length;for(let v=0;v<256;v++){c+=h[v];if(lo===255&&c>n*.01)lo=v;if(c>n*.99){hi=v;break}}const k=255/Math.max(1,hi-lo);for(let j=0;j<g.length;j++){const v=Math.max(0,Math.min(255,(g[j]-lo)*k));d[j*4]=d[j*4+1]=d[j*4+2]=v}cx.putImageData(im,0,0);return new Promise(r=>cv.toBlob(r,'image/png'))}
 /* Bradley adaptive threshold cu imagine integrală */
 const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=g[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+row}}
 const r=Math.max(12,Math.round(W/16)),t=mode==='bin2'?.12:.08;
 for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H-1,y+r);for(let x=0;x<W;x++){const x0=Math.max(0,x-r),x1=Math.min(W-1,x+r),cnt=(x1-x0+1)*(y1-y0+1),sum=I[(y1+1)*(W+1)+x1+1]-I[y0*(W+1)+x1+1]-I[(y1+1)*(W+1)+x0]+I[y0*(W+1)+x0],v=g[y*W+x]*cnt<sum*(1-t)?0:255,j=(y*W+x)*4;d[j]=d[j+1]=d[j+2]=v}}
 cx.putImageData(im,0,0);return new Promise(r=>cv.toBlob(r,'image/png'))}
const ALIAS=[['hemoglobina glicata','Hemoglobină glicată (HbA1c)'],['hba1c','Hemoglobină glicată (HbA1c)'],['glicemie','Glicemie à jeun'],['glucoza','Glicemie à jeun'],['colesterol total','Colesterol total'],['ldl','LDL colesterol'],['hdl','HDL colesterol'],['colesterol','Colesterol total'],['trigliceride','Trigliceride'],['hemoglobina','Hemoglobină'],['hematocrit','Hematocrit'],['leucocite','Leucocite'],['trombocite','Trombocite'],['eritrocite','Eritrocite'],['creatinina','Creatinină'],['uree','Uree'],['acid uric','Acid uric'],['tgo','TGO (AST)'],['ast','TGO (AST)'],['tgp','TGP (ALT)'],['alt','TGP (ALT)'],['ggt','GGT'],['bilirubina totala','Bilirubină totală'],['bilirubina','Bilirubină totală'],['sodiu','Sodiu'],['potasiu','Potasiu'],['calciu','Calciu'],['magneziu','Magneziu'],['fier seric','Fier seric'],['fier','Fier seric'],['feritina','Feritină'],['tsh','TSH'],['ft4','FT4'],['vitamina d','Vitamina D (25-OH)'],['25-oh','Vitamina D (25-OH)'],['vitamina b12','Vitamina B12'],['b12','Vitamina B12'],['proteina c reactiva','Proteina C reactivă (CRP)'],['crp','Proteina C reactivă (CRP)'],['vsh','VSH'],['inr','INR'],['psa','PSA total'],['gama gt','GGT'],['gamma gt','GGT'],['tgo/ast','TGO (AST)'],['tgp/alt','TGP (ALT)'],['hematii','Eritrocite'],['volum mediu eritrocitar','VEM (MCV)'],['mcv','VEM (MCV)'],['mch','HEM (MCH)'],['mchc','CHEM (MCHC)'],['neutrofile %','Neutrofile %'],['limfocite %','Limfocite %'],['monocite %','Monocite %'],['eosinofile %','Eozinofile %'],['basofile %','Bazofile %'],['egfr','eGFR (CKD-EPI)'],['rata estimata a filtrarii','eGFR (CKD-EPI)'],['albumina urinara','Albumină urinară'],['creatinina urinara','Creatinină urinară'],['creatinina serica','Creatinină'],['glucoza serica','Glicemie à jeun'],['potasiu seric','Potasiu'],['sodiu seric','Sodiu'],['neutrofile','Neutrofile (abs.)'],['limfocite','Limfocite (abs.)'],['monocite','Monocite (abs.)'],['eosinofile','Eozinofile (abs.)'],['basofile','Bazofile (abs.)']].sort((a,b)=>b[0].length-a[0].length);
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const BADL=/optim|crescut|risc |categor|interval|referint|scadere|kdigo|ghid|insuficien/;
function pickNum(rest,test){const m=/(\d{1,5}(?:[.,]\d{1,3})?)/.exec(rest);if(!m)return null;const b=rest.slice(0,m.index),a=rest.slice(m.index+m[0].length);
 if(/[<>]\s*$/.test(b)||/^\s*[-–]\s*\d/.test(a)||/\d\s*[-–]\s*$/.test(b))return null;
 const v=+m[1].replace(',','.');if(!Number.isFinite(v)||v<=0)return null;const d=labDef(test,'M');if(d){const hi=d.hi!=null?d.hi:(d.lo!=null?d.lo*3:null);if(hi!=null&&v>hi*25)return null}return v}
function labsFromText(text){const out=[],seen=new Set();for(const raw of String(text||'').split(/\n/)){const line=norm(raw);if(line.length<4||BADL.test(line))continue;
 let best=null;for(const[al,test]of ALIAS){const m=new RegExp('(^|[^a-z0-9])'+al.replace(/[-]/g,'\\-')+'(?![a-z0-9])').exec(line);if(!m)continue;const at=m.index+m[1].length;if(!best||at<best.at||(at===best.at&&al.length>best.al.length))best={at,al,test,end:m.index+m[0].length}}
 if(best&&!seen.has(best.test)){const v=pickNum(line.slice(best.end),best.test);if(v!=null){seen.add(best.test);out.push({t:best.test,v,line:raw.trim()})}}}
 return out}
let pdfjsP=null;
function loadPdfJs(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(pdfjsP)return pdfjsP;return pdfjsP=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='pdf.min.js';sc.onload=()=>{try{pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js';ok(pdfjsLib)}catch(e){no(e)}};sc.onerror=()=>{pdfjsP=null;no(new Error('Lipsește pdf.min.js / pdf.worker.min.js de pe GitHub'))};document.head.appendChild(sc)})}
function linesOf(items){const rows=[];for(const it of items){if(!it.str||!it.str.trim()&&!it.hasEOL)continue;const y=it.transform[5],x=it.transform[4];let r=rows.find(r=>Math.abs(r.y-y)<3);if(!r){r={y,it:[]};rows.push(r)}r.it.push({x,s:it.str,w:it.width||0})}
 rows.sort((a,b)=>b.y-a.y);return rows.map(r=>{r.it.sort((a,b)=>a.x-b.x);let o='',px=null;for(const i of r.it){if(px!==null){const g=i.x-px;o+=g>14?'   ':g>1.5&&!/\s$/.test(o)?' ':''}o+=i.s;px=i.x+i.w}return o.replace(/\s+$/,'')}).filter(Boolean).join('\n')}
async function pdfRead(blob,prog){const lib=await loadPdfJs(),doc=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise,out=[];
 for(let n=1;n<=doc.numPages;n++){const pg=await doc.getPage(n);let t=linesOf((await pg.getTextContent()).items);
  if(t.replace(/\s/g,'').length<40){prog&&prog({status:'pagina '+n+' scanată',progress:0});const vp=pg.getViewport({scale:2.2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;const bl=await new Promise(r=>cv.toBlob(r,'image/png'));t=await Ocr.run(await prepImg(bl,'bin2').catch(()=>bl),prog,6)}
  if(t)out.push(t)}
 return out.join('\n\n')}
async function docxRead(blob){const u=new Uint8Array(await blob.arrayBuffer()),dv=new DataView(u.buffer);let i=0;
 while(i<u.length-30){if(dv.getUint32(i,true)!==0x04034b50){i++;continue}const fl=dv.getUint16(i+6,true),cm=dv.getUint16(i+8,true),cs=dv.getUint32(i+18,true),nl=dv.getUint16(i+26,true),el=dv.getUint16(i+28,true),nm=new TextDecoder().decode(u.subarray(i+30,i+30+nl)),st=i+30+nl+el;
  if(nm==='word/document.xml'){if(fl&8||!cs)throw new Error('format docx neacceptat');const raw=u.subarray(st,st+cs),ab=cm===0?raw:await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(),x=new TextDecoder().decode(ab);
   return x.replace(/<w:tab\/>/g,'\t').replace(/<\/w:p>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/\n{3,}/g,'\n\n').trim()}
  i=st+cs}
 throw new Error('Nu am găsit textul în fișierul Word')}
async function fileText(f,b,prog){const nm=(f.name||'').toLowerCase();
 if(f.pdf)return pdfRead(b,prog);
 if(f.gen){if(/\.docx$/.test(nm))return docxRead(b);if(/\.(txt|csv|md|json|xml|html?|rtf|tsv)$/.test(nm)||/^text\//.test(f.mime||''))return(await b.text()).trim();throw new Error('Tipul „'+(f.ext||'?')+'” nu poate fi citit în aplicație (se păstrează doar atașat)')}
 return Ocr.run(await prepImg(b,'bin2').catch(()=>b),prog,6)}
async function ocrDoc(d,force){const fs=(d.files||[]).filter(f=>force||!f.ocr);if(!fs.length)return toast('Nu sunt fișiere de citit în acest document.');let txt=[],skip=[];const prog=m=>{if(m&&m.status){const pc=m.progress!=null?Math.round(m.progress*100)+'%':'';toast(`Citesc textul: ${m.status==='recognizing text'?'recunosc':m.status} ${pc}`)}};
 try{for(const f of fs){const b=await Files.blob(f.id);if(!b)continue;try{const t=await fileText(f,b,prog);f.ocr=true;if(t)txt.push(t)}catch(e){if(f.gen)skip.push(f.name);else throw e}}
  if(txt.length){d.text=((force?'':d.text?d.text+'\n\n':'')+txt.join('\n\n')).trim()}save();toast(txt.length?`Text citit (${d.text.length} caractere)`:skip.length?'Fișierul nu poate fi citit, rămâne atașat':'Nu am găsit text în fișiere')}
 catch(e){alert('Citirea textului a eșuat: '+(e.message||e))}}
function labsDialog(d){const L=labsFromText(d.text);if(!L.length)return alert('Nu am găsit valori de analize cunoscute în text. Poți corecta textul (Editează) sau adăuga manual din Dosar → Analize.');const sx=P().sex,dg=document.createElement('dialog');
 dg.innerHTML=`<form method="dialog"><h2>Valori găsite în „${esc(d.title)}”</h2><small class="mu">⚠ Citirea din poză poate greși, mai ales la poze înclinate sau cu umbre. Compară fiecare valoare cu hârtia și corecteaz-o. Bifează ce vrei să adaugi.</small><div id="lrows">${L.map((x,i)=>{const df=labDef(x.t,sx)||{u:'',lo:'',hi:''};return`<div class="row"><label class="ckl" style="flex:1"><input type="checkbox" checked data-i="${i}"><span><b>${esc(x.t)}</b><small>${esc(x.line.slice(0,60))}</small></span></label><input type="number" step="any" value="${x.v}" data-v="${i}" style="width:90px"><small>${esc(df.u||'')}</small></div>`}).join('')}</div><div class="acts"><button type="button" class="btn s" data-x="1">Anulează</button><button class="btn" data-ok="1">Adaugă în Analize</button></div></form>`;document.body.appendChild(dg);dg.showModal();
 dg.querySelector('[data-x]').onclick=()=>{dg.close();dg.remove()};dg.querySelector('form').onsubmit=e=>{e.preventDefault();let n=0;L.forEach((x,i)=>{if(!dg.querySelector(`[data-i="${i}"]`).checked)return;const v=+dg.querySelector(`[data-v="${i}"]`).value;if(!Number.isFinite(v))return;const df=labDef(x.t,sx)||{u:'',lo:'',hi:''};data.labs.push({id:id(),pid:d.pid,date:d.date||today(),lab:d.doctor||'',t:x.t,v,u:df.u,lo:df.lo??'',hi:df.hi??''});n++});dg.close();dg.remove();save();toast(`${n} valori adăugate în Analize`);dosTab='lab';render()}}

/* ===== src/reports.js ===== */
/* Tensiunea Mea · rapoarte pe pacient */
const R={tab:'sum',days:30,from:addD(today(),-29),to:today()};let lastPdf=null;
const rng=()=>R.days?[addD(today(),-(R.days-1)),today()]:[R.from,R.to],
heat=(a,from,to)=>{const m={};a.forEach(x=>(m[x.date]=m[x.date]||[]).push(x));let h='';for(let d=from,n=0;d<=to&&n<400;d=addD(d,1),n++){const g=m[d],c=g?catOf(avg(g.map(x=>x.sys)),avg(g.map(x=>x.dia))):null;h+=`<i style="${c?`background:${c.c}`:''}" class="${c?'':'em'}" title="${fmtD(d)}${g?' · medie '+r0(avg(g.map(x=>x.sys)))+'/'+r0(avg(g.map(x=>x.dia))):' · fără măsurători'}">${+d.slice(8)}</i>`}return`<div class="heat">${h}</div>`},
heatA=(ad,from,to)=>{let h='';for(let d=from,n=0;d<=to&&n<400;d=addD(d,1),n++){const v=ad.days[d];h+=`<i style="${v===true?'background:#16a37a':v===false?'background:#e5484d':''}" class="${v==null?'em':''}" title="${fmtD(d)}${v==null?' · fără doze programate':v?' · toate dozele luate':' · doze ratate'}">${+d.slice(8)}</i>`}return`<div class="heat">${h}</div>`},
pct=(n,d)=>d?r0(n/d*100)+'%':'—';
function bpTable(a){return`<table class="tb"><tr><th>Data</th><th>Ora</th><th>TA</th><th>Puls</th><th>Încadrare</th></tr>${a.map(x=>`<tr><td>${fmtD(x.date)}</td><td>${x.time}</td><td><b>${x.sys}/${x.dia}</b></td><td>${x.pulse||''}</td><td>${esc(catOf(x.sys,x.dia).n)}</td></tr>`).join('')}</table>`}
function slotTable(p,from,to){const ad=adh(p,from,to);return`<table class="tb"><tr><th>Ora programată</th><th>Medicament</th><th>Luate</th><th>Ora medie reală</th></tr>${Object.keys(ad.slot).sort().map(t=>{const s=ad.slot[t],ms=data.meds.filter(m=>m.pid===p&&!m.prn&&(m.times||[]).includes(t));return`<tr><td><b>${t}</b></td><td>${ms.map(m=>esc(m.name)+' '+esc(m.dose||'')).join(', ')}</td><td>${pct(s.taken,s.exp)}</td><td>${s.dl.length?hm(mins(t)+avg(s.dl))+(Math.abs(avg(s.dl))>=15?` (${avg(s.dl)>0?'+':''}${r0(avg(s.dl))} min)`:''):'—'}</td></tr>`}).join('')||'<tr><td colspan="4" class="mu">Nu există doze programate în perioadă.</td></tr>'}</table>`}
function cmpCard(from,to,s){const len=Math.round((dts(to)-dts(from))/864e5)+1,pf=addD(from,-len),pt=addD(from,-1),pa=pbp(pid,pf,pt);if(!pa.length||!s.n)return'';const q=bpStats(pa,pid),a1=adh(pid,from,to),a0=adh(pid,pf,pt),dl=(x,u='',inv=0)=>{const d=r1(x);const g=inv?d<0:d>0;return`<b class="${d===0?'':g?'er':'ok'}">${d>0?'+':''}${d}${u}</b>`};
 return`<div class="card"><h2>Față de perioada anterioară</h2><small class="mu">${fmtD(pf)} – ${fmtD(pt)} (${q.n} măsurători)</small><div class="row"><span>Sistolică medie<small>${r0(q.sys)} → ${r0(s.sys)}</small></span>${dl(s.sys-q.sys)}</div><div class="row"><span>Diastolică medie<small>${r0(q.dia)} → ${r0(s.dia)}</small></span>${dl(s.dia-q.dia)}</div><div class="row"><span>Sub țintă<small>${r0(q.inT/q.n*100)}% → ${r0(s.inT/s.n*100)}%</small></span>${dl(s.inT/s.n*100-q.inT/q.n*100,' p.p.',1)}</div>${a1.exp&&a0.exp?`<div class="row"><span>Aderență pastile<small>${r0(a0.pct)}% → ${r0(a1.pct)}%</small></span>${dl(a1.pct-a0.pct,' p.p.',1)}</div>`:''}</div>`}
const RT=[['sum','Rezumat'],['bp','Tensiune'],['med','Pastile'],['cor','Corelații'],['life','Stil de viață'],['body','Corp'],['lab','Analize'],['doc','Pentru medic'],['all','Toți pacienții']];
V.rep=()=>{if(!P())return onboard();const[from,to]=rng(),a=pbp(pid,from,to),p=P(),s=bpStats(a,pid),t=tgt(pid);
 const bar0=`${R.tab==='all'?'':`<div class="noprint" style="margin-top:8px"><div class="seg sc">${[[7,'7 zile'],[30,'30 zile'],[90,'90 zile'],[180,'6 luni'],[0,'Perioadă']].map(([d,n])=>`<button class="${R.days===d?'on':''}" data-rd="${d}">${n}</button>`).join('')}</div>${R.days?'':`<div class="form" style="margin-top:8px"><label>De la<input type="date" id="rf" value="${R.from}"></label><label>Până la<input type="date" id="rt" value="${R.to}"></label></div>`}</div>`}`;
 const head=`<div class="card">${bar0}<p class="mu" style="margin:12px 0 0">${esc(p.name)} · ${fmtD(from)} – ${fmtD(to)}</p></div>`;
 if(R.tab==='all'){const t0=today(),f=addD(t0,-29);return head+`<div class="card"><h2>Toți pacienții (ultimele 30 de zile)</h2><table class="tb"><tr><th>Pacient</th><th>Ultima</th><th>Medie</th><th>Sub țintă</th><th>Pastile</th></tr>${data.patients.map(q=>{const b=pbp(q.id,f,t0),st=bpStats(b,q.id),l=pbp(q.id).slice(-1)[0],ad=adh(q.id,f,t0);return`<tr><td><b>${esc(q.name)}</b></td><td>${l?l.sys+'/'+l.dia:'—'}</td><td>${st.n?r0(st.sys)+'/'+r0(st.dia):'—'}</td><td>${st.n?pct(st.inT,st.n):'—'}</td><td class="${pctCls(ad.pct)}">${ad.exp?r0(ad.pct)+'%':'—'}</td></tr>`}).join('')}</table></div>`}
 if(R.tab==='sum')return head+`<div class="grid"><div class="card kpi"><small>Media TA</small><b>${s.n?r0(s.sys)+'/'+r0(s.dia):'—'}</b></div><div class="card kpi"><small>Min – max sistolică</small><b>${s.n?s.smin+' – '+s.smax:'—'}</b></div><div class="card kpi"><small>Puls mediu</small><b>${s.pn?r0(s.pulse):'—'}</b></div><div class="card kpi"><small>Sub țintă ${t.sys}/${t.dia}</small><b>${s.n?pct(s.inT,s.n):'—'}</b></div></div>
${cmpCard(from,to,s)}<div class="card"><h2>Concluzii</h2><div class="ins">${insights(pid,from,to).map(([c,h])=>`<div class="in2 ${c}"><i>${c==='warn'?'!':c==='good'?'✓':'•'}</i><span>${h}</span></div>`).join('')}</div><small class="mu" style="display:block;margin-top:10px">Concluzii automate, orientative. ${DISC}</small></div>
<div class="card"><h2>Evoluția tensiunii</h2>${a.length?bpChart(a,pid,from,to):'<div class="empty">Fără date.</div>'}</div>
<div class="card"><h2>Distribuția valorilor</h2>${CATS.map((c,i)=>s.cats[i]?`<div style="margin:10px 0"><div class="row" style="border:0;padding:0"><span><i class="dot" style="background:${c.c}"></i>${c.n}</span><b>${s.cats[i]} (${pct(s.cats[i],s.n)})</b></div>${bar(s.cats[i]/s.n*100,c.c)}</div>`:'').join('')||'<div class="empty">Fără date.</div>'}<small class="mu">Clasificare orientativă ESC/ESH 2018 pentru măsurători în cabinet; ghidul ESC 2024 folosește 3 categorii (sub 120/70, 120–139/70–89, ≥140/90). Încadrarea finală o face medicul.</small></div>`;
 if(R.tab==='bp'){const bk=BUCK.map((b,i)=>[b,a.filter(x=>buck(x.time)===i)]),hi=[...a].sort((x,y)=>y.sys-x.sys).slice(0,3),lo=[...a].sort((x,y)=>x.sys-y.sys).slice(0,3);
 return head+`<div class="card"><h2>Tensiune în timp</h2>${a.length?bpChart(a,pid,from,to):'<div class="empty">Fără date.</div>'}<small class="mu">Culoarea punctelor arată încadrarea fiecărei măsurători. Liniile verzi sunt ținta.</small></div>
<div class="card"><h2>Puls</h2>${a.some(x=>+x.pulse)?pulseChart(a,from,to):'<div class="empty">Nu ai notat pulsul.</div>'}</div>
<div class="card"><h2>În funcție de momentul zilei</h2><table class="tb"><tr><th>Moment</th><th>Nr.</th><th>Medie</th><th>Sub țintă</th></tr>${bk.map(([b,g])=>`<tr><td>${b[0]}<small class="mu"> ${b[1]}</small></td><td>${g.length}</td><td>${g.length?r0(avg(g.map(x=>x.sys)))+'/'+r0(avg(g.map(x=>x.dia))):'—'}</td><td>${g.length?pct(g.filter(x=>inTgt(x,pid)).length,g.length):'—'}</td></tr>`).join('')}</table></div>
<div class="card"><h2>Calendar zilnic (media zilei)</h2>${heat(a,from,to)}<div class="leg2">${CATS.map(c=>`<span><i class="dot" style="background:${c.c}"></i>${c.n}</span>`).join('')}</div></div>
<div class="card"><h2>Valori extreme</h2>${a.length?`<b>Cele mai mari</b>${hi.map(x=>bpRow(x,false)).join('')}<b style="display:block;margin-top:12px">Cele mai mici</b>${lo.map(x=>bpRow(x,false)).join('')}`:'<div class="empty">Fără date.</div>'}</div>`}
 if(R.tab==='med'){const ad=adh(pid,from,to),ms=data.meds.filter(m=>m.pid===pid);
 return head+`<div class="grid"><div class="card kpi"><small>Aderență</small><b class="${pctCls(ad.pct)}">${ad.exp?r0(ad.pct)+'%':'—'}</b></div><div class="card kpi"><small>Doze luate</small><b>${ad.taken}/${ad.exp}</b></div><div class="card kpi"><small>Ratate</small><b class="${ad.miss?'er':''}">${ad.miss}</b></div><div class="card kpi"><small>La timp (±1 h)</small><b>${ad.taken?pct(ad.ontime,ad.taken):'—'}</b></div></div>
<div class="card"><h2>Pe medicament</h2>${ms.filter(m=>ad.by[m.id]).map(m=>{const b=ad.by[m.id];return`<div style="margin:12px 0"><div class="row" style="border:0;padding:0"><span>${esc(m.name)} <small style="display:inline">${esc(m.dose||'')}</small></span><b class="${pctCls(b.taken/b.exp*100)}">${pct(b.taken,b.exp)}</b></div>${bar(b.taken/b.exp*100)}<small class="mu">${b.taken} luate · ${b.skip} sărite · ${b.miss} ratate</small></div>`}).join('')||'<div class="empty">Nu există doze programate în perioadă.</div>'}</div>
<div class="card"><h2>Pe ore: programat vs. real</h2>${slotTable(pid,from,to)}<small class="mu">Ora medie reală = media orelor la care ai bifat pastila.</small></div>
<div class="card"><h2>Calendar aderență</h2>${heatA(ad,from,to)}<div class="leg2"><span><i class="dot" style="background:#16a37a"></i>toate luate</span><span><i class="dot" style="background:#e5484d"></i>cu doze ratate</span></div></div>`}
 if(R.tab==='cor'){const c=corr(pid,from,to);return head+`<div class="card"><h2>TA în funcție de ultima pastilă</h2>${c.B.map((b,i)=>{const g=c.g[i];return`<div class="row"><span>${b[2]}<small>${g.length} măsurători</small></span><b>${g.length>=2?r0(avg(g.map(x=>x.sys)))+'/'+r0(avg(g.map(x=>x.dia))):'—'}</b></div>`}).join('')}</div>
<div class="card"><h2>Zile cu toate dozele vs. cu doze ratate</h2><div class="row"><span>Toate dozele luate<small>${c.good.length} măsurători</small></span><b>${c.good.length?r0(avg(c.good.map(x=>x.sys)))+'/'+r0(avg(c.good.map(x=>x.dia))):'—'}</b></div><div class="row"><span>Cu doze ratate<small>${c.bad.length} măsurători</small></span><b>${c.bad.length?r0(avg(c.bad.map(x=>x.sys)))+'/'+r0(avg(c.bad.map(x=>x.dia))):'—'}</b></div></div>
${(()=>{const tf=tagFx(pid,from,to);return tf.length?`<div class="card"><h2>Context și tensiune</h2>${tf.map(x=>`<div class="row"><span>${x.n}<small>${x.na} măsurători cu, ${x.nb} fără</small></span><span><b>${r0(x.as)}/${r0(x.ad)}</b> <small style="display:inline">vs ${r0(x.bs)}/${r0(x.bd)}</small> <span class="chip ${Math.abs(x.d)>=6?'hot':'mid'}">${x.d>0?'+':''}${r0(x.d)}</span></span></div>`).join('')}<small class="mu">Diferența sistolicei cu / fără eticheta aleasă. Apare la minimum 3 măsurători din fiecare.</small></div>`:''})()}${(()=>{const lc=lifeCorr(pid,from,to);return lc.length?`<div class="card"><h2>Stil de viață și tensiune</h2>${lc.map(x=>`<div style="margin:8px 0"><b>${x.label}</b><div class="row"><span>${x.la}<small>${x.A} zile</small></span><b>${x.as!=null?r0(x.as)+'/'+r0(x.ad):'—'}</b></div><div class="row"><span>${x.lb}<small>${x.B} zile</small></span><b>${x.bs!=null?r0(x.bs)+'/'+r0(x.bd):'—'}</b></div></div>`).join('')}<small class="mu">Medii ale zilelor cu măsurători. Orientativ, pe puține zile nu arată o cauză.</small></div>`:''})()}<div class="card"><h2>Sistolica pe ore, cu orele pastilelor</h2>${a.length?hourChart(a,pid):'<div class="empty">Fără date.</div>'}<small class="mu">Liniile verticale marchează orele programate pentru pastile.</small></div><small class="mu">Comparațiile sunt orientative: pe puține măsurători nu arată o legătură de cauză. Discută cu medicul.</small>`}
 if(R.tab==='life'){const s=wstats(pid,from,to),gl=goals(pid),wk=Math.max(1,s.days/7),W=weekRows(pid,from,to),sy=lf(pid,'sym',from,to).sort((a,b)=>b.date.localeCompare(a.date)),mx=Math.max(30,...W.map(x=>x.actMin)),mu=Math.max(1,...W.map(x=>x.alcU));
 const goal=(n,real,tg,u,inv)=>`<tr><td>${n}</td><td>${tg} ${u}</td><td class="${real==null?'':(inv?real>tg:real<tg)?'er':'ok'}"><b>${real==null?'—':real} ${u}</b></td></tr>`;
 return head+`<div class="grid"><div class="card kpi"><small>Mișcare / săpt.</small><b>${r0(s.actMin/wk)} min</b></div><div class="card kpi"><small>Zile active</small><b>${s.actDays}/${s.days}</b></div><div class="card kpi"><small>Alcool / săpt.</small><b>${r1(s.alcU/wk)} u</b></div><div class="card kpi"><small>Apă / zi</small><b>${s.waterD?r0(s.water)+' ml':'—'}</b></div><div class="card kpi"><small>Somn mediu</small><b>${s.sleepN?r1(s.sleep)+' h':'—'}</b></div><div class="card kpi"><small>Pași / zi</small><b>${s.stepsN?r0(s.steps):'—'}</b></div></div>
<div class="card"><h2>Obiective vs. realizat (medie pe săptămână / zi)</h2><table class="tb"><tr><th>Obiectiv</th><th>Țintă</th><th>Realizat</th></tr>${goal('Mișcare',r0(s.actMin/wk),gl.act,'min/săpt.')}${goal('Alcool (maxim)',r1(s.alcU/wk),gl.alc,'u/săpt.',1)}${goal('Apă',s.waterD?r0(s.water):null,gl.water,'ml/zi')}${goal('Somn',s.sleepN?r1(s.sleep):null,gl.sleep,'h')}${goal('Pași',s.stepsN?r0(s.steps):null,gl.steps,'/zi')}${goal('Cafea (maxim)',s.cafeN?r1(s.cafe):null,gl.coffee,'cești/zi',1)}</table></div>
<div class="card"><h2>Mișcare pe săptămâni (minute)</h2><div class="cols">${W.map(x=>`<div><i style="height:${Math.max(3,x.actMin/mx*100)}px;background:${x.actMin>=gl.act?'var(--ok)':'var(--ac)'}"></i><span>${fmtS(x.a)}</span></div>`).join('')}</div><small class="mu">Verde: obiectivul de ${gl.act} min atins.</small></div>
<div class="card"><h2>Alcool pe săptămâni (unități)</h2><div class="cols">${W.map(x=>`<div><i style="height:${Math.max(3,x.alcU/mu*100)}px;background:${x.alcU>gl.alc?'var(--er)':'var(--ac)'}"></i><span>${fmtS(x.a)}</span></div>`).join('')}</div><small class="mu">Roșu: peste limita ta de ${gl.alc} unități. O unitate = 10 g alcool pur.</small></div>
<div class="card"><h2>Pe săptămâni</h2><table class="tb"><tr><th>Săpt.</th><th>Mișcare</th><th>Alcool</th><th>Apă</th><th>Somn</th></tr>${W.map(x=>`<tr><td>${fmtS(x.a)}</td><td>${x.actMin} min</td><td>${x.alcU} u</td><td>${x.waterD?r0(x.water):'—'}</td><td>${x.sleepN?r1(x.sleep):'—'}</td></tr>`).join('')}</table></div>
<div class="card"><h2>Simptome notate</h2>${sy.map(x=>`<div class="row"><span>${esc(x.t)}<small>${fmtD(x.date)} ${x.time||''}${x.note?' · '+esc(x.note):''}</small></span><span class="chip ${x.sev>=3?'hot':x.sev===2?'mid':'good'}">${['','ușor','moderat','sever'][x.sev||1]}</span></div>`).join('')||'<div class="empty">Niciun simptom notat în perioadă.</div>'}</div>`}
 if(R.tab==='body'){const all=vall(pid,'weight'),w=all.filter(x=>x.date>=from&&x.date<=to),use=w.length>=2?w:all,h=+P().height||0,wg=wtGoal(pid),ix=indices(pid);
 const ch=(pts,f,t,ln,col,hh)=>lineSvg({x0:dts(f).getTime(),x1:dts(t,'23:59').getTime(),xl:xTicks(f,t),h:hh||200,lines:ln||[],series:[{c:col||'#0a6a8a',line:1,pts:pts.map(x=>[dts(x.date,x.time||'12:00').getTime(),+x.v,col||'#0a6a8a',`${fmtD(x.date)} · ${x.v}`])}]});
 const wc=use.length?ch(use,use[0].date,use.length>1?use[use.length-1].date:addD(use[0].date,1),wg&&wg.to?[{y:wg.to,c:'#16a37a',t:'țintă '+wg.to}]:[]):'';
 const d=use.length>1?r1(+use[use.length-1].v-+use[0].v):null;
 return head+`<div class="grid"><div class="card kpi"><small>Greutate actuală</small><b>${all.length?all[all.length-1].v+' kg':'—'}</b></div><div class="card kpi"><small>Modificare în perioadă</small><b class="${d>0?'er':d<0?'ok':''}">${d==null?'—':(d>0?'+':'')+d+' kg'}</b></div><div class="card kpi"><small>IMC</small><b>${ix&&ix.bmi?r1(ix.bmi):'—'}</b></div><div class="card kpi"><small>Țintă greutate</small><b>${wg?wg.to+' kg':'—'}</b></div></div>
<div class="card"><h2>Evoluția greutății</h2>${wc||'<div class="empty">Adaugă greutăți în Dosar → Indici.</div>'}${wg&&wg.eta?`<small class="mu">${wg.eta}</small>`:''}</div>
${h&&use.length?`<div class="card"><h2>IMC în timp</h2><table class="tb"><tr><th>Data</th><th>Greutate</th><th>IMC</th></tr>${use.slice(-12).reverse().map(x=>`<tr><td>${fmtD(x.date)}</td><td>${x.v} kg</td><td>${r1(x.v/((h/100)**2))}</td></tr>`).join('')}</table></div>`:''}
${['waist','glucose','temp','spo2'].map(k=>{const z=vall(pid,k).filter(x=>x.date>=from&&x.date<=to);return z.length?`<div class="card"><h2>${VK[k][0]} (${VK[k][1]})</h2>${z.length>1?ch(z,z[0].date,z[z.length-1].date,[],'#d946a8',170):''}<small class="mu">${z.length} înregistrări · ultima ${z[z.length-1].v} ${VK[k][1]} (${fmtD(z[z.length-1].date)})</small></div>`:''}).join('')}
<div class="card"><h2>Indici de sănătate</h2>${ix&&ix.items.length?ix.items.map(i=>`<div class="row"><span>${i.n}<small>${i.c?i.c[0]:''}</small></span><b>${i.v} ${i.u}</b></div>`).join(''):'<div class="empty">Completează profilul (sex, vârstă, înălțime, greutate).</div>'}</div>`}
 if(R.tab==='lab')return head+labRep(pid);
 if(R.tab==='doc'){const sel=repSel();return head+`<div class="card"><h2>Raport pentru medic (PDF)</h2><p class="mu" style="margin-top:0">Bifează ce să conțină raportul. Alegerile se țin minte.</p>${REPS.map(([k,n])=>`<label class="ckl rs"><input type="checkbox" data-rs="${k}"${sel[k]?' checked':''}> <span>${n}</span></label>`).join('')}<div class="acts2" style="margin-top:14px"><button class="btn" data-pdf="rep">Creează PDF</button><button class="btn s" data-rsall="1">Dosar complet</button><button class="btn s" data-rsall="0">Doar tensiune</button></div></div>
${lastPdf&&lastPdf.pid===pid?`<div class="card"><h2>✅ Raport gata</h2><p class="mu" style="margin-top:0">${esc(lastPdf.name)} · ${(lastPdf.blob.size/1024).toFixed(0)} KB</p><div class="acts2"><button class="btn" data-pdfs="share">Distribuie / Tipărește</button><button class="btn s" data-pdfs="dl">Descarcă</button></div><small class="mu" style="display:block;margin-top:8px">„Distribuie” deschide meniul iPhone, unde găsești Tipărește, Salvează în Fișiere, AirDrop, e-mail.</small></div>`:''}
<div class="card"><h2>Export tabele</h2><div class="acts2"><button class="btn s" data-act="csvbp">CSV tensiune</button><button class="btn s" data-act="csvin">CSV pastile</button></div></div>`}};

/* ===== src/pdf.js ===== */
/* Tensiunea Mea · PDF real (jsPDF + font cu diacritice), încărcat la cerere */
const loadJs=src=>new Promise((res,rej)=>{if([...document.scripts].some(s=>s.src.endsWith(src)))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Nu pot încărca '+src+'. Verifică dacă a fost încărcat pe GitHub.'));document.head.appendChild(s)});
const loadPdf=async()=>{if(!(window.jspdf&&window.__PDFONT)){await loadJs('jspdf.min.js');await loadJs('pdffont.js')}};
const plain=h=>String(h).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;/g,"'").replace(/&quot;/g,'"');
function svgPng(svg,scale=2){return new Promise((res,rej)=>{const m=/viewBox="0 0 (\d+) (\d+)"/.exec(svg),w=+m[1],h=+m[2],st='<style>text{font-family:DejaVu Sans,Arial,sans-serif;font-size:11px;fill:#6b7c96}.gl{stroke:#e1e8f2;stroke-width:1}.vl{stroke:#0a6a8a;stroke-width:1;stroke-dasharray:2 3}.vt{fill:#0a6a8a;font-weight:700}</style>',
 s=svg.replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `).replace(/(<svg[^>]*>)/,'$1'+st),im=new Image();
 im.onload=()=>{const c=document.createElement('canvas');c.width=w*scale;c.height=h*scale;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);res({url:c.toDataURL('image/png'),w,h})};im.onerror=()=>rej(new Error('Grafic indisponibil'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)})}
class Pdf{constructor(foot){const{jsPDF}=window.jspdf;this.d=new jsPDF({unit:'mm',format:'a4',compress:true});const d=this.d;d.addFileToVFS('r.ttf',window.__PDFONT.r);d.addFont('r.ttf','DJ','normal');d.addFileToVFS('b.ttf',window.__PDFONT.b);d.addFont('b.ttf','DJ','bold');this.M=15;this.W=180;this.y=15;this.foot=foot;this.TEAL=[10,106,138]}
 f(b,s,c){this.d.setFont('DJ',b?'bold':'normal');this.d.setFontSize(s||10);const k=c||[23,37,61];this.d.setTextColor(k[0],k[1],k[2])}
 np(){this.d.addPage();this.y=15}need(h){if(this.y+h>280)this.np()}
 lines(t,w,s,b){this.f(b,s);return this.d.splitTextToSize(String(t??''),w)}
 title(t,sub){const d=this.d;d.setFillColor(...this.TEAL);d.rect(0,0,210,26,'F');this.f(1,17,[255,255,255]);d.text(t,this.M,12);this.f(0,9.5,[220,240,246]);if(sub)d.text(sub,this.M,19.5);this.y=34}
 h2(t){this.need(14);const d=this.d;this.y+=3;d.setFillColor(231,243,247);d.roundedRect(this.M,this.y-4.6,this.W,7,1.5,1.5,'F');this.f(1,11,this.TEAL);d.text(t,this.M+2.5,this.y+.2);this.y+=7.5}
 p(t,s=9.5,c,b){for(const l of this.lines(t,this.W,s,b)){this.need(5);this.f(b,s,c);this.d.text(l,this.M,this.y);this.y+=s*.46+.8}this.y+=1}
 box(t,col){const L=this.lines(t,this.W-6,9.5,1),h=L.length*4.6+4;this.need(h+2);const d=this.d;d.setFillColor(...(col||[255,232,235]));d.roundedRect(this.M,this.y-3.4,this.W,h,2,2,'F');this.f(1,9.5,col?[90,60,0]:[163,23,42]);L.forEach((l,i)=>d.text(l,this.M+3,this.y+1+i*4.6));this.y+=h+1.5}
 kv(a){const cw=this.W/2;let i=0;a.filter(x=>x[1]).forEach(([k,v])=>{const col=i%2,x=this.M+col*cw;if(!col)this.need(11);this.f(0,7.5,[107,124,150]);this.d.text(k.toUpperCase(),x,this.y);this.f(1,10);const L=this.lines(v,cw-4,10,1);this.d.text(L[0]+(L.length>1?'…':''),x,this.y+4.4);if(col)this.y+=10;i++});if(i%2)this.y+=10;this.y+=1}
 table(head,rows,w,o={}){const d=this.d,sum=w.reduce((a,b)=>a+b,0),W=w.map(x=>x*this.W/sum),hd=()=>{this.need(9);d.setFillColor(...this.TEAL);d.rect(this.M,this.y-4,this.W,6.2,'F');let x=this.M;this.f(1,8,[255,255,255]);head.forEach((h,i)=>{d.text(String(h),x+1.5,this.y);x+=W[i]});this.y+=5.8};hd();
  rows.forEach((r,ri)=>{const cells=r.map(c=>typeof c==='object'&&c?c:{t:c}),L=cells.map((c,i)=>this.lines(c.t,W[i]-3,8.2,c.b)),h=Math.max(...L.map(l=>l.length))*3.7+2.2;if(this.y+h>282){this.np();hd()}
   if(ri%2){d.setFillColor(246,249,251);d.rect(this.M,this.y-3.4,this.W,h,'F')}let x=this.M;cells.forEach((c,i)=>{this.f(c.b,8.2,c.c);L[i].forEach((l,j)=>d.text(l,x+1.5,this.y+j*3.7));x+=W[i]});this.y+=h});this.y+=2}
 async chart(svg){const g=await svgPng(svg),h=this.W*g.h/g.w;this.need(h+2);this.d.addImage(g.url,'PNG',this.M,this.y-1,this.W,h);this.y+=h+2}
 finish(){const d=this.d,n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setDrawColor(225,232,242);d.line(this.M,285,this.M+this.W,285);this.f(0,7,[107,124,150]);d.text(this.foot,this.M,289);d.text(`Pagina ${i} / ${n}`,this.M+this.W,289,{align:'right'});d.text('Evidență personală, nu înlocuiește consultul medical.',this.M+this.W/2,293,{align:'center'})}return d.output('blob')}}
const REPS=[['pat','Date pacient',1],['idx','Indici de sănătate',1],['dx','Diagnostice',1],['meds','Tratament și orar pastile',1],['bp','Tensiune: rezumat, concluzii, grafic',1],['bpt','Tabel cu toate măsurătorile TA',1],['adh','Aderență la tratament',1],['lab','Analize: ultimele valori',1],['labh','Analize: tot istoricul',0],['vis','Consultații',1],['vit','Greutate și alte măsurători',0],['prof','Profil detaliat: stil de viață, istoric, familie',1],['goal','Obiective și stil de viață (mișcare, alcool, apă, somn)',1],['sym','Simptome notate',1],['docl','Lista documentelor și textul lor',0],['ann','Anexe: pozele documentelor',0]];
const repSel=()=>{const s=data.settings.rep||{};return Object.fromEntries(REPS.map(([k,,d])=>[k,s[k]!==undefined?s[k]:!!d]))};
const dnames=m=>!m.days||!m.days.length||m.days.length===7?'zilnic':DORD.filter(i=>m.days.includes(i)).map(i=>DOWN[i]).join(', ');
async function buildReport(sel,from,to){await loadPdf();const p=P(),a=age(p),pd=new Pdf(`Sănătate · ${pname(p)} · ${fmtD(today())}`);pd.title('Raport medical',`${pname(p)} · perioada ${fmtD(from)} – ${fmtD(to)} · generat ${fmtD(today())}`);const t=tgt(pid),bps=pbp(pid,from,to),s=bpStats(bps,pid),ad=adh(pid,from,to);
 if(sel.pat){pd.h2('Date pacient');const w=vlast(pid,'weight'),ix=indices(pid);pd.kv([['Pacient',pname(p)],['Sex',SEX[p.sex]],['Data nașterii',p.born?fmtD(p.born)+(a!=null?` (${a} ani)`:''):''],['Înălțime',p.height?p.height+' cm':''],['Greutate',w?`${w.v} kg (${fmtD(w.date)})`:''],['IMC',ix&&ix.bmi?r1(ix.bmi)+' kg/m²':''],['Grupa de sânge',p.blood],['Asigurare',p.ins],['Contact urgență',[p.ec,p.ecp].filter(Boolean).join(' · ')]]);if(p.allergies)pd.box('Alergii / intoleranțe: '+p.allergies);if(p.notes)pd.p('Note: '+p.notes,9)}
 if(sel.idx){const ix=indices(pid);if(ix&&ix.items.length){pd.h2('Indici de sănătate (orientativ)');pd.table(['Indicator','Valoare','Interpretare'],ix.items.map(i=>[i.n,{t:`${i.v} ${i.u}`,b:1},(i.c?i.c[0]+'. ':'')+(i.note||'')]),[5,2.5,7])}}
 if(sel.dx){const l=data.dx.filter(x=>x.pid===pid).sort((x,y)=>(x.status==='rezolvat')-(y.status==='rezolvat'));if(l.length){pd.h2('Diagnostice');pd.table(['Diagnostic','Cod','Din','Stare'],l.map(x=>[{t:x.name,b:1},x.code||'',x.date?fmtD(x.date):'',x.status==='rezolvat'?'Rezolvat':'Activ']),[8,2,2.5,2.5])}}
 if(sel.meds){const ms=data.meds.filter(m=>m.pid===pid&&(!m.end||m.end>=from));pd.h2('Tratament și orar pastile');if(ms.length){pd.table(['Medicament','Doză','Ore','Zile','Perioadă'],ms.map(m=>[{t:m.name,b:1},m.dose||'',m.prn?'la nevoie':(m.times||[]).join(', '),m.prn?'—':dnames(m),`din ${fmtD(m.start)}${m.end?' până la '+fmtD(m.end):''}`]),[4,2,3,3,4]);const by={};ms.filter(m=>!m.prn).forEach(m=>(m.times||[]).forEach(h=>(by[h]=by[h]||[]).push(m.name+(m.dose?' '+m.dose:''))));const hs=Object.keys(by).sort();if(hs.length)pd.table(['Ora','Ce se ia'],hs.map(h=>[{t:h,b:1},by[h].join(' · ')]),[1.5,10])}else pd.p('Niciun medicament.',9)}
 if(sel.bp){pd.h2('Tensiune arterială');if(bps.length){pd.kv([['Măsurători',`${s.n} în ${s.days} zile`],['Medie',`${r0(s.sys)}/${r0(s.dia)} mmHg`],['Sistolică min–max',`${s.smin}–${s.smax}`],['Diastolică min–max',`${s.dmin}–${s.dmax}`],['Puls mediu',s.pn?r0(s.pulse)+' bpm':''],[`Sub ținta ${t.sys}/${t.dia}`,`${r0(s.inT/s.n*100)}%`]]);await pd.chart(bpChart(bps,pid,from,to));insights(pid,from,to).forEach(([,h])=>pd.p('• '+plain(h),9.2));pd.table(['Încadrare','Nr.','%'],CATS.map((c,i)=>s.cats[i]?[{t:c.n,c:[...hex(c.c)],b:1},String(s.cats[i]),r0(s.cats[i]/s.n*100)+'%']:null).filter(Boolean),[6,1.5,1.5]);pd.p('Încadrare orientativă ESC/ESH 2018 (cabinet).',7.5,[107,124,150])}else pd.p('Nu există măsurători în perioadă.',9)}
 if(sel.bpt&&bps.length){pd.h2('Toate măsurătorile TA');pd.table(['Data','Ora','TA','Puls','Încadrare','Notă'],bps.map(x=>[fmtD(x.date),x.time,{t:x.sys+'/'+x.dia,b:1,c:hex(catOf(x.sys,x.dia).c)},x.pulse||'',catOf(x.sys,x.dia).n,x.note||'']),[2.2,1.4,1.8,1.2,3.6,4.5])}
 if(sel.adh&&ad.exp){pd.h2('Aderență la tratament');pd.p(`Aderență generală: ${r0(ad.pct)}% (${ad.taken} luate, ${ad.skip} sărite, ${ad.miss} ratate din ${ad.exp} programate).`,10,null,1);const ms=data.meds.filter(m=>m.pid===pid&&ad.by[m.id]);pd.table(['Medicament','Programate','Luate','Sărite','Ratate','%'],ms.map(m=>{const b=ad.by[m.id];return[{t:m.name,b:1},b.exp,b.taken,b.skip,b.miss,r0(b.taken/b.exp*100)+'%']}),[5,2,1.5,1.5,1.5,1.5]);const sl=Object.keys(ad.slot).sort();if(sl.length)pd.table(['Ora programată','Luate','Ora medie reală'],sl.map(h=>{const q=ad.slot[h];return[h,pct(q.taken,q.exp),q.dl.length?hm(mins(h)+avg(q.dl)):'—']}),[3,2,3])}
 const L=data.labs.filter(x=>x.pid===pid),lt=x=>{const f=labFlag(x);return f==='H'?{t:'↑ crescut',b:1,c:[200,30,50]}:f==='L'?{t:'↓ scăzut',b:1,c:[200,30,50]}:{t:'în limite',c:[20,120,80]}};
 if(sel.lab&&L.length){pd.h2('Analize: ultimele valori');const last={};L.sort((x,y)=>x.date.localeCompare(y.date)).forEach(x=>last[x.t]=x);const rows=Object.values(last).sort((x,y)=>(labFlag(x)==='N')-(labFlag(y)==='N')||x.t.localeCompare(y.t));pd.table(['Analiza','Valoare','Referință','Data','Stare'],rows.map(x=>[{t:x.t,b:1},{t:`${x.v} ${x.u||''}`,b:1},labRef(x)+' '+(x.u||''),fmtD(x.date),lt(x)]),[5,2.5,3,2,2.2]);pd.p('Intervale de referință orientative; fiecare laborator are ale lui.',7.5,[107,124,150])}
 if(sel.labh&&L.length){pd.h2('Analize: tot istoricul');pd.table(['Data','Analiza','Valoare','Referință','Stare'],[...L].sort((x,y)=>y.date.localeCompare(x.date)||x.t.localeCompare(y.t)).map(x=>[fmtD(x.date),x.t,{t:`${x.v} ${x.u||''}`,b:1},labRef(x),lt(x)]),[2,5,2.5,3,2.2])}
 if(sel.vis){const l=data.visits.filter(x=>x.pid===pid).sort((x,y)=>y.date.localeCompare(x.date));if(l.length){pd.h2('Consultații');pd.table(['Data','Specialitate','Motiv și concluzii','Control'],l.map(x=>[fmtD(x.date),x.spec||'',[x.reason,x.concl].filter(Boolean).join(' — '),x.next?fmtD(x.next):'']),[2,3.5,8,2])}}
 if(sel.vit){const w=vall(pid,'weight');if(w.length>1){pd.h2('Greutate');const f=w[0].date,tt=w[w.length-1].date;await pd.chart(lineSvg({x0:dts(f).getTime(),x1:dts(tt,'23:59').getTime(),xl:xTicks(f,tt),h:190,series:[{c:'#0a6a8a',line:1,pts:w.map(x=>[dts(x.date,'12:00').getTime(),+x.v,'#0a6a8a',''])}]}))}const o=data.vit.filter(x=>x.pid===pid).sort((x,y)=>y.date.localeCompare(x.date)).slice(0,40);if(o.length){pd.h2('Alte măsurători');pd.table(['Data','Ce','Valoare','Notă'],o.map(x=>[fmtD(x.date),VK[x.k][0],`${x.v} ${VK[x.k][1]}`,x.note||'']),[2,4,3,6])}}
 if(sel.prof){const fam=(p.fam||[]).map(k=>(FAM.find(f=>f[0]===k)||[0,k])[1]).join(', '),OA={deloc:'Deloc',ocazional:'Ocazional',moderat:'Moderat',frecvent:'Frecvent'},OP={sed:'Sedentar',usor:'Ușoară',mod:'Moderată',int:'Intensă'},OS={nu:'Nefumător',fost:'Fost fumător',da:'Fumător'};
  const rows=[['Fumat',(OS[p.smoke]||'')+(p.smoke==='da'&&p.cig?` (${p.cig}/zi)`:'')],['Alcool',OA[p.alc]],['Activitate fizică',OP[p.act]],['Cafele pe zi',p.coffee],['Somn mediu',p.sleep?p.sleep+' h':''],['Alimentație',p.diet],['Alergii',p.allergies],['Intoleranțe la medicamente',p.intol],['Boli cronice',p.chronic],['Operații / spitalizări',p.surg],['Suplimente',p.supp],['Antecedente familiale',fam+(p.famnote?' · '+p.famnote:'')],['Specialist',[p.spec,p.sphone].filter(Boolean).join(' · ')],['Cabinet',p.clinic],['Farmacie',p.pharm],['Localitate / ocupație',[p.city,p.job].filter(Boolean).join(' · ')]].filter(x=>x[1]);
  if(rows.length){pd.h2('Profil detaliat');pd.kv(rows)}}
 if(sel.goal){const w=wstats(pid,from,to),g=goals(pid),wk=Math.max(1,w.days/7),wg=wtGoal(pid);if(lf(pid,null,from,to).length||wg){pd.h2('Obiective și stil de viață');
  const R=[['Mișcare',`${r0(w.actMin/wk)} min/săpt.`,`${g.act} min/săpt.`,w.actMin/wk>=g.act],['Alcool',`${r1(w.alcU/wk)} unități/săpt.`,`max ${g.alc}`,w.alcU/wk<=g.alc],['Apă',w.waterD?r0(w.water)+' ml/zi':'—',g.water+' ml/zi',w.waterD?w.water>=g.water:null],['Somn',w.sleepN?r1(w.sleep)+' h':'—',g.sleep+' h',w.sleepN?w.sleep>=g.sleep:null],['Pași',w.stepsN?r0(w.steps)+'/zi':'—',g.steps+'/zi',w.stepsN?w.steps>=g.steps:null],['Cafea',w.cafeN?r1(w.cafe)+' cești/zi':'—','max '+g.coffee,w.cafeN?w.cafe<=g.coffee:null]];
  pd.table(['Obiectiv','Realizat (medie)','Țintă','Stare'],R.map(x=>[{t:x[0],b:1},x[1],x[2],x[3]==null?'—':x[3]?{t:'atins',c:[20,120,80]}:{t:'sub țintă',c:[200,30,50]}]),[3.5,4,3.5,2.5]);
  pd.kv([['Zile cu mișcare',`${w.actDays} din ${w.days}`],['Energie consumată prin mișcare (estimare)',w.actKcal?r0(w.actKcal)+' kcal':''],['Zile cu alcool',w.alcDays||'']].filter(x=>x[1]!==''));
  if(wg&&wg.cur)pd.p(`Greutate: ${wg.cur} kg · țintă ${wg.to} kg · ${Math.abs(wg.rem)<=.3?'ținta este atinsă':'mai sunt '+Math.abs(wg.rem)+' kg'}${wg.eta?' · '+wg.eta:''}`,9.5);
  const A={};lf(pid,'act',from,to).forEach(x=>{const k=x.t||'Altele';A[k]=A[k]||{n:0,m:0};A[k].n++;A[k].m+=+x.m||0});const ak=Object.keys(A);if(ak.length)pd.table(['Activitate','Sesiuni','Minute'],ak.sort((a,b)=>A[b].m-A[a].m).map(k=>[k,A[k].n,A[k].m]),[6,2,2]);
  const lc=lifeCorr(pid,from,to);lc.forEach(x=>pd.p(`• ${x.label}: ${x.la} ${x.as!=null?r0(x.as)+'/'+r0(x.ad):'—'} (${x.A} zile) față de ${x.lb} ${x.bs!=null?r0(x.bs)+'/'+r0(x.bd):'—'} (${x.B} zile).`,9));if(lc.length)pd.p('Medii pe zile cu măsurători; orientativ, nu dovedește o cauză.',7.5,[107,124,150])}}
 if(sel.sym){const sy=lf(pid,'sym',from,to).sort((a,b)=>b.date.localeCompare(a.date));if(sy.length){pd.h2('Simptome notate');pd.table(['Data','Simptom','Intensitate','Notă'],sy.map(x=>[fmtD(x.date)+(x.time?' '+x.time:''),{t:x.t,b:1},['','ușor','moderat','sever'][x.sev||1],x.note||'']),[2.8,4,2,6])}}
 if(sel.docl){const ds=data.docs.filter(x=>x.pid===pid).sort((a,b)=>(b.date||'').localeCompare(a.date||''));if(ds.length){pd.h2('Documente');pd.table(['Data','Document','Tip','Fișiere'],ds.map(x=>[x.date?fmtD(x.date):'',{t:x.title,b:1},DOCK[x.kind]||'',String((x.files||[]).length)]),[2,7,3,1.5]);ds.filter(x=>x.text).forEach(x=>{pd.h2('Text: '+x.title);pd.p(x.text.slice(0,2500),8.5)})}}
 if(sel.ann){const ds=data.docs.filter(x=>x.pid===pid&&(x.files||[]).length);for(const x of ds)for(const f of x.files){if(f.pdf||f.gen){pd.np();pd.h2(x.title);pd.p(`Fișier „${f.name}” atașat în aplicație (nu poate fi inclus în acest raport).`,9);continue}const u=await Files.dataUrl(f.id);if(!u)continue;pd.np();pd.h2(`${x.title} · ${DOCK[x.kind]||''}${x.date?' · '+fmtD(x.date):''}`);const mw=180,mh=245,r=Math.min(mw/f.w,mh/f.h);pd.d.addImage(u,'JPEG',pd.M,pd.y,f.w*r,f.h*r,undefined,'FAST')}}
 return pd.finish()}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
async function buildEmergency(){await loadPdf();const p=P(),a=age(p),pd=new Pdf(`Fișă de urgență · ${pname(p)} · ${fmtD(today())}`);pd.title('Fișă de urgență medicală',`${pname(p)} · actualizat ${fmtD(today())}`);const w=vlast(pid,'weight'),dxa=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat'),ms=data.meds.filter(m=>m.pid===pid&&(!m.end||m.end>=today())),l=pbp(pid).slice(-1)[0];
 pd.h2('Date esențiale');pd.kv([['Pacient',pname(p)],['Sex',SEX[p.sex]],['Data nașterii',p.born?fmtD(p.born)+(a!=null?` (${a} ani)`:''):''],['Grupa de sânge',p.blood],['Înălțime / greutate',[p.height&&p.height+' cm',w&&w.v+' kg'].filter(Boolean).join(' / ')],['Asigurare',p.ins]]);
 pd.h2('Alergii / intoleranțe');pd.box([p.allergies,p.intol&&'Intoleranțe la medicamente: '+p.intol].filter(Boolean).join('\n')||'Nu sunt notate alergii.',(p.allergies||p.intol)?null:[236,244,247]);if(p.chronic||p.surg){pd.h2('Istoric');pd.kv([['Boli cronice',p.chronic],['Operații / spitalizări',p.surg]].filter(x=>x[1]))}
 pd.h2('Afecțiuni active');pd.p(dxa.length?dxa.map(x=>'• '+x.name+(x.code?' ('+x.code+')':'')+(x.date?', din '+fmtD(x.date):'')).join('\n'):'Niciun diagnostic notat.',10);
 pd.h2('Tratament curent');if(ms.length)pd.table(['Medicament','Doză','Program'],ms.map(m=>[{t:m.name,b:1},m.dose||'',m.prn?'la nevoie':(m.times||[]).join(', ')+' · '+dnames(m)]),[5,2.5,5]);else pd.p('Niciun medicament activ.',10);
 pd.h2('Contacte');pd.kv([['Medic de familie',[p.doctor,p.dphone].filter(Boolean).join(' · ')],['Contact de urgență',[p.ec,p.ecp].filter(Boolean).join(' · ')]]);if(l)pd.p(`Ultima tensiune: ${l.sys}/${l.dia} mmHg${l.pulse?', puls '+l.pulse:''} (${fmtD(l.date)} ${l.time}).`,9.5);if(p.notes)pd.p('Note: '+p.notes,9.5);return pd.finish()}

/* ===== src/care.js ===== */
/* Sănătate · prevenție (vaccinuri/controale), vizita la medic, cronologie, card de urgență, backup și import CSV */
const addM=(s,n)=>{const[y,m,d]=s.split('-').map(Number),x=new Date(y,m-1+n,1),last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(Math.min(d,last))},
PRESETS=[['Vaccin antigripal',12,'vaccin'],['Rapel antitetanos (dT)',120,'vaccin'],['Vaccin pneumococic',60,'vaccin'],['Vaccin COVID-19',12,'vaccin'],['Control cardiologic',6,'control'],['Control stomatolog',6,'control'],['Control oftalmologic',12,'control'],['Analize de rutină',12,'control'],['EKG',12,'control'],['Consult dermatologic (alunițe)',12,'control'],['Mamografie',24,'screening'],['Test Babeș-Papanicolau',36,'screening'],['Colonoscopie / test sânge ocult',24,'screening'],['Densitometrie osoasă',24,'screening']],
PK={vaccin:'💉 Vaccin',control:'🩺 Control',screening:'🔍 Screening'},
EVERY=[['0','O singură dată'],['6','La 6 luni'],['12','La 1 an'],['24','La 2 ani'],['36','La 3 ani'],['60','La 5 ani'],['120','La 10 ani']],
pnext=x=>x.next||(x.last&&+x.every?addM(x.last,+x.every):''),
prevDue=(p,days)=>data.prev.filter(x=>x.pid===p).map(x=>({x,n:pnext(x)})).filter(o=>o.n&&(dts(o.n)-dts(today()))/864e5<=days).sort((a,b)=>a.n.localeCompare(b.n)),
MONTHS=['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'];
let tlF='';
function prevForm(x){const o=x||{};ask(x?'Editează':'Vaccin / control nou',[...(x?[]:[{n:'preset',l:'Alege din listă (opțional)',t:'select',w:1,v:'',o:[['','— scrie singur —'],...PRESETS.map((p,i)=>[String(i),p[0]])]}]),{n:'name',l:'Denumire',v:o.name||'',req:1,w:1},{n:'kind',l:'Tip',t:'select',v:o.kind||'control',o:Object.entries(PK)},{n:'last',l:'Ultima dată efectuat',t:'date',v:o.last||''},{n:'every',l:'Repetare',t:'select',v:String(o.every||0),o:EVERY},{n:'next',l:'Următoarea dată (opțional, are prioritate)',t:'date',v:o.next||''},{n:'note',l:'Notă',v:o.note||'',w:1}],v=>{
 const e=x||{id:id(),pid};Object.assign(e,{name:(v.name||'').trim(),kind:v.kind,last:v.last||'',every:+v.every||0,next:v.next||'',note:(v.note||'').trim()});if(!e.name)return false;if(!x)data.prev.push(e);save()},'Salvează','Anulează',d=>{const s=d.querySelector('[name=preset]');if(s)s.onchange=()=>{const p=PRESETS[+s.value];if(!p)return;d.querySelector('[name=name]').value=p[0];d.querySelector('[name=every]').value=String(p[1]);d.querySelector('[name=kind]').value=p[2]}})}
DOS.prev=()=>{const t=today(),l=data.prev.filter(x=>x.pid===pid).map(x=>({x,n:pnext(x)})).sort((a,b)=>(a.n||'9999').localeCompare(b.n||'9999'));
 return`<div class="card"><h2>🛡️ Prevenție <button class="btn m" data-pr="new" style="float:right">＋ Adaugă</button></h2><small class="mu">Vaccinuri, controale și screening-uri cu data următoare. Primești memento în calendar (Setări → Calendar .ics).</small>${l.map(({x,n})=>{const d=n?Math.round((dts(n)-dts(t))/864e5):null,c=d==null?'':d<0?'hot':d<=30?'mid':'good';return`<div class="row"><div><b>${esc(x.name)}</b> <span class="chip mid">${PK[x.kind]||''}</span><small>${x.last?'Ultima dată: '+fmtD(x.last):'Nicio dată de efectuare'}${+x.every?' · repetă la '+(x.every>=12?x.every/12+' ani':x.every+' luni'):''}</small>${n?`<small>Următoarea: <b>${fmtD(n)}</b> <span class="chip ${c}">${d<0?'depășit cu '+(-d)+' zile':d===0?'azi':'în '+d+' zile'}</span></small>`:''}${x.note?`<small>${esc(x.note)}</small>`:''}</div><div class="ac"><button class="btn s m" data-prdone="${x.id}">Efectuat azi</button><button class="btn s m" data-pr="${x.id}">Editează</button><button class="btn d" data-dpr="${x.id}" aria-label="Șterge">✕</button></div></div>`}).join('')||'<div class="empty">Nimic adăugat încă. Începe cu vaccinul antigripal sau un control la cardiolog.</div>'}</div>`};
/* ---- vizita la medic ---- */
function vpForm(x){const o=x||{};ask(x?'Editează vizita':'Pregătește o vizită',[{n:'date',l:'Data',t:'date',v:o.date||today(),req:1},{n:'time',l:'Ora',t:'time',v:o.time||''},{n:'doctor',l:'Medic',v:o.doctor||(P().doctor||'')},{n:'spec',l:'Specialitate',v:o.spec||'',ph:'ex. Cardiologie'},{n:'qs',l:'Întrebările mele (câte una pe rând)',t:'area',v:o.qs||'',w:1}],v=>{const e=x||{id:id(),pid,reason:'',concl:'',next:''};Object.assign(e,{planned:true,date:v.date,time:v.time||'',doctor:(v.doctor||'').trim(),spec:(v.spec||'').trim(),qs:(v.qs||'').trim()});if(!x)data.visits.push(e);save()})}
function vpAfter(x){ask('După vizită',[{n:'concl',l:'Ce a spus medicul / recomandări / tratament',t:'area',v:x.concl||'',w:1},{n:'next',l:'Următorul control (opțional)',t:'date',v:x.next||''},{n:'reason',l:'Motivul consultației',v:x.reason||(x.qs?(x.qs.split('\n')[0]||''):''),w:1}],v=>{Object.assign(x,{planned:false,concl:(v.concl||'').trim(),next:v.next||'',reason:(v.reason||'').trim()||'Consult'});save();toast('Consultație salvată în dosar')})}
const _vis=DOS.vis;
DOS.vis=()=>{const pl=data.visits.filter(x=>x.pid===pid&&x.planned).sort((a,b)=>a.date.localeCompare(b.date));
 return`<div class="card"><h2>👨‍⚕️ Vizita la medic <button class="btn m" data-vp="new" style="float:right">＋ Pregătește</button></h2><small class="mu">Notează întrebările dinainte, ia cu tine o fișă PDF cu tensiunea, tratamentul și analizele, iar după vizită trece concluziile în dosar.</small>${pl.map(x=>`<div class="row"><div><b>${fmtD(x.date)}${x.time?' '+x.time:''}</b> <span class="chip mid">planificată</span>${x.spec?` <span class="chip">${esc(x.spec)}</span>`:''}<small>${esc(x.doctor||'')}</small>${x.qs?`<small style="white-space:pre-wrap;color:var(--tx)">${esc(x.qs.split('\n').filter(Boolean).map((q,i)=>(i+1)+'. '+q).join('\n'))}</small>`:''}<div class="acts2" style="margin-top:8px"><button class="btn m" data-vpdf="${x.id}">Fișă PDF pentru medic</button><button class="btn s m" data-vpafter="${x.id}">După vizită</button><button class="btn s m" data-vp="${x.id}">Editează</button><button class="btn d" data-dvis="${x.id}" aria-label="Șterge">✕</button></div></div></div>`).join('')||''}</div>`+_vis()};
/* ---- cronologie ---- */
function tlEvents(p){const E=[];
 data.dx.filter(x=>x.pid===p&&x.date).forEach(x=>E.push({d:x.date,t:'dx',i:'🩺',h:'Diagnostic: '+x.name,s:[x.code,x.doctor,x.status==='rezolvat'?'rezolvat':''].filter(Boolean).join(' · '),go:'dx'}));
 const lb={};data.labs.filter(x=>x.pid===p&&x.date).forEach(x=>(lb[x.date]=lb[x.date]||[]).push(x));
 Object.entries(lb).forEach(([d,a])=>{const bad=a.filter(x=>labFlag(x)!=='N');E.push({d,t:'lab',i:'🧪',h:`Analize (${a.length} ${a.length===1?'valoare':'valori'})`,s:bad.length?`${bad.length} în afara limitelor: `+bad.slice(0,4).map(x=>x.t).join(', '):'toate în limite',go:'lab',bad:bad.length>0})});
 data.docs.filter(x=>x.pid===p&&x.date).forEach(x=>E.push({d:x.date,t:'doc',i:'📄',h:x.title,s:[DOCK[x.kind],(x.files||[]).length?(x.files.length+' fișiere'):''].filter(Boolean).join(' · '),go:'doc'}));
 data.visits.filter(x=>x.pid===p&&x.date).forEach(x=>E.push({d:x.date,t:'vis',i:x.planned?'📅':'👨‍⚕️',h:(x.planned?'Vizită planificată: ':'Consultație: ')+(x.spec||x.doctor||'medic'),s:x.concl||x.reason||'',go:'vis'}));
 data.prev.filter(x=>x.pid===p&&x.last).forEach(x=>E.push({d:x.last,t:'prev',i:'🛡️',h:'Efectuat: '+x.name,s:PK[x.kind]||'',go:'prev'}));
 data.meds.filter(x=>x.pid===p&&x.start).forEach(x=>E.push({d:x.start,t:'med',i:'💊',h:'Început tratament: '+x.name+(x.dose?' '+x.dose:''),s:x.prn?'la nevoie':(x.times||[]).join(', '),go:'med'}));
 return E.sort((a,b)=>b.d.localeCompare(a.d))}
const TLF=[['','Toate'],['dx','Diagnostice'],['lab','Analize'],['doc','Documente'],['vis','Vizite'],['prev','Prevenție'],['med','Tratament']];
DOS.time=()=>{const E=tlEvents(pid).filter(e=>!tlF||e.t===tlF);let m='',h='';
 E.forEach(e=>{const k=e.d.slice(0,7);if(k!==m){m=k;h+=`<div class="mh">${MONTHS[+k.slice(5,7)-1]} ${k.slice(0,4)}</div>`}h+=`<button class="tle" ${e.go==='med'?'data-go="meds"':`data-dt="${e.go}"`}><span class="td ${e.bad?'bad':''}">${e.i}</span><span style="flex:1;min-width:0"><b>${esc(e.h)}</b><small>${fmtD(e.d)}${e.s?' · '+esc(e.s):''}</small></span><span class="mu">›</span></button>`});
 return`<div class="card"><h2>Cronologie</h2><small class="mu">Tot ce s-a întâmplat cu sănătatea ta, în ordine. Atinge un rând ca să deschizi secțiunea.</small><div class="seg sc" style="margin-top:10px">${TLF.map(([k,n])=>`<button class="${tlF===k?'on':''}" data-tlf="${k}">${n}</button>`).join('')}</div>${h||'<div class="empty">Nimic de arătat încă. Adaugă diagnostice, analize, documente sau consultații.</div>'}</div>`};
/* ---- fișa PDF pentru vizită ---- */
async function buildVisit(v){await loadPdf();const p=P(),a=age(p),t=today(),from=addD(t,-30),pd=new Pdf(`Fișă vizită · ${pname(p)} · ${fmtD(t)}`);
 pd.title('Fișă pentru vizita la medic',`${pname(p)} · ${fmtD(v.date||t)}${v.time?' '+v.time:''}${v.spec?' · '+v.spec:''}${v.doctor?' · '+v.doctor:''}`);
 const w=vlast(pid,'weight'),ix=indices(pid);
 pd.h2('Pacient');pd.kv([['Nume',pname(p)],['Vârstă / sex',[a!=null?a+' ani':'',SEX[p.sex]].filter(Boolean).join(' · ')],['Înălțime / greutate',[p.height&&p.height+' cm',w&&w.v+' kg'].filter(Boolean).join(' / ')],['IMC',ix&&ix.bmi?r1(ix.bmi)+' kg/m²':''],['Grupa de sânge',p.blood],['Fumat / alcool',[({nu:'nefumător',fost:'fost fumător',da:'fumător'})[p.smoke],({deloc:'fără alcool',ocazional:'alcool ocazional',moderat:'alcool moderat',frecvent:'alcool frecvent'})[p.alc]].filter(Boolean).join(' · ')]]);
 if(p.allergies||p.intol)pd.box('Alergii / intoleranțe: '+[p.allergies,p.intol].filter(Boolean).join(' · '));
 const qs=(v.qs||'').split('\n').map(s=>s.trim()).filter(Boolean);if(qs.length){pd.h2('Întrebările mele');pd.p(qs.map((q,i)=>`${i+1}. ${q}`).join('\n'),10.5)}
 const dxa=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat');if(dxa.length){pd.h2('Diagnostice active');pd.p(dxa.map(x=>'• '+x.name+(x.code?' ('+x.code+')':'')+(x.date?', din '+fmtD(x.date):'')).join('\n'),10)}
 const ms=data.meds.filter(m=>m.pid===pid&&(!m.end||m.end>=t));if(ms.length){pd.h2('Tratament curent');pd.table(['Medicament','Doză','Program'],ms.map(m=>[{t:m.name,b:1},m.dose||'',m.prn?'la nevoie':(m.times||[]).join(', ')+' · '+dnames(m)]),[5,2.5,5]);const ad=adh(pid,from,t);if(ad.exp)pd.p(`Aderență în ultimele 30 de zile: ${r0(ad.pct)}% (${ad.taken} luate, ${ad.skip} sărite, ${ad.miss} ratate).`,9.5)}
 const bps=pbp(pid,from,t);pd.h2('Tensiune, ultimele 30 de zile');if(bps.length){const s=bpStats(bps,pid),tg=tgt(pid);pd.kv([['Măsurători',`${s.n} în ${s.days} zile`],['Medie',`${r0(s.sys)}/${r0(s.dia)} mmHg`],['Sistolică min–max',`${s.smin}–${s.smax}`],['Diastolică min–max',`${s.dmin}–${s.dmax}`],['Puls mediu',s.pn?r0(s.pulse)+' bpm':''],[`Sub ținta ${tg.sys}/${tg.dia}`,`${r0(s.inT/s.n*100)}%`]]);await pd.chart(bpChart(bps,pid,from,t));insights(pid,from,t).forEach(([,h])=>pd.p('• '+plain(h),9.2))}else pd.p('Nu există măsurători în ultimele 30 de zile.',9.5);
 const L=data.labs.filter(x=>x.pid===pid).sort((x,y)=>x.date.localeCompare(y.date)),last={};L.forEach(x=>last[x.t]=x);const lr=Object.values(last).filter(x=>labFlag(x)!=='N'||x.date>=addD(t,-120)).sort((x,y)=>(labFlag(x)==='N')-(labFlag(y)==='N')||y.date.localeCompare(x.date));
 if(lr.length){pd.h2('Analize recente sau în afara limitelor');pd.table(['Analiza','Valoare','Referință','Data','Stare'],lr.map(x=>{const f=labFlag(x);return[{t:x.t,b:1},{t:`${x.v} ${x.u||''}`,b:1},labRef(x)+' '+(x.u||''),fmtD(x.date),f==='H'?{t:'↑ crescut',b:1,c:[200,30,50]}:f==='L'?{t:'↓ scăzut',b:1,c:[200,30,50]}:{t:'în limite',c:[20,120,80]}]}),[5,2.5,3,2,2.2])}
 const sy=lf(pid,'sym',from,t).sort((x,y)=>y.date.localeCompare(x.date));if(sy.length){pd.h2('Simptome notate (30 de zile)');pd.table(['Data','Simptom','Intensitate','Notă'],sy.map(x=>[fmtD(x.date),{t:x.t,b:1},['','ușor','moderat','sever'][x.sev||1],x.note||'']),[2.2,4,2,6])}
 const wk=wstats(pid,from,t);if(lf(pid,null,from,t).length){const g=goals(pid),wks=Math.max(1,wk.days/7);pd.h2('Stil de viață (30 de zile)');pd.kv([['Mișcare',`${r0(wk.actMin/wks)} min/săptămână (țintă ${g.act})`],['Alcool',wk.alcN?`${r1(wk.alcU/wks)} unități/săptămână`:''],['Somn',wk.sleepN?r1(wk.sleep)+' h/noapte':''],['Apă',wk.waterD?r0(wk.water)+' ml/zi':''],['Pași',wk.stepsN?r0(wk.steps)+'/zi':'']].filter(x=>x[1]))}
 pd.h2('Notițe din consultație');pd.box(' \n \n \n \n \n \n \n \n',[245,248,250]);return pd.finish()}
/* ---- card de urgență pe ecran ---- */
function emergDialog(){const p=P(),a=age(p),w=vlast(pid,'weight'),ms=data.meds.filter(m=>m.pid===pid&&(!m.end||m.end>=today())),dxa=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat'),dg=document.createElement('dialog');dg.className='emerg';
 const r=(l,v)=>v?`<div class="emr"><small>${l}</small><b>${esc(v)}</b></div>`:'';
 dg.innerHTML=`<div class="eh"><b>🆘 Card de urgență</b><button class="btn s m" data-x="1">Închide</button></div><h2>${esc(pname(p))}</h2>${r('Vârstă / sex',[a!=null?a+' ani':'',SEX[p.sex]].filter(Boolean).join(' · '))}${r('Grupa de sânge',p.blood)}${p.allergies||p.intol?`<div class="emr al"><small>ALERGII / INTOLERANȚE</small><b>${esc([p.allergies,p.intol].filter(Boolean).join(' · '))}</b></div>`:'<div class="emr"><small>Alergii</small><b>Nu sunt notate</b></div>'}${r('Afecțiuni active',dxa.map(x=>x.name).join(', ')||p.chronic)}${r('Tratament curent',ms.map(m=>m.name+(m.dose?' '+m.dose:'')).join(', '))}${r('Greutate / înălțime',[w&&w.v+' kg',p.height&&p.height+' cm'].filter(Boolean).join(' · '))}${r('Medic de familie',[p.doctor,p.dphone].filter(Boolean).join(' · '))}${p.ec||p.ecp?`<div class="emr"><small>Contact de urgență${p.ecr?' ('+esc(p.ecr)+')':''}</small><b>${esc(p.ec||'')}</b>${p.ecp?`<a class="btn" href="tel:${esc(p.ecp.replace(/[^\d+]/g,''))}">📞 ${esc(p.ecp)}</a>`:''}</div>`:''}<a class="btn d112" href="tel:112">📞 Sună 112</a>`;
 document.body.appendChild(dg);dg.showModal();dg.addEventListener('close',()=>dg.remove());dg.onclick=e=>{if(e.target.closest('[data-x]'))dg.close()}}
/* ---- backup (foaia de partajare iOS → Salvează în Fișiere) ---- */
async function saveBackup(full){try{const fl=full?await Files.exportAll():null,txt=JSON.stringify(full?{...data,__files:fl}:data),nm=(full?'backup-complet-sanatate-':'backup-sanatate-')+today()+'.json',file=new File([txt],nm,{type:'application/json'});let ok=false;
 try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:nm});ok=true}else{dl(nm,txt,'application/json');ok=true}}catch(e){if(e&&e.name==='AbortError'){toast('Backup anulat');return}dl(nm,txt,'application/json');ok=true}
 if(ok){data.lastBackup=today();await Store.save(data).catch(()=>{});render();toast('Backup făcut: '+nm)}}catch(e){alert('Backup nereușit: '+(e.message||e))}}
const bAge=()=>data.lastBackup?Math.round((dts(today())-dts(data.lastBackup))/864e5):null,
recCount=()=>['bp','meds','intakes','vit','life','dx','labs','docs','visits','prev'].reduce((s,k)=>s+(data[k]||[]).length,0);
function dataCard(){const c=k=>(data[k]||[]).length,fl=data.docs.reduce((s,d)=>s+(d.files||[]).length,0),b=bAge();
 return`<div class="card"><h2>🗂️ Datele mele</h2><p class="mu" style="margin-top:0">Tot ce e salvat acum pe acest telefon. Compară cu ce ai introdus; dacă ceva lipsește, restaurează din backup.</p><div class="grid3"><div><b>${c('patients')}</b><small>pacienți</small></div><div><b>${c('bp')}</b><small>tensiuni</small></div><div><b>${c('meds')}</b><small>medicamente</small></div><div><b>${c('labs')}</b><small>analize</small></div><div><b>${c('docs')}</b><small>documente</small></div><div><b>${fl}</b><small>poze/fișiere</small></div><div><b>${c('dx')}</b><small>diagnostice</small></div><div><b>${c('visits')}</b><small>consultații</small></div><div><b>${c('life')+c('vit')}</b><small>jurnal + corp</small></div></div><p class="${b==null||b>=14?'er2':'mu'}" style="margin:12px 0 0"><b>${b==null?'Niciun backup făcut încă.':b===0?'Backup făcut azi ✓':'Ultimul backup: acum '+b+' zile.'}</b></p><div class="acts2"><button class="btn" data-act="backupfull">Backup complet acum</button></div><small class="mu" style="display:block;margin-top:8px">Se deschide foaia de partajare: alege „Salvează în Fișiere”, apoi iCloud Drive. <b>Nu șterge niciodată iconița aplicației de pe ecran</b>: se șterg și datele de pe telefon.</small></div>`}
/* ---- import CSV (tensiune) ---- */
function parseCsv(txt){const sep=(txt.match(/;/g)||[]).length>(txt.match(/,/g)||[]).length?';':(txt.includes('\t')?'\t':','),rows=txt.replace(/^﻿/,'').split(/\r?\n/).map(l=>l.split(sep).map(c=>c.trim().replace(/^"|"$/g,''))).filter(r=>r.some(Boolean));if(!rows.length)return{ok:[],bad:0};
 let idx={date:0,time:1,sys:2,dia:3,pulse:4},st=0;const h=rows[0].map(c=>c.toLowerCase());if(h.some(c=>/[a-zăâîșț]{3,}/.test(c))){st=1;const f=re=>h.findIndex(c=>re.test(c));idx={date:f(/dat|day|zi/),time:f(/^or|time|hour|timp/),sys:f(/sis|sys|max/),dia:f(/dia|min/),pulse:f(/puls|pulse|hr|bpm|puls/)};if(idx.sys<0||idx.dia<0||idx.date<0)return{ok:[],bad:rows.length-1,err:'Nu am găsit coloanele pentru dată, sistolică și diastolică în prima linie.'}}
 else if(!/^\d{1,2}:\d{2}/.test(rows[0][1]||'')){idx={date:0,time:-1,sys:1,dia:2,pulse:3}}
 const pd=s=>{s=(s||'').trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);if(m)return[`${m[1]}-${pad(+m[2])}-${pad(+m[3])}`,m[4]?`${pad(+m[4])}:${m[5]}`:''];m=s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);if(m)return[`${m[3]}-${pad(+m[2])}-${pad(+m[1])}`,m[4]?`${pad(+m[4])}:${m[5]}`:''];return null},ok=[];let bad=0;
 for(const r of rows.slice(st)){const d=pd(r[idx.date]);let tm=idx.time>=0?(r[idx.time]||'').match(/^(\d{1,2}):(\d{2})/):null;const time=tm?`${pad(+tm[1])}:${tm[2]}`:(d&&d[1])||'08:00',sys=+r[idx.sys],dia=+r[idx.dia],pl=idx.pulse>=0&&r[idx.pulse]?+r[idx.pulse]:null;
  if(!d||!(sys>=50&&sys<=300&&dia>=30&&dia<=200&&sys>dia)||(pl!=null&&!(pl>=20&&pl<=250))){bad++;continue}ok.push({date:d[0],time,sys,dia,pulse:pl})}
 return{ok,bad}}
function importCsv(f){if(!f)return;const r=new FileReader();r.onload=()=>{const v=parseCsv(String(r.result)),have=new Set(data.bp.filter(x=>x.pid===pid).map(x=>[x.date,x.time,x.sys,x.dia].join('|'))),nw=(v.ok||[]).filter(x=>!have.has([x.date,x.time,x.sys,x.dia].join('|')));
 if(v.err)return alert(v.err);if(!v.ok.length)return alert('Nu am găsit măsurători valide în fișier. Coloane așteptate: data, ora, sistolică, diastolică, puls.');
 const ds=v.ok.map(x=>x.date).sort();if(!confirm(`Pacient: ${pname(P())}\n${nw.length} măsurători noi de importat (${v.ok.length-nw.length} există deja${v.bad?`, ${v.bad} linii ignorate`:''}).\nPerioada: ${fmtD(ds[0])} – ${fmtD(ds[ds.length-1])}.\n\nImporți?`))return;
 nw.forEach(x=>data.bp.push({id:id(),pid,date:x.date,time:x.time,sys:x.sys,dia:x.dia,pulse:x.pulse,arm:'st',pos:'sed',note:'import CSV',tags:[]}));save();toast(nw.length+' măsurători importate')};r.readAsText(f)}
/* ---- evenimente ---- */
document.addEventListener('click',e=>{const t=e.target.closest('[data-pr],[data-prdone],[data-dpr],[data-vp],[data-vpafter],[data-vpdf],[data-tlf],[data-emerg]');if(!t)return;const d=t.dataset,sn=snapData();
 if(d.pr)prevForm(d.pr==='new'?null:data.prev.find(x=>x.id===d.pr));
 else if(d.prdone){const x=data.prev.find(y=>y.id===d.prdone);if(x){x.last=today();if(+x.every)x.next='';save();toast('Marcat ca efectuat')}}
 else if(d.dpr){data.prev=data.prev.filter(x=>x.id!==d.dpr);save();toast('Șters',()=>restoreData(sn))}
 else if(d.vp)vpForm(d.vp==='new'?null:data.visits.find(x=>x.id===d.vp));
 else if(d.vpafter){const x=data.visits.find(y=>y.id===d.vpafter);if(x)vpAfter(x)}
 else if(d.vpdf){const x=data.visits.find(y=>y.id===d.vpdf);if(!x)return;const b0=t.textContent;t.disabled=true;t.textContent='Se creează…';(async()=>{try{const blob=await buildVisit(x),nm='fisa-vizita-'+pname(P()).replace(/\W+/g,'-')+'-'+today()+'.pdf';dl(nm,blob,'application/pdf');toast('Fișă creată')}catch(err){alert('PDF nereușit: '+(err.message||err))}finally{t.disabled=false;t.textContent=b0}})()}
 else if(d.tlf!==undefined){tlF=d.tlf;render()}
 else if(d.emerg)emergDialog()});
document.addEventListener('change',e=>{if(e.target.id==='csvf'){importCsv(e.target.files[0]);e.target.value=''}});
/* ---- introducere rapidă de analize (toate valorile de pe o hârtie, într-un singur formular) ---- */
const QLG=[['Hemoleucogramă',['Leucocite','Eritrocite','Hemoglobină','Hematocrit','VEM (MCV)','HEM (MCH)','CHEM (MCHC)','Trombocite','Neutrofile %','Limfocite %','Monocite %','Eozinofile %','Bazofile %','Neutrofile (abs.)','Limfocite (abs.)','Monocite (abs.)','Eozinofile (abs.)','Bazofile (abs.)']],['Lipide',['Colesterol total','HDL colesterol','LDL colesterol','Trigliceride']],['Glicemie și rinichi',['Glicemie à jeun','Hemoglobină glicată (HbA1c)','Creatinină','eGFR (CKD-EPI)','Uree','Acid uric','Albumină urinară','Creatinină urinară']],['Ficat',['TGO (AST)','TGP (ALT)','GGT','Bilirubină totală']],['Electroliți',['Sodiu','Potasiu','Calciu','Magneziu']],['Altele',['TSH','FT4','Fier seric','Feritină','Vitamina D (25-OH)','Vitamina B12','Proteina C reactivă (CRP)','VSH','INR','PSA total']]];
function labQuick(){if(!P())return;const sx=P().sex,dg=document.createElement('dialog');dg.className='qlab';let n=0;
 dg.innerHTML=`<form method="dialog"><div class="eh"><b>⚡ Analize: introducere rapidă</b></div><label class="w">Data recoltării<input type="date" name="date" value="${today()}" required></label><label class="w">Laborator / medic (opțional)<input name="lab" placeholder="ex. Sf. Maria"></label><small class="mu">Completează doar ce ai pe hârtie, restul lasă-l gol. Intervalele de referință sunt cele din aplicație (orientative).</small>${QLG.map(([g,ts],gi)=>`<details class="card"${gi<2?' open':''}><summary>${g}</summary>${ts.map(t=>{const d=labDef(t,sx);if(!d)return'';const r=labRef({lo:d.lo,hi:d.hi});return`<label class="ql"><span>${esc(t)}<small>${r?'ref '+r+' ':''}${esc(d.u)}</small></span><input name="q${n++}" data-t="${esc(t)}" inputmode="decimal" autocomplete="off"></label>`}).join('')}</details>`).join('')}<div class="stickyact"><button type="button" class="btn s" data-x="1">Anulează</button><button class="btn">Salvează valorile</button></div></form>`;
 document.body.appendChild(dg);dg.showModal();dg.addEventListener('close',()=>dg.remove());
 dg.querySelector('[data-x]').onclick=()=>{dg.close()};
 dg.querySelector('form').onsubmit=e=>{e.preventDefault();const f=e.target,date=f.date.value||today(),lab=(f.lab.value||'').trim();let c=0,bad=[];
  dg.querySelectorAll('input[data-t]').forEach(i=>{const raw=i.value.trim().replace(',','.');if(!raw)return;const v=+raw;if(!Number.isFinite(v)||v<0){bad.push(i.dataset.t);return}const d=labDef(i.dataset.t,sx);data.labs.push({id:id(),pid,date,lab,t:i.dataset.t,v,u:d.u,lo:d.lo==null?'':d.lo,hi:d.hi==null?'':d.hi});c++});
  if(bad.length)return alert('Valoare invalidă la: '+bad.join(', '));if(!c)return alert('Nu ai completat nicio valoare.');dg.close();save();toast(c+' valori salvate',()=>{})}}
const _lab=DOS.lab;DOS.lab=()=>`<div class="card"><button class="btn" data-qlab="1">⚡ Introdu rapid analize (mai multe valori)</button><small class="mu" style="display:block;margin-top:8px">Cea mai sigură cale: copiezi valorile de pe hârtie într-un singur formular.</small></div>`+_lab();
document.addEventListener('click',e=>{if(e.target.closest('[data-qlab]'))labQuick()});

/* ===== src/appt.js ===== */
/* ---------- Programări: consultații, analize, investigații, proceduri ---------- */
const AK={consult:['🩺','Consultație la medic'],lab:['🧪','Recoltare analize'],invest:['🔬','Investigație (eco, RMN, ECG…)'],proc:['🏥','Procedură / intervenție'],alta:['📌','Altceva']};
const dleft=d=>Math.round((dts(d)-dts(today()))/864e5);
function dchip(d){const n=dleft(d),c=n<0?'hot':n<=1?'hot':n<=7?'mid':'good';return`<span class="chip ${c}">${n<0?'depășită cu '+(-n)+' zile':n===0?'azi':n===1?'mâine':'în '+n+' zile'}</span>`}
const APN=(p=pid)=>upcoming(p);
const apptSub=()=>{const u=APN()[0],n=APN().length;return u?`Urmează: ${fmtD(u.date)}${u.time?' '+u.time:''} · ${n} în total`:'Nicio programare. Adaugă prima.'};
const apptBadge=()=>{const n=APN().filter(u=>dleft(u.date)<=7).length;return n?n+' săpt.':''};
const AXD=x=>{const b=[];if(x.cost!==''&&x.cost!=null)b.push(x.cost+' lei'+(x.pay?' ('+x.pay+')':''));else if(x.pay)b.push(x.pay);if(x.ref)b.push('trimitere: '+x.ref);if(x.phone)b.push(`<a href="tel:${x.phone.replace(/[^\d+]/g,'')}">📞 ${esc(x.phone)}</a>`);const l=[];if(b.length)l.push(`<small>${b.join(' · ')}</small>`);if(x.prep&&!x.done)l.push(`<small>🎒 ${esc(x.prep)}</small>`);if(x.res)l.push(`<small>📝 ${esc(x.res)}</small>`);if(x.rep)l.push(`<small>🔁 la ${x.rep==='12'?'1 an':x.rep+' luni'}</small>`);return l.join('')};
function apptRow(x,mini){const k=AK[x.kind]||AK.alta,od=!x.done&&x.date<today();
 return`<div class="row ap${od?' od':''}${x.done?' dn':''}"><div><b>${k[0]} ${esc(x.title)}</b>${x.done?' <span class="chip good">efectuată</span>':' '+dchip(x.date)}<small>${fmtD(x.date)}${x.time?' · '+x.time:''}${x.place?' · '+esc(x.place):''}${x.doctor?' · '+esc(x.doctor):''}</small>${AXD(x)}${x.note?`<small>${esc(x.note)}</small>`:''}</div><div class="ac">${mini||x.done?'':`<button class="btn s m" data-apdone="${x.id}">✓ Efectuat</button>`}<button class="btn s m" data-ap="${x.id}" aria-label="Editează">✎</button>${mini?'':`<button class="btn d" data-dap="${x.id}" aria-label="Șterge">✕</button>`}</div></div>`}
function apptForm(x,pre){const o=x||pre||{};if(!x&&pre&&pre.doc&&P()){o.doctor=P().doctor||'';o.place=P().clinic||'';o.phone=P().dphone||'';o.sp='Medicină de familie'}ask(x?'Editează programarea':'Programare nouă',[{n:'kind',l:'Ce fel de programare',t:'select',w:1,v:o.kind||'consult',o:Object.entries(AK).map(([k,v])=>[k,v[0]+' '+v[1]])},{n:'title',l:'Denumire',v:o.title||'',req:1,w:1,ph:'ex. Control cardiologie / Hemoleucogramă / Eco abdominală'},{n:'date',l:'Data',t:'date',v:o.date||today(),req:1},{n:'time',l:'Ora',t:'time',v:o.time||''},{n:'place',l:'Unde (clinică, laborator)',v:o.place||'',w:1},{n:'doctor',l:'Medic (opțional)',v:o.doctor||''},{n:'sp',l:'Specialitate (secțiunea din Dosar)',t:'select',v:o.sp!==undefined?o.sp:'',o:spOpts()},{n:'phone',l:'Telefon clinică / laborator',t:'tel',v:o.phone||''},{n:'cost',l:'Cost (lei)',t:'number',v:o.cost===undefined?'':o.cost},{n:'pay',l:'Cum se plătește',t:'select',v:o.pay||'',o:[['','—'],['CNAS','Decontat CNAS'],['Privat','Privat'],['Parțial','Decontat parțial']]},{n:'ref',l:'Bilet de trimitere',t:'select',v:o.ref||'',o:[['','—'],['nu e nevoie','Nu e nevoie'],['necesar','Necesar (de luat)'],['obținut','Obținut']]},{n:'prep',l:'Pregătire / ce aduci (pe nemâncate, documente…)',v:o.prep||'',w:1},{n:'rep',l:'Repetă',t:'select',v:o.rep||'',o:[['','Nu se repetă'],['1','La 1 lună'],['3','La 3 luni'],['6','La 6 luni'],['12','La 1 an']]},{n:'res',l:'Rezultat / concluzii (după ce o faci)',v:o.res||'',t:'area'},{n:'note',l:'Notă',v:o.note||'',w:1}],v=>{
 const e=x||{id:id(),pid};Object.assign(e,{kind:v.kind,title:(v.title||'').trim(),date:v.date,time:v.time||'',place:(v.place||'').trim(),doctor:(v.doctor||'').trim(),sp:v.sp||'',note:(v.note||'').trim(),phone:(v.phone||'').trim(),cost:v.cost===''||v.cost==null?'':+v.cost,pay:v.pay||'',ref:v.ref||'',prep:(v.prep||'').trim(),rep:v.rep||'',res:(v.res||'').trim()});if(!e.title||!e.date)return false;if(!x){e.done=false;data.appts.push(e)}save();toast('Programare salvată')},'Salvează','Anulează',d=>{const k=d.querySelector('[name=kind]'),t=d.querySelector('[name=title]');if(k&&!x&&!(pre&&pre.title))k.onchange=()=>{if(!t.value.trim()||Object.values(AK).some(a=>t.value===a[1]))t.value=AK[k.value][1]}})}
DOS.prog=()=>{const t=today(),all=APN(),mine=data.appts.filter(x=>x.pid===pid),od=mine.filter(x=>!x.done&&x.date<t).sort((a,b)=>a.date.localeCompare(b.date)),past=mine.filter(x=>x.done).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15),
 byK=(n,w)=>`<button class="btn s m" data-ap="new" data-apk="${n}">${AK[n][0]} ${w}</button>`;
 return`<div class="card"><h2>📅 Programări <button class="btn m" data-ap="new" style="float:right">＋ Nouă</button></h2><small class="mu">Consultații, analize, investigații și proceduri. Apar și pe ecranul principal, în rezumat și în calendar (Setări → Calendar .ics).</small><div class="acts2" style="margin-top:8px">${byK('consult','Consultație')}${byK('lab','Analize')}${byK('invest','Investigație')}${byK('proc','Procedură')}</div></div>
${od.length?`<div class="card odc"><h2>⏰ De bifat sau reprogramat</h2>${od.map(x=>apptRow(x)).join('')}</div>`:''}
<div class="card"><h2>Urmează</h2>${all.map(u=>{const x=u.aid&&data.appts.find(a=>a.id===u.aid);return x?apptRow(x):`<div class="row ap"><div><b>${esc(u.title)}</b> ${dchip(u.date)}<small>${fmtD(u.date)}${u.time?' · '+u.time:''}${u.sub?' · '+esc(u.sub):''}</small><small class="mu">din Documente / Consultații</small></div></div>`}).join('')||'<div class="empty">Nicio programare viitoare. Apasă „＋ Nouă” sau alege un tip mai sus.</div>'}</div>
${past.length?`<details class="card"><summary><b>Efectuate (${past.length})</b></summary>${past.map(x=>apptRow(x)).join('')}</details>`:''}`};
/* ---------- card pentru Acasă ---------- */
function apptHome(){const all=upcoming(pid).filter(u=>dleft(u.date)<=30),od=data.appts.filter(x=>x.pid===pid&&!x.done&&x.date<today()).length;
 return`<div class="card apc"><h2>📅 Programări <button class="btn s m" data-ap="new" style="float:right">＋ Programare</button></h2>${od?`<div class="row"><span>⏰ ${od} ${od===1?'programare depășită':'programări depășite'}</span><button class="btn s m" data-go="dosar" data-dt="prog">Vezi</button></div>`:''}${all.slice(0,4).map(u=>`<div class="row"><span><b>${esc(u.title)}</b><small>${fmtD(u.date)}${u.time?' · '+u.time:''}${u.sub?' · '+esc(u.sub):''}</small></span>${dchip(u.date)}</div>`).join('')||'<div class="empty" style="padding:6px 0">Nimic programat în următoarele 30 de zile.</div>'}${all.length>4?`<button class="btn s m" data-go="dosar" data-dt="prog" style="margin-top:6px">Toate (${all.length})</button>`:''}</div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-ap],[data-apdone],[data-dap]');if(!t)return;const d=t.dataset,sn=snapData();
 if(d.ap){const pre={};if(d.apk){pre.kind=d.apk;pre.title=AK[d.apk][1]}if(d.apdoc){pre.doc=1;pre.title='Control la medicul de familie'}if(d.apsp!==undefined){const n=specs()[+d.apsp];if(n)pre.sp=n}apptForm(d.ap==='new'?null:data.appts.find(x=>x.id===d.ap),d.ap==='new'?pre:null)}
 else if(d.apdone){const x=data.appts.find(y=>y.id===d.apdone);if(!x)return;x.done=true;if(x.rep&&+x.rep){const nd=new Date(x.date+'T12:00');nd.setMonth(nd.getMonth()+ +x.rep);const n2={...x,id:id(),date:nd.toISOString().slice(0,10),done:false,res:''};data.appts.push(n2);toast('Efectuată. Am programat următoarea pe '+fmtD(n2.date))}else toast('Marcată ca efectuată');save();
  if(x.kind==='lab'||x.kind==='consult'||x.kind==='invest'){setTimeout(()=>{if(confirm('Vrei să adaugi acum rezultatul în dosar?')){if(x.kind==='lab')labQuick();else{dosTab=x.kind==='consult'?'vis':'doc';dosSp='';render();setTimeout(()=>x.kind==='consult'?visForm(null):docForm&&docForm(null),150)}}},350)}}
 else if(d.dap){data.appts=data.appts.filter(x=>x.id!==d.dap);save();toast('Ștearsă',()=>restoreData(sn))}});

/* ===== src/api.js ===== */
/* ---------- API pentru „Agenda Mea” (ecranul comun citește de aici, nu modifică nimic) ---------- */
window.AGENDA_API=()=>{try{if(typeof data==='undefined'||!data)return{ready:false,why:'loading'};if(!P())return{ready:false,why:'noprofile'};const t=today(),sl=slotsOn(pid,t).map(s=>({name:s.m.name,dose:s.m.dose||'',time:s.t,st:state(s)})).filter(s=>s.st==='due'||s.st==='miss'||s.st==='up'),a=pbp(pid),last=a.slice(-1)[0],ws=bpStats(pbp(pid,addD(t,-6),t),pid),w0=bpStats(pbp(pid,addD(t,-13),addD(t,-7)),pid),od=data.appts.filter(x=>x.pid===pid&&!x.done&&x.date<t).length;
 return{ready:true,name:P().first||(pname(P())||'').split(' ')[0],pills:sl,up:upcoming(pid).filter(u=>dleft(u.date)<=30).map(u=>({title:u.title,sub:u.sub,date:u.date,time:u.time,n:dleft(u.date)})),od,
  bp:last?{sys:last.sys,dia:last.dia,pulse:last.pulse,date:last.date,time:last.time,cat:catOf(last.sys,last.dia).n,ago:ago(last.date,last.time)}:null,
  bp7:a.slice(-7).map(x=>({sys:x.sys,dia:x.dia,date:x.date})),w:ws.n?{sys:r0(ws.sys),dia:r0(ws.dia),n:ws.n}:null,w0:w0.n?{sys:r0(w0.sys),dia:r0(w0.dia),n:w0.n}:null}}catch(e){return{ready:false,err:String(e&&e.message||e)}}};
if(window.parent!==window){document.documentElement.classList.add('emb');}
window.AGENDA_GO=k=>{if(!P())return;hubs.add=hubs.dosar=hubs.rep=hubs.life=0;if(k==='emerg'){tab='home';render();setTimeout(()=>{try{emergDialog()}catch(e){}},80);return}
 if(k==='bp'){tab='add'}else if(k==='pills'){tab='meds'}else if(k==='prog'){tab='dosar';dosTab='prog'}else if(k==='exp'){tab='dosar';dosTab='exp'}else if(k==='home'){tab='home'}else if(k==='set'){tab='set'}else if(k==='newappt'){tab='dosar';dosTab='prog';render();apptForm(null);return}else if(k==='dosar'){tab='dosar';hubs.dosar=1}
 else if(k==='act'){tab='act'}else if(k==='menu'){tab='menu';mnV='plan'}else if(k==='food'){tab='food';fView='day';fDay=today()}else if(k==='fooddrink'){tab='food';fDay=today();fDr={date:today(),time:nowT(),n:'Apă',q:250};fView='drink'}else if(k==='foodadd'){tab='food';fDay=today();const t=nowT();fEdit=null;fF={date:today(),time:t,mt:fType(t),txt:'',items:[],tags:[],feel:''};fView='add'}else if(k==='lab'||k==='prev'){tab='dosar';dosTab=k}
 else if(NEWK[k]){tab='dosar';dosTab=NEWK[k][0];render();const b=document.querySelector('['+NEWK[k][1]+'="new"]');if(b)b.click();return}
 render()};
const NEWK={newlab:['lab','data-lab'],newvis:['vis','data-vis'],newdoc:['doc','data-doc'],newvit:['idx','data-vit'],newdx:['dx','data-dx'],newprev:['prev','data-pr']};
/* ---- backup unic ---- */
window.AGENDA_EXPORT=async()=>{data.lastBackup=today();await Store.save(data).catch(()=>{});return{...data,__files:await Files.exportAll()}};
window.AGENDA_PEEK=j=>{const v=validate(j);if(v.err)return{err:v.err};const o=v.out;return{n:`${o.patients.length} pacienți, ${o.bp.length} măsurători, ${o.meds.length} medicamente`+((j.__files||[]).length?`, ${j.__files.length} fișiere`:''),bad:v.bad||0}};
window.AGENDA_IMPORT=async j=>{const v=validate(j);if(v.err)throw new Error(v.err);const o=v.out,files=Array.isArray(j.__files)?j.__files:[];delete o.__files;if(files.length)await Files.importAll(files);await Store.replace(o)};

if(window.parent!==window){let ly=0;addEventListener('scroll',()=>{const y=scrollY;try{parent.postMessage({agenda:'scroll',d:y>ly+4?1:y<ly-4?-1:0,y},'*')}catch(e){}ly=y},{passive:true})}

;(()=>{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready){try{r.rep=m=>{const B=data.bp.filter(x=>x.pid===pid&&(x.date||'').startsWith(m)),av=k=>B.length?Math.round(B.reduce((s,x)=>s+(+x[k]||0),0)/B.length):null,hi=B.filter(x=>x.sys>=140||x.dia>=90).length,
  ms=data.meds.filter(x=>x.pid===pid&&(!x.end||x.end>=m+'-01')&&!x.prn).map(x=>x.name+(x.dose?' '+x.dose:'')),L={};data.labs.filter(x=>x.pid===pid).forEach(x=>{if(!L[x.t]||x.date>L[x.t].date)L[x.t]=x});const bad=Object.values(L).filter(x=>{const f=labFlag(x);return f&&f!=='N'}).map(x=>x.t+' '+x.v+' '+(x.u||'')),p=P();
  const A=(data.appts||[]).filter(x=>x.pid===pid&&(x.date||'')>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3).map(x=>(x.date||'').split('-').reverse().join('.')+' '+(x.title||x.spec||x.type||'Programare'));
  return{name:pname(p),n:B.length,sys:av('sys'),dia:av('dia'),pulse:av('pulse'),hi,max:B.reduce((a,x)=>!a||x.sys>a.sys?x:a,null),meds:ms,bad,appts:A,allergies:[p.allergies,p.intol].filter(Boolean).join(' · ')}}}catch(e){}}return r}})();

/* ===== src/spec.js ===== */
/* Sănătate · Dosar pe specialități: rezumat, secțiuni, PDF, gestionare în Setări */
const SPDEF=['Cardiologie','Endocrinologie','Gastro / ficat','ORL','Medicină de familie'],SPGEN='General / alte',
nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''),
specs=()=>Array.isArray(data.settings.specs)?data.settings.specs:SPDEF,
spAll=()=>[...specs(),SPGEN],
/* cuvinte-cheie pentru asocierea automată: [fragment din numele specialității, regex pe text fără diacritice] */
SPKW=[['cardi',/cardi|hipertens|\bhta\b|ekg|ecg|colesterol|ldl|hdl|trigliceride|tensiune|aritm|angin|infarct|palpitat|\bi1\d\b|^453/],
['endocrin',/endocrin|diabet|glicemie|glucoz|hba1c|glicat|\btsh\b|\bft4\b|tiroid|vitamina d|insulin|obezit/],
['gastro',/gastro|hepat|ficat|steato|\bggt\b|\bgama\b|\btgo\b|\btgp\b|\bast\b|\balt\b|bilirubin|reflux|colon|digest/],
['orl',/\borl\b|otorino|otita|sinuz|rinit|amigdal|faring|laring|auz|nazal/],
['famil',/medic de familie|medicina de familie|\bmf\b/]];
function spMatch(text){const t=nrm(text);if(!t.trim())return null;const L=specs();
 let s=L.find(n=>{const k=nrm(n);return k.length>=3&&(k.length<=4?new RegExp('\\b'+k.replace(/[^a-z0-9]/g,'')+'\\b').test(t):t.includes(k))});if(s)return s;
 s=L.find(n=>{const k=nrm(n).split(/[^a-z0-9]+/)[0];return k.length>=5&&t.includes(k.slice(0,5))});if(s)return s;
 for(const[k,rx]of SPKW){if(rx.test(t)){const f=L.find(n=>nrm(n).includes(k));if(f)return f}}return null}
const SPTXT={labs:x=>x.t,dx:x=>[x.name,x.code,x.doctor].join(' '),visits:x=>[x.spec,x.doctor,x.reason].join(' '),appts:x=>[x.title,x.doctor,x.place,x.note].join(' '),docs:x=>[x.spec,x.title,x.doctor].join(' ')};
function spOf(k,x){if(x.sp&&(x.sp===SPGEN||specs().includes(x.sp)))return x.sp;return spMatch(SPTXT[k](x))||SPGEN}
function spItems(name){const f=(k,w)=>data[k].filter(x=>x.pid===pid&&(!w||w(x))&&spOf(k,x)===name);
 return{dx:f('dx').sort((a,b)=>(a.status==='rezolvat')-(b.status==='rezolvat')||(b.date||'').localeCompare(a.date||'')),vis:f('visits',x=>!x.planned).sort((a,b)=>b.date.localeCompare(a.date)),
 labs:f('labs').sort((a,b)=>b.date.localeCompare(a.date)||a.t.localeCompare(b.t)),docs:f('docs').sort((a,b)=>(b.date||'').localeCompare(a.date||''))}}
const spN=n=>{const i=spItems(n);return i.dx.length+i.vis.length+i.labs.length+i.docs.length},
spNote=n=>((data.settings.spn||{})[n]||'').trim(),
spOpts=()=>[['','Automat (după conținut)'],...spAll().map(n=>[n,n])],
lastPerTest=L=>{const m={};[...L].sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>m[x.t]=x);return Object.values(m)},
lflag=x=>{const f=labFlag(x);return f==='H'?['↑ crescut','hot']:f==='L'?['↓ scăzut','hot']:f==='N'?['în limite','good']:['','']};
let dosSp='';
/* ---------- ecranul Rezumat / specialități ---------- */
function spCard(n,i){const c=spItems(n),z=c.labs.filter(x=>labFlag(x)==='H'||labFlag(x)==='L'),lt=lastPerTest(c.labs).filter(x=>labFlag(x)==='H'||labFlag(x)==='L').length;
 return`<button class="spc" data-sp="${i}"><b>${esc(n)}</b><small>${c.dx.length} diagnostice · ${c.vis.length} consultații</small><small>${lt?`<span style="color:var(--er)">${lt} ${lt===1?"analiză":"analize"} în afara limitelor</span>`:`${lastPerTest(c.labs).length} analize`} · ${c.docs.length} documente</small></button>`}
DOS.sum=function(){if(dosSp!==''){const n=spAll()[+dosSp];if(n)return spPage(n,+dosSp);dosSp=''}
 const p=P(),a=age(p),dxa=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat'),ms=data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=today())),
 out=lastPerTest(data.labs.filter(x=>x.pid===pid)).filter(x=>labFlag(x)==='H'||labFlag(x)==='L'),up=upcoming(pid).slice(0,3),gen=spN(SPGEN);
 return`<div class="card"><h2>${esc(pname(p))}${a!=null?` <small class="mu" style="font-weight:500">${a} ani</small>`:''}</h2>
 ${p.allergies?`<div class="warn hot" style="margin:0 0 10px">⚠ Alergii / intoleranțe: ${esc(p.allergies)}</div>`:''}
 <div class="acts2"><button class="btn" data-sppdf="all">📄 PDF dosar complet</button><button class="btn s" data-pdf="emerg">🆘 Fișă urgență</button></div></div>
 <div class="card"><h2>Afecțiuni active</h2>${dxa.map(x=>`<div class="row"><span>${esc(x.name)}${x.code?` <small style="display:inline">(${esc(x.code)})</small>`:''}<small>${esc(spOf('dx',x))}${x.date?' · din '+fmtD(x.date):''}</small></span></div>`).join('')||'<div class="empty">Niciun diagnostic activ.</div>'}</div>
 <div class="card"><h2>Tratament curent</h2>${ms.map(m=>`<div class="row"><span>${esc(m.name)} <small style="display:inline">${esc(m.dose||'')}</small><small>${(m.times||[]).join(' · ')}</small></span></div>`).join('')||'<div class="empty">Niciun medicament activ.</div>'}</div>
 ${out.length?`<div class="card"><h2>Valori în afara limitelor <small class="mu" style="font-weight:500">(cele mai recente)</small></h2>${out.map(x=>{const[t,c]=lflag(x);return`<div class="row"><span>${esc(x.t)}<small>${fmtD(x.date)} · ${esc(spOf('labs',x))}</small></span><span><b>${x.v}</b> <small style="display:inline">${esc(x.u||'')}</small> <span class="chip ${c}">${t}</span></span></div>`}).join('')}<small class="mu">Discută-le cu medicul. Aplicația nu pune diagnostice.</small></div>`:''}
 ${up.length?`<div class="card"><h2>Programări următoare</h2>${up.map(u=>`<div class="row"><span>${esc(u.title)}<small>${esc(u.sub)}</small></span><b>${fmtD(u.date)}${u.time?' '+u.time:''}</b></div>`).join('')}</div>`:''}`};
function spPage(n,i){const c=spItems(n),note=spNote(n),L=lastPerTest(c.labs),dts=[...new Set(c.labs.map(x=>x.date))];
 return`<button class="btn s m" data-sp="" style="margin-bottom:10px">‹ Toate specialitățile</button>
 <div class="card"><h2>${esc(n)} <button class="btn m" data-sppdf="${i}" style="float:right">📄 PDF</button></h2>
 ${note?`<p style="white-space:pre-wrap;margin:0 0 8px">${esc(note)}</p>`:'<small class="mu">Poți nota aici ce e important la această specialitate (medic, ce urmărești, ce ai de făcut).</small>'}
 <div class="acts2" style="margin-top:8px"><button class="btn s m" data-spn="${i}">✎ Notă</button><button class="btn s m" data-ap="new" data-apsp="${i}">＋ Programare</button><button class="btn s m" data-dx="new">＋ Diagnostic</button><button class="btn s m" data-vis="new">＋ Consultație</button><button class="btn s m" data-lab="new">＋ Analiză</button><button class="btn s m" data-doc="new">＋ Document</button></div></div>
 ${(a=>a.length?`<div class="card"><h2>📅 Programări</h2>${a.map(x=>apptRow(x,1)).join('')}</div>`:'')(data.appts.filter(x=>x.pid===pid&&!x.done&&x.date>=today()&&spOf('appts',x)===n).sort((a,b)=>a.date.localeCompare(b.date)))}
 <div class="card"><h2>Diagnostice</h2>${c.dx.map(x=>`<div class="row"><div><b>${esc(x.name)}</b>${x.code?` <small style="display:inline">(${esc(x.code)})</small>`:''} <span class="chip ${x.status==='rezolvat'?'good':'mid'}">${x.status==='rezolvat'?'Rezolvat':'Activ'}</span><small>${x.date?fmtD(x.date):''}${x.doctor?' · '+esc(x.doctor):''}</small>${x.note?`<small>${esc(x.note)}</small>`:''}</div><div class="ac"><button class="btn s m" data-dx="${x.id}">✎</button><button class="btn d" data-ddx="${x.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Niciun diagnostic.</div>'}</div>
 <div class="card"><h2>Consultații</h2>${c.vis.map(x=>`<div class="row"><div><b>${fmtD(x.date)}</b><small>${esc(x.doctor||'')}${x.reason?' · '+esc(x.reason):''}</small>${x.concl?`<small style="white-space:pre-wrap;color:var(--tx)">${esc(x.concl)}</small>`:''}${x.next?`<small>Următorul control: <b>${fmtD(x.next)}</b></small>`:''}</div><div class="ac"><button class="btn s m" data-vis="${x.id}">✎</button><button class="btn d" data-dvis="${x.id}" aria-label="Șterge">✕</button></div></div>`).join('')||'<div class="empty">Nicio consultație.</div>'}</div>
 <div class="card"><h2>Analize <small class="mu" style="font-weight:500">${L.length?'ultimele valori':''}</small></h2>${L.sort((a,b)=>(labFlag(a)==='N')-(labFlag(b)==='N')||a.t.localeCompare(b.t)).map(x=>{const[t,cl]=lflag(x);return`<div class="row"><div><b>${esc(x.t)}</b><small>${fmtD(x.date)} · referință ${labRef(x)||'—'} ${esc(x.u||'')}${c.labs.filter(y=>y.t===x.t).length>1?` · ${c.labs.filter(y=>y.t===x.t).length} valori`:''}</small></div><div class="ac"><span><b>${x.v}</b> <small style="display:inline">${esc(x.u||'')}</small></span>${t?`<span class="chip ${cl}">${t}</span>`:''}<button class="btn s m" data-splab="${esc(x.t)}" aria-label="Grafic și istoric">📈</button><button class="btn s m" data-lab="${x.id}">✎</button></div></div>`}).join('')||'<div class="empty">Nicio analiză.</div>'}${dts.length>1?`<small class="mu">${dts.length} date de recoltare. Istoricul complet e în PDF și la 📈.</small>`:''}</div>
 <div class="card"><h2>Documente</h2>${c.docs.map(x=>`<div class="row"><div><b>${esc(x.title)}</b> <span class="chip mid">${DOCK[x.kind]||''}</span><small>${x.date?fmtD(x.date):''}${x.doctor?' · '+esc(x.doctor):''}</small>${x.note?`<small>${esc(x.note)}</small>`:''}${(x.files||[]).length?`<div class="thumbs">${x.files.map((f,j)=>f.pdf||f.gen?`<button class="th pdf" data-view="${x.id}|${j}">${f.pdf?'PDF':esc((f.ext||'fișier').toUpperCase())}<small>${esc(f.name)}</small></button>`:`<button class="th" data-view="${x.id}|${j}"><img data-th="${f.id}" alt="${esc(f.name)}"></button>`).join('')}</div>`:''}</div><div class="ac"><button class="btn s m" data-doc="${x.id}">✎</button></div></div>`).join('')||'<div class="empty">Niciun document.</div>'}</div>`}
/* ---------- PDF ---------- */
function specSection(pd,n,brief){const c=spItems(n),note=spNote(n);if(!c.dx.length&&!c.vis.length&&!c.labs.length&&!c.docs.length&&!note)return false;pd.h2(n);if(note)pd.p(note,9.5);
 if(c.dx.length){pd.p('Diagnostice',10,pd.TEAL,1);pd.table(['Diagnostic','Cod','Din','Stare','Medic'],c.dx.map(x=>[{t:x.name,b:1},x.code||'',x.date?fmtD(x.date):'',x.status==='rezolvat'?'Rezolvat':'Activ',x.doctor||'']),[6,1.5,2,1.8,3])}
 if(c.vis.length){pd.p('Consultații',10,pd.TEAL,1);pd.table(['Data','Medic','Motiv și concluzii','Control'],c.vis.map(x=>[fmtD(x.date),x.doctor||'',[x.reason,x.concl].filter(Boolean).join(' — '),x.next?fmtD(x.next):'']),[2,3.5,8,2])}
 if(c.labs.length){const lt=x=>{const f=labFlag(x);return f==='H'?{t:'↑ crescut',b:1,c:[200,30,50]}:f==='L'?{t:'↓ scăzut',b:1,c:[200,30,50]}:{t:'în limite',c:[20,120,80]}},rows=brief?lastPerTest(c.labs).sort((a,b)=>(labFlag(a)==='N')-(labFlag(b)==='N')||a.t.localeCompare(b.t)):c.labs;
  pd.p(brief?'Analize: ultimele valori':'Analize: tot istoricul',10,pd.TEAL,1);pd.table(['Data','Analiza','Valoare','Referință','Stare'],rows.map(x=>[fmtD(x.date),x.t,{t:`${x.v} ${x.u||''}`,b:1},labRef(x)+' '+(x.u||''),lt(x)]),[2,5,2.5,3,2.2])}
 if(c.docs.length){pd.p('Documente',10,pd.TEAL,1);pd.table(['Data','Document','Tip','Fișiere'],c.docs.map(x=>[x.date?fmtD(x.date):'',{t:x.title,b:1},DOCK[x.kind]||'',String((x.files||[]).length)]),[2,7,3,1.5]);if(!brief)c.docs.filter(x=>x.text).forEach(x=>{pd.p('Text din: '+x.title,9,pd.TEAL,1);pd.p(x.text.slice(0,2500),8.5)})}
 if(/cardi/.test(nrm(n))){const to=today(),bs=pbp(pid,addD(to,-89),to);if(bs.length){const s=bpStats(bs,pid);pd.p('Tensiune arterială (ultimele 90 de zile)',10,pd.TEAL,1);pd.kv([['Măsurători',String(s.n)],['Medie',`${r0(s.sys)}/${r0(s.dia)} mmHg`],['Sistolică min–max',`${s.smin}–${s.smax}`],['Diastolică min–max',`${s.dmin}–${s.dmax}`]])}}
 return true}
async function buildSpecPdf(which){await loadPdf();const p=P(),a=age(p),full=which==='all',n=full?null:spAll()[+which],pd=new Pdf(`Sănătate · ${pname(p)} · ${fmtD(today())}`),w=vlast(pid,'weight');
 pd.title(full?'Dosar medical · rezumat':'Dosar medical · '+n,`${pname(p)} · generat ${fmtD(today())}`);
 pd.kv([['Pacient',pname(p)],['Sex',SEX[p.sex]],['Data nașterii',p.born?fmtD(p.born)+(a!=null?` (${a} ani)`:''):''],['Înălțime',p.height?p.height+' cm':''],['Greutate',w?`${w.v} kg (${fmtD(w.date)})`:''],['Grupa de sânge',p.blood],['Medic de familie',[p.doctor,p.dphone].filter(Boolean).join(' · ')],['Asigurare',p.ins]]);
 if(p.allergies)pd.box('Alergii / intoleranțe: '+p.allergies);
 if(full){const dxa=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat'),ms=data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=today())),out=lastPerTest(data.labs.filter(x=>x.pid===pid)).filter(x=>labFlag(x)==='H'||labFlag(x)==='L');
  if(dxa.length){pd.h2('Afecțiuni active');pd.table(['Diagnostic','Cod','Specialitate','Din'],dxa.map(x=>[{t:x.name,b:1},x.code||'',spOf('dx',x),x.date?fmtD(x.date):'']),[6,1.5,3,2])}
  if(ms.length){pd.h2('Tratament curent');pd.table(['Medicament','Doză','Ore','Din'],ms.map(m=>[{t:m.name,b:1},m.dose||'',(m.times||[]).join(', '),m.start?fmtD(m.start):'']),[5,3,3,2])}
  if(out.length){pd.h2('Valori în afara limitelor (cele mai recente)');pd.table(['Analiza','Valoare','Referință','Data','Specialitate'],out.map(x=>[{t:x.t,b:1,c:[200,30,50]},{t:`${x.v} ${x.u||''}`,b:1},labRef(x)+' '+(x.u||''),fmtD(x.date),spOf('labs',x)]),[4,2.5,3,2,3])}
  spAll().forEach(s=>specSection(pd,s,true))}
 else if(!specSection(pd,n,false)){pd.h2(n);pd.p('Nimic înregistrat la această specialitate.',10)}
 return pd.finish()}
async function sendPdf(blob,name){const file=new File([blob],name,{type:'application/pdf'});try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}dl(name,blob,'application/pdf')}
/* ---------- gestionare în Setări ---------- */
function spSettings(){return`<div class="card"><h2>Specialități în Dosar</h2><small class="mu">Dosarul se împarte pe aceste secțiuni. Adaugă oricând altele (dermatologie, ortopedie, stomatologie…).</small>${specs().map((n,i)=>`<div class="row"><span>${esc(n)}<small>${spN(n)} înregistrări</small></span><span class="ac"><button class="btn s m" data-spren="${i}">✎</button><button class="btn d" data-spdel="${i}" aria-label="Șterge">✕</button></span></div>`).join('')}<div class="acts2" style="margin-top:10px"><button class="btn m" data-spadd="1">＋ Adaugă specialitate</button>${Array.isArray(data.settings.specs)?'<button class="btn s m" data-sprst="1">Revino la lista inițială</button>':''}</div></div>`}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(d.sp!==undefined){dosSp=d.sp;dosTab='sum';render();scrollTo(0,0)}
 else if(d.splab!==undefined){labSel=d.splab;dosTab='lab';dosSp='';render();scrollTo(0,0)}
 else if(d.sppdf!==undefined){const b0=t.textContent;t.disabled=true;t.textContent='Se creează…';(async()=>{try{const nm=d.sppdf==='all'?'dosar':spAll()[+d.sppdf];const blob=await buildSpecPdf(d.sppdf);await sendPdf(blob,`${nm.replace(/[^\wăâîșțĂÂÎȘȚ]+/g,'-')}-${pname(P()).replace(/\W+/g,'-')}-${today()}.pdf`)}catch(err){alert('PDF nereușit: '+(err.message||err))}finally{t.disabled=false;t.textContent=b0}})()}
 else if(d.spn!==undefined){const n=spAll()[+d.spn];ask('Notă: '+n,[{n:'t',l:'Notă pentru această specialitate',t:'area',v:spNote(n),w:1}],v=>{data.settings.spn={...(data.settings.spn||{}),[n]:(v.t||'').trim()};save()})}
 else if(d.spadd){ask('Specialitate nouă',[{n:'n',l:'Nume',req:1,w:1,ph:'ex. Dermatologie'}],v=>{const n=(v.n||'').trim();if(!n)return false;if(spAll().some(x=>nrm(x)===nrm(n))){alert('Există deja o specialitate cu acest nume.');return false}data.settings.specs=[...specs(),n];save();toast('Specialitate adăugată')})}
 else if(d.spren!==undefined){const i=+d.spren,o=specs()[i];ask('Redenumește specialitatea',[{n:'n',l:'Nume',v:o,req:1,w:1}],v=>{const n=(v.n||'').trim();if(!n)return false;if(n!==o&&spAll().some(x=>nrm(x)===nrm(n))){alert('Există deja o specialitate cu acest nume.');return false}const L=[...specs()];L[i]=n;data.settings.specs=L;['labs','dx','visits','docs'].forEach(k=>data[k].forEach(x=>{if(x.sp===o)x.sp=n}));if(data.settings.spn&&data.settings.spn[o]!==undefined){data.settings.spn[n]=data.settings.spn[o];delete data.settings.spn[o]}save()})}
 else if(d.spdel!==undefined){const i=+d.spdel,o=specs()[i];if(!confirm(`Ștergi specialitatea „${o}”?\nÎnregistrările nu se șterg: ele se mută automat la altă specialitate potrivită sau la „${SPGEN}”.`))return;data.settings.specs=specs().filter((_,j)=>j!==i);['labs','dx','visits','docs'].forEach(k=>data[k].forEach(x=>{if(x.sp===o)x.sp=''}));dosSp='';save();toast('Specialitate ștearsă')}
 else if(d.sprst){if(!confirm('Revii la lista inițială de specialități? Înregistrările rămân.'))return;delete data.settings.specs;dosSp='';save()}});
document.addEventListener('change',e=>{if(e.target.id==='lsel'){labSel=e.target.value;render()}});

/* ===== src/exp.js ===== */
/* ---------- Tipărește / Export dosar: după specialitate, perioadă și secțiuni ---------- */
const EX={per:'all',f:'',t:'',sp:null,sec:{dx:1,vis:1,lab:1,doc:1,prog:1,meds:1,bp:1,out:1},brief:0,text:0,card:1};
const EXS=[['dx','Diagnostice'],['vis','Consultații'],['lab','Analize'],['doc','Documente'],['prog','Programări'],['meds','Tratament curent'],['bp','Tensiune'],['out','Valori în afara limitelor']];
const EXP=[['all','Tot'],['30','1 lună'],['90','3 luni'],['180','6 luni'],['365','12 luni'],['c','Interval']];
function exRange(){const t=today();if(EX.per==='all')return['',''];if(EX.per==='c')return[EX.f||'',EX.t||''];return[addD(t,-(+EX.per)),t]}
function exIn(d){const[f,t]=exRange();if(!f&&!t)return true;if(!d)return false;return(!f||d>=f)&&(!t||d<=t)}
function exSpecs(){return spAll().filter(n=>spN(n)>0)}
function exSel(){const all=exSpecs();return EX.sp?all.filter(n=>EX.sp.includes(n)):all}
function exItems(n){const c=spItems(n);return{dx:EX.sec.dx?c.dx.filter(x=>exIn(x.date)):[],vis:EX.sec.vis?c.vis.filter(x=>exIn(x.date)):[],labs:EX.sec.lab?c.labs.filter(x=>exIn(x.date)):[],docs:EX.sec.doc?c.docs.filter(x=>exIn(x.date)):[]}}
function exAppts(){return EX.sec.prog?data.appts.filter(x=>x.pid===pid&&exIn(x.date)).sort((a,b)=>a.date.localeCompare(b.date)):[]}
function exCounts(){const z={dx:0,vis:0,lab:0,doc:0};exSel().forEach(n=>{const c=exItems(n);z.dx+=c.dx.length;z.vis+=c.vis.length;z.lab+=c.labs.length;z.doc+=c.docs.length});z.prog=exAppts().length;return z}
function exSection(pd,n){const c=exItems(n),note=spNote(n);if(!c.dx.length&&!c.vis.length&&!c.labs.length&&!c.docs.length)return false;pd.h2(n);if(note)pd.p(note,9.5);
 if(c.dx.length){pd.p('Diagnostice',10,pd.TEAL,1);pd.table(['Diagnostic','Cod','Din','Stare'],c.dx.map(x=>[{t:x.name,b:1},x.code||'',x.date?fmtD(x.date):'',x.status==='rezolvat'?'Rezolvat':'Activ']),[8,2,2.5,2.5])}
 if(c.vis.length){pd.p('Consultații',10,pd.TEAL,1);pd.table(['Data','Specialitate','Motiv și concluzii','Control'],c.vis.map(x=>[fmtD(x.date),x.spec||'',[x.reason,x.concl].filter(Boolean).join(' — '),x.next?fmtD(x.next):'']),[2,3.5,8,2])}
 if(c.labs.length){const lt=x=>{const f=labFlag(x);return f==='H'?{t:'↑ crescut',b:1,c:[200,30,50]}:f==='L'?{t:'↓ scăzut',b:1,c:[200,30,50]}:{t:'în limite',c:[20,120,80]}},rows=EX.brief?lastPerTest(c.labs).sort((a,b)=>(labFlag(a)==='N')-(labFlag(b)==='N')||a.t.localeCompare(b.t)):c.labs;
  pd.p(EX.brief?'Analize: ultimele valori':'Analize',10,pd.TEAL,1);pd.table(['Data','Analiza','Valoare','Referință','Stare'],rows.map(x=>[fmtD(x.date),x.t,{t:`${x.v} ${x.u||''}`,b:1},labRef(x)+' '+(x.u||''),lt(x)]),[2,5,2.5,3,2.2])}
 if(c.docs.length){pd.p('Documente',10,pd.TEAL,1);pd.table(['Data','Document','Tip','Fișiere'],c.docs.map(x=>[x.date?fmtD(x.date):'',{t:x.title,b:1},DOCK[x.kind]||'',String((x.files||[]).length)]),[2,7,3,1.5]);if(EX.text)c.docs.filter(x=>x.text).forEach(x=>{pd.p('Text din: '+x.title,9,pd.TEAL,1);pd.p(x.text.slice(0,2500),8.5)})}
 return true}
async function buildDossierPdf(){await loadPdf();const p=P(),a=age(p),[f,t]=exRange(),per=!f&&!t?'toată perioada':(f?fmtD(f):'început')+' – '+(t?fmtD(t):fmtD(today())),pd=new Pdf(`Sănătate · ${pname(p)} · ${fmtD(today())}`);
 const sel=exSel(),all=exSpecs();pd.title('Dosar medical',`${pname(p)} · ${per} · generat ${fmtD(today())}`);
 if(EX.card){pd.kv([['Pacient',pname(p)],['Sex',SEX[p.sex]],['Data nașterii',p.born?fmtD(p.born)+(a!=null?` (${a} ani)`:''):''],['Grupa de sânge',p.blood],['Asigurare',p.ins]]);if(p.allergies)pd.box('Alergii / intoleranțe: '+p.allergies)}
 pd.p('Conținut: '+(sel.length===all.length?'toate specialitățile':sel.join(', ')||'—')+' · perioadă: '+per,9);
 if(EX.sec.meds){const ms=data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=today()));if(ms.length){pd.h2('Tratament curent');pd.table(['Medicament','Doză','Ore','Din'],ms.map(m=>[{t:m.name,b:1},m.dose||'',(m.times||[]).join(', '),m.start?fmtD(m.start):'']),[5,3,3,2])}}
 if(EX.sec.out){const out=lastPerTest(data.labs.filter(x=>x.pid===pid&&exIn(x.date))).filter(x=>labFlag(x)==='H'||labFlag(x)==='L');if(out.length){pd.h2('Valori în afara limitelor (cele mai recente)');pd.table(['Analiza','Valoare','Referință','Data','Specialitate'],out.map(x=>[{t:x.t,b:1,c:[200,30,50]},{t:`${x.v} ${x.u||''}`,b:1},labRef(x)+' '+(x.u||''),fmtD(x.date),spOf('labs',x)]),[4,2.5,3,2,3])}}
 if(EX.sec.bp){const to=t||today(),from=f||addD(to,-89),bs=pbp(pid,from,to);if(bs.length){const s=bpStats(bs,pid);pd.h2('Tensiune arterială');pd.kv([['Perioadă',fmtD(from)+' – '+fmtD(to)],['Măsurători',String(s.n)],['Medie',`${r0(s.sys)}/${r0(s.dia)} mmHg`],['Sistolică min–max',`${s.smin}–${s.smax}`],['Diastolică min–max',`${s.dmin}–${s.dmax}`]])}}
 const ap=exAppts();if(ap.length){pd.h2('Programări');pd.table(['Data','Programare','Unde','Detalii','Stare'],ap.map(x=>[fmtD(x.date)+(x.time?' '+x.time:''),{t:x.title,b:1},x.place||'',[x.cost?x.cost+' lei':'',x.pay,x.ref?'trimitere: '+x.ref:'',x.res].filter(Boolean).join(' · '),x.done?'efectuată':'programată']),[2.5,4,3.5,4,2])}
 let any=false;sel.forEach(n=>{if(exSection(pd,n))any=true});if(!any&&!ap.length)pd.p('Nu există înregistrări pentru criteriile alese.',10);
 return pd.finish()}
const chk=(a,k,on,l)=>`<button class="exc${on?' on':''}" ${a}="${k}">${on?'✓ ':''}${l}</button>`;
DOS.exp=()=>{const all=exSpecs(),sel=exSel(),c=exCounts();
 return`<div class="card"><h2>🖨 Tipărește / Exportă dosarul</h2><small class="mu">Alege ce intră în document: ce specialități, ce perioadă, ce secțiuni. Rezultatul e un PDF pe care îl trimiți, îl salvezi sau îl tipărești din meniul de partajare.</small></div>
<div class="card"><h3 class="hcap" style="margin:0 0 8px">Perioadă</h3><div class="exg">${EXP.map(([k,n])=>chk('data-exp',k,EX.per===k,n)).join('')}</div>${EX.per==='c'?`<div class="exd"><label>De la<input type="date" id="exf" value="${EX.f}"></label><label>Până la<input type="date" id="ext" value="${EX.t}"></label></div>`:''}</div>
<div class="card"><h3 class="hcap" style="margin:0 0 8px">Specialități <button class="btn s m" data-exsa="1" style="float:right">${EX.sp?'Toate':'Niciuna'}</button></h3><div class="exg">${all.map(n=>chk('data-exs',esc(n),sel.includes(n),esc(n)+' ('+spN(n)+')')).join('')||'<small class="mu">Dosarul nu are încă înregistrări.</small>'}</div></div>
<div class="card"><h3 class="hcap" style="margin:0 0 8px">Secțiuni</h3><div class="exg">${EXS.map(([k,n])=>chk('data-exk',k,EX.sec[k],n)).join('')}</div></div>
<div class="card"><h3 class="hcap" style="margin:0 0 8px">Opțiuni</h3><div class="exg">${chk('data-exo','card',EX.card,'Datele pacientului și medicul de familie')}${chk('data-exo','brief',EX.brief,'Analize: doar ultimele valori')}${chk('data-exo','text',EX.text,'Text citit din documente')}</div></div>
<div class="card exp"><b>Va conține:</b> ${c.dx} diagnostice · ${c.vis} consultații · ${c.lab} analize · ${c.doc} documente · ${c.prog} programări<div class="acts2" style="margin-top:12px"><button class="btn m" data-exgo="1">📄 Generează PDF / Tipărește</button></div></div>`};
document.addEventListener('click',async e=>{const t=e.target.closest('[data-exp],[data-exs],[data-exsa],[data-exk],[data-exo],[data-exgo]');if(!t||tab!=='dosar'||dosTab!=='exp')return;const d=t.dataset,y=scrollY;
 if(d.exp!==undefined)EX.per=d.exp;else if(d.exs!==undefined){const cur=exSel(),all=exSpecs();let s=cur.includes(d.exs)?cur.filter(x=>x!==d.exs):[...cur,d.exs];EX.sp=s.length===all.length?null:s}
 else if(d.exsa!==undefined)EX.sp=EX.sp?null:[];else if(d.exk!==undefined)EX.sec[d.exk]=EX.sec[d.exk]?0:1;else if(d.exo!==undefined)EX[d.exo]=EX[d.exo]?0:1;
 else if(d.exgo!==undefined){t.disabled=true;try{toast('Se pregătește PDF-ul…');const b=await buildDossierPdf();await sendPdf(b,`dosar-${pname(P()).replace(/\s+/g,'-')}-${today()}.pdf`)}catch(er){alert('Nu am putut genera PDF-ul: '+(er&&er.message||er))}t.disabled=false;return}
 render();scrollTo(0,y)});
document.addEventListener('change',e=>{if(e.target.id==='exf'||e.target.id==='ext'){EX[e.target.id==='exf'?'f':'t']=e.target.value;render()}});

/* ===== src/fam.js ===== */
/* ---------- Medicul meu de familie: card cu Sună / Navighează / Programare ---------- */
function docCard(){const p=P();if(!p)return'';const has=p.doctor||p.dphone||p.clinic;
 if(!has)return`<div class="card famc"><h2>👨‍⚕️ Medicul meu de familie</h2><small class="mu">Adaugă numele, telefonul și cabinetul, ca să le ai la o atingere distanță.</small><div class="acts2" style="margin-top:10px"><button class="btn m" data-go="dosar" data-dt="prof">＋ Adaugă medicul de familie</button></div></div>`;
 const tel=(p.dphone||'').replace(/[^\d+]/g,''),map=p.clinic?'https://maps.apple.com/?q='+encodeURIComponent(p.clinic):'',last=data.visits.filter(v=>v.pid===pid&&!v.planned&&/familie/i.test(spOf('visits',v)||'')).sort((a,b)=>b.date.localeCompare(a.date))[0],nx=data.appts.filter(x=>x.pid===pid&&!x.done&&x.doctor&&p.doctor&&nrm(x.doctor)===nrm(p.doctor)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 return`<div class="card famc"><div class="famh"><div class="av">👨‍⚕️</div><div style="flex:1;min-width:0"><small class="mu">Medicul meu de familie</small><h2 style="margin:0">${esc(p.doctor||'Medic de familie')}</h2>${p.clinic?`<small class="mu">${esc(p.clinic)}</small>`:''}${p.dprog?`<small class="mu" style="display:block">🕒 ${esc(p.dprog)}</small>`:''}</div></div>
 ${last?`<small class="mu" style="display:block;margin-top:6px">Ultima vizită: ${fmtD(last.date)}</small>`:''}${nx?`<small style="display:block;margin-top:4px"><b>Următoarea:</b> ${fmtD(nx.date)}${nx.time?' · '+nx.time:''} ${dchip(nx.date)}</small>`:''}
 <div class="famb">${tel?`<a class="btn m" href="tel:${tel}">📞 Sună</a>`:''}${p.dmail?`<a class="btn s m" href="mailto:${esc(p.dmail)}">✉ E-mail</a>`:''}${map?`<a class="btn s m" href="${map}" target="_blank" rel="noopener">📍 Navighează</a>`:''}<button class="btn s m" data-ap="new" data-apk="consult" data-apdoc="1">📅 Programare</button><button class="btn s m" data-go="dosar" data-dt="prof">✎</button></div></div>`}

/* ===== src/score.js ===== */
/* Scor de sănătate + carduri + cronologie (V6.3) */
function ringSvg(p,sz,sw,inner){const r=(sz-sw)/2,C=2*Math.PI*r,v=Math.max(0,Math.min(100,p));return`<div class="scr" style="width:${sz}px;height:${sz}px"><svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}"><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="rgba(128,128,128,.22)" stroke-width="${sw}"/><circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="var(--a1,#0e7aa0)" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${(C*v/100).toFixed(1)} ${C.toFixed(1)}"/></svg><div>${inner}</div></div>`}
function healthScore(p){const t=today(),f7=addD(t,-6),f30=addD(t,-29),parts=[];
 const w=pbp(p,f7,t);if(w.length){const s=bpStats(w,p),ci=Math.max(catIdx(Math.round(s.sys),Math.round(s.dia)),0);parts.push({k:'Tensiune',v:[60,100,85,60,35,10,0][Math.min(ci,6)]??50,w:3,tx:r0(s.sys)+'/'+r0(s.dia)})}
 const a=adh(p,f30,t);if(a.exp>=3){parts.push({k:'Pastile',v:Math.round(100*a.taken/a.exp),w:3,tx:Math.round(100*a.taken/a.exp)+'%'})}
 const g=goals(p),ws=wstats(p,f7,t);if((P(p)||{}).goals||lf(p).length){parts.push({k:'Activitate',v:Math.min(100,Math.round(100*ws.actMin/Math.max(1,g.act))),w:2,tx:ws.actMin+' min'})}
 const lb=lastPerTest(data.labs.filter(x=>x.pid===p));if(lb.length){const bad=lb.filter(x=>labFlag(x)==='H'||labFlag(x)==='L').length;parts.push({k:'Analize',v:Math.round(100*(lb.length-bad)/lb.length),w:2,tx:(lb.length-bad)+'/'+lb.length+' în limite'})}
 const W=parts.reduce((s,x)=>s+x.w,0);return{score:W?Math.round(parts.reduce((s,x)=>s+x.v*x.w,0)/W):null,parts,a,w}}
function scoreCard(){if(!P())return'';const S=healthScore(pid);if(S.score==null)return`<div class="card sc"><h2>💙 Scorul tău de sănătate</h2><p class="mu">Adaugă prima tensiune sau pastilă și îți calculez un scor din tensiune, pastile, activitate și analize.</p></div>`;
 const lbl=S.score>=85?'Foarte bun':S.score>=70?'Bun':S.score>=50?'De îmbunătățit':'Necesită atenție';
 return`<div class="card sc"><div class="scw">${ringSvg(S.score,112,12,`<b>${S.score}</b><small>scor</small>`)}<div class="sct"><h2>Scorul tău de sănătate</h2><p class="mu">${lbl} · din ${S.parts.length} ${S.parts.length===1?'indicator':'indicatori'}</p><div class="scc">${S.parts.map(x=>`<span class="chip ${x.v>=70?'ok':x.v>=45?'mid':'bad'}">${x.k}: ${x.tx}</span>`).join('')}</div></div></div><details class="scd"><summary>Cum se calculează</summary><p class="mu">Media ponderată a: tensiunea medie pe 7 zile (în categorie normală = 100), pastilele luate din cele programate pe 30 de zile, minutele de activitate față de obiectiv și analizele aflate în limite. Nu este un diagnostic.</p></details></div>`}
function trendCards(){if(!P())return'';const t=today(),w=pbp(pid,addD(t,-13),t),a=adh(pid,addD(t,-29),t);let bp='',tr='';
 if(w.length){const l=w[w.length-1],sy=w.slice(-8).map(x=>x.sys),c=catOf(l.sys,l.dia);bp=`<button class="card k" data-go="add"><span class="mu">❤️ Tensiune</span><b>${l.sys}/${l.dia}</b><span class="kc" style="color:${c.c}">${c.n}</span>${sy.length>1?spark2(sy):''}</button>`}
 if(a.exp>=1){const pc=Math.round(100*a.taken/a.exp);tr=`<button class="card k" data-go="meds"><span class="mu">💊 Tratament</span><b>${pc}%</b><span class="kc">${a.taken} din ${a.exp} doze</span><div class="kbar"><i style="width:${pc}%"></i></div></button>`}
 return bp||tr?`<div class="kk">${bp}${tr}</div>`:''}
function spark2(a,w=120,h=34){const mn=Math.min(...a),mx=Math.max(...a),X=i=>i/(a.length-1)*w,Y=v=>h-3-(v-mn)/Math.max(1,mx-mn)*(h-6);return`<svg class="spk2" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="var(--a1,#0e7aa0)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${a.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}"/></svg>`}
function recentTimeline(){if(!P())return'';const it=[];
 data.visits.filter(v=>v.pid===pid).forEach(v=>it.push({d:v.date,t:'Consultație'+(v.spec?' · '+v.spec:''),s:v.doctor||''}));
 const lg={};data.labs.filter(x=>x.pid===pid).forEach(x=>{(lg[x.date]=lg[x.date]||[]).push(x)});Object.entries(lg).forEach(([d,a])=>{const o=a.filter(x=>labFlag(x)==='H'||labFlag(x)==='L').length;it.push({d,t:'Analize',s:a.length+' valori'+(o?' · '+o+' în afara limitelor':'')})});
 data.appts.filter(x=>x.pid===pid&&!x.done&&x.date>=today()).forEach(x=>it.push({d:x.date,t:'Programare · '+x.title,s:[x.time,x.doctor].filter(Boolean).join(' · '),up:1}));
 it.sort((a,b)=>b.d.localeCompare(a.d));const sh=[...it.filter(x=>x.up).slice(-1),...it.filter(x=>!x.up).slice(0,3)];if(!sh.length)return'';
 return`<div class="card"><h2>🩺 Fișa medicală recentă <button class="btn s m" data-go="dosar" data-dt="sum">Vezi tot ›</button></h2><div class="tlv">${sh.map(x=>`<div class="${x.up?'up':''}"><b>${esc(x.t)}</b><small>${fmtD(x.d)}${x.s?' · '+esc(x.s):''}</small></div>`).join('')}</div></div>`}

/* ===== src/labs.js ===== */
/* Analize: bifare „de refăcut”, grupare și listă (V6.6) */
function labRedoItems(){return data.labs.filter(x=>x.pid===pid&&x.redo)}
function labRedoGroups(){const it=labRedoItems();if(labGrp==='tip'){const m={};it.forEach(x=>(m[x.t]=m[x.t]||[]).push(x));return Object.keys(m).sort().map(k=>[k,m[k].sort((a,b)=>b.date.localeCompare(a.date))])}
 const m={};it.forEach(x=>(m[x.date]=m[x.date]||[]).push(x));return Object.keys(m).sort().reverse().map(k=>[fmtD(k),m[k].sort((a,b)=>a.t.localeCompare(b.t))])}
function labRedoText(){const g=labRedoGroups();return`Analize de refăcut · ${pname(P())} · ${fmtD(today())}\n`+g.map(([h,a])=>`\n${h}\n`+a.map(x=>` ☐ ${labGrp==='tip'?fmtD(x.date)+' — ':''}${x.t}: ${x.v} ${x.u||''}${labRef(x)?' (ref. '+labRef(x)+')':''}`).join('\n')).join('\n')}
async function buildLabListPdf(){await loadPdf();const p=P(),pd=new Pdf(`Sănătate · ${pname(p)} · ${fmtD(today())}`);pd.title('Analize de refăcut',`${pname(p)} · ${labRedoItems().length} ${labRedoItems().length===1?'analiză':'analize'} · grupat pe ${labGrp==='tip'?'tip':'dată'} · generat ${fmtD(today())}`);
 labRedoGroups().forEach(([h,a])=>{pd.h2(h);pd.table(labGrp==='tip'?['Data','Valoare','Referință','Laborator','Refăcut la']:['Analiza','Valoare','Referință','Laborator','Refăcut la'],a.map(x=>[labGrp==='tip'?fmtD(x.date):{t:x.t,b:1},{t:`${x.v} ${x.u||''}`,b:1},(labRef(x)||'')+' '+(x.u||''),x.lab||'','☐ ____________']),[4,2.6,2.8,3,3])});
 return pd.finish()}
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset&&t.dataset.lredo){const x=data.labs.find(o=>o.id===t.dataset.lredo);if(x){if(t.checked)x.redo=true;else delete x.redo;save();const y=scrollY;render();scrollTo(0,y)}}
 else if(t.hasAttribute&&t.hasAttribute('data-lrf')){labRedo=t.checked;render()}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-lgrp],[data-lpdf],[data-lcopy],[data-lall]');if(!b)return;
 if(b.dataset.lall){const k=b.dataset.lall,mine=data.labs.filter(x=>x.pid===pid);let set;if(k==='all')set=mine;else if(k==='none')set=[];else if(k==='out')set=mine.filter(x=>{const f=labFlag(x);return f==='H'||f==='L'});else{const g=mine.filter(x=>x.date===k.slice(2));set=g.every(x=>x.redo)?[]:g;if(!set.length)g.forEach(x=>delete x.redo)}
  if(k==='all'||k==='none'||k==='out')mine.forEach(x=>delete x.redo);set.forEach(x=>x.redo=true);save();const y=scrollY;render();scrollTo(0,y);toast(k==='none'?'Bifările au fost șterse':set.length+' analize bifate');return}
 if(b.dataset.lgrp){labGrp=b.dataset.lgrp;labSel='';render();return}
 if(!labRedoItems().length){toast('Bifează întâi analizele de refăcut');return}
 if(b.hasAttribute('data-lcopy')){const tx=labRedoText();try{await navigator.clipboard.writeText(tx);toast('Lista a fost copiată')}catch(_){if(navigator.share)navigator.share({text:tx}).catch(()=>{});else toast('Nu am putut copia')}return}
 try{const blob=await buildLabListPdf();sendPdf(blob,`analize-de-refacut-${today()}.pdf`)}catch(er){console.error(er);toast('Nu am putut crea PDF-ul')}});

/* ===== src/summ.js ===== */
/* Sănătate · carduri de sumar (total, ultima dată, valori importante) deasupra fiecărui ecran */
const smc=(ti,tiles,line)=>`<div class="smc"><div class="smh">${ti}</div><div class="smg">${tiles.map(([v,l,c])=>`<div class="smt${c?' '+c:''}"><b>${v}</b><small>${l}</small></div>`).join('')}</div>${line?`<div class="sml">${line}</div>`:''}</div>`,
lastD=a=>a.map(x=>x.date||x.last||'').filter(Boolean).sort().pop(),
SUMM={
lab(){const l=data.labs.filter(x=>x.pid===pid),d=[...new Set(l.map(x=>x.date))].sort(),out=lastPerTest(l).filter(x=>labFlag(x)==='H'||labFlag(x)==='L'),rd=l.filter(x=>x.redo).length;
 if(!l.length)return'';return smc('Analize · pe scurt',[[l.length,'valori'],[d.length,'recoltări'],[out.length,'în afara limitelor',out.length?'bad':'ok'],[rd,'de refăcut',rd?'wr':'']],`Ultima recoltare: <b>${fmtD(d[d.length-1])}</b>${out.length?' · '+out.slice(0,4).map(x=>esc(x.t)).join(', ')+(out.length>4?'…':''):''}`)},
doc(){const l=data.docs.filter(x=>x.pid===pid),ref=l.filter(x=>x.kind==='trimitere'&&refState(x)==='de').length,f=l.reduce((s,x)=>s+(x.files||[]).length,0);
 if(!l.length)return'';return smc('Documente · pe scurt',[[l.length,'documente'],[f,'fișiere'],[ref,'trimiteri de folosit',ref?'wr':'']],lastD(l)?`Ultimul document: <b>${fmtD(lastD(l))}</b>`:'')},
vis(){const l=data.visits.filter(x=>x.pid===pid&&!x.planned);if(!l.length)return'';const z=[...l].sort((a,b)=>b.date.localeCompare(a.date))[0],y=l.filter(x=>x.date>=addD(today(),-365)).length;
 return smc('Consultații · pe scurt',[[l.length,'consultații'],[y,'în ultimul an']],`Ultima: <b>${fmtD(z.date)}</b>${z.doctor?' · '+esc(z.doctor):''}`)},
dx(){const l=data.dx.filter(x=>x.pid===pid);if(!l.length)return'';const a=l.filter(x=>x.status!=='rezolvat').length;
 return smc('Diagnostice · pe scurt',[[a,'active',a?'wr':'ok'],[l.length-a,'rezolvate'],[l.length,'în total']],lastD(l)?`Cel mai recent: <b>${fmtD(lastD(l))}</b>`:'')},
prev(){const l=data.prev.filter(x=>x.pid===pid);if(!l.length)return'';const due=prevDue(pid,30).length;
 return smc('Prevenție · pe scurt',[[l.length,'controale/vaccinuri'],[due,'de făcut în 30 zile',due?'wr':'ok']],lastD(l)?`Ultimul efectuat: <b>${fmtD(lastD(l))}</b>`:'')},
prog(){const u=APN(),m=data.appts.filter(x=>x.pid===pid),dn=m.filter(x=>x.done).length,od=m.filter(x=>!x.done&&x.date<today()).length;
 if(!m.length)return'';return smc('Programări · pe scurt',[[u.length,'următoare'],[od,'întârziate',od?'bad':''],[dn,'efectuate']],u[0]?`Următoarea: <b>${fmtD(u[0].date)}${u[0].time?' '+u[0].time:''}</b> · ${esc(u[0].title)}`:'')},
time(){const E=tlEvents(pid);if(!E.length)return'';return smc('Cronologie · pe scurt',[[E.length,'evenimente'],[E.filter(e=>e.d>=addD(today(),-90)).length,'în ultimele 90 zile']],`Ultimul: <b>${fmtD(E.map(e=>e.d).sort().pop())}</b>`)}
};
Object.keys(SUMM).forEach(k=>{const f=DOS[k];if(f)DOS[k]=function(){let s='';try{s=SUMM[k]()}catch(e){}return s+f.apply(this,arguments)}});
{const f=V.meds;V.meds=function(){const h=f.apply(this,arguments);if(!P())return h;let s='';try{const t=today(),cur=data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=t)),a=adh(pid,addD(t,-29),t),pc=a.exp?Math.round(a.taken/a.exp*100):null,ls=lowStock(pid).length;
 if(cur.length)s=smc('Pastile · pe scurt',[[cur.length,'tratamente active'],[pc==null?'–':pc+'%','luate la timp · 30 zile',pc!=null&&pc<80?'wr':'ok'],[ls,'stoc mic',ls?'bad':'']],'')}catch(e){}return s+h}}

/* ===== src/hub.js ===== */
/* Sănătate · ecrane cu butoane mari (hub) pentru Tensiune, Dosar, Rapoarte, Activitate */
const hubs={add:1,dosar:1,rep:1,life:1},hubK=t=>t==='hist'?'add':t,HUB={},
HI={heart:'<path d="M12 20s-7-4.4-9-9.2C1.8 7.4 4 4.5 7 4.5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3 0 5.2 2.9 4 6.3C19 15.6 12 20 12 20z"/>',drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',flask:'<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7.5 15h9"/>',ear:'<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0M11 9a1.5 1.5 0 0 1 3 0"/>',pill:'<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M9 8.5l6 7"/>',chart:'<path d="M4 20V4M4 20h16M8 15l4-4 3 3 5-6"/>',doc:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6 8-6s7 1.5 8 6"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-4 3.4-5.5 7-5.5s6.2 1.5 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.800c2.200.6 3.500 2.300 4 5.200"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',run:'<circle cx="14" cy="4.5" r="2"/><path d="M6 21l4-6 3 2v4M10 15l-1-5 5-1 3 4h3M9 10l-3 2"/>',liver:'<path d="M3 11c0-4 4-6 9-6 6 0 9 3 9 7 0 4-3 7-7 7-3 0-4-2-6-2-3 0-5-2-5-6z"/>',list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',book:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',shield:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',steth:'<path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a4 4 0 0 0 8 0v-2"/><circle cx="18" cy="11" r="2"/>',scale:'<path d="M12 3v18M5 21h14M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',pulse:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',moon:'<path d="M20 14.500A8 8 0 1 1 9.500 4 6.500 6.500 0 0 0 20 14.500z"/>'},
hi=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${HI[k]||''}</svg>`,
PAL={red:['#e0516a','#b82a45'],purple:['#8a5ae0','#5f37b8'],orange:['#ee9a2c','#c76f0b'],teal:['#31b3a2','#1c8174'],blue:['var(--a1,#0e7aa0)','var(--a2,#0a4f7c)'],slate:['#5d7a92','#3b556b'],green:['#2bb584','#16805c']};
function bt(attr,col,ic,title,sub,o={}){const c=PAL[col]||PAL.blue,solid=!o.light;return`<button class="hbt${o.wide?' w':''}${solid?'':' lt'}" ${attr} style="${solid?`background:linear-gradient(150deg,${c[0]},${c[1]})`:`--hc:${c[1]}`}">${o.badge?`<span class="hbg${o.ok?' ok':''}">${o.badge}</span>`:''}<span class="hic">${hi(ic)}</span><span class="htx"><b>${title}</b>${sub?`<small>${sub}</small>`:''}</span></button>`}
const spCol=(n,i)=>{const t=nrm(n);return/cardi/.test(t)?'red':/endocrin|diabet/.test(t)?'purple':/gastro|ficat|hepat/.test(t)?'orange':/orl/.test(t)?'teal':/famil/.test(t)?'blue':n===SPGEN?'slate':['green','purple','teal','orange','red','blue'][i%6]},
spIc=n=>{const t=nrm(n);return/cardi/.test(t)?'heart':/endocrin|diabet/.test(t)?'drop':/gastro|ficat|hepat/.test(t)?'liver':/orl/.test(t)?'ear':/famil/.test(t)?'steth':'doc'};
/* ---------- Tensiune ---------- */
HUB.add=()=>{const a=pbp(pid),last=a.slice(-1)[0],r=a.slice(-14),W=120,H=64,pl=k=>{if(r.length<2)return'';const all=r.flatMap(x=>[x.sys,x.dia]),mn=Math.min(...all),mx=Math.max(...all),X=i=>2+i/(r.length-1)*(W-4),Y=v=>H-4-(v-mn)/Math.max(1,mx-mn)*(H-8);return r.map((x,i)=>X(i).toFixed(1)+','+Y(x[k]).toFixed(1)).join(' ')};
 const hero=last?`<div class="hhero"><div><b class="hv" style="color:${catOf(last.sys,last.dia).c}">${last.sys}/${last.dia}</b><small>Ultima măsurătoare · ${ago(last.date,last.time)}</small><div style="margin-top:6px">${bpChip(last)}</div></div>${r.length>1?`<svg viewBox="0 0 ${W} ${H}" class="hspk"><polyline fill="none" stroke="#d98a12" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pl('sys')}"/><polyline fill="none" stroke="#2a9d8f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pl('dia')}"/></svg>`:''}</div>`:`<div class="hhero"><div><b class="hv" style="color:var(--mu)">—</b><small>Încă nu ai nicio măsurătoare.</small></div></div>`;
 return`${hero}<div class="hubg">${bt('data-go="add" data-nohub="1"','blue','plus','Măsoară acum','Adaugă o valoare nouă')}${bt('data-go="hist"','slate','list','Istoric','Toate măsurătorile',{light:1})}${bt('data-go="rep" data-rt="bp"','red','chart','Grafic și medii','Evoluție, raport PDF',{wide:1,light:1})}</div>`};
/* ---------- Dosar ---------- */
HUB.dosar=()=>{const L=specs().map((n,i)=>[n,i]);if(spN(SPGEN))L.push([SPGEN,specs().length]);
 const sp=L.map(([n,i])=>{const c=spItems(n),o=lastPerTest(c.labs).filter(x=>labFlag(x)==='H'||labFlag(x)==='L').length,k=c.dx.length+c.vis.length+c.labs.length+c.docs.length;
  return bt(`data-sp="${i}"`,spCol(n,i),spIc(n),esc(n),k?`${c.dx.length} diagnostice · ${lastPerTest(c.labs).length} analize`:'Nimic înregistrat',{badge:o?o+' ↑':''})}).join('');
 const sm=[['lab','flask','Analize','slate'],['doc','doc','Documente','slate'],['time','clock','Cronologie','slate'],['prof','user','Profil','slate'],['dx','steth','Diagnostice','slate'],['vis','book','Consultații','slate'],['prev','shield','Prevenție','slate'],['idx','chart','Indici','slate']];
 return`${docCard()}<div class="hubg">${bt('data-dt="prog"','orange','clock','Programări',apptSub(),{wide:1,badge:apptBadge()})}${bt('data-dt="exp"','green','doc','Tipărește / Exportă','Pe specialități, perioadă, secțiuni',{wide:1})}${bt('data-dt="sum"','blue','doc','Rezumat și PDF complet','Tot dosarul într-un singur document',{wide:1})}</div><h3 class="hcap">Specialități</h3><div class="hubg">${sp}</div><h3 class="hcap">Tot dosarul</h3><div class="hubg">${sm.map(([k,ic,n])=>bt(`data-dt="${k}"`,'slate',ic,n,'',{light:1,sm:1})).join('')}</div><div class="acts2" style="margin-top:12px"><button class="btn s m" data-go="set">⚙ Gestionează specialitățile</button></div>`};
/* ---------- Rapoarte ---------- */
const RTI={sum:['blue','doc','Pe scurt, pentru medic'],bp:['red','heart','Medii, grafic, tabel'],med:['purple','pill','Cât de regulat le iei'],cor:['teal','chart','Ce influențează tensiunea'],life:['green','run','Apă, mișcare, somn, alcool'],body:['orange','scale','Greutate și măsurători'],lab:['orange','flask','Valori și evoluție'],doc:['slate','doc','Rezumat pentru consultație'],all:['blue','users','Toți pacienții']};
HUB.rep=()=>`<div class="hubg">${RT.map(([k,n])=>{const[c,ic,s]=RTI[k]||['slate','doc','']; return bt(`data-rt="${k}"`,c,ic,n,s)}).join('')}</div>`;
/* ---------- Activitate ---------- */
HUB.life=()=>{const g=goals(pid),s=wstats(pid,addD(today(),-6),today());
 return`<div class="hubg">${bt('data-lt="ov"','green','pulse','Rezumat','Ultimele 7 zile')}${bt('data-lt="goal"','blue','target','Obiective','Ce îți propui')}${bt('data-lt="log"','slate','book','Jurnal','Tot ce ai notat',{wide:1,light:1})}</div><h3 class="hcap">Adaugă rapid</h3><div class="hubg">${[['act','run','Activitate','green'],['alc','drop','Alcool','purple'],['water250','drop','Apă +250 ml','blue'],['sleep','moon','Somn','slate']].map(([k,ic,n,c])=>bt(`data-lf="${k}"`,c,ic,n,'',{light:1})).join('')}</div>`};
/* ---------- subtitlu antet ---------- */
function subT(g){if(!P())return'';const t=today();
 if(g==='home')return`${DOWN[dow(t)]}, ${fmtD(t)}`;
 if(g==='add'){if(hubs.add){const a=pbp(pid),s=bpStats(a,pid);return a.length?`${a.length} măsurători · medie ${r0(s.sys)}/${r0(s.dia)}`:'Nicio măsurătoare încă'}return tab==='hist'?'Istoric':'Măsurare nouă'}
 if(g==='dosar'){if(hubs.dosar){const d=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat').length,o=lastPerTest(data.labs.filter(x=>x.pid===pid)).filter(x=>labFlag(x)==='H'||labFlag(x)==='L').length;return`${d} ${d===1?'afecțiune activă':'afecțiuni active'} · ${o} ${o===1?'valoare':'valori'} în afara limitelor`}
  if(dosTab==='sum'&&dosSp!==''){const n=spAll()[+dosSp];if(n)return n}return(DT.find(x=>x[0]===dosTab)||[0,''])[1]}
 if(g==='rep')return hubs.rep?'Alege ce vrei să vezi sau să trimiți medicului':(RT.find(x=>x[0]===R.tab)||[0,''])[1];
 if(g==='life')return hubs.life?'Apă, mișcare, somn, alcool și obiective':(LT.find(x=>x[0]===lifeTab)||[0,''])[1];
 if(g==='meds'){const n=data.meds.filter(m=>m.pid===pid&&(!m.end||m.end>=t)).length;return`${n} ${n===1?'medicament activ':'medicamente active'}`}
 if(g==='set')return'Backup, pacienți, specialități';return''}
/* ---------- navigare: capture (rulează înaintea celorlalte) ---------- */
document.addEventListener('click',e=>{const t=e.target.closest('button,[data-go]');if(!t)return;const d=t.dataset;
 if(t.id==='back'){const k=hubK(tab);if(k in hubs&&!hubs[k]){hubs[k]=1;if(k==='dosar')dosSp='';e.stopPropagation();render();scrollTo(0,0)}return}
 if(d.go){const k=hubK(d.go);if(k in hubs)hubs[k]=(d.nohub||d.go==='hist')?0:1}
 if(d.dt)hubs.dosar=0;if(d.rt)hubs.rep=0;if(d.lt)hubs.life=0;
 if(d.sp!==undefined)hubs.dosar=d.sp===''?1:0;
 if(d.q&&/^go:add/.test(d.q))hubs.add=0},true);

/* ===== src/azi.js ===== */
/* Sănătate · „Azi pe scurt” – cele mai importante lucruri ale zilei, în capul ecranului Acasă */
function aziHealth(){if(!P())return'';const t=today(),R=[],l=data.labs.filter(x=>x.pid===pid);
 if(l.length){const out=lastPerTest(l).filter(x=>{const f=labFlag(x);return f==='H'||f==='L'}),rd=l.filter(x=>x.redo).length,d=l.map(x=>x.date).sort().pop();
  R.push(['🧪',out.length?`${out.length} ${out.length===1?'analiză în afara limitelor':'analize în afara limitelor'}`:'Analizele sunt în limite',(out.length?out.slice(0,3).map(x=>esc(x.t)).join(', ')+(out.length>3?'…':'')+' · ':'')+'ultima recoltare '+fmtD(d)+(rd?` · ${rd} de refăcut`:''),out.length?'ah':'ao','lab'])}
 const due=prevDue(pid,30);if(due.length)R.push(['💉',`${due.length} ${due.length===1?'control / vaccin de făcut':'controale / vaccinuri de făcut'} în 30 de zile`,'','aw','prev']);
 if(!R.length)return'';return`<div class="azc"><h2>☀️ De urmărit</h2>${R.map(r=>`<button class="azr" data-azg="${r[4]}"><i>${r[0]}</i><span>${r[1]}${r[2]?`<small class="${r[3]}">${r[2]}</small>`:''}</span><em>›</em></button>`).join('')}</div>`}
{const f=V.home;V.home=function(){let s='';try{if(P())s=aziHealth()}catch(e){}return s+f.apply(this,arguments)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-azg]');if(b&&typeof AGENDA_GO==='function')AGENDA_GO(b.dataset.azg)});
{const f=V.set;if(f)V.set=function(){return(window.parent!==window?'<button class="bkb" data-bk>‹ Setări</button>':'')+f.apply(this,arguments)}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-bk]'))try{parent.postMessage({agenda:'settings'},'*')}catch(x){}});

/* ===== src/v74.js ===== */
/* V7.4 – Sănătate: tendințe (Analize, Pastile, Istoric tensiune) */
{
const arrow=(d,good)=>d>0?'<span class="'+(good==='up'?'ok':good==='dn'?'er':'')+'">↑</span>':d<0?'<span class="'+(good==='dn'?'ok':good==='up'?'er':'')+'">↓</span>':'→',
 hd=(t,sub)=>`<div class="dyh2"><span>${t}</span><span>${sub||''}</span></div>`;
/* Analize: schimbări față de recoltarea anterioară */
{const f=DOS.lab;if(f)DOS.lab=function(){const h=f.apply(this,arguments);let s='';try{const l=data.labs.filter(x=>x.pid===pid&&Number.isFinite(+x.v)),by={};
 l.sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>(by[x.t]=by[x.t]||[]).push(x));
 const R=Object.values(by).filter(a=>a.length>=2).map(a=>{const x=a[a.length-1],p=a[a.length-2];return{x,p,d:+x.v-+p.v,fl:labFlag(x)}}).filter(r=>r.d!==0).sort((a,b)=>((b.fl==='H'||b.fl==='L')-(a.fl==='H'||a.fl==='L'))||Math.abs(b.d/(+b.p.v||1))-Math.abs(a.d/(+a.p.v||1))).slice(0,6);
 if(R.length)s=`<div class="card"><h2>Schimbări față de recoltarea anterioară</h2>${R.map(r=>`<div class="row"><div>${esc(r.x.t)}<small>${fmtS(r.p.date)} → ${fmtS(r.x.date)}</small></div><div style="text-align:right"><b class="${r.fl==='H'||r.fl==='L'?'er':''}">${r.p.v} → ${r.x.v}</b> ${arrow(r.d)}<small>${r.fl==='H'?'peste limită':r.fl==='L'?'sub limită':'în limite'}${r.x.u?' · '+esc(r.x.u):''}</small></div></div>`).join('')}</div>`}catch(e){}return s+h}}
/* Pastile: aderență și stoc pe fiecare tratament */
{const f=V.meds;V.meds=function(){const h=f.apply(this,arguments);if(!P())return h;let s='';try{const t=today(),cur=data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=t));
 if(cur.length){const a=adh(pid,addD(t,-29),t);
  s=`<div class="card"><h2>Pe fiecare pastilă · 30 zile</h2>${cur.map(m=>{const b=a.by[m.id],pc=b&&b.exp?Math.round(100*b.taken/b.exp):null,sd=stockDays(m),until=sd!=null?fmtD(addD(t,sd)):'';
  return `<div class="rw2"><div class="dr1"><b>${esc(m.name)}</b><span>${pc==null?'–':pc+'%'}</span></div><span class="sbar sm"><i class="${pc!=null&&pc<80?'r':'g'}" style="width:${pc||0}%"></i></span><div class="dr2 mu"><span>${b?b.taken+' luate din '+b.exp:'fără doze în perioadă'}${b&&b.miss?' · '+b.miss+' ratate':''}</span>${sd==null?'':`<span class="dch${sd<=7?' bad':sd<=14?' mid':''}">stoc ~${sd} zile · ${until}</span>`}</div></div>`}).join('')}</div>`}}catch(e){}return s+h}}
/* Istoric tensiune: rezumat 30 zile cu tendință + grupare pe zile */
{const f=V.hist;V.hist=function(){const h=f.apply(this,arguments);if(!P())return h;let top='',out=h;try{const t=today(),a=pbp(pid,addD(t,-29),t),b=pbp(pid,addD(t,-59),addD(t,-30)),sa=bpStats(a,pid),sb=bpStats(b,pid);
 if(a.length){const ds=b.length?Math.round(sa.sys-sb.sys):null,dd=b.length?Math.round(sa.dia-sb.dia):null,pc=Math.round(100*sa.inT/sa.n);
  top=`<div class="card dha"><small class="mu">Media ultimelor 30 de zile</small><div class="dbig2">${Math.round(sa.sys)}/${Math.round(sa.dia)} <small class="mu" style="font-size:14px">mmHg</small></div>
  <div class="dst2"><div><small>Față de 30 zile înainte</small><b>${ds==null?'—':(ds>0?'+':'')+ds+'/'+(dd>0?'+':'')+dd+' '+arrow(ds,'dn')}</b></div><div><small>Sub țintă</small><b class="${pc>=70?'ok':'er'}">${pc}%</b></div><div><small>Măsurători</small><b>${a.length}</b></div></div></div>`}
 const all=pbp(pid),by={};all.forEach(x=>(by[fmtD(x.date)]=by[fmtD(x.date)]||[]).push(x));let last='';
 out=h.replace(/<div class="row"><div><b class="big2"[^]*?<small>(\d\d\.\d\d\.\d{4}) /g,(m,d)=>{if(d===last)return m;last=d;const x=by[d]||[],st=bpStats(x,pid);return hd(d,x.length+(x.length===1?' măsurătoare':' măsurători')+(x.length>1?' · medie '+Math.round(st.sys)+'/'+Math.round(st.dia):''))+m})}catch(e){}return top+out}}
}
/* V7.4 – date suplimentare pentru Acasă */
{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready){try{const t=today(),ws=bpStats(pbp(pid,addD(t,-6),t),pid),a30=adh(pid,addD(t,-29),t),a60=adh(pid,addD(t,-59),addD(t,-30)),lb=lastPerTest(data.labs.filter(x=>x.pid===pid)).filter(x=>labFlag(x)==='H'||labFlag(x)==='L'),ls=lowStock(pid).filter(x=>x.days!=null&&x.days<999).sort((x,y)=>x.days-y.days)[0];
 r.st={inT:ws.n?Math.round(100*ws.inT/ws.n):null,adh:a30.exp?Math.round(a30.pct):null,adhPrev:a60.exp?Math.round(a60.pct):null,act:wstats(pid,addD(t,-6),t).actMin,labs:lb.length,lab1:lb[0]?{t:lb[0].t,v:lb[0].v,date:lb[0].date}:null,stock:ls?{name:ls.m.name,days:ls.days}:null}}catch(e){}}return r}}

/* ===== src/bpcam.js ===== */
/* Tensiunea Mea · citire tensiometru din poză (afișaj cu 7 segmente), fără internet, fără OCR */
const BPC_D=[];
const BPC=(()=>{
const SEG={'1111110':0,'0110000':1,'1101101':2,'1111001':3,'0110011':4,'1011011':5,'1011111':6,'1110000':7,'1111111':8,'1111011':9};
const SK=Object.keys(SEG);
function mm(src,w,h,r,max){ // filtru separabil min/max, pătrat
 const t=new Uint8Array(w*h),o=new Uint8Array(w*h);
 for(let y=0;y<h;y++){const b=y*w;for(let x=0;x<w;x++){let v=src[b+x];const a=Math.max(0,x-r),z=Math.min(w-1,x+r);for(let i=a;i<=z;i++){const q=src[b+i];if(max?q>v:q<v)v=q}t[b+x]=v}}
 for(let x=0;x<w;x++){for(let y=0;y<h;y++){let v=t[y*w+x];const a=Math.max(0,y-r),z=Math.min(h-1,y+r);for(let i=a;i<=z;i++){const q=t[i*w+x];if(max?q>v:q<v)v=q}o[y*w+x]=v}}
 return o}
function otsu(a){const hs=new Array(256).fill(0);a.forEach(v=>hs[v]++);const n=a.length;let s=0;for(let i=0;i<256;i++)s+=i*hs[i];let sb=0,wb=0,best=0,th=0;for(let i=0;i<256;i++){wb+=hs[i];if(!wb)continue;const wf=n-wb;if(!wf)break;sb+=i*hs[i];const d=sb/wb-(s-sb)/wf,v=wb*wf*d*d;if(v>best){best=v;th=i}}return th}
function work(img,maxS){const w0=img.naturalWidth||img.width,h0=img.naturalHeight||img.height,k=Math.min(1,maxS/Math.max(w0,h0)),w=Math.round(w0*k),h=Math.round(h0*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);return{w,h,d:x.getImageData(0,0,w,h).data}}
function findLcd(W){ // zona gri-închis, puțin colorată, dreptunghiulară
 const{w,h,d}=W,m=new Uint8Array(w*h);
 for(let i=0,p=0;i<w*h;i++,p+=4){const r=d[p],g=d[p+1],b=d[p+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);m[i]=(mx>35&&mx<140&&(mx-mn)*255<130*mx&&b<=Math.max(r,g)+8)?255:0}
 const c=mm(mm(m,w,h,4,true),w,h,4,false),lab=new Int32Array(w*h);let best=null,id=0;const st=[];
 for(let s=0;s<w*h;s++){if(!c[s]||lab[s])continue;id++;let n=0,x0=w,x1=0,y0=h,y1=0;st.length=0;st.push(s);lab[s]=id;
  while(st.length){const q=st.pop(),x=q%w,y=(q-x)/w;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   if(x>0&&c[q-1]&&!lab[q-1]){lab[q-1]=id;st.push(q-1)}if(x<w-1&&c[q+1]&&!lab[q+1]){lab[q+1]=id;st.push(q+1)}if(y>0&&c[q-w]&&!lab[q-w]){lab[q-w]=id;st.push(q-w)}if(y<h-1&&c[q+w]&&!lab[q+w]){lab[q+w]=id;st.push(q+w)}}
  const bw=x1-x0+1,bh=y1-y0+1,fill=n/(bw*bh),asp=bw/bh;
  if(n>w*h*.02&&fill>.28&&asp>.5&&asp<1.7&&x0>2&&y0>2&&x1<w-3&&y1<h-3&&(!best||n>best.n))best={n,x0,y0,x1,y1}}
 return best}
function shear(bin,w,x0,x1,y0,y1){ // îndreptăm înclinarea cifrelor (afișaj italic)
 const bh=y1-y0+1,ww=x1-x0+1;let bk=0,bs=-1;
 for(let k=-.04;k<=.31;k+=.01){const col=new Float32Array(ww+Math.ceil(bh*.35)+4);for(let y=0;y<bh;y++){const sh=Math.round(k*(bh-y));for(let x=0;x<ww;x++)if(bin[(y0+y)*w+x0+x])col[x+sh+4]++}let sc=0;for(let i=0;i<col.length;i++)sc+=col[i]*col[i];if(sc>bs){bs=sc;bk=k}}
 const nw=ww+Math.ceil(bh*.35)+4,o=new Uint8Array(nw*bh);
 for(let y=0;y<bh;y++){const sh=Math.round(bk*(bh-y));for(let x=0;x<ww;x++)if(bin[(y0+y)*w+x0+x])o[y*nw+x+sh+4]=1}
 return{o,nw,bh,bk}}
function decode(bin0,w0,x0_,x1_,y0_,y1_,strict){ // citește cifrele dintr-o bandă
 const sh=shear(bin0,w0,x0_,x1_,y0_,y1_),bin=sh.o,w=sh.nw,x0=0,x1=w-1,y0=0,y1=sh.bh-1;BPC_D.push({k:sh.bk});
 const bh=y1-y0+1,col=[];for(let x=x0;x<=x1;x++){let n=0;for(let y=y0;y<=y1;y++)n+=bin[y*w+x];col.push(n)}
 const th=Math.max(2,bh*.07),gr=[];let a=-1;
 for(let i=0;i<=col.length;i++){const on=i<col.length&&col[i]>th;if(on&&a<0)a=i;if(!on&&a>=0){gr.push([x0+a,x0+i-1]);a=-1}}
 // unim bucăți apropiate (segmente separate ale aceleiași cifre)
 const g2=[];gr.forEach(g=>{const l=g2[g2.length-1];if(l&&g[0]-l[1]<bh*.09)l[1]=g[1];else g2.push(g.slice())});
 BPC_D.push({gr:g2});const ok=g2.filter(g=>{if(g[1]-g[0]<bh*.06)return false;let a=bh,b=-1;for(let y=y0;y<=y1;y++){for(let x=g[0];x<=g[1];x++)if(bin[y*w+x]){if(y<a)a=y;if(y>b)b=y;break}}return b-a>=bh*.5});if(!ok.length||ok.length>4)return null;
 let s='';
 for(const[gx0,gx1]of ok){const gw=gx1-gx0+1;
  if(gw<bh*.3){s+='1';continue}
  const z=(fx0,fx1,fy0,fy1)=>{let n=0,t=0;const xa=Math.round(gx0+fx0*gw),xb=Math.round(gx0+fx1*gw),ya=Math.round(y0+fy0*bh),yb=Math.min(y1,Math.round(y0+fy1*bh)-1);for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){n+=bin[y*w+x];t++}return t?n/t:0};
  const zz=[z(.2,.8,0,.1),z(.8,1,.12,.42),z(.8,1,.58,.88),z(.2,.8,.9,1),z(0,.2,.58,.88),z(0,.2,.12,.42),z(.2,.8,.45,.55)];const f=zz.map(v=>v>.4?1:0).join('');BPC_D.push({zz:zz.map(v=>+v.toFixed(2))});
  let bs=null,bd=9;SK.forEach(k=>{let d=0;for(let i=0;i<7;i++)if(k[i]!==f[i])d++;if(d<bd){bd=d;bs=k}});
  (BPC_D.push({gx0,gx1,f,bd}));if(bd>(strict?0:1))return null;s+=SEG[bs]}
 return s}
function bands(bin,w,h,minH,thr){const r=[];for(let y=0;y<h;y++){let n=0;for(let x=0;x<w;x++)n+=bin[y*w+x];r.push(n)}
 const o=[];let a=-1,gap=0;for(let y=0;y<=h;y++){const on=y<h&&r[y]>thr;if(on){if(a<0)a=y;gap=0}else if(a>=0){gap++;if(gap>h*.015||y===h){o.push([a,y-gap]);a=-1;gap=0}}}
 return o.filter(b=>b[1]-b[0]>=minH)}
function read(img){
 const W=work(img,1100),L=findLcd(W)||{x0:0,y0:0,x1:W.w-1,y1:W.h-1},lw0=L.x1-L.x0+1,lh0=L.y1-L.y0+1,
  px=Math.round(lw0*.03),pyT=Math.round(lh0*.03),pyB=Math.round(lh0*.12),
  x0=Math.max(0,L.x0-px),y0=Math.max(0,L.y0-pyT),x1=Math.min(W.w-1,L.x1+px),y1=Math.min(W.h-1,L.y1+pyB),w=x1-x0+1,h=y1-y0+1;
 const g=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=((y0+y)*W.w+x0+x)*4;g[y*w+x]=(W.d[p]*.3+W.d[p+1]*.59+W.d[p+2]*.11)|0}
 {const t=g.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let a=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)a+=t[(y+j)*w+x+i];g[y*w+x]=a/9|0}}
 const r=Math.max(6,Math.round(w*.08)),cl=mm(mm(g,w,h,r,true),w,h,r,false),bh=new Uint8Array(w*h);for(let i=0;i<w*h;i++)bh[i]=Math.min(255,Math.max(0,(cl[i]-g[i])*200/Math.max(20,cl[i])));
 const sorted=Array.from(bh).sort((a,b)=>a-b),p99=sorted[Math.floor(sorted.length*.985)],th=Math.max(6,Math.round(otsu(bh)*.8)),bin=new Uint8Array(w*h);for(let i=0;i<w*h;i++)bin[i]=bh[i]>th?1:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=((y0+y)*W.w+x0+x)*4;if(W.d[q+2]>Math.max(W.d[q],W.d[q+1])+10)bin[y*w+x]=0}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x<w*.01||x>w*.99||y<h*.01)bin[y*w+x]=0;
 {const t=new Uint8Array(w*h);for(let i=0;i<w*h;i++)t[i]=bin[i]?255:0;const o=mm(mm(t,w,h,Math.max(2,Math.round(w*.011)),false),w,h,Math.max(2,Math.round(w*.011)),true);for(let i=0;i<w*h;i++)bin[i]=o[i]?1:0}
 { // scoatem petele mici (reflexii, praf): păstrăm doar bare de segment
  const lb=new Int32Array(w*h),stk=[];let id=0;
  for(let s0=0;s0<w*h;s0++){if(!bin[s0]||lb[s0])continue;id++;const pts=[];let a=w,b=0,c=h,d=0;stk.length=0;stk.push(s0);lb[s0]=id;
   while(stk.length){const q=stk.pop(),x=q%w,y=(q-x)/w;pts.push(q);if(x<a)a=x;if(x>b)b=x;if(y<c)c=y;if(y>d)d=y;
    for(const n of[x>0?q-1:-1,x<w-1?q+1:-1,y>0?q-w:-1,y<h-1?q+w:-1])if(n>=0&&bin[n]&&!lb[n]){lb[n]=id;stk.push(n)}}
   const bw=b-a+1,bh2=d-c+1,fill=pts.length/(bw*bh2);
   if(!BPC.nf&&!(Math.max(bw,bh2)>=h*.07&&Math.min(bw,bh2)>=h*.012))for(const q of pts)bin[q]=0}}
 // fără margini zgomotoase
 if(BPC.dump){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let i=0;i<w*h;i++){im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=bin[i]?255:0;im.data[i*4+3]=255}x.putImageData(im,0,0);BPC.dumpURL=c.toDataURL()}
 const bn=bands(bin,w,h,h*.14,w*.06),dbg={lcd:[x0,y0,w,h],bands:bn,th,rows:Array.from({length:Math.floor(h/8)},(_,i)=>{let n=0;for(let x=0;x<w;x++)n+=bin[i*8*w+x];return n})};
 if(!bn.length)return{err:'Nu am găsit cifrele. Încearcă o poză mai de aproape, fără reflexii.',dbg};
 {const rc=y=>{let n=0;for(let x=0;x<w;x++)n+=bin[y*w+x];return n},h1=bn[0][1]-bn[0][0];let st=-1;for(let y=bn[0][1]+3;y<h;y++)if(rc(y)>w*.03){st=y;break}
  if(st<0||st+h1*.5>h)return{err:'Nu am găsit cifrele. Încearcă o poză mai de aproape, fără reflexii.',dbg};let en=st,gp=0;for(let y=st;y<h&&y<st+h1*1.2;y++){if(rc(y)>w*.03){en=y;gp=0}else if(++gp>h*.02)break}en=Math.max(en,st+h1*.9);bn.length=1;bn.push([st,Math.min(h-1,Math.round(en))])}
 const cx0=Math.round(w*.04),cx1=Math.round(w*.97),sys=decode(bin,w,cx0,cx1,bn[0][0],bn[0][1]),dia=decode(bin,w,cx0,cx1,bn[1][0],bn[1][1]);
 let pulse=null; // cifrele mici ale pulsului sunt prea șterse pe aceste aparate: nu ghicim, îl scrie utilizatorul
 dbg.raw={sys,dia,pulse};
 const S=+sys,D=+dia,P=pulse?+pulse:null;
 if(!sys||!dia||!(S>=60&&S<=260)||!(D>=30&&D<=160)||S<=D)return{err:'Nu am putut citi sigur cifrele. Încearcă o poză mai dreaptă și mai de aproape.',dbg,sys:S||null,dia:D||null};
 return{sys:S,dia:D,pulse:P&&P>=25&&P<=220?P:null,dbg}}
const o={read,D:BPC_D,work,findLcd,mm};return o})();

document.addEventListener('change',async e=>{const t=e.target;if(t.id!=='bpCam'&&t.id!=='bpGal')return;const f=t.files&&t.files[0];t.value='';if(!f)return;
 const m=document.getElementById('bpMsg');const say=(h,c)=>{if(m){m.hidden=false;m.className='bpmsg '+(c||'');m.innerHTML=h}};say('Citesc cifrele…');
 try{const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();await new Promise(r=>setTimeout(r,30));const r=BPC.read(im);URL.revokeObjectURL(u);
  const fm=document.getElementById('bf');
  if(r.err&&!(r.sys&&r.dia)){say('⚠️ '+r.err+' Poți scrie valorile de mână mai jos.','bad');return}
  if(fm){if(r.sys)fm.sys.value=r.sys;if(r.dia)fm.dia.value=r.dia;if(r.pulse)fm.pulse.value=r.pulse;fm.sys.dispatchEvent(new Event('input',{bubbles:true}))}
  say(r.err?'⚠️ '+r.err:'✅ Am citit <b>'+r.sys+'/'+r.dia+'</b>'+(r.pulse?' · puls <b>'+r.pulse+'</b>':' · scrie și pulsul (cifrele mici nu se pot citi sigur din poză)')+'. Verifică cu aparatul și apasă Salvează.',r.err?'bad':'ok');
  if(fm&&fm.pulse&&!fm.pulse.value&&!r.err){try{fm.pulse.focus({preventScroll:true})}catch(_){}}if(m&&m.scrollIntoView)m.scrollIntoView({block:"nearest"})}catch(x){say('⚠️ Nu am putut deschide poza.','bad')}});

/* ===== src/labrep.js ===== */
/* Rapoarte → Analize: filtre pe tipuri, căutare, grupuri pliabile, fișa analizei */
const LRS={cat:'all',bad:false,q:'',open:{},sel:''};
const LCATS=[['hem','🩸','Hemogramă','#dc2626'],['lip','🫀','Lipide','#ea580c'],['fic','🟤','Ficat','#ca8a04'],['ren','💧','Rinichi și glicemie','#0d9488'],['coa','⏱','Coagulare','#2563eb'],['uri','🧪','Urină','#7c3aed'],['ele','⚡','Electroliți','#0891b2'],['hor','🦋','Tiroidă și hormoni','#db2777'],['vit','🌿','Vitamine și fier','#16a34a'],['inf','🔥','Inflamație','#b45309'],['alt','📦','Altele','#475569']];
const LINFO={lip:'Grăsimi din sânge. Valorile mari cresc riscul pentru inimă și vase.',fic:'Arată cum funcționează ficatul și căile biliare.',ren:'Arată cum filtrează rinichii și cum e controlat zahărul din sânge.',hem:'Celulele sângelui: globule roșii, albe și trombocite.',coa:'Cât de repede se coagulează sângele.',uri:'Ce elimină rinichii prin urină.',ele:'Sărurile minerale din sânge, importante pentru inimă și mușchi.',hor:'Hormoni, mai ales ai tiroidei.',vit:'Rezervele de vitamine și fier ale organismului.',inf:'Semne de inflamație sau infecție în corp.',alt:''};
function lcat(n){const u=String(n||'').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
 if(/URINAR|URINA|SUMAR URINA|DENSITATE/.test(u))return'uri';
 if(/COLESTEROL|HDL|LDL|TRIGLICERID|LIPID/.test(u))return'lip';
 if(/\b(TGO|TGP|AST|ALT|GGT)\b|BILIRUBIN|FOSFATAZA|ALBUMINA SERIC|PROTEINE TOTALE/.test(u))return'fic';
 if(/GLICEMIE|HBA1C|GLICAT|CREATININ|EGFR|UREE|ACID URIC|GLUCOZ/.test(u))return'ren';
 if(/\bAP\b|\bIP\b|APTT|\bINR\b|FIBRINOGEN|\bTQ\b|PROTROMBIN|D-DIMER/.test(u))return'coa';
 if(/SODIU|POTASIU|CALCIU|MAGNEZIU|CLOR|FOSFOR/.test(u))return'ele';
 if(/TSH|FT3|FT4|\bT3\b|\bT4\b|TIRO|CORTIZOL|TESTOSTERON|ESTRADIOL|PROLACTIN|INSULIN|PSA/.test(u))return'hor';
 if(/VITAMIN|\bB12\b|FOLIC|FIER|FERITIN|TRANSFERIN/.test(u))return'vit';
 if(/CRP|PROTEINA C|VSH|PROCALCITON/.test(u))return'inf';
 if(/LEUCOCIT|ERITROCIT|HEMOGLOBIN|HEMATOCRIT|VEM|MCV|HEM\b|MCH|CHEM|TROMBOCIT|NEUTROFIL|LIMFOCIT|MONOCIT|EOZINOFIL|BAZOFIL|\bMPV\b|\bPCT\b|\bPDW\b|RDW|RETICULOCIT|PLT|WBC|RBC/.test(u))return'hem';
 return'alt'}
function labRep(pid){
 const L=data.labs.filter(x=>x.pid===pid),names=[...new Set(L.map(x=>x.t))].sort((a,b)=>a.localeCompare(b,'ro'));
 if(!names.length)return`<div class="card"><h2>🧪 Încă nu ai analize</h2><p class="mu" style="margin-top:0">Adaugă buletinele în Dosar → Analize (poți scana și PDF-ul de la laborator). Aici le vei vedea grupate pe tipuri: ${LCATS.slice(0,6).map(c=>c[1]+' '+c[2]).join(', ')} și altele, cu filtre, căutare și fișa fiecărei analize.</p></div>`;
 const ser=n=>L.filter(x=>x.t===n).sort((a,b)=>a.date.localeCompare(b.date)),T=names.map(n=>{const z=ser(n),l=z[z.length-1];return{n,z,l,f:labFlag(l),c:lcat(n)}}),badN=T.filter(x=>x.f&&x.f!=='N').length;
 if(LRS.sel&&T.find(x=>x.n===LRS.sel))return labDet(T.find(x=>x.n===LRS.sel));
 const cnt={};T.forEach(x=>{cnt[x.c]=cnt[x.c]||[0,0];cnt[x.c][0]++;if(x.f&&x.f!=='N')cnt[x.c][1]++});
 const chips=`<div class="lchips"><button class="lch${LRS.cat==='all'?' on':''}" data-lrc="all">Toate <i>${T.length}</i></button>${LCATS.filter(c=>cnt[c[0]]).map(c=>`<button class="lch${LRS.cat===c[0]?' on':''}" data-lrc="${c[0]}" style="--cc:${c[3]}">${c[1]} ${c[2]} <i>${cnt[c[0]][0]}</i>${cnt[c[0]][1]?`<em>${cnt[c[0]][1]}</em>`:''}</button>`).join('')}</div>`;
 const tr=z=>z.slice(-3).map(x=>x.v).join(' → ');
 const grp=LCATS.filter(c=>cnt[c[0]]&&(LRS.cat==='all'||LRS.cat===c[0])).map(c=>{const it=T.filter(x=>x.c===c[0]&&(!LRS.bad||(x.f&&x.f!=='N')));if(!it.length)return'';const op=LRS.cat!=='all'||LRS.bad||LRS.q||LRS.open[c[0]]!==false&&(LRS.open[c[0]]||cnt[c[0]][1]);
  return`<div class="card lgrp${op?' op':''}" data-lg="${c[0]}"><button class="lgh" data-lrt="${c[0]}"><span>${c[1]} ${c[2]} <small>· ${cnt[c[0]][0]}</small></span><span class="chip ${cnt[c[0]][1]?'hot':'good'}">${cnt[c[0]][1]?cnt[c[0]][1]+(cnt[c[0]][1]===1?' anormală':' anormale'):'toate ok'} ${op?'▾':'▸'}</span></button><div class="lgi">${it.map(x=>`<button class="row lrow" data-lrs="${esc(x.n)}" data-ln="${esc(x.n.toLowerCase())}"><div><b>${esc(x.n)}</b><small>${x.z.length>1?tr(x.z)+' · ':''}${fmtD(x.l.date)} · ref ${labRef(x.l)||'—'} ${esc(x.l.u||'')}</small></div><div class="ac"><span><b>${x.l.v}</b> <small style="display:inline">${esc(x.l.u||'')}</small></span><span class="chip ${x.f==='N'||!x.f?'good':'hot'}">${x.f==='H'?'↑':x.f==='L'?'↓':'ok'}</span><span class="mu">›</span></div></button>`).join('')}</div></div>`}).join('');
 return`<div class="card lctl2"><input id="lrq" class="lsrch" type="search" placeholder="🔍 Caută analiză (ex. colesterol)…" value="${esc(LRS.q)}" autocomplete="off"><label class="ltg"><input type="checkbox" data-lrb${LRS.bad?' checked':''}> Doar în afara limitelor <b class="er">${badN}</b></label>${chips}</div>
 <div id="lrl">${grp||'<div class="card"><div class="empty">Nicio analiză în afara limitelor aici. 👍</div></div>'}</div><div id="lrn" class="card" hidden><div class="empty">Nicio analiză găsită.</div></div><small class="mu">${T.length} analize · ${L.length} valori · atinge o analiză pentru toate detaliile.</small>`}
function labDet(x){const z=x.z,l=x.l,c=LCATS.find(k=>k[0]===x.c),lo=l.lo!==''&&l.lo!=null?+l.lo:null,hi=l.hi!==''&&l.hi!=null?+l.hi:null,v=+l.v,pv=z.length>1?+z[z.length-2].v:null,d=pv!=null?Math.round((v-pv)*100)/100:null;
 let st='în limite';if(x.f==='H'&&hi)st='peste limită cu '+Math.round((v-hi)/Math.abs(hi||1)*100)+'%';if(x.f==='L'&&lo)st='sub limită cu '+Math.round((lo-v)/Math.abs(lo||1)*100)+'%';
 const vs=z.map(q=>+q.v).filter(Number.isFinite),mn0=Math.min(...vs,lo??Infinity,hi??Infinity),mx0=Math.max(...vs,lo??-Infinity,hi??-Infinity),pad=(mx0-mn0||Math.abs(mx0)||1)*.15,mn=mn0-pad,mx=mx0+pad,W=360,H=150,X=i=>z.length>1?24+i*(W-48)/(z.length-1):W/2,Y=q=>12+(mx-q)/(mx-mn)*(H-40),bad=q=>(hi!=null&&q>hi)||(lo!=null&&q<lo);
 const band=lo!=null||hi!=null?`<rect x="0" y="${Y(hi??mx)}" width="${W}" height="${Y(lo??mn)-Y(hi??mx)}" fill="#16a34a" opacity=".12"/>${hi!=null?`<line x1="0" x2="${W}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="#16a34a" stroke-dasharray="4 4"/><text x="4" y="${Y(hi)-4}" font-size="10" fill="#15803d">max ${hi}</text>`:''}${lo!=null?`<line x1="0" x2="${W}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="#16a34a" stroke-dasharray="4 4"/><text x="4" y="${Y(lo)+12}" font-size="10" fill="#15803d">min ${lo}</text>`:''}`:'';
 const svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:8px">${band}${z.length>1?`<polyline fill="none" stroke="var(--ac)" stroke-width="3" stroke-linejoin="round" points="${z.map((q,i)=>X(i)+','+Y(+q.v)).join(' ')}"/>`:''}${z.map((q,i)=>`<circle cx="${X(i)}" cy="${Y(+q.v)}" r="6" fill="${bad(+q.v)?'#dc2626':'#16a34a'}" stroke="#fff" stroke-width="2"/><text x="${X(i)}" y="${Y(+q.v)-10}" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">${q.v}</text>`).join('')}${z.length<=6?z.map((q,i)=>`<text x="${X(i)}" y="${H-4}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${fmtD(q.date).slice(3)}</text>`).join(''):''}</svg>`;
 return`<div class="card"><button class="btn s m" data-lrback>‹ Înapoi la analize</button><h2 style="margin:12px 0 2px;font-size:22px">${esc(x.n)}</h2><small class="mu">${c[1]} ${c[2]} · ${esc(l.u||'')} · referință ${labRef(l)||'—'}</small>
 <div class="ldh"><div><small class="mu">Ultima · ${fmtD(l.date)}</small><div class="lbig ${x.f==='N'||!x.f?'ok':'er'}">${l.v}<small> ${esc(l.u||'')}</small></div></div><div style="text-align:right"><span class="chip ${x.f==='N'||!x.f?'good':'hot'}">${x.f==='H'?'↑ ':x.f==='L'?'↓ ':'✓ '}${st}</span>${d!=null?`<div class="mu" style="font-size:12.5px;margin-top:6px">față de anterior: <b class="${d>0?'er':d<0?'ok':''}">${d>0?'+':''}${d}</b></div>`:''}</div></div>${svg}</div>
 <div class="card"><h2>Toate valorile (${z.length})</h2><table class="tb"><tr><th>Data</th><th>Valoare</th><th>Laborator</th><th></th></tr>${[...z].reverse().map(q=>{const f=labFlag(q);return`<tr><td>${fmtD(q.date)}</td><td><b>${q.v}</b> ${esc(q.u||'')}</td><td>${esc(q.lab||'—')}</td><td><span class="chip ${f==='N'||!f?'good':'hot'}">${f==='H'?'↑':f==='L'?'↓':'ok'}</span></td></tr>`}).join('')}</table>${z.length>1?`<small class="mu">Minim ${Math.min(...vs)} · maxim ${Math.max(...vs)} · prima ${fmtD(z[0].date)}</small>`:''}</div>
 ${LINFO[x.c]?`<div class="warn" style="font-weight:500"><b>Ce înseamnă (${c[2]})</b><br>${LINFO[x.c]} ${x.f&&x.f!=='N'?'Valoarea e în afara limitelor: discută cu medicul.':''}</div>`:''}`}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-lrc],[data-lrt],[data-lrs],[data-lrback]');if(!t)return;
 if(t.dataset.lrc){LRS.cat=t.dataset.lrc}else if(t.dataset.lrt){const k=t.dataset.lrt,g=t.closest('.lgrp');LRS.open[k]=!(g&&g.classList.contains('op'))}else if(t.dataset.lrs){LRS.sel=t.dataset.lrs;render();scrollTo(0,0);return}else if('lrback'in t.dataset){LRS.sel=''}
 render()});
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-lrb]')){LRS.bad=e.target.checked;render()}});
document.addEventListener('input',e=>{if(e.target.id!=='lrq')return;LRS.q=e.target.value;const q=LRS.q.trim().toLowerCase();let any=0;
 document.querySelectorAll('#lrl .lgrp').forEach(g=>{let n=0;g.querySelectorAll('.lrow').forEach(r=>{const ok=!q||r.dataset.ln.includes(q);r.hidden=!ok;if(ok)n++});g.hidden=!n;if(q&&n)g.classList.add('op');any+=n});const nn=document.getElementById('lrn');if(nn)nn.hidden=!!any});

/* ===== src/food.js ===== */
/* Sănătate · Mâncare: jurnal de mese (ora, ce, etichete) + legătura cu tensiunea și analizele */
let fView='day',fDay='',fEdit=null,fF=null,fOpen='',fDr=null;
const FT=[['mic','Mic dejun'],['pranz','Prânz'],['cina','Cină'],['gust','Gustare'],['bau','Băutură']],
 FDR=[['Apă','💧'],['Cafea','☕'],['Ceai','🍵'],['Suc','🥤'],['Lapte','🥛'],['Bere','🍺'],['Vin','🍷'],['Altă băutură','🧃']],
 FTAG=[['sare','🧂','Sărat','salt'],['dulce','🍬','Dulce','sug'],['gras','🍟','Gras / prăjit','fat'],['usor','🥗','Ușor','okf'],['alc','🍺','Alcool',''],['cafea','☕','Cafea',''],['suc','🥤','Suc',''],['tarziu','🌙','Târziu','']],
 FFEEL=[['bine','🙂','Bine'],['greu','😐','Greu'],['arsuri','🤢','Arsuri'],['somn','🥱','Somnolent']],
 fMeals=(d1,d2)=>data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.date>=d1&&x.date<=(d2||d1)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),
 fType=t=>{const h=+String(t||'12').slice(0,2);return h<11?'mic':h<16?'pranz':h<18?'gust':'cina'},
 fBad=m=>(m.tags||[]).filter(t=>t==='sare'||t==='gras'||t==='dulce'||t==='alc').length,
 fCol=n=>n===0?'#16a34a':n===1?'#eab308':'#dc2626',
 fName=k=>(FT.find(x=>x[0]===k)||[,'Masă'])[1];
function fChips(m){const t=m.tags||[];return t.map(k=>{const g=FTAG.find(x=>x[0]===k);return g?`<span class="fch ${g[3]}">${g[1]} ${g[2].split(' ')[0].toLowerCase()}</span>`:''}).join('')+(m.feel&&m.feel!=='bine'?`<span class="fch">${(FFEEL.find(x=>x[0]===m.feel)||['','',''])[1]} ${(FFEEL.find(x=>x[0]===m.feel)||['','',''])[2].toLowerCase()}</span>`:'')}
function fPills(m){const mm=t=>+t.slice(0,2)*60+ +t.slice(3,5),mt=mm(m.time||'12:00');return slotsOn(pid,m.date).filter(s=>Math.abs(mm(s.t)-mt)<=75).map(s=>`<span class="fch pil">💊 ${esc(s.m.name)} ${s.t}</span>`).join('')}
function fBpOf(d){const B=data.bp.filter(x=>x.pid===pid&&(x.date===d||(x.date===addD(d,1)&&(x.time||'')<'12:00')));if(!B.length)return null;return[Math.round(B.reduce((s,x)=>s+x.sys,0)/B.length),Math.round(B.reduce((s,x)=>s+x.dia,0)/B.length)]}
function fSeg(){const t=today();return`<div class="seg">${[['y','Ieri',addD(t,-1)],['t','Azi',t]].map(([k,n,d])=>`<button class="${fView==='day'&&fDay===d?'on':''}" data-fday="${d}">${n}</button>`).join('')}<button class="${fView==='week'?'on':''}" data-fv="week">Săptămâna</button></div>`}
const fTpl=()=>{if(!data.settings)data.settings={};if(!Array.isArray(data.settings.ftpl))data.settings.ftpl=[];return data.settings.ftpl},
 fIt=m=>(m.items||[]).map(i=>esc(i.n)+(i.q?' <i>'+esc(i.q)+'</i>':'')).join(' · ');
function fDrinks(d){return data.life.filter(x=>x.pid===pid&&x.k==='water'&&x.date===d).map(x=>({id:x.id,k:'water',date:d,time:x.time||'',mt:'bau',txt:'Apă',items:[{n:'Apă',q:(x.q||0)+' ml'}],tags:[],ml:+x.q||0}))}
function fMl(m){if(m.k==='water')return m.ml;if(m.mt!=='bau')return(m.drinks||[]).reduce((s,i)=>{const n=parseFloat(String(i.q||'').replace(',','.'));return s+(n>0?n:0)},0);const q=((m.items||[])[0]||{}).q||'';const n=parseFloat(String(q).replace(',','.'));return m.mt==='bau'&&/ml/i.test(q)&&n>0?n:0}
function fRow(m){const op=fOpen===m.id,dr=m.mt==='bau',ic=dr?((FDR.find(x=>x[0]===m.txt)||['','🥤'])[1]):'';
 return`<div class="fm${op?' op':''}" style="--fc:${dr?'#0ea5e9':fCol(fBad(m))}"><button class="fmh" data-fop="${esc(m.id)}"><span class="ft">${esc(m.time||'')}</span><span class="fd"></span><b>${dr?ic+' '+esc(m.txt)+(fMl(m)?' · '+fMl(m)+' ml':''):fName(m.mt)}</b>${dr?'':`<small>${esc(m.txt||'—')}</small>`}${!dr&&(m.items||[]).length&&!op?`<small class="fil">🧾 ${fIt(m)}</small>`:''}${!dr&&(m.drinks||[]).length&&!op?`<small class="fil">🥤 ${m.drinks.map(i=>esc(i.n)+(i.q?' <i>'+esc(i.q)+'</i>':'')).join(' · ')}</small>`:''}${m.ph&&!op?'<small class="fil">📷 are poză</small>':''}<span class="fchs">${fChips(m)}${dr?'':fPills(m)}</span><em>${op?'▾':'▸'}</em></button>
 ${op?`<div class="fdet">${!dr&&(m.items||[]).length?`<h4 class="fh4">🧾 Produse</h4><div class="fpt">${m.items.map(i=>`<div><span>${esc(i.n)}</span><b>${esc(i.q||'')}</b></div>`).join('')}</div>`:''}${!dr&&(m.drinks||[]).length?`<h4 class="fh4">🥤 Băuturi · ${fMl(m)} ml</h4><div class="fpt fptd">${m.drinks.map(i=>`<div><span>${(FDR.find(x=>x[0]===i.n)||['','🥤'])[1]} ${esc(i.n)}</span><b>${esc(i.q||'')}</b></div>`).join('')}</div>`:''}${!dr&&!(m.items||[]).length&&!(m.drinks||[]).length?'<small class="mu">Fără produse trecute.</small>':''}${m.ph?`<img class="fph" src="${m.ph}" alt="Poza mesei">`:''}${m.feel?`<small class="mu">După: ${(FFEEL.find(x=>x[0]===m.feel)||['','',''])[1]} ${(FFEEL.find(x=>x[0]===m.feel)||['','',''])[2]}</small>`:''}<div class="acts2">${m.k==='water'?'':`<button class="btn s m" data-fed="${esc(m.id)}">✎ Modifică</button><button class="btn s m" data-fagain="${esc(m.id)}">↻ Din nou acum</button><button class="btn s m" data-fstar="${esc(m.id)}">⭐ Preferată</button>`}<button class="btn d m" data-fdx="${esc(m.id)}">🗑</button></div></div>`:''}</div>`}
function fDayV(){const d=fDay||today(),M=[...fMeals(d)].sort((a,b)=>(a.time||'').localeCompare(b.time||'')),bad=M.reduce((s,m)=>s+((m.tags||[]).includes('sare')?1:0),0),bp=data.bp.filter(x=>x.pid===pid&&x.date===d).sort((a,b)=>(b.time||'').localeCompare(a.time||''))[0],t=today();
 const nav=`<div class="fdn"><button class="btn s m" data-fday="${addD(d,-1)}">‹</button><b>${d===t?'Azi':d===addD(t,-1)?'Ieri':fmtD(d)}</b><button class="btn s m" data-fday="${addD(d,1)}" ${d>=t?'disabled':''}>›</button></div>`;
 const ME=M,tl=ME.length?`<div class="ftl">${ME.map(fRow).join('')}</div>`:`<div class="empty">Nicio masă trecută ${d===t?'azi':'în ziua asta'}.</div>`;
 const MM=M.filter(m=>m.mt!=='bau'),ins=MM.length?`<div class="warn" style="font-weight:500">❤️ ${bad?`${bad===1?'O masă sărată':bad+' mese sărate'}`:'Nicio masă sărată'} ${d===t?'azi':'în ziua asta'}.${bp?` Tensiunea: <b>${bp.sys}/${bp.dia}</b> la ${bp.time||''}.`:' Nu ai măsurat tensiunea.'}${bad?' Măsoară și mâine dimineață, ca să vezi efectul.':''}</div>`:'';
 const nm=M.filter(m=>m.mt!=='bau').length,ml=M.reduce((s,m)=>s+fMl(m),0);
 const T=fTpl(),fav=T.length?`<div class="card"><h2>⭐ Mese preferate <small class="mu" style="font-weight:500;font-size:12px">un tap = trecută acum</small></h2><div class="ftg">${T.map((x,i)=>`<button data-ftpl="${i}">${(FDR.find(f=>f[0]===x.txt)||['',x.mt==='bau'?'🥤':'🍽'])[1]} ${esc(x.name||x.txt)}</button>`).join('')}</div><small class="mu" style="display:block;margin-top:6px">Ține apăsat ca s-o ștergi din preferate.</small></div>`:'',hr=+nowT().slice(0,2),mlAll=ml+fDrinks(d).reduce((s,m)=>s+m.ml,0),wr=d===today()&&hr>=13&&mlAll<(hr>=19?1500:hr>=16?1200:800)?`<div class="warn fwr">💧 Ai băut doar <b>${mlAll.toLocaleString('ro-RO')} ml</b> azi (apă + băuturi). <button class="btn s m" data-fwq="250">+250 ml apă</button></div>`:'';
 const tipc=d===today()&&+nowT().slice(0,2)>=15&&!M.some(m=>m.mt==='cina')?fTipsCard():'';
 return`${fSeg()}${fav}${wr}${tipc}<div class="card">${nav}<h2 style="display:flex;justify-content:space-between;margin-top:8px"><span>🍽 ${nm} ${nm===1?'masă':'mese'}${ml?' · 🥤 '+ml.toLocaleString('ro-RO')+' ml':''}</span>${M.length?`<small class="mu">ultima ${esc(M[M.length-1].time||'')}</small>`:''}</h2>${tl}${ME.length?'<small class="mu">Atinge o masă ca să vezi produsele.</small>':''}<button class="btn w" data-fadd style="margin-top:8px">＋ Adaugă masă</button></div>${ins}`}
function fWeekV(){const t=today(),D=[...Array(7)].map((_,i)=>addD(t,i-6)),WD=['D','L','Ma','Mi','J','V','S'];
 const strip=`<div class="fwk">${D.map(d=>{const M=fMeals(d),n=M.reduce((s,m)=>s+fBad(m),0);return`<button data-fday="${d}" style="background:${M.length?fCol(Math.min(2,n)):'#d1d5db'};color:${M.length?'#fff':'#6b7280'}">${WD[new Date(d+'T12:00').getDay()]}</button>`}).join('')}</div>`;
 const W=fMeals(D[0],t).filter(m=>m.mt!=='bau'),WA=fMeals(D[0],t),tag=k=>(k==='cafea'||k==='suc'||k==='alc'?WA:W).filter(m=>(m.tags||[]).includes(k)).length,dd=new Set(W.map(m=>m.date)).size||1,late=W.filter(m=>m.mt==='cina'&&(m.time||'')>='21:00'||(m.tags||[]).includes('tarziu')).length,alcD=new Set(WA.filter(m=>(m.tags||[]).includes('alc')).map(m=>m.date)).size;
 const kp=`<div class="kpg" style="margin-top:10px"><div><small>Mese sărate</small><b>${tag('sare')} din ${W.length}</b></div><div><small>Cine după ora 21</small><b>${late}</b></div><div><small>Zile cu alcool</small><b>${alcD}</b></div><div><small>Cafea / zi</small><b>${(tag('cafea')/dd).toLocaleString('ro-RO',{maximumFractionDigits:1})}</b></div></div>`;
 // 30 zile: tensiune după tipul zilei
 const D30=[...Array(30)].map((_,i)=>addD(t,i-29)),grp={sare:[],usor:[],alc:[]};D30.forEach(d=>{const M=fMeals(d);if(!M.length)return;const bp=fBpOf(d);if(!bp)return;const tg=M.flatMap(m=>m.tags||[]);if(tg.includes('sare'))grp.sare.push(bp);if(tg.includes('alc'))grp.alc.push(bp);if(!tg.some(x=>x==='sare'||x==='gras'||x==='alc'))grp.usor.push(bp)});
 const av=a=>a.length?[Math.round(a.reduce((s,x)=>s+x[0],0)/a.length),Math.round(a.reduce((s,x)=>s+x[1],0)/a.length)]:null,rows=[['Zile sărate','sare','#dc2626'],['Zile ușoare','usor','#16a34a'],['Cu alcool','alc','#eab308']].map(([n,k,c])=>{const v=av(grp[k]);return`<div class="fbr"><span>${n}<small>${grp[k].length} zile</small></span><i><u style="width:${v?Math.min(100,Math.max(6,(v[0]-90)/(160-90)*100)):0}%;background:${c}"></u></i><b>${v?v[0]+'/'+v[1]:'—'}</b></div>`}).join('');
 const L={};data.labs.filter(x=>x.pid===pid).forEach(x=>{if(!L[x.t]||x.date>L[x.t].date)L[x.t]=x});const hi=re=>Object.values(L).filter(x=>re.test(x.t.normalize('NFD').replace(/[̀-ͯ]/g,''))&&labFlag(x)==='H');
 const lip=hi(/trigliceri|colesterol total|ldl/i),gl=hi(/glicemie|hba1c|glucoz/i),ins=[];
 if(lip.length)ins.push(`🧪 Analizele tale: ${lip.map(x=>`<b>${esc(x.t.toLowerCase())} ${x.v}</b>`).join(', ')} ${lip.length>1?'sunt mari':'e mare'}. Mesele grase și alcoolul le cresc: săptămâna asta ai avut <b>${tag('gras')} ${tag('gras')===1?'masă grasă':'mese grase'}</b> și <b>${tag('alc')}</b> cu alcool.`);
 if(gl.length)ins.push(`🍬 ${gl.map(x=>`<b>${esc(x.t)} ${x.v}</b>`).join(', ')} peste limită: săptămâna asta ai trecut <b>${tag('dulce')}</b> mese dulci și <b>${tag('suc')}</b> cu suc.`);
 return`${fSeg()}<div class="card"><h2>📅 Ultimele 7 zile</h2>${strip}<small class="mu" style="display:block;margin-top:6px">verde = fără mese sărate/grase/dulci/alcool · galben = una · roșu = două sau mai multe · gri = nimic trecut</small>${W.length?kp:''}</div>
 <div class="card"><h2>❤️ Tensiunea după tipul zilei · 30 zile</h2>${rows}<small class="mu">Media tensiunii din ziua respectivă sau de a doua zi dimineață. Cu cât treci mai multe mese și măsurători, cu atât e mai clar.</small></div>
 ${ins.map(x=>`<div class="warn" style="font-weight:500">${x} Discută cu medicul despre alimentație.</div>`).join('')}<button class="btn w" data-fadd>＋ Adaugă masă</button>`}
function fSugg(){const m={};data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.mt!=='bau'&&x.txt).forEach(x=>{const k=x.txt.trim();m[k]=(m[k]||0)+1});const top=Object.keys(m).sort((a,b)=>m[b]-m[a]).slice(0,8);return top.length?top:['Ovăz cu lapte','Ciorbă','Salată','Pui la grătar','Paste','Sandviș']}
function fProdNames(){const s=new Set();data.life.forEach(x=>{if(x.k==='food')(x.items||[]).forEach(i=>i.n&&s.add(i.n))});try{const b=JSON.parse(localStorage.getItem('bugetul-meu-v1')||'{}');(b.transactions||[]).forEach(t=>(t.items||[]).forEach(i=>i.n&&i.n.length<40&&s.add(i.n)))}catch(e){}return[...s].slice(0,120)}
function fAddV(){const f=fF,ed=!!fEdit,ME={mic:'🍳',pranz:'🥪',cina:'🍝',gust:'🍎',bau:'🥤'};
 const sub=i=>{if(i.ck){const c=(typeof ckList==='function'?ckList():[]).find(x=>x.id===i.ck);return'🍲 gătit'+(c&&typeof ckD==='function'&&ckD(c.at)===today()?' azi':'')+' · nu se mai scad ingredientele'}try{const pk=window.iPick&&window.iPick[mnN(i.n)+'|'+i.q];if(pk){const it=INV().find(z=>z.id===pk.sid);if(it){const z=IZ.find(x=>x[0]===it.z)||['','📦',''];return z[1]+' '+z[2].replace('Frigider · ','')+' · ai '+iQd(it)}}}catch(e){}return''};
 const em=n=>{try{return iGuess(n).e}catch(e){return'🍽'}};
 const pr=(i={n:'',q:''})=>`<div class="fpr" data-ck="${esc(i.ck||'')}" data-amt="${esc(i.amt||'')}"><span class="fpe">${i.ck?'🍲':i.n?em(i.n):'＋'}</span><span class="fpw"><input class="fpn" list="fpl" placeholder="ex. Pâine" value="${esc(i.n)}">${sub(i)?`<small>${esc(sub(i))}</small>`:''}</span><input class="fpq" placeholder="cât" value="${esc(i.q)}"><button type="button" class="fpx" data-fpx aria-label="Șterge">✕</button></div>`;
 const CK=(typeof ckList==='function'?ckList():[]).filter(c=>c.loc!=='freezer'&&ckExp(c).lvl<3),src=f.src||'',det=f.det||f.tags.length||f.feel||f.ph;
 const ckCh=c=>c.bowl?[['.25','puțin'],['.5','jumătate'],['9','tot ce a rămas']]:Array.from({length:Math.min(4,c.por)},(_,k)=>[String(k+1),(k+1)+(k?' porții':' porție')]);
 return`<div class="m34"><div class="m34h"><h1>${ed?'✎ Modifică masa':'🍽 Am mâncat'}</h1><button type="button" data-fv="day">Anulează</button></div><div id="ffm" class="m34f">
 <div class="m34c"><div class="m34l">Când</div><div class="m34t">${FT.filter(x=>x[0]!=='bau'||f.mt==='bau').map(([k,n])=>`<button type="button" class="${f.mt===k?'on':''}" data-fmt="${k}"><i>${ME[k]||'🍽'}</i>${n}</button>`).join('')}</div>
 <div class="m34w"><label>🕔<input type="time" name="time" value="${f.time}"></label><label>📅<input type="date" name="date" value="${f.date}"></label></div></div>
 <div class="m34c"><div class="m34l">Ce ai mâncat</div><input class="m34big" name="txt" value="${esc(f.txt)}" placeholder="ex. Ciorbă de perișoare" maxlength="120">
 <div class="m34s"><button type="button" class="a${src==='ck'?' on':''}" data-fsrc="ck"><i>🍲</i>Gătit${CK.length?' ('+CK.length+')':''}</button><button type="button" class="b" data-ipk><i>📦</i>Din ce am</button><button type="button" class="c${src==='fav'?' on':''}" data-fsrc="fav"><i>⭐</i>Obișnuite</button></div>
 ${src==='ck'?(CK.length?`<div class="m34ck">${CK.map(c=>`<div class="m34ckr"><span><b>${esc(c.n)}</b><small>${esc(ckQ(c))} · ${esc(ckExp(c).lbl)}</small></span><span class="m34ckb">${ckCh(c).map(([v,l])=>`<button type="button" data-fck="${c.id}|${v}|${esc(l)}">${l}</button>`).join('')}</span></div>`).join('')}</div>`:'<small class="mu m34hint">Nimic gătit acum. Folosește „🍲 Am gătit” când faci mâncare.</small>'):''}
 ${src==='fav'?`<div class="ftg m34fav">${fSugg().map(s=>`<button type="button" class="${f.txt===s?'on':''}" data-fqs="${esc(s)}">${esc(s)}</button>`).join('')||'<small class="mu">Încă nimic obișnuit.</small>'}</div>`:''}</div>
 <div class="m34c"><div class="m34l">Pe farfurie <button type="button" data-fpa>＋ adaug</button></div><div id="fpr">${f.items.map(pr).join('')}</div>${f.items.length?'':'<small class="mu m34hint">Opțional – ce și cât. Din „📦 Din ce am” se scad singure din stoc.</small>'}<datalist id="fpl">${fProdNames().map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
 <div class="m34c fdsec"><div class="m34l">De băut</div><div id="fbr">${(f.drinks||[]).map(i=>`<div class="fbrr"><input class="fbn" list="fbl" placeholder="ex. Apă" value="${esc(i.n)}"><input class="fbq" inputmode="numeric" placeholder="ml" value="${esc(String(i.q||'').replace(/\s*ml/i,''))}"><span class="mu">ml</span><button type="button" class="fpx" data-fbx aria-label="Șterge">✕</button></div>`).join('')}</div><div class="ftg m34dr">${[['Apă',250],['Cafea',100],['Ceai',250],['Suc',330],['Lapte',200],['Bere',500],['Vin',150]].map(([n,q])=>`<button type="button" data-fba="${n}|${q}">${(FDR.find(x=>x[0]===n)||['','🥤'])[1]} ${n} ${q}</button>`).join('')}<button type="button" data-fba="|">＋</button></div><datalist id="fbl">${FDR.map(x=>`<option value="${x[0]}">`).join('')}</datalist></div>
 <div class="m34c m34d"><button type="button" class="m34dh" data-fdet><span>Detalii (opțional)<small>${[f.tags.length?f.tags.length+' bifate':'sărat · gras',f.ph?'📷 poză':'poză',f.feel?'cum te-ai simțit ✓':'cum te-ai simțit'].join(' · ')}</small></span><i>${det?'▴':'▾'}</i></button>
 ${det?`<div class="m34dd"><small class="mu">Cum a fost?</small><div class="ftg">${FTAG.map(([k,i,n])=>`<button type="button" class="${f.tags.includes(k)?'on':''}" data-ftg="${k}">${i} ${n}</button>`).join('')}</div>
 <small class="mu">Poză</small><div class="fphw">${f.ph?`<img class="fph" src="${f.ph}" alt="Poza mesei"><button type="button" class="btn d m" data-fphx>✕ Scoate poza</button>`:`<label class="btn s m">📷 Adaugă poză<input type="file" accept="image/*" id="fphi" hidden></label>`}</div>
 <small class="mu">Cum te-ai simțit după</small><div class="ftg">${FFEEL.map(([k,i,n])=>`<button type="button" class="${f.feel===k?'on':''}" data-ffe="${k}">${i} ${n}</button>`).join('')}</div></div>`:''}</div>
 <div class="m34sv"><button type="button" class="btn w" data-fsave>${ed?'Salvează modificările':'Salvează masa'}</button>${ed?`<button type="button" class="btn d w" data-fdel>🗑 Șterge masa</button>`:''}</div></div></div>`}
function fDrinkV(){const f=fDr,Q=[100,200,250,330,500];return`<div class="card"><button class="btn s m" data-fv="day">‹ Înapoi</button><h2 style="margin:10px 0 4px;font-size:21px">Băutură</h2><div class="form" id="fdf"><label>Data<input type="date" name="date" value="${f.date}"></label><label>Ora<input type="time" name="time" value="${f.time}"></label>
 <div class="w"><small class="mu">Ce ai băut</small><div class="ftg">${FDR.map(([n,i])=>`<button type="button" class="${f.n===n?'on':''}" data-fdn="${esc(n)}">${i} ${n}</button>`).join('')}</div></div>
 <div class="w"><small class="mu">Cât</small><div class="ftg">${Q.map(q=>`<button type="button" class="${+f.q===q?'on':''}" data-fdq="${q}">${q} ml</button>`).join('')}</div></div><label class="w">Altă cantitate (ml)<input name="q" type="number" inputmode="numeric" min="1" max="3000" value="${f.q||''}"></label>
 <button type="button" class="btn w" data-fdsave>Salvează băutura</button></div></div>`}
function fRead(){const r=document.getElementById('ffm');if(!r||!fF)return;fF.drinks=[...r.querySelectorAll('.fbrr')].map(x=>({n:x.querySelector('.fbn').value.trim(),q:x.querySelector('.fbq').value.trim()})).filter(i=>i.n).map(i=>({n:i.n,q:i.q?(/ml/i.test(i.q)?i.q:i.q+' ml'):''}));fF.date=r.querySelector('[name=date]').value||today();fF.time=r.querySelector('[name=time]').value||nowT();fF.txt=r.querySelector('[name=txt]').value.trim();fF.items=[...r.querySelectorAll('.fpr')].map(x=>({n:x.querySelector('.fpn').value.trim(),q:x.querySelector('.fpq').value.trim(),...(x.dataset.ck?{ck:x.dataset.ck,amt:+x.dataset.amt||1}:{})})).filter(i=>i.n)}
V.food=()=>{if(!P())return onboard();if(!fDay)fDay=today();return fView==='drink'&&fDr?fDrinkV():fView==='add'&&fF?fAddV():fView==='week'?fWeekV():fDayV()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fday],[data-fv],[data-fadd],[data-fed],[data-fmt],[data-fqs],[data-ftg],[data-ffe],[data-fpa],[data-fpx],[data-fsave],[data-fdel]');if(!b||tab!=='food')return;const d=b.dataset;
 if(d.fday){fDay=d.fday>today()?today():d.fday;fView='day';render();return}
 if(d.fv){fView=d.fv;fF=null;fEdit=null;render();return}
 if('fadd'in d){const t=nowT();fEdit=null;fF={date:fDay&&fView==='day'?fDay:today(),time:t,mt:fType(t),txt:'',items:[],tags:[],feel:''};fView='add';render();scrollTo(0,0);return}
 if(d.fed){const m=data.life.find(x=>x.id===d.fed);if(!m)return;fEdit=m.id;fF={date:m.date,time:m.time||'',mt:m.mt||fType(m.time),txt:m.txt||'',items:(m.items||[]).map(i=>({...i})),drinks:(m.drinks||[]).map(i=>({...i})),tags:[...(m.tags||[])],feel:m.feel||'',ph:m.ph||''};fView='add';render();scrollTo(0,0);return}
 fRead();
 if(d.fmt)fF.mt=d.fmt;else if(d.fqs){fF.txt=fF.txt===d.fqs?'':d.fqs;if(fF.txt&&!fF.items.length){const last=data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.txt===fF.txt&&(x.items||[]).length).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0];if(last){fF.items=last.items.map(i=>({...i}));if(!(fF.drinks||[]).length)fF.drinks=(last.drinks||[]).map(i=>({...i}));if(!fF.tags.length)fF.tags=[...(last.tags||[])]}}}else if(d.ftg){const i=fF.tags.indexOf(d.ftg);i<0?fF.tags.push(d.ftg):fF.tags.splice(i,1)}else if(d.ffe)fF.feel=fF.feel===d.ffe?'':d.ffe;
 else if('fpa'in d)fF.items.push({n:'',q:''});else if('fpx'in d){const rows=[...document.querySelectorAll('#fpr .fpr')],k=rows.indexOf(b.closest('.fpr'));fRead();if(k>=0)fF.items.splice(k,1)}
 else if('fdel'in d){if(!confirm('Ștergi masa?'))return;data.life=data.life.filter(x=>x.id!==fEdit);save();fView='day';fF=null;fEdit=null;render();toast('Masă ștearsă');return}
 else if('fsave'in d){if(!fF.txt&&!fF.items.length&&!(fF.drinks||[]).length)return alert('Scrie ce ai mâncat (sau alege din „Rapid”).');const dn=(fF.drinks||[]).map(x=>x.n.toLowerCase()).join(' ');['cafea','suc','alc'].forEach(k=>{const re=k==='cafea'?/cafea|espresso/:k==='suc'?/suc|cola|fanta|sprite/:/bere|vin|țuică|tuica|whisky|vodc|alcool/;if(re.test(dn)&&!fF.tags.includes(k))fF.tags.push(k)});
  const o={pid,k:'food',date:fF.date,time:fF.time,mt:fF.mt,txt:fF.txt,items:fF.items,drinks:fF.drinks||[],tags:fF.tags,feel:fF.feel,...(fF.ph?{ph:fF.ph}:{ph:undefined})};
  let nid=fEdit;if(fEdit){const m=data.life.find(x=>x.id===fEdit);Object.assign(m,o)}else{nid=id();data.life.push({id:nid,...o})}fOpen=nid;save();fDay=fF.date;fView='day';fF=null;fEdit=null;render();scrollTo(0,0);toast('Masă salvată');return}
 if(d.fpa!=null){render();const r=document.querySelectorAll('#fpr .fpn');if(r.length)r[r.length-1].focus();return}
 render()});

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fop],[data-fagain],[data-fdx],[data-fdrink],[data-fdn],[data-fdq],[data-fdsave]');if(!b||tab!=='food')return;e.stopImmediatePropagation();const d=b.dataset;
 if(d.fop){fOpen=fOpen===d.fop?'':d.fop;render();return}
 if(d.fagain){const m=data.life.find(x=>x.id===d.fagain);if(!m)return;const t=nowT();data.life.push({...JSON.parse(JSON.stringify(m)),id:id(),date:today(),time:t,mt:m.mt==='bau'?'bau':fType(t)});save();fDay=today();fOpen='';render();toast('Masă trecută din nou, acum.');return}
 if(d.fdx){const sn=JSON.stringify(data.life);data.life=data.life.filter(x=>x.id!==d.fdx);save();fOpen='';render();toast('Șters',()=>{data.life=JSON.parse(sn);save()});return}
 if('fdrink'in d){fDr={date:fDay||today(),time:nowT(),n:'Apă',q:250};fView='drink';render();scrollTo(0,0);return}
 const r=document.getElementById('fdf');if(r&&fDr){fDr.date=r.querySelector('[name=date]').value||today();fDr.time=r.querySelector('[name=time]').value||nowT();const qv=+r.querySelector('[name=q]').value;if(qv>0)fDr.q=qv}
 if(d.fdn){fDr.n=d.fdn;render();return}if(d.fdq){fDr.q=+d.fdq;render();return}
 if('fdsave'in d){const q=Math.round(+fDr.q);if(!(q>0&&q<=3000))return alert('Cantitate între 1 și 3000 ml.');
  data.life.push({id:id(),pid,k:'food',date:fDr.date,time:fDr.time,mt:'bau',txt:fDr.n,items:[{n:fDr.n,q:q+' ml'}],tags:fDr.n==='Bere'||fDr.n==='Vin'?['alc']:fDr.n==='Cafea'?['cafea']:fDr.n==='Suc'?['suc']:[],feel:''});
  save();fDay=fDr.date;fView='day';fDr=null;render();scrollTo(0,0);toast('Băutură salvată');return}},true);

;(()=>{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready){try{const t=today(),M=[...fMeals(t)].sort((a,b)=>(a.time||'').localeCompare(b.time||''));
 r.food={wr:(()=>{const h=+nowT().slice(0,2),ml=M.reduce((s,m)=>s+fMl(m),0)+fDrinks(t).reduce((s,m)=>s+m.ml,0);return h>=13&&ml<(h>=19?1500:h>=16?1200:800)})(),meals:M.filter(m=>m.mt!=='bau').map(m=>({time:m.time,n:fName(m.mt),txt:m.txt,it:(m.items||[]).map(i=>i.n+(i.q?' '+i.q:'')).join(', '),dk:(m.drinks||[]).map(i=>i.n+(i.q?' '+i.q:'')).join(', '),bad:fBad(m),tags:m.tags||[]})),ml:M.reduce((s,m)=>s+fMl(m),0),dr:M.filter(m=>m.mt==='bau').map(m=>m.txt+(fMl(m)?' '+fMl(m)+' ml':'')),salt:M.filter(m=>(m.tags||[]).includes('sare')).length}}catch(e){}}return r}})();

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fstar],[data-ftpl],[data-fwq],[data-fphx]');if(!b||tab!=='food')return;e.stopImmediatePropagation();const d=b.dataset;
 if(d.fstar){const m=data.life.find(x=>x.id===d.fstar);if(!m)return;const nm=prompt('Numele mesei preferate:',m.txt||fName(m.mt));if(nm===null)return;fTpl().push({name:nm.trim()||m.txt,mt:m.mt,txt:m.txt,items:(m.items||[]).map(i=>({...i})),drinks:(m.drinks||[]).map(i=>({...i})),tags:[...(m.tags||[])]});save();render();toast('Adăugată la preferate ⭐');return}
 if(d.ftpl!=null){const x=fTpl()[+d.ftpl];if(!x)return;const t=nowT();data.life.push({id:id(),pid,k:'food',date:today(),time:t,mt:x.mt==='bau'?'bau':fType(t),txt:x.txt,items:(x.items||[]).map(i=>({...i})),drinks:(x.drinks||[]).map(i=>({...i})),tags:[...(x.tags||[])],feel:''});save();fDay=today();render();toast('„'+(x.name||x.txt)+'” trecută la '+t,()=>{data.life.pop();save()});return}
 if(d.fwq){data.life.push({id:id(),pid,k:'water',date:today(),time:nowT(),q:+d.fwq});save();render();toast('+'+d.fwq+' ml apă');return}
 if('fphx'in d){fRead();fF.ph='';render()}},true);
(()=>{let tm=null;document.addEventListener('touchstart',e=>{const b=e.target.closest&&e.target.closest('[data-ftpl]');if(!b)return;tm=setTimeout(()=>{tm=null;const i=+b.dataset.ftpl,x=fTpl()[i];if(x&&confirm('Ștergi „'+(x.name||x.txt)+'” din preferate?')){fTpl().splice(i,1);save();render()}},650)},{passive:true});['touchend','touchmove'].forEach(k=>document.addEventListener(k,()=>{if(tm){clearTimeout(tm);tm=null}},{passive:true}));document.addEventListener('contextmenu',e=>{const b=e.target.closest&&e.target.closest('[data-ftpl]');if(b)e.preventDefault()})})();
document.addEventListener('change',async e=>{if(e.target.id!=='fphi'||!fF)return;const f=e.target.files&&e.target.files[0];if(!f)return;fRead();try{const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();const k=Math.min(1,560/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);fF.ph=c.toDataURL('image/jpeg',.7);URL.revokeObjectURL(u);render()}catch(x){alert('Nu am putut deschide poza.')}});

;(()=>{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready&&r.rep){const rp=r.rep;r.rep=m=>{const o=rp(m);try{const d1=m+'-01',d2=m+'-31',M=fMeals(d1,d2).filter(x=>x.mt!=='bau'),A=fMeals(d1,d2),W=data.life.filter(x=>x.pid===pid&&x.k==='water'&&x.date>=d1&&x.date<=d2),days=new Set([...A,...W].map(x=>x.date)).size,ml=A.reduce((s,x)=>s+fMl(x),0)+W.reduce((s,x)=>s+(+x.q||0),0),tg=k=>A.filter(x=>(x.tags||[]).includes(k)).length;
 o.food={n:M.length,days,salt:tg('sare'),fat:tg('gras'),sweet:tg('dulce'),alc:tg('alc'),late:M.filter(x=>(x.time||'')>='21:00').length,ml:days?Math.round(ml/days):0}}catch(e){}return o}}return r}})();

function fTips(){const t=today(),M=fMeals(t),tg=M.flatMap(m=>m.tags||[]),h=+nowT().slice(0,2),L={};data.labs.filter(x=>x.pid===pid).forEach(x=>{if(!L[x.t]||x.date>L[x.t].date)L[x.t]=x});
 const n=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(),hiL=re=>Object.values(L).some(x=>re.test(n(x.t))&&labFlag(x)==='H'),dx=data.dx.filter(x=>x.pid===pid&&x.status!=='rezolvat').map(x=>n(x.name)).join(' '),
 htn=/hipertens/.test(dx)||data.bp.filter(x=>x.pid===pid).slice(-10).some(x=>x.sys>=140||x.dia>=90),lip=hiL(/triglic|colesterol total|ldl/),gl=hiL(/glicemie|hba1c|glucoz/),apn=/apnee/.test(dx),bp=data.bp.filter(x=>x.pid===pid&&x.date===t).slice(-1)[0];
 const good=['🥗 Salată sau legume (crude, la abur, la cuptor)','🐟 Pește, pui sau curcan la grătar/cuptor','🍳 Ouă fierte sau omletă cu legume','🥣 Iaurt simplu, brânză slabă','🍲 Supă de legume cu puțină sare'],avoid=[],why=[];
 if(htn){avoid.push('🧂 Murături, mezeluri, brânzeturi sărate, chipsuri');why.push('tensiunea')}
 if(lip){avoid.push('🍟 Prăjeli, mici, cârnați, untură, smântână');why.push('trigliceridele / colesterolul')}
 if(gl){avoid.push('🍰 Dulciuri, sucuri, pâine albă multă');why.push('glicemia')}
 avoid.push(apn?'🍺 Alcool seara (agravează apneea și crește tensiunea)':'🍺 Alcool seara');
 avoid.push('☕ Cafea sau energizante după ora 16');
 const st=[];if(tg.includes('sare'))st.push('Azi ai avut deja mâncare sărată: diseară alege ceva fără sare adăugată.');if(tg.includes('gras'))st.push('Ai mâncat gras azi: o cină ușoară, cu legume, echilibrează ziua.');if(tg.includes('alc'))st.push('Ai trecut deja alcool azi: nu mai adăuga seara.');
 if(bp&&(bp.sys>=135||bp.dia>=85))st.push(`Tensiunea de azi e ${bp.sys}/${bp.dia}: cină cu puțină sare și fără alcool.`);
 const cina=M.find(m=>m.mt==='cina');
 return{good:good.slice(0,4),avoid:avoid.slice(0,4),st,why,cina:!!cina,late:'Mănâncă cina cu 2–3 ore înainte de culcare, porție moderată.'}}
function fTipsCard(full){const T=fTips();return`<div class="card ftip"><h2>🌙 Pentru diseară</h2>${T.st.map(x=>`<div class="ftst">${x}</div>`).join('')}<div class="ftc"><div><b class="ok">✓ Bine seara</b>${T.good.map(x=>`<span>${x}</span>`).join('')}</div><div><b class="er">✗ Mai bine evită</b>${T.avoid.map(x=>`<span>${x}</span>`).join('')}</div></div><small class="mu">${T.late}${T.why.length?' Sfaturile țin cont de '+T.why.join(', ')+' (din Dosar).':''} Sunt recomandări generale, nu înlocuiesc sfatul medicului sau al nutriționistului.</small></div>`}
;(()=>{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready&&r.food){try{r.food.tips=fTips()}catch(e){}}return r}})();

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fqd]');if(!b||tab!=='food')return;e.stopImmediatePropagation();const[n,q]=b.dataset.fqd.split('|'),d=fDay||today(),t=d===today()?nowT():'12:00';
 data.life.push({id:id(),pid,k:'food',date:d,time:t,mt:'bau',txt:n,items:[{n,q:q+' ml'}],tags:n==='Cafea'?['cafea']:n==='Suc'?['suc']:[],feel:''});save();render();toast(n+' '+q+' ml trecut',()=>{data.life.pop();save()})},true);

function fMerge(){let n=0;const L=data.life,B=L.filter(x=>x.k==='food'&&x.mt==='bau');B.forEach(b=>{const mm=t=>+String(t||'0').slice(0,2)*60+ +String(t||'0').slice(3,5),m=L.filter(x=>x.k==='food'&&x.mt!=='bau'&&x.pid===b.pid&&x.date===b.date&&Math.abs(mm(x.time)-mm(b.time))<=45).sort((a,c)=>Math.abs(mm(a.time)-mm(b.time))-Math.abs(mm(c.time)-mm(b.time)))[0];
 if(m){m.drinks=m.drinks||[];(b.items&&b.items.length?b.items:[{n:b.txt,q:''}]).forEach(i=>m.drinks.push({n:i.n,q:i.q}));(b.tags||[]).forEach(t=>{m.tags=m.tags||[];if(!m.tags.includes(t))m.tags.push(t)});b.__del=1;n++}});if(n){data.life=L.filter(x=>!x.__del);save()}}
setTimeout(()=>{try{if(data&&data.life&&!(data.settings||{}).fMerged){fMerge();data.settings=data.settings||{};data.settings.fMerged=1;save()}}catch(e){}},1500);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fba],[data-fbx]');if(!b||tab!=='food'||!fF)return;e.stopImmediatePropagation();fRead();fF.drinks=fF.drinks||[];
 if(b.dataset.fba!=null){const[n,q]=b.dataset.fba.split('|');fF.drinks.push({n,q:q?q+' ml':''});render();if(!n){const r=document.querySelectorAll('#fbr .fbn');if(r.length)r[r.length-1].focus()}}
 else{const rows=[...document.querySelectorAll('#fbr .fbrr')],k=rows.indexOf(b.closest('.fbrr'));if(k>=0)fF.drinks.splice(k,1);render()}},true);

/* ===== src/recipes.js ===== */
/* Rețete incluse: simple, românești, alese pentru puțină sare și puține grăsimi. Raioane: leg, carne, lact, cam, cond */
const RCP=[
// id, nume, emoji, sloturi, minute, porții, etichete, ingrediente [nume, cantitate, raion], pași
['r1','Ovăz cu lapte și fructe','🥣','mic',10,1,'usor rapid',[['Fulgi de ovăz','40 g','cam'],['Lapte','200 ml','lact'],['Fructe de pădure','50 g','leg'],['Nuci','1 lingură','cam']],['Fierbe ovăzul în lapte 3–4 minute, amestecând.','Pune fructele și nucile deasupra.']],
['r2','Iaurt cu nuci și măr','🥛','mic gust',5,1,'usor rapid',[['Iaurt simplu','1 buc','lact'],['Nuci','1 lingură','cam'],['Măr','1 buc','leg'],['Scorțișoară','un vârf','cond']],['Taie mărul cubulețe.','Amestecă cu iaurtul, presară nuci și scorțișoară.']],
['r3','Omletă cu spanac','🍳','mic cina',15,1,'usor rapid',[['Ouă','2 buc','lact'],['Spanac','100 g','leg'],['Ceapă verde','2 fire','leg'],['Ulei de măsline','1 linguriță','cam']],['Călește puțin spanacul și ceapa în ulei.','Bate ouăle, toarnă peste legume și gătește la foc mic 5 minute.']],
['r4','Ouă fierte cu legume crude','🥚','mic cina',12,1,'usor rapid',[['Ouă','2 buc','lact'],['Roșii','1 buc','leg'],['Castravete','1 buc','leg'],['Pâine integrală','1 felie','cam']],['Fierbe ouăle 9 minute.','Servește cu legumele tăiate și o felie de pâine.']],
['r5','Sandviș cu brânză slabă și legume','🥪','mic gust',8,1,'usor rapid',[['Pâine integrală','2 felii','cam'],['Brânză de vaci','80 g','lact'],['Roșii','1 buc','leg'],['Ardei gras','½ buc','leg']],['Unge pâinea cu brânză.','Adaugă felii de roșie și ardei.']],
['r6','Clătite din ovăz cu banană','🥞','mic',15,1,'rapid',[['Fulgi de ovăz','40 g','cam'],['Banană','1 buc','leg'],['Ouă','1 buc','lact'],['Ulei','câteva picături','cam']],['Pasează banana, amestecă cu oul și ovăzul.','Coace clătite mici în tigaie unsă subțire.']],
['r7','Mămăligă cu brânză de vaci și iaurt','🌽','mic cina',20,2,'',[['Mălai','150 g','cam'],['Brânză de vaci','150 g','lact'],['Iaurt simplu','1 buc','lact']],['Fierbe mălaiul în 600 ml apă 15 minute, amestecând.','Servește cu brânză și iaurt.']],
['r8','Ciorbă de legume','🥕','pranz cina',50,4,'usor post',[['Morcovi','2 buc','leg'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Cartofi','2 buc','leg'],['Fasole verde','150 g','leg'],['Roșii (bulion)','200 ml','cam'],['Leuștean','o legătură','leg'],['Borș sau lămâie','după gust','cam']],['Fierbe legumele tăiate în 2 l apă 30 minute.','Adaugă bulionul și acrește cu borș sau lămâie.','Presară leuștean. Sare foarte puțină.']],
['r9','Supă cremă de dovleac','🎃','pranz cina',40,3,'usor post',[['Dovleac','500 g','leg'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Usturoi','1 cățel','leg'],['Ulei de măsline','1 lingură','cam']],['Călește ceapa în ulei, adaugă legumele tăiate.','Acoperă cu apă și fierbe 25 de minute.','Pasează cu blenderul.']],
['r10','Ciorbă de perișoare (fără prăjire)','🍲','pranz',60,4,'',[['Carne tocată de curcan','300 g','carne'],['Orez','2 linguri','cam'],['Ouă','1 buc','lact'],['Morcovi','2 buc','leg'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Leuștean','o legătură','leg'],['Borș','500 ml','cam']],['Fierbe legumele 20 de minute.','Amestecă carnea cu orezul și oul, fă perișoare mici și pune-le în ciorbă.','Fierbe 20 de minute, adaugă bulionul și borșul, apoi leușteanul.']],
['r11','Supă de pui cu tăiței','🍜','pranz cina',50,4,'usor',[['Piept de pui','300 g','carne'],['Morcovi','2 buc','leg'],['Țelină','½ buc','leg'],['Ceapă','1 buc','leg'],['Tăiței','80 g','cam'],['Pătrunjel','o legătură','leg']],['Fierbe puiul cu legumele 35 de minute, spumuind.','Adaugă tăițeii și fierbe 5 minute.','Presară pătrunjel.']],
['r12','Pui la cuptor cu legume','🍗','pranz cina',50,2,'usor',[['Pulpe de pui fără piele','2 buc','carne'],['Cartofi','3 buc','leg'],['Morcovi','2 buc','leg'],['Ardei gras','1 buc','leg'],['Ceapă','1 buc','leg'],['Rozmarin','1 linguriță','cond'],['Ulei de măsline','2 linguri','cam']],['Taie legumele cuburi mari și pune-le în tavă.','Așază pulpele deasupra, condimentează cu rozmarin și piper, puțină sare.','Coace 45 de minute la 200°C, întoarce o dată.']],
['r13','Piept de pui la grătar cu salată','🥗','pranz cina',25,2,'usor rapid',[['Piept de pui','300 g','carne'],['Salată verde','1 buc','leg'],['Roșii','2 buc','leg'],['Castravete','1 buc','leg'],['Lămâie','½ buc','leg'],['Ulei de măsline','1 lingură','cam']],['Taie pieptul felii, condimentează cu piper și cimbru.','Gătește pe grill sau tigaie 4 minute pe fiecare parte.','Servește cu salată stropită cu lămâie și ulei.']],
['r14','Pește la cuptor cu cartofi','🐟','pranz cina',40,2,'usor peste',[['Pește (macrou, hering sau păstrăv)','2 file','carne'],['Cartofi','3 buc','leg'],['Lămâie','1 buc','leg'],['Usturoi','2 căței','leg'],['Mărar','o legătură','leg'],['Ulei de măsline','1 lingură','cam']],['Feliază cartofii și coace-i 15 minute la 200°C.','Pune peștele deasupra cu felii de lămâie și usturoi.','Coace încă 15–20 de minute. Presară mărar.']],
['r15','Somon cu legume la abur','🍣','pranz cina',30,2,'usor peste',[['File de somon','2 buc','carne'],['Broccoli','300 g','leg'],['Morcovi','2 buc','leg'],['Lămâie','½ buc','leg']],['Gătește legumele la abur 10 minute.','Coace somonul 15 minute la 190°C sau la abur.','Servește cu lămâie.']],
['r16','Ton cu salată de fasole','🥫','pranz cina',10,2,'rapid peste',[['Ton în suc propriu','1 conservă','cam'],['Fasole albă la conservă','1 conservă','cam'],['Ceapă roșie','½ buc','leg'],['Roșii','2 buc','leg'],['Pătrunjel','o legătură','leg'],['Ulei de măsline','1 lingură','cam']],['Clătește fasolea.','Amestecă cu tonul scurs, ceapa și roșiile tăiate.','Adaugă pătrunjel, ulei și piper.']],
['r17','Tocăniță de legume','🍆','pranz cina',45,3,'usor post',[['Vinete','1 buc','leg'],['Dovlecel','1 buc','leg'],['Ardei gras','2 buc','leg'],['Ceapă','1 buc','leg'],['Roșii','3 buc','leg'],['Ulei de măsline','2 linguri','cam'],['Cimbru','1 linguriță','cond']],['Călește ceapa în puțin ulei și apă.','Adaugă restul legumelor tăiate cuburi.','Înăbușă la foc mic 30 de minute.']],
['r18','Mâncare de fasole verde','🫛','pranz cina',40,3,'usor post',[['Fasole verde','500 g','leg'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Usturoi','2 căței','leg'],['Mărar','o legătură','leg']],['Călește ceapa și morcovul cu puțină apă.','Adaugă fasolea și bulionul, fierbe 25 de minute.','La final usturoi și mărar.']],
['r19','Iahnie de fasole (fără cârnați)','🫘','pranz',90,4,'post',[['Fasole boabe','300 g','cam'],['Ceapă','2 buc','leg'],['Morcovi','1 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Boia dulce','1 linguriță','cond'],['Foi de dafin','2 buc','cond'],['Cimbru','1 linguriță','cond']],['Înmoaie fasolea de seara și fierbe-o 60 de minute, schimbând o apă.','Călește ceapa și morcovul, adaugă boia și bulionul.','Amestecă cu fasolea, dafinul și cimbrul, fierbe 15 minute.']],
['r20','Fasole cu cârnați','🌭','pranz',90,4,'greu',[['Fasole boabe','300 g','cam'],['Cârnați','300 g','carne'],['Ceapă','2 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Boia dulce','1 linguriță','cond'],['Foi de dafin','2 buc','cond']],['Fierbe fasolea înmuiată 60 de minute.','Rumenește cârnații feliați, călește ceapa, adaugă bulionul.','Amestecă totul și fierbe 15 minute.','Mai sănătos: cârnați mai puțini, fără sare în plus și o salată alături.']],
['r21','Linte cu legume','🍛','pranz cina',40,3,'post',[['Linte','200 g','cam'],['Ceapă','1 buc','leg'],['Morcovi','2 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Usturoi','2 căței','leg'],['Chimion','½ linguriță','cond']],['Fierbe lintea 20 de minute.','Călește ceapa și morcovul cu apă, adaugă bulionul și usturoiul.','Amestecă cu lintea și fierbe 10 minute.']],
['r22','Orez cu legume','🍚','pranz cina',30,2,'usor post',[['Orez','150 g','cam'],['Mazăre','150 g','leg'],['Morcovi','1 buc','leg'],['Ardei gras','1 buc','leg'],['Ceapă','1 buc','leg'],['Ulei de măsline','1 lingură','cam']],['Călește legumele tăiate mărunt.','Adaugă orezul și 350 ml apă.','Fierbe acoperit 15–18 minute.']],
['r23','Paste cu sos de roșii și legume','🍝','pranz cina',25,2,'post rapid',[['Paste integrale','200 g','cam'],['Roșii (pasată)','400 ml','cam'],['Dovlecel','1 buc','leg'],['Usturoi','2 căței','leg'],['Busuioc','câteva frunze','cond'],['Ulei de măsline','1 lingură','cam']],['Fierbe pastele.','Călește usturoiul și dovlecelul, adaugă pasata, fierbe 10 minute.','Amestecă cu pastele și busuiocul.']],
['r24','Ardei umpluți cu curcan','🫑','pranz',70,4,'',[['Ardei gras','6 buc','leg'],['Carne tocată de curcan','400 g','carne'],['Orez','80 g','cam'],['Ceapă','1 buc','leg'],['Roșii (bulion)','400 ml','cam'],['Mărar','o legătură','leg']],['Amestecă carnea cu orezul, ceapa și mărarul.','Umple ardeii și așază-i în oală.','Acoperă cu bulion și apă, fierbe la foc mic 50 de minute.']],
['r25','Sarmale în foi de varză (cu curcan)','🥬','pranz',150,6,'greu',[['Varză murată','1 buc','leg'],['Carne tocată de curcan','500 g','carne'],['Orez','100 g','cam'],['Ceapă','2 buc','leg'],['Roșii (bulion)','300 ml','cam'],['Cimbru','1 linguriță','cond']],['Amestecă umplutura.','Rulează sarmalele în foi.','Fierbe la foc mic 2 ore. Varza murată e sărată: nu mai adăuga sare.']],
['r26','Tocăniță de curcan cu ciuperci','🍄','pranz cina',45,3,'usor',[['Piept de curcan','400 g','carne'],['Ciuperci','300 g','leg'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Pătrunjel','o legătură','leg']],['Călește ceapa cu puțină apă și ulei.','Adaugă carnea cuburi, apoi ciupercile și ardeiul.','Pune bulionul, fierbe 25 de minute. Pătrunjel la final.']],
['r27','Chiftele de legume la cuptor','🧆','pranz cina',40,3,'usor post',[['Dovlecei','2 buc','leg'],['Morcovi','2 buc','leg'],['Fulgi de ovăz','60 g','cam'],['Ceapă','1 buc','leg'],['Mărar','o legătură','leg']],['Rade legumele și stoarce-le.','Amestecă cu ovăzul, ceapa și mărarul.','Formează chiftele și coace-le 25 de minute la 200°C, pe hârtie de copt.']],
['r28','Salată de varză cu morcov','🥗','cina gust',10,2,'usor post rapid',[['Varză albă','¼ buc','leg'],['Morcovi','1 buc','leg'],['Oțet sau lămâie','1 lingură','cam'],['Ulei de măsline','1 lingură','cam'],['Mărar','o legătură','leg']],['Taie varza fideluță și freac-o ușor.','Adaugă morcovul ras, mărarul, oțetul și uleiul.']],
['r29','Salată grecească (puțină telemea)','🥒','cina',10,2,'usor rapid',[['Roșii','2 buc','leg'],['Castravete','1 buc','leg'],['Ardei gras','1 buc','leg'],['Ceapă roșie','½ buc','leg'],['Telemea (puțin sărată)','60 g','lact'],['Măsline','6 buc','cam'],['Ulei de măsline','1 lingură','cam']],['Taie legumele cuburi.','Adaugă telemeaua, măslinele și uleiul. Fără sare în plus.']],
['r30','Salată de vinete','🍆','cina gust',40,3,'post',[['Vinete','2 buc','leg'],['Ceapă','½ buc','leg'],['Ulei','2 linguri','cam'],['Lămâie','½ buc','leg']],['Coace vinetele pe aragaz sau în cuptor și curăță-le.','Toacă-le și amestecă cu uleiul, ceapa și lămâia.']],
['r31','Zacuscă cu pâine integrală','🫙','cina gust',5,1,'post rapid',[['Zacuscă','100 g','cam'],['Pâine integrală','2 felii','cam'],['Castravete','1 buc','leg']],['Servește zacusca pe pâine, cu legume crude.']],
['r32','Salată de fasole verde cu ou','🥚','cina',20,2,'usor',[['Fasole verde','300 g','leg'],['Ouă','2 buc','lact'],['Usturoi','1 cățel','leg'],['Ulei de măsline','1 lingură','cam']],['Fierbe fasolea 8 minute și ouăle 9 minute.','Amestecă cu usturoiul și uleiul, adaugă ouăle feliate.']],
['r33','Brânză de vaci cu smântână slabă și mărar','🧀','cina mic',5,1,'usor rapid',[['Brânză de vaci','150 g','lact'],['Iaurt simplu','2 linguri','lact'],['Mărar','câteva fire','leg'],['Ridichi','4 buc','leg']],['Amestecă brânza cu iaurtul și mărarul.','Servește cu ridichi.']],
['r34','Supă de roșii','🍅','cina',25,2,'usor post',[['Roșii (pasată)','500 ml','cam'],['Ceapă','1 buc','leg'],['Usturoi','1 cățel','leg'],['Busuioc','câteva frunze','cond']],['Călește ceapa cu puțină apă.','Adaugă pasata și 300 ml apă, fierbe 15 minute.','Presară busuioc.']],
['r35','Hummus cu legume crude','🥕','gust cina',10,2,'post rapid',[['Năut la conservă','1 conservă','cam'],['Tahini','1 lingură','cam'],['Lămâie','½ buc','leg'],['Usturoi','1 cățel','leg'],['Morcovi','2 buc','leg'],['Castravete','1 buc','leg']],['Pasează năutul cu tahini, lămâie și usturoi.','Servește cu bețe de morcov și castravete.']],
['r36','Fructe și nuci','🍎','gust',2,1,'usor rapid post',[['Măr sau pară','1 buc','leg'],['Nuci','5 buc','cam']],['O gustare simplă între mese.']],
['r37','Smoothie de fructe cu iaurt','🥤','gust mic',5,1,'usor rapid',[['Iaurt simplu','1 buc','lact'],['Banană','½ buc','leg'],['Fructe de pădure','50 g','leg']],['Mixează totul 30 de secunde.']],
['r38','Cartofi la cuptor cu iaurt și usturoi','🥔','cina',40,2,'usor',[['Cartofi','4 buc','leg'],['Iaurt simplu','1 buc','lact'],['Usturoi','1 cățel','leg'],['Rozmarin','1 linguriță','cond'],['Ulei de măsline','1 lingură','cam']],['Taie cartofii felii, unge-i cu ulei și rozmarin.','Coace 30 de minute la 200°C.','Servește cu iaurt cu usturoi.']],
['r39','Macrou la grătar cu salată de varză','🐟','pranz cina',25,2,'peste',[['Macrou','2 buc','carne'],['Varză albă','¼ buc','leg'],['Lămâie','1 buc','leg'],['Mărar','o legătură','leg']],['Curăță peștele, stropește-l cu lămâie.','Gătește pe grătar sau în tigaie grill 6 minute pe fiecare parte.','Servește cu salata de varză.']],
['r40','Ciorbă de fasole (post)','🫘','pranz',90,4,'post',[['Fasole boabe','250 g','cam'],['Morcovi','2 buc','leg'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Tarhon sau leuștean','o legătură','leg'],['Borș','500 ml','cam']],['Fierbe fasolea înmuiată 60 de minute.','Adaugă legumele tăiate, fierbe 20 de minute.','Bulion, borș și verdeață la final.']],
['r41','Pilaf cu pui','🍲','pranz',45,3,'',[['Piept de pui','300 g','carne'],['Orez','200 g','cam'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Pătrunjel','o legătură','leg']],['Călește ceapa și morcovul cu puțină apă, adaugă puiul cuburi.','Pune orezul și 500 ml apă.','Fierbe acoperit 20 de minute, apoi pătrunjel.']],
['r42','Varză călită cu piept de curcan','🥬','pranz cina',50,3,'',[['Varză albă','½ buc','leg'],['Piept de curcan','300 g','carne'],['Ceapă','1 buc','leg'],['Roșii (bulion)','200 ml','cam'],['Cimbru','1 linguriță','cond'],['Foi de dafin','2 buc','cond']],['Călește ceapa și curcanul cuburi.','Adaugă varza tocată, bulionul și condimentele.','Înăbușă 35 de minute la foc mic.']]
].map(r=>({id:r[0],n:r[1],e:r[2],sl:r[3].split(' '),t:r[4],p:r[5],tg:r[6]?r[6].split(' '):[],ing:r[7].map(i=>({n:i[0],q:i[1],r:i[2]})),st:r[8],lib:1}));

/* ===== src/recipes2.js ===== */
/* V7.25.0: bucătării (tradițională, post, italiană, grecească, asiatică, mexicană, franțuzească) — rețete pentru 2 persoane */
const RCP2=[
// ——— TRADIȚIONALĂ ———
['t1','Sarmale cu carne de porc și vită','🥬','pranz cina',150,2,'trad principal greu',[['Varză murată','½ căpățână','leg'],['Carne tocată porc-vită','400 g','carne'],['Orez','60 g','cam'],['Ceapă','1 buc','leg'],['Bulion','200 ml','cam'],['Cimbru','1 linguriță','cond'],['Foi de dafin','2 buc','cond'],['Smântână','100 g','lact']],['Călește ceapa cu puțină apă, amestecă cu carnea, orezul spălat și cimbrul.','Desfă foile de varză, pune câte o lingură de umplutură și rulează strâns.','Așază sarmalele în oală pe un strat de varză tocată, cu foi de dafin.','Acoperă cu apă și bulion, fierbe la foc mic 2 ore (sau la cuptor).','Servește cu smântână și mămăligă.']],
['t2','Sarmale în foi de viță (de post)','🍃','pranz cina',90,2,'trad post principal',[['Foi de viță','20 buc','cam'],['Orez','150 g','cam'],['Ceapă','2 buc','leg'],['Morcovi','1 buc','leg'],['Bulion','150 ml','cam'],['Mărar','o legătură','leg'],['Ulei','1 lingură','cam']],['Opărește foile de viță.','Călește ceapa și morcovul ras, adaugă orezul și mărarul.','Rulează sarmale mici.','Fierbe acoperit cu apă și bulion 60 de minute.']],
['t3','Salată de boeuf','🥗','pranz cina',60,2,'trad salata',[['Piept de pui','250 g','carne'],['Cartofi','3 buc','leg'],['Morcovi','2 buc','leg'],['Țelină','¼ buc','leg'],['Castraveți murați','3 buc','cam'],['Mazăre (conservă)','100 g','cam'],['Maioneză','150 g','cam'],['Muștar','1 linguriță','cond']],['Fierbe puiul, apoi cartofii, morcovii și țelina (în coajă) până sunt moi.','Taie totul cubulețe mici, la fel și castraveții.','Amestecă cu mazărea, apoi cu maioneza și muștarul.','Ține la rece 1 oră. Pentru tensiune: maioneză light sau jumătate iaurt.']],
['t4','Salată de boeuf de post','🥗','pranz cina',50,2,'trad post salata',[['Cartofi','3 buc','leg'],['Morcovi','2 buc','leg'],['Țelină','¼ buc','leg'],['Castraveți murați','3 buc','cam'],['Mazăre (conservă)','100 g','cam'],['Maioneză de post','150 g','cam'],['Muștar','1 linguriță','cond']],['Fierbe legumele în coajă.','Taie cubulețe, adaugă castraveții și mazărea.','Leagă cu maioneză de post și muștar.']],
['t5','Ciorbă de burtă','🍲','pranz',180,2,'trad ciorba greu',[['Burtă de vită','400 g','carne'],['Smântână','150 g','lact'],['Gălbenușuri','2 buc','lact'],['Usturoi','4 căței','leg'],['Oțet','1 lingură','cond'],['Morcovi','1 buc','leg']],['Fierbe burta 2–3 ore cu morcovul, apoi taie fâșii.','Amestecă smântâna cu gălbenușurile și o polonic de supă.','Toarnă înapoi în oală fără să mai fiarbă.','Servește cu mujdei și oțet.']],
['t6','Ciorbă de văcuță','🍲','pranz',120,2,'trad ciorba',[['Carne de vită','300 g','carne'],['Cartofi','2 buc','leg'],['Morcovi','1 buc','leg'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Bulion','100 ml','cam'],['Borș','400 ml','cam'],['Leuștean','o legătură','leg']],['Fierbe carnea cu ceapa 1 oră, spumuind.','Adaugă legumele tăiate, fierbe 25 de minute.','Bulion și borș la final, apoi leuștean.']],
['t7','Tocăniță de porc cu mămăligă','🍖','pranz cina',70,2,'trad principal greu',[['Carne de porc (pulpă)','400 g','carne'],['Ceapă','2 buc','leg'],['Usturoi','3 căței','leg'],['Bulion','150 ml','cam'],['Mălai','150 g','cam'],['Boia dulce','1 linguriță','cond']],['Călește ceapa, adaugă carnea cuburi și rumenește puțin.','Bulion, boia, apă, înăbușă 50 de minute.','Fă mămăliga din mălai și apă.']],
['t8','Mâncare de mazăre cu pui','🫛','pranz cina',45,2,'trad principal',[['Mazăre congelată','400 g','leg'],['Pulpe de pui','2 buc','carne'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Bulion','100 ml','cam'],['Mărar','o legătură','leg']],['Rumenește puiul, apoi ceapa și morcovul.','Adaugă mazărea, bulionul și apă, fierbe 30 de minute.','Mărar la final.']],
['t9','Tocăniță de cartofi (de post)','🥔','pranz cina',45,2,'trad post principal',[['Cartofi','6 buc','leg'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Bulion','150 ml','cam'],['Foi de dafin','2 buc','cond'],['Pătrunjel','o legătură','leg']],['Călește ceapa și ardeiul.','Adaugă cartofii cuburi, bulionul și apă cât să-i acopere.','Fierbe 30 de minute, pătrunjel la final.']],
['t10','Mămăligă cu brânză, smântână și ou','🌽','mic pranz',25,2,'trad principal',[['Mălai','150 g','cam'],['Telemea','150 g','lact'],['Smântână','100 g','lact'],['Ouă','2 buc','lact']],['Fierbe mămăliga.','Fă ouăle ochiuri.','Servește mămăliga cu brânză, smântână și ou.']],
['t11','Ciulama de pui cu ciuperci','🍗','pranz cina',45,2,'trad principal',[['Piept de pui','400 g','carne'],['Ciuperci','250 g','leg'],['Ceapă','1 buc','leg'],['Smântână','150 g','lact'],['Făină','1 lingură','cam'],['Mărar','o legătură','leg']],['Fierbe puiul cu ceapa, taie-l bucăți.','Călește ciupercile.','Leagă supa cu făina și smântâna, pune puiul și ciupercile, mărar.']],
['t12','Drob de pui','🥚','pranz cina',60,2,'trad principal',[['Ficăței de pui','300 g','carne'],['Ouă','3 buc','lact'],['Ceapă verde','1 legătură','leg'],['Mărar','o legătură','leg'],['Pâine','1 felie','cam']],['Fierbe ficățeii și toacă-i.','Amestecă cu verdețurile, 2 ouă crude și pâinea înmuiată.','Pune în tavă, ouăle fierte la mijloc, coace 35 de minute.']],
['t13','Musaca de cartofi','🥔','pranz cina',75,2,'trad principal greu',[['Cartofi','5 buc','leg'],['Carne tocată','300 g','carne'],['Ceapă','1 buc','leg'],['Ouă','2 buc','lact'],['Lapte','200 ml','lact'],['Bulion','100 ml','cam']],['Călește ceapa cu carnea și bulionul.','Așază straturi de cartofi feliați și carne.','Toarnă ouăle bătute cu laptele, coace 50 de minute.']],
['t14','Fasole bătută cu ceapă călită','🫘','pranz cina',30,2,'trad post principal',[['Fasole albă (conservă)','2 cutii','cam'],['Ceapă','2 buc','leg'],['Usturoi','2 căței','leg'],['Boia','1 linguriță','cond'],['Ulei','2 linguri','cam']],['Pasează fasolea cu usturoi și puțină apă.','Călește ceapa cu boia în ulei.','Pune ceapa peste fasole.']],
['t15','Papanași cu smântână și dulceață','🍩','gust',40,2,'trad desert greu',[['Brânză de vaci','250 g','lact'],['Ouă','1 buc','lact'],['Făină','100 g','cam'],['Smântână','100 g','lact'],['Dulceață de afine','4 linguri','cam'],['Zahăr','1 lingură','cam']],['Amestecă brânza, oul, zahărul și făina.','Formează gogoși și fierbe-le 8 minute (sau prăjește).','Servește cu smântână și dulceață.']],
['t16','Plăcintă cu brânză','🥧','gust',50,2,'trad desert',[['Foi de plăcintă','½ pachet','cam'],['Brânză de vaci','300 g','lact'],['Ouă','2 buc','lact'],['Stafide','30 g','cam'],['Zahăr','2 linguri','cam']],['Amestecă brânza cu ouăle, zahărul și stafidele.','Umple foile, rulează.','Coace 30 de minute la 180°.']],
['t17','Ciorbă rădăuțeană','🍲','pranz',60,2,'trad ciorba',[['Piept de pui','300 g','carne'],['Smântână','150 g','lact'],['Gălbenușuri','2 buc','lact'],['Usturoi','4 căței','leg'],['Oțet','1 lingură','cond'],['Morcovi','1 buc','leg']],['Fierbe puiul cu morcovul 40 de minute.','Dezosează și taie fâșii.','Leagă cu smântână și gălbenușuri, usturoi și oțet.']],
['t18','Sarmale cu curcan în varză dulce','🥬','pranz cina',120,2,'trad principal usor',[['Varză dulce','½ căpățână','leg'],['Carne tocată de curcan','400 g','carne'],['Orez','60 g','cam'],['Ceapă','1 buc','leg'],['Bulion','200 ml','cam'],['Cimbru','1 linguriță','cond']],['Opărește foile de varză.','Amestecă umplutura, rulează.','Fierbe acoperit 90 de minute, puțină sare.']],
// ——— DE POST ———
['p1','Ciorbă de legume de post','🥕','pranz',45,2,'post ciorba usor',[['Morcovi','2 buc','leg'],['Ceapă','1 buc','leg'],['Cartofi','2 buc','leg'],['Fasole verde','150 g','leg'],['Borș','400 ml','cam'],['Leuștean','o legătură','leg']],['Fierbe legumele tăiate 30 de minute.','Borș și leuștean la final.']],
['p2','Varză călită de post cu mămăligă','🥬','pranz cina',50,2,'post principal',[['Varză murată','½ căpățână','leg'],['Ceapă','1 buc','leg'],['Bulion','100 ml','cam'],['Mălai','150 g','cam'],['Cimbru','1 linguriță','cond']],['Spală varza, toac-o.','Înăbușă cu ceapa și bulionul 40 de minute.','Servește cu mămăligă.']],
['p3','Chiftele de cartofi la cuptor','🥔','pranz cina',45,2,'post principal',[['Cartofi','5 buc','leg'],['Ceapă','1 buc','leg'],['Mărar','o legătură','leg'],['Făină','2 linguri','cam'],['Pesmet','3 linguri','cam']],['Fierbe și pasează cartofii.','Amestecă cu ceapa rasă, mărarul și făina.','Formează chiftele, dă prin pesmet, coace 25 de minute.']],
['p4','Pilaf cu ciuperci','🍄','pranz cina',35,2,'post principal',[['Orez','200 g','cam'],['Ciuperci','300 g','leg'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Pătrunjel','o legătură','leg']],['Călește ceapa, morcovul și ciupercile.','Adaugă orezul și 500 ml apă.','Fierbe acoperit 20 de minute.']],
['p5','Mâncare de cartofi cu ciuperci','🍄','pranz cina',40,2,'post principal',[['Cartofi','5 buc','leg'],['Ciuperci','250 g','leg'],['Ceapă','1 buc','leg'],['Bulion','100 ml','cam'],['Usturoi','2 căței','leg']],['Călește ceapa și ciupercile.','Adaugă cartofii și bulionul, fierbe 25 de minute.','Usturoi la final.']],
['p6','Ghiveci de legume','🍆','pranz cina',60,2,'post principal usor',[['Vinete','1 buc','leg'],['Dovlecel','1 buc','leg'],['Ardei gras','2 buc','leg'],['Ceapă','1 buc','leg'],['Roșii','3 buc','leg'],['Fasole verde','150 g','leg']],['Taie legumele cuburi.','Înăbușă împreună 45 de minute.','Verdeață la final.']],
['p7','Spaghete cu legume și roșii (post)','🍝','pranz cina',25,2,'post paste ital rapid',[['Spaghete','200 g','cam'],['Roșii (conservă)','400 g','cam'],['Dovlecel','1 buc','leg'],['Usturoi','2 căței','leg'],['Busuioc','câteva frunze','leg'],['Ulei de măsline','1 lingură','cam']],['Fierbe pastele.','Călește usturoiul și dovlecelul, adaugă roșiile.','Amestecă cu pastele și busuioc.']],
['p8','Linte cu ceapă și morcov','🫘','pranz cina',35,2,'post principal usor',[['Linte roșie','200 g','cam'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Usturoi','2 căței','leg'],['Chimion','½ linguriță','cond']],['Călește ceapa și morcovul.','Adaugă lintea și 600 ml apă, fierbe 20 de minute.','Usturoi și chimion.']],
['p9','Supă cremă de ciuperci (post)','🍄','pranz cina',30,2,'post ciorba usor',[['Ciuperci','400 g','leg'],['Ceapă','1 buc','leg'],['Cartofi','1 buc','leg'],['Usturoi','1 cățel','leg'],['Pătrunjel','o legătură','leg']],['Fierbe totul în 700 ml apă 20 de minute.','Pasează și potrivește de gust.']],
['p10','Salată orientală de post','🥔','pranz cina',30,2,'post salata',[['Cartofi','4 buc','leg'],['Ceapă roșie','1 buc','leg'],['Măsline','80 g','cam'],['Ulei de măsline','2 linguri','cam'],['Pătrunjel','o legătură','leg']],['Fierbe cartofii, taie cuburi.','Amestecă cu ceapa, măslinele, uleiul și pătrunjelul.']],
// ——— ITALIANĂ ———
['i1','Spaghete carbonara','🍝','pranz cina',20,2,'ital paste rapid greu',[['Spaghete','200 g','cam'],['Pancetta sau bacon','100 g','carne'],['Ouă','2 buc','lact'],['Parmezan','40 g','lact'],['Piper negru','după gust','cond']],['Fierbe spaghetele al dente.','Rumenește pancetta fără ulei.','Bate ouăle cu parmezanul și piperul.','Ia tigaia de pe foc, amestecă pastele cu pancetta, apoi oul și puțină apă de la paste.']],
['i2','Spaghete bolognese','🍝','pranz cina',50,2,'ital paste principal',[['Spaghete','200 g','cam'],['Carne tocată de vită','250 g','carne'],['Roșii (conservă)','400 g','cam'],['Ceapă','1 buc','leg'],['Morcovi','1 buc','leg'],['Usturoi','2 căței','leg'],['Parmezan','30 g','lact']],['Călește ceapa și morcovul mărunțit.','Adaugă carnea, apoi roșiile, fierbe 35 de minute.','Servește peste paste cu parmezan.']],
['i3','Spaghete aglio, olio e peperoncino','🧄','pranz cina',15,2,'ital paste rapid post',[['Spaghete','200 g','cam'],['Usturoi','4 căței','leg'],['Ulei de măsline','3 linguri','cam'],['Fulgi de chili','½ linguriță','cond'],['Pătrunjel','o legătură','leg']],['Fierbe pastele.','Încălzește uleiul cu usturoiul feliat și chili, fără să ardă.','Amestecă cu pastele și pătrunjel.']],
['i4','Penne all\'arrabbiata','🌶','pranz cina',25,2,'ital paste post rapid',[['Penne','200 g','cam'],['Roșii (conservă)','400 g','cam'],['Usturoi','3 căței','leg'],['Fulgi de chili','½ linguriță','cond'],['Ulei de măsline','1 lingură','cam'],['Pătrunjel','o legătură','leg']],['Călește usturoiul și chili.','Adaugă roșiile, fierbe 15 minute.','Amestecă cu penne.']],
['i5','Paste cu pesto genovese','🌿','pranz cina',15,2,'ital paste rapid',[['Paste (trofie/spaghete)','200 g','cam'],['Pesto de busuioc','4 linguri','cam'],['Parmezan','30 g','lact'],['Roșii cherry','150 g','leg']],['Fierbe pastele.','Amestecă cu pesto și puțină apă de la paste.','Roșii cherry și parmezan deasupra.']],
['i6','Cacio e pepe','🧀','pranz cina',15,2,'ital paste rapid',[['Spaghete','200 g','cam'],['Pecorino sau parmezan','70 g','lact'],['Piper negru','1 linguriță','cond']],['Fierbe pastele, păstrează apa.','Prăjește piperul în tigaie, adaugă apă de la paste.','Pune pastele și brânza rasă, amestecă repede până se face cremă.']],
['i7','Bucatini all\'amatriciana','🍝','pranz cina',30,2,'ital paste',[['Bucatini sau spaghete','200 g','cam'],['Guanciale sau bacon','100 g','carne'],['Roșii (conservă)','400 g','cam'],['Pecorino','30 g','lact'],['Fulgi de chili','un vârf','cond']],['Rumenește guanciale.','Adaugă roșiile și chili, fierbe 15 minute.','Amestecă cu pastele și pecorino.']],
['i8','Lasagna cu carne','🍝','pranz cina',90,2,'ital paste principal greu',[['Foi de lasagna','6 buc','cam'],['Carne tocată','300 g','carne'],['Roșii (conservă)','400 g','cam'],['Lapte','400 ml','lact'],['Unt','30 g','lact'],['Făină','30 g','cam'],['Mozzarella','125 g','lact']],['Fă sosul bolognese.','Fă bechamel din unt, făină și lapte.','Straturi: sos, foi, bechamel. Mozzarella deasupra.','Coace 40 de minute la 180°.']],
['i9','Paste cu ton și roșii','🐟','pranz cina',20,2,'ital paste rapid peste',[['Penne','200 g','cam'],['Ton (conservă)','1 cutie','cam'],['Roșii (conservă)','400 g','cam'],['Usturoi','2 căței','leg'],['Capere sau măsline','2 linguri','cam']],['Călește usturoiul, adaugă roșiile 10 minute.','Ton și capere la final.','Amestecă cu pastele.']],
['i10','Tagliatelle cu ciuperci și smântână','🍄','pranz cina',25,2,'ital paste rapid',[['Tagliatelle','200 g','cam'],['Ciuperci','300 g','leg'],['Smântână de gătit','200 ml','lact'],['Usturoi','2 căței','leg'],['Parmezan','30 g','lact']],['Călește ciupercile cu usturoiul.','Adaugă smântâna, fierbe 3 minute.','Amestecă cu pastele și parmezan.']],
['i11','Penne cu pui și broccoli','🥦','pranz cina',30,2,'ital paste usor',[['Penne','200 g','cam'],['Piept de pui','250 g','carne'],['Broccoli','300 g','leg'],['Usturoi','2 căței','leg'],['Parmezan','30 g','lact'],['Ulei de măsline','1 lingură','cam']],['Fierbe pastele, ultimele 4 minute cu broccoli.','Rumenește puiul cuburi cu usturoi.','Amestecă totul cu parmezan.']],
['i12','Paste primavera','🥕','pranz cina',25,2,'ital paste usor post',[['Fusilli','200 g','cam'],['Dovlecel','1 buc','leg'],['Ardei gras','1 buc','leg'],['Mazăre congelată','100 g','leg'],['Roșii cherry','150 g','leg'],['Ulei de măsline','1 lingură','cam']],['Fierbe pastele.','Sotează legumele 6–7 minute.','Amestecă, busuioc dacă ai.']],
['i13','Spaghete puttanesca','🫒','pranz cina',25,2,'ital paste rapid',[['Spaghete','200 g','cam'],['Roșii (conservă)','400 g','cam'],['Măsline negre','60 g','cam'],['Capere','1 lingură','cam'],['Ansoa','3 file','cam'],['Usturoi','2 căței','leg']],['Topește ansoa și usturoiul în puțin ulei.','Roșii, măsline și capere, 10 minute.','Amestecă cu pastele.']],
['i14','Fettuccine Alfredo','🧈','pranz cina',20,2,'ital paste rapid greu',[['Fettuccine','200 g','cam'],['Unt','40 g','lact'],['Parmezan','70 g','lact'],['Piper negru','după gust','cond']],['Fierbe pastele.','Topește untul cu puțină apă de la paste.','Amestecă pastele cu parmezanul până devine cremos.']],
['i15','Paste cu creveți și usturoi','🦐','pranz cina',20,2,'ital paste rapid peste',[['Linguine','200 g','cam'],['Creveți','250 g','carne'],['Usturoi','3 căței','leg'],['Roșii cherry','150 g','leg'],['Pătrunjel','o legătură','leg'],['Lămâie','½ buc','leg']],['Sotează creveții cu usturoiul 3 minute.','Adaugă roșiile, apoi pastele.','Lămâie și pătrunjel.']],
['i16','Risotto cu ciuperci','🍚','pranz cina',35,2,'ital principal',[['Orez arborio','160 g','cam'],['Ciuperci','250 g','leg'],['Ceapă','1 buc','leg'],['Supă de legume','800 ml','cam'],['Parmezan','40 g','lact'],['Unt','20 g','lact']],['Călește ceapa, adaugă orezul.','Toarnă supa câte un polonic, amestecând, 18 minute.','Ciupercile sotate, unt și parmezan la final.']],
['i17','Minestrone','🥣','pranz cina',45,2,'ital ciorba post usor',[['Fasole (conservă)','1 cutie','cam'],['Morcovi','1 buc','leg'],['Țelină','1 tulpină','leg'],['Dovlecel','1 buc','leg'],['Roșii (conservă)','400 g','cam'],['Paste mici','60 g','cam']],['Călește legumele tăiate mărunt.','Adaugă roșiile și 1 l apă, fierbe 20 de minute.','Fasolea și pastele, încă 10 minute.']],
['i18','Pizza margherita în tavă','🍕','pranz cina',40,2,'ital principal',[['Blat de pizza','1 buc','cam'],['Sos de roșii','150 ml','cam'],['Mozzarella','150 g','lact'],['Busuioc','câteva frunze','leg']],['Întinde sosul pe blat.','Mozzarella ruptă bucăți.','Coace 12–15 minute la 220°, busuioc la final.']],
['i19','Gnocchi cu sos de roșii','🥔','pranz cina',20,2,'ital rapid',[['Gnocchi','400 g','cam'],['Roșii (conservă)','400 g','cam'],['Usturoi','2 căței','leg'],['Mozzarella','80 g','lact'],['Busuioc','câteva frunze','leg']],['Fă sosul de roșii 10 minute.','Fierbe gnocchi până ies la suprafață.','Amestecă cu sos și mozzarella.']],
['i20','Tiramisu','🍰','gust',30,2,'ital desert',[['Pișcoturi','12 buc','cam'],['Mascarpone','250 g','lact'],['Ouă','2 buc','lact'],['Cafea','150 ml','cam'],['Cacao','1 lingură','cam'],['Zahăr','2 linguri','cam']],['Bate gălbenușurile cu zahărul, adaugă mascarpone.','Spumă din albușuri, încorporează.','Pișcoturi trecute prin cafea, straturi cu cremă.','Cacao deasupra, la rece 4 ore.']],
// ——— GRECEASCĂ ———
['g1','Musaca cu vinete','🍆','pranz cina',80,2,'grec principal greu',[['Vinete','2 buc','leg'],['Carne tocată','300 g','carne'],['Roșii (conservă)','400 g','cam'],['Ceapă','1 buc','leg'],['Lapte','300 ml','lact'],['Făină','25 g','cam'],['Unt','25 g','lact']],['Coace feliile de vinete.','Fă sosul de carne cu roșii și ceapă.','Straturi, apoi bechamel deasupra.','Coace 40 de minute.']],
['g2','Souvlaki de pui cu tzatziki','🍢','pranz cina',35,2,'grec principal',[['Piept de pui','400 g','carne'],['Iaurt grecesc','200 g','lact'],['Castravete','1 buc','leg'],['Usturoi','2 căței','leg'],['Lămâie','1 buc','leg'],['Oregano','1 linguriță','cond'],['Lipii pita','2 buc','cam']],['Marinează puiul cu lămâie și oregano.','Pune pe frigărui, grătar 12 minute.','Tzatziki: iaurt, castravete ras stors, usturoi.']],
['g3','Salată grecească horiatiki','🥗','pranz cina',10,2,'grec salata rapid',[['Roșii','3 buc','leg'],['Castravete','1 buc','leg'],['Ceapă roșie','½ buc','leg'],['Măsline Kalamata','60 g','cam'],['Feta','100 g','lact'],['Oregano','1 linguriță','cond']],['Taie legumele bucăți mari.','Feta deasupra, ulei de măsline și oregano.']],
['g4','Fasolakia (fasole verde cu roșii)','🫛','pranz cina',40,2,'grec post principal usor',[['Fasole verde','500 g','leg'],['Roșii (conservă)','400 g','cam'],['Ceapă','1 buc','leg'],['Cartofi','2 buc','leg'],['Ulei de măsline','2 linguri','cam']],['Călește ceapa.','Adaugă fasolea, cartofii și roșiile.','Înăbușă 35 de minute.']],
['g5','Spanakopita (plăcintă cu spanac)','🥧','pranz cina gust',50,2,'grec principal',[['Foi de plăcintă','½ pachet','cam'],['Spanac','400 g','leg'],['Feta','150 g','lact'],['Ouă','2 buc','lact'],['Ceapă verde','1 legătură','leg']],['Călește spanacul, stoarce-l.','Amestecă cu feta, ouăle și ceapa.','Straturi de foi și umplutură, coace 35 de minute.']],
['g6','Pește la cuptor cu lămâie și oregano','🐟','pranz cina',35,2,'grec principal peste usor',[['File de pește alb','400 g','carne'],['Cartofi','4 buc','leg'],['Lămâie','1 buc','leg'],['Oregano','1 linguriță','cond'],['Ulei de măsline','2 linguri','cam']],['Cartofii felii în tavă 15 minute.','Peștele deasupra cu lămâie și oregano.','Încă 18 minute.']],
['g7','Gyros de porc în lipie','🥙','pranz cina',30,2,'grec principal greu',[['Ceafă de porc','350 g','carne'],['Lipii pita','2 buc','cam'],['Iaurt grecesc','150 g','lact'],['Roșii','1 buc','leg'],['Ceapă roșie','½ buc','leg'],['Cartofi','2 buc','leg']],['Taie carnea fâșii, condimentează și rumenește.','Cartofii la cuptor.','Lipie cu carne, legume, cartofi și tzatziki.']],
['g8','Fasole gigantes la cuptor','🫘','pranz cina',50,2,'grec post principal',[['Fasole mare (conservă)','2 cutii','cam'],['Roșii (conservă)','400 g','cam'],['Ceapă','1 buc','leg'],['Usturoi','2 căței','leg'],['Mărar','o legătură','leg']],['Călește ceapa, adaugă roșiile.','Fasolea în tavă cu sosul.','Coace 35 de minute, mărar.']],
// ——— ASIATICĂ ———
['a1','Pui teriyaki cu orez','🍗','pranz cina',30,2,'asia principal',[['Piept de pui','400 g','carne'],['Sos de soia (puțină sare)','3 linguri','cam'],['Miere','1 lingură','cam'],['Ghimbir','1 bucată','leg'],['Orez','150 g','cam'],['Susan','1 linguriță','cam']],['Fierbe orezul.','Rumenește puiul cuburi.','Adaugă soia, miere și ghimbir, scade 3 minute.','Susan deasupra.']],
['a2','Orez prăjit cu legume și ou','🍳','pranz cina',20,2,'asia rapid',[['Orez fiert (de ieri)','300 g','cam'],['Ouă','2 buc','lact'],['Mazăre și morcov congelat','150 g','leg'],['Ceapă verde','3 fire','leg'],['Sos de soia (puțină sare)','2 linguri','cam']],['Fă omletă, taie fâșii.','Sotează legumele, adaugă orezul.','Soia, omleta și ceapa verde.']],
['a3','Wok de vită cu legume','🥢','pranz cina',25,2,'asia rapid',[['Carne de vită','300 g','carne'],['Ardei gras','2 buc','leg'],['Broccoli','200 g','leg'],['Sos de soia (puțină sare)','2 linguri','cam'],['Usturoi','2 căței','leg'],['Tăiței sau orez','150 g','cam']],['Taie vita fâșii subțiri, sotează la foc mare.','Adaugă legumele 4 minute.','Soia și usturoi, cu tăiței sau orez.']],
['a4','Curry de pui cu lapte de cocos','🍛','pranz cina',35,2,'asia principal',[['Piept de pui','400 g','carne'],['Lapte de cocos','400 ml','cam'],['Pastă de curry','2 linguri','cam'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Orez','150 g','cam']],['Călește ceapa cu pasta de curry.','Puiul cuburi, apoi laptele de cocos.','Fierbe 15 minute cu ardeiul, servește cu orez.']],
['a5','Tăiței cu legume (post)','🍜','pranz cina',20,2,'asia post rapid',[['Tăiței de orez','200 g','cam'],['Morcovi','1 buc','leg'],['Varză','150 g','leg'],['Ardei gras','1 buc','leg'],['Sos de soia (puțină sare)','2 linguri','cam'],['Ghimbir','1 bucată','leg']],['Înmoaie tăițeii.','Sotează legumele fâșii cu ghimbir.','Adaugă tăițeii și soia.']],
['a6','Supă miso cu tofu','🥣','pranz cina',15,2,'asia ciorba post rapid usor',[['Pastă miso','2 linguri','cam'],['Tofu','150 g','lact'],['Ceapă verde','2 fire','leg'],['Ciuperci','100 g','leg']],['Fierbe ciupercile în 700 ml apă 5 minute.','Tofu cuburi.','Dizolvă miso la final, fără să fiarbă.']],
// ——— MEXICANĂ ———
['x1','Chili con carne','🌶','pranz cina',50,2,'mex principal',[['Carne tocată de vită','300 g','carne'],['Fasole roșie (conservă)','1 cutie','cam'],['Roșii (conservă)','400 g','cam'],['Ceapă','1 buc','leg'],['Ardei gras','1 buc','leg'],['Chili și chimion','1 linguriță','cond']],['Călește ceapa și ardeiul, apoi carnea.','Roșii, condimente, 25 de minute.','Fasolea, încă 10 minute.']],
['x2','Burrito cu pui și fasole','🌯','pranz cina',30,2,'mex principal',[['Tortilla mari','4 buc','cam'],['Piept de pui','300 g','carne'],['Fasole neagră (conservă)','1 cutie','cam'],['Orez','100 g','cam'],['Cașcaval','80 g','lact'],['Salsa','4 linguri','cam']],['Fierbe orezul.','Rumenește puiul fâșii cu condimente.','Umple tortilla cu orez, fasole, pui, cașcaval și salsa, rulează.']],
['x3','Quesadilla cu legume','🫓','pranz cina gust',15,2,'mex rapid',[['Tortilla','4 buc','cam'],['Cașcaval','120 g','lact'],['Ardei gras','1 buc','leg'],['Porumb (conservă)','100 g','cam'],['Ceapă roșie','½ buc','leg']],['Pune cașcaval și legume pe jumătate de tortilla, împăturește.','Rumenește în tigaie 2–3 minute pe fiecare parte.']],
['x4','Tacos cu pește','🌮','pranz cina',25,2,'mex peste',[['Tortilla mici','6 buc','cam'],['File de pește alb','300 g','carne'],['Varză roșie','150 g','leg'],['Lime','1 buc','leg'],['Iaurt','100 g','lact'],['Avocado','1 buc','leg']],['Peștele la tigaie cu condimente.','Varza tocată cu lime.','Tortilla, pește, varză, avocado, iaurt.']],
['x5','Fasole mexicană cu orez (post)','🫘','pranz cina',30,2,'mex post principal',[['Fasole neagră (conservă)','2 cutii','cam'],['Orez','150 g','cam'],['Ceapă','1 buc','leg'],['Roșii','2 buc','leg'],['Porumb (conservă)','100 g','cam'],['Chimion','1 linguriță','cond']],['Fierbe orezul.','Călește ceapa, adaugă roșiile, fasolea, porumbul și chimionul.','Servește cu orezul.']],
// ——— FRANȚUZEASCĂ ———
['f1','Quiche lorraine','🥧','pranz cina',55,2,'fr principal',[['Aluat foietaj sau fraged','1 foaie','cam'],['Bacon','100 g','carne'],['Ouă','3 buc','lact'],['Smântână de gătit','200 ml','lact'],['Cașcaval','60 g','lact']],['Pune aluatul în formă.','Bacon rumenit, apoi ouăle bătute cu smântâna și cașcavalul.','Coace 35 de minute la 180°.']],
['f2','Ratatouille','🍆','pranz cina',60,2,'fr post principal usor',[['Vinete','1 buc','leg'],['Dovlecel','1 buc','leg'],['Ardei gras','2 buc','leg'],['Roșii','4 buc','leg'],['Ceapă','1 buc','leg'],['Cimbru','1 linguriță','cond']],['Taie legumele cuburi sau felii.','Înăbușă pe rând, apoi împreună 30 de minute cu cimbru.']],
['f3','Supă de ceapă gratinată','🧅','pranz cina',60,2,'fr ciorba',[['Ceapă','4 buc','leg'],['Unt','25 g','lact'],['Supă de vită sau legume','800 ml','cam'],['Pâine','2 felii','cam'],['Cașcaval','60 g','lact']],['Caramelizează ceapa în unt 30 de minute.','Adaugă supa, fierbe 15 minute.','Pâine și cașcaval deasupra, gratinează 5 minute.']],
['f4','Pui cu muștar și smântână','🍗','pranz cina',35,2,'fr principal',[['Pulpe de pui dezosate','4 buc','carne'],['Muștar Dijon','2 linguri','cond'],['Smântână de gătit','200 ml','lact'],['Ceapă','1 buc','leg'],['Cartofi','4 buc','leg']],['Rumenește puiul.','Ceapa, apoi smântâna cu muștarul, 15 minute.','Cu cartofi fierți sau piure.']],
['f5','Clătite franțuzești (crêpes)','🥞','mic gust',30,2,'fr desert',[['Făină','125 g','cam'],['Lapte','300 ml','lact'],['Ouă','2 buc','lact'],['Dulceață sau fructe','după gust','cam']],['Amestecă făina, ouăle și laptele.','Coace clătite subțiri.','Umple cu dulceață sau fructe.']],
['f6','Omletă franțuzească cu ierburi','🍳','mic cina',10,2,'fr rapid',[['Ouă','4 buc','lact'],['Unt','10 g','lact'],['Arpagic sau ceapă verde','câteva fire','leg'],['Brânză','40 g','lact']],['Bate ouăle.','Gătește la foc mic în unt, amestecând.','Pliază cu ierburi și brânză.']]
].map(r=>({id:r[0],n:r[1],e:r[2],sl:r[3].split(' '),t:r[4],p:r[5],tg:r[6]?r[6].split(' '):[],ing:r[7].map(i=>({n:i[0],q:i[1],r:i[2]})),st:r[8],lib:1}));
/* bucătării pentru rețetele vechi */
{const M={trad:'r7 r8 r10 r11 r16 r17 r18 r19 r20 r21 r24 r25 r26 r28 r30 r31 r32 r33 r38 r40 r41 r42 r12 r14',ital:'r23 r34',grec:'r29 r35',fr:'r9 r6',asia:'r22'},T={ciorba:'r8 r9 r10 r11 r34 r40',salata:'r13 r16 r28 r29 r30 r32',principal:'r12 r14 r15 r17 r18 r19 r20 r21 r22 r23 r24 r25 r26 r27 r38 r39 r41 r42',paste:'r23'};
 RCP.forEach(r=>{Object.entries(M).forEach(([c,l])=>{if(l.split(' ').includes(r.id)&&!r.tg.includes(c))r.tg.push(c)});Object.entries(T).forEach(([c,l])=>{if(l.split(' ').includes(r.id)&&!r.tg.includes(c))r.tg.push(c)})});
 RCP.push(...RCP2)}

/* ===== src/menu.js ===== */
/* Sănătate · Meniu: plan pe săptămână, rețete, listă de cumpărături, cămară */
let mnV='plan',mnW='',mnSlot=null,mnR='',mnQ='',mnF='',mnEd=null;
const MSL=[['mic','Mic dejun'],['pranz','Prânz'],['cina','Cină']],RAI=[['leg','🥬 Legume și fructe'],['carne','🍗 Carne și pește'],['lact','🧀 Lactate și ouă'],['cam','🥫 Cămară (cereale, conserve)'],['cond','🌿 Condimente'],['alt','📦 Altele']],
 MTG=[['usor','ușor','g'],['post','post','bl'],['peste','pește','bl'],['rapid','rapid','g'],['greu','greu','r']],
 PDEF=['Ouă','Lapte','Iaurt simplu','Brânză de vaci','Fulgi de ovăz','Orez','Paste integrale','Mălai','Fasole boabe','Linte','Pâine integrală','Cartofi','Ceapă','Usturoi','Morcovi','Roșii','Castravete','Ardei gras','Varză albă','Mere','Banană','Lămâie','Ulei de măsline','Ulei','Roșii (bulion)','Roșii (pasată)','Nuci','Piept de pui','Pește','Ton în suc propriu','Boia dulce','Cimbru','Foi de dafin','Rozmarin','Mărar','Pătrunjel'];
const mnN=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\(.*?\)/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function MN(){data.menu=data.menu||{};const m=data.menu[pid]=data.menu[pid]||{};m.plan=m.plan||{};m.pantry=m.pantry||PDEF.slice(0,14);m.shopX=m.shopX||[];m.shopDone=m.shopDone||{};m.shopHide=m.shopHide||{};m.my=m.my||[];m.set=m.set||{pers:1,post:[]};m.seed=m.seed||0;return m}
/* V7.34.2: același produs, nume diferite */
const MNSYN=[['bulion','pasta de tomate','paste de tomate','pasta de rosii','concentrat de tomate','pasta tomate'],['sos de rosii','sos de tomate','passata','rosii decojite','rosii in suc','pulpa de rosii'],['smantana','smantana de gatit','smantana pentru gatit','smantana lichida'],['ulei','ulei de floarea soarelui','ulei vegetal','ulei floarea soarelui'],['telemea','branza telemea','telemea de vaca','telemea de oaie'],['oua','ou','oua de gaina'],['cartofi','cartofi albi','cartofi noi','cartof'],['ceapa','ceapa alba','ceapa galbena','ceapa uscata'],['usturoi','catei de usturoi','catel de usturoi'],['patrunjel','patrunjel verde','legatura patrunjel'],['marar','marar verde'],['lapte','lapte de vaca','lapte integral'],['unt','unt de vaca'],['faina','faina alba','faina 000'],['zahar','zahar alb','zahar tos'],['mazare','mazare congelata','mazare verde'],['piept de pui','file de pui','piept pui'],['carne tocata','tocatura','carne tocata mixta'],['iaurt','iaurt simplu','iaurt natural'],['branza de vaci','branza vaci'],['orez','orez cu bob lung','orez alb'],['malai','malai de porumb','malai mamaliga']];
const mnSyn=k=>{const n=mnN(k);for(const g of MNSYN)if(g.includes(n))return g.filter(x=>x!==n);return[]};
const mnAll=()=>[...MN().my,...RCP],mnGet=id=>mnAll().find(r=>r.id===id),
 mnHas=n=>{if((MN().set||{}).basic!==0&&/^(sare|sare de mare|piper|piper negru|boia|boia dulce|ulei|ulei vegetal|ulei de floarea soarelui|zahar|apa|otet)$/.test(mnN(n)))return true;const P=MN().pantry.map(mnN),alt=[mnN(n),...((String(n).match(/\(([^)]*)\)/)||[,''])[1].split(/,| sau /).map(mnN).filter(x=>x.length>2))];alt.slice().forEach(k=>mnSyn(k).forEach(x=>alt.push(x)));return alt.some(k=>k&&P.some(p=>p&&(p===k||k.startsWith(p+' ')||p.startsWith(k+' ')||k.includes(p)&&p.length>3||p.includes(k)&&k.length>3)))},
 mnCov=r=>{const h=r.ing.filter(i=>mnHas(i.n)).length;return[h,r.ing.length]},
 mnWk=d=>{const x=new Date(d+'T12:00'),w=(x.getDay()+6)%7;return addD(d,-w)},
 mnDays=()=>[...Array(7)].map((_,i)=>addD(mnW,i)),
 WDN=['Luni','Marți','Miercuri','Joi','Vineri','Sâmbătă','Duminică'];
function mnHealth(){const L={};data.labs.filter(x=>x.pid===pid).forEach(x=>{if(!L[x.t]||x.date>L[x.t].date)L[x.t]=x});const hi=re=>Object.values(L).some(x=>re.test(mnN(x.t))&&labFlag(x)==='H'),dx=data.dx.filter(x=>x.pid===pid).map(x=>mnN(x.name)).join(' ');
 return{htn:/hipertens/.test(dx)||data.bp.filter(x=>x.pid===pid).slice(-10).some(x=>x.sys>=140||x.dia>=90),lip:hi(/triglic|colesterol|ldl/),gl:hi(/glicemie|hba1c|glucoz/)}}
function mnRand(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return((h>>>0)%1000)/1000}
function mnHeavy(e){if(!e)return false;if(e.heavy)return true;const r=e.rid&&mnGet(e.rid);return!!(r&&r.tg.includes('greu'))}
function mnFill(force){if(!force)return;const m=MN(),H=mnHealth(),t=today(),days=mnDays(),used={};let fish=0;
 days.forEach(d=>MSL.forEach(([s])=>{const e=(m.plan[d]||{})[s];if(e&&e.rid){used[e.rid]=used[e.rid]||[];used[e.rid].push(d);const r=mnGet(e.rid);if(r&&r.tg.includes('peste'))fish++}}));
 days.forEach((d,di)=>{if(d<t)return;const P=m.plan[d]=m.plan[d]||{},post=(m.set.post||[]).includes(di),dayHeavy=MSL.some(([s])=>P[s]&&P[s].fixed&&mnHeavy(P[s]));
  MSL.forEach(([s])=>{const e=P[s];if(e&&(e.fixed||!force))return;if(e&&e.rid&&used[e.rid])used[e.rid]=used[e.rid].filter(x=>x!==d);
   let best=null,bs=-1e9;mnAll().forEach(r=>{if(!r.sl.includes(s))return;if(post&&!r.tg.includes('post'))return;let sc=mnRand(r.id+d+s+m.seed)*2;
    if(r.tg.includes('greu'))sc-=H.htn||H.lip?12:8;if(dayHeavy&&s!=='mic'&&!r.tg.includes('usor'))sc-=3;if(dayHeavy&&r.tg.includes('usor'))sc+=2;
    (used[r.id]||[]).forEach(u=>{const k=Math.abs((new Date(u)-new Date(d))/864e5);sc-=k<=2?8:3});
    if(r.tg.includes('peste')&&s!=='mic'&&fish<2)sc+=2.5;if(s==='cina'&&r.tg.includes('usor'))sc+=1.5;if(H.gl&&/clatite|smoothie/.test(mnN(r.n)))sc-=2;
    const[h,n]=mnCov(r);sc+=5*h/Math.max(1,n);if(r.lib!==1)sc+=1;if(sc>bs){bs=sc;best=r}});
   if(best){P[s]={rid:best.id};(used[best.id]=used[best.id]||[]).push(d);if(best.tg.includes('peste'))fish++}})})}
function mnLog(d,s){return data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.date===d&&(x.mt===s||(s==='pranz'&&x.mt==='gust'&&false)))}
function mnEntryName(e){if(!e)return'';if(e.rid){const r=mnGet(e.rid);return r?r.e+' '+r.n:'(rețetă ștearsă)'}return'✏️ '+(e.txt||'')}
function mnBadge(e){if(!e)return'';if(mnHeavy(e))return'<span class="mb r">greu</span>';const r=e.rid&&mnGet(e.rid);if(r&&r.tg.includes('peste'))return'<span class="mb bl">pește</span>';if(r&&r.tg.includes('usor'))return'<span class="mb g">ușor</span>';if(e.salt)return'<span class="mb r">sărat</span>';return''}
function mnSeg(){return`<div class="seg mnseg">${[['plan','Plan'],['ret','Rețete'],['shop','Cumpărături'],['pan','Cămară']].map(([k,n])=>`<button class="${mnV===k||(mnV==='rec'&&k==='ret')||(mnV==='redit'&&k==='ret')||(mnV==='slot'&&k==='plan')?'on':''}" data-mnv="${k}">${n}</button>`).join('')}</div>`}
function mnPlanV(){const m=MN(),t=today();if(!mnW)mnW=mnWk(t);mnFill(false);save0();const days=mnDays(),fx=[];days.forEach(d=>MSL.forEach(([s])=>{const e=(m.plan[d]||{})[s];if(e&&e.fixed&&mnHeavy(e))fx.push(e)}));
 const H=mnHealth(),why=[H.htn&&'tensiune',H.lip&&'trigliceride / colesterol',H.gl&&'glicemie'].filter(Boolean);
 const ins=fx.length?`<div class="warn" style="font-weight:500">🫘 Ai ${[...new Set(fx.map(e=>mnEntryName(e).replace(/^\S+ /,'')))].join(', ')} în plan (${fx.length} ${fx.length===1?'masă':'mese'}). Planul pune cine ușoare în acele zile și mai mult pește și legume în rest.</div>`:'';
 const dl=d=>{const x=new Date(d+'T12:00');return x.getDate()+' '+['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec'][x.getMonth()]};
 return`${mnSeg()}<div class="mnwk"><button class="btn s m" data-mnw="-7">‹</button><b>${dl(days[0])} – ${dl(days[6])}</b><button class="btn s m" data-mnw="7">›</button></div>${ins}
 <div class="card">${days.map((d,di)=>{const P=m.plan[d]||{},past=d<t,hv=MSL.filter(([s])=>mnHeavy(P[s])).length,post=(m.set.post||[]).includes(di);
  return`<div class="mnd${d===t?' today':''}${past?' past':''}"><div class="mndh"><span>${WDN[di]} ${dl(d)}${d===t?' · azi':''}${post?' · post':''}</span>${hv?`<span class="mb y">${hv} ${hv===1?'masă grea':'mese grele'}</span>`:Object.keys(P).length?'<span class="mb g">echilibrat</span>':''}</div>
  ${MSL.map(([s,n])=>{const e=P[s],lg=mnLog(d,s);const ate=lg.map(x=>x.txt).join(', '),same=e&&lg.length&&e.rid&&lg.some(x=>x.rid===e.rid);return`<button class="mnr${e&&e.fixed?' fx':''}${lg.length?' ate':''}" data-mns="${d}|${s}"><small>${n}</small><span>${lg.length?`<b class="mnok2">✓ ${esc(ate)}</b>${e&&!same?`<em class="mnpl">plan: ${esc(mnEntryName(e))}</em>`:''}`:e?esc(mnEntryName(e)):past?'<i class="mu">nimic trecut</i>':'<i class="mu">alege</i>'}${e&&e.left&&!lg.length?' <small class="mu">(rămas)</small>':''}</span>${lg.length?'<span class="mb g">mâncat</span>':mnBadge(e)}</button>`}).join('')}</div>`}).join('')}</div>
 <button class="btn s w" data-mnregen>💡 Propune săptămâna (doar zilele goale, păstrează ce ai pus tu)</button>
 <div class="card"><h2>⚙️ Setări plan</h2><div class="mnset"><span>Gătesc pentru</span>${[1,2,3,4].map(n=>`<button class="${m.set.pers===n?'on':''}" data-mnpers="${n}">${n} ${n===1?'pers.':'pers.'}</button>`).join('')}</div><div class="mnset"><span>Zile de post</span>${['L','Ma','Mi','J','V','S','D'].map((n,i)=>`<button class="${(m.set.post||[]).includes(i)?'on':''}" data-mnpost="${i}">${n}</button>`).join('')}</div><small class="mu">Planul ține cont de ${why.length?why.join(', ')+' (din Dosar), ':''}ce ai acasă (Cămara) și evită repetarea. Atinge o masă ca s-o schimbi, s-o fixezi sau s-o treci ca mâncată.</small></div>`}
const save0=()=>{try{Store.save(data)}catch(e){}};
function mnSlotV(){const[d,s]=mnSlot,m=MN(),P=m.plan[d]=m.plan[d]||{},e=P[s],q=mnN(mnQ),L=mnAll().filter(r=>r.sl.includes(s)&&(!q||mnN(r.n).includes(q))).sort((a,b)=>mnCov(b)[0]/mnCov(b)[1]-mnCov(a)[0]/mnCov(a)[1]);
 return`${mnSeg()}<div class="card"><button class="btn s m" data-mnv="plan">‹ Înapoi la plan</button><h2 style="margin:10px 0 2px;font-size:20px">${(MSL.find(x=>x[0]===s)||[])[1]} · ${fmtD(d)}</h2><small class="mu">Acum: ${e?esc(mnEntryName(e)):'nimic'}${e&&e.fixed?' · fixat de tine':''}</small>
 ${e?`<div class="acts2" style="margin-top:10px">${e.rid?`<button class="btn s m" data-mnrec="${e.rid}">📖 Vezi rețeta</button>`:''}<button class="btn s m" data-mnate>✓ Am mâncat asta</button><button class="btn s m" data-mnnext>↪ Repetă și mâine (rămas)</button>${e.fixed?'':'<button class="btn s m" data-mnfix>📌 Fixează</button>'}<button class="btn d m" data-mnclr>Golește</button></div>`:''}</div>
 <div class="card"><h2>✏️ Ce gătești tu</h2><div class="form"><label class="w">Nume<input id="mntx" value="${e&&!e.rid?esc(e.txt):''}" placeholder="ex. Fasole cu cârnați"></label><label class="w ck2"><input type="checkbox" id="mnhv" ${e&&e.heavy?'checked':''}> Greu (gras / prăjit)</label><label class="w ck2"><input type="checkbox" id="mnsl" ${e&&e.salt?'checked':''}> Sărat (mezeluri, murături, cârnați)</label><label class="w">Pentru câte zile<select id="mndz">${[1,2,3].map(n=>`<option value="${n}">${n} ${n===1?'zi':'zile'}</option>`).join('')}</select></label><button type="button" class="btn w" data-mnown>Pune în plan</button></div></div>
 <div class="card"><h2>📖 Alege o rețetă</h2><input class="lsrch" id="mnq" type="search" placeholder="🔍 Caută rețetă…" value="${esc(mnQ)}"><div class="mnrl">${L.map(r=>{const[h,n]=mnCov(r);return`<button class="mnrc" data-mnpick="${r.id}"><span class="mne">${r.e}</span><span><b>${esc(r.n)}</b><small>${r.t} min · ai ${h}/${n} ingrediente${r.lib?'':' · rețeta ta'}</small></span>${r.tg.includes('greu')?'<span class="mb r">greu</span>':r.tg.includes('peste')?'<span class="mb bl">pește</span>':r.tg.includes('usor')?'<span class="mb g">ușor</span>':''}</button>`}).join('')||'<div class="empty">Nicio rețetă.</div>'}</div></div>`}
function mnRetV(){const q=mnN(mnQ),F=mnF;let L=mnAll().filter(r=>(!q||mnN(r.n).includes(q)||r.ing.some(i=>mnN(i.n).includes(q))));
 if(F==='acum')L=L.filter(r=>{const[h,n]=mnCov(r);return n-h<=1});else if(F==='rapid')L=L.filter(r=>r.t<=20);else if(F==='mine')L=L.filter(r=>!r.lib);else if(F)L=L.filter(r=>r.tg.includes(F)||r.sl.includes(F));
 L.sort((a,b)=>{const ca=mnCov(a),cb=mnCov(b);return cb[0]/cb[1]-ca[0]/ca[1]});
 return`${mnSeg()}<div class="card"><input class="lsrch" id="mnq" type="search" placeholder="🔍 Caută rețetă sau ingredient…" value="${esc(mnQ)}"><div class="ftg" style="margin-top:8px">${[['','Toate'],['acum','👩‍🍳 Poți găti acum'],['usor','Ușoare'],['post','Post'],['peste','Pește'],['rapid','Sub 20 min'],['mic','Mic dejun'],['cina','Cină'],['mine','Ale mele']].map(([k,n])=>`<button class="${F===k?'on':''}" data-mnf="${k}">${n}</button>`).join('')}</div></div>
 <button class="btn w" data-mnnew>＋ Rețeta mea</button><div class="card mnrl">${L.map(r=>{const[h,n]=mnCov(r);return`<button class="mnrc" data-mnrec="${r.id}"><span class="mne">${r.e}</span><span><b>${esc(r.n)}</b><small>${r.t} min · ${r.p} porții · ${n-h===0?'ai tot':n-h===1?'lipsește: '+esc(r.ing.find(i=>!mnHas(i.n)).n):'lipsesc '+(n-h)}</small></span>${r.tg.includes('greu')?'<span class="mb r">greu</span>':r.tg.includes('usor')?'<span class="mb g">ușor</span>':r.tg.includes('post')?'<span class="mb bl">post</span>':''}</button>`}).join('')||'<div class="empty">Nicio rețetă găsită.</div>'}</div><small class="mu">${RCP.length} rețete incluse + ${MN().my.length} ale tale. Sunt sugestii generale, nu diete medicale.</small>`}
function mnRecV(){const r=mnGet(mnR);if(!r){mnV='ret';return mnRetV()}const[h,n]=mnCov(r),pers=MN().set.pers||1;
 return`${mnSeg()}<div class="card"><button class="btn s m" data-mnback>‹ Înapoi</button><div class="mnhero">${r.e}</div><h2 style="font-size:21px;margin:6px 0 4px">${esc(r.n)}</h2><div class="ftg"><span class="mb">⏱ ${r.t} min</span><span class="mb">👤 ${r.p} porții${pers!==r.p?' (tu gătești pentru '+pers+')':''}</span>${r.tg.map(t=>{const g=MTG.find(x=>x[0]===t);return g?`<span class="mb ${g[2]}">${g[1]}</span>`:''}).join('')}</div></div>
 <div class="card"><h2 style="display:flex;justify-content:space-between"><span>Ingrediente</span><small class="mu">${h} din ${n} acasă</small></h2>${r.ing.map(i=>{const ok=mnHas(i.n);return`<button class="mnck${ok?' on':' miss'}" data-mnpan="${esc(i.n)}"><i>${ok?'✓':''}</i><span>${esc(i.n)}</span><b>${esc(i.q)}</b></button>`}).join('')}<small class="mu">Bifează ce ai acasă (se ține minte în Cămară).</small>${n-h?`<button class="btn s w" data-mnmiss style="margin-top:8px">🛒 Pune cele ${n-h} lipsă pe lista de cumpărături</button>`:''}</div>
 <div class="card"><h2>Mod de preparare</h2>${r.st.map((x,i)=>`<div class="mnst"><b>${i+1}</b><span>${esc(x)}</span></div>`).join('')}</div>
 <div class="card"><h2>Pune în plan</h2><div class="form"><label>Ziua<input type="date" id="mnpd" value="${today()}"></label><label>Masa<select id="mnps">${MSL.filter(([s])=>r.sl.includes(s)||true).map(([s,n2])=>`<option value="${s}" ${r.sl[0]===s?'selected':''}>${n2}</option>`).join('')}</select></label><button type="button" class="btn s w" data-mnaddp>📅 Pune în plan</button></div></div>
 <button class="btn w" data-mncook>✓ Am gătit-o · trece ca masă</button><div class="acts2" style="margin-top:8px">${r.lib?`<button class="btn s m" data-mncopy>📝 Copiază și modifică</button>`:`<button class="btn s m" data-mnedit>✎ Modifică</button><button class="btn d m" data-mndel>🗑 Șterge</button>`}</div>`}
function mnEditV(){const r=mnEd,row=(i={n:'',q:'',r:'leg'})=>`<div class="mner"><input class="men" placeholder="Ingredient" value="${esc(i.n)}"><input class="meq" placeholder="cât" value="${esc(i.q)}"><select class="mer">${RAI.map(([k,n])=>`<option value="${k}" ${i.r===k?'selected':''}>${n.split(' ')[0]}</option>`).join('')}</select><button type="button" class="btn d" data-merx>✕</button></div>`;
 return`${mnSeg()}<div class="card"><button class="btn s m" data-mnback>‹ Renunță</button><h2 style="margin:10px 0">${r.id?'Modifică rețeta':'Rețetă nouă'}</h2><div class="form" id="mnef"><label class="w">Nume<input name="n" value="${esc(r.n)}"></label><label>Emoji<input name="e" value="${esc(r.e)}" maxlength="4"></label><label>Minute<input name="t" type="number" value="${r.t}"></label><label>Porții<input name="p" type="number" value="${r.p}"></label>
 <div class="w"><small class="mu">Pentru</small><div class="ftg">${MSL.concat([['gust','Gustare']]).map(([k,n])=>`<button type="button" class="${r.sl.includes(k)?'on':''}" data-mesl="${k}">${n}</button>`).join('')}</div></div>
 <div class="w"><small class="mu">Etichete</small><div class="ftg">${MTG.map(([k,n])=>`<button type="button" class="${r.tg.includes(k)?'on':''}" data-metg="${k}">${n}</button>`).join('')}</div></div>
 <div class="w"><small class="mu">Ingrediente</small><div id="mner">${r.ing.map(row).join('')}</div><button type="button" class="btn s m" data-mera>＋ ingredient</button></div>
 <label class="w">Pași (câte unul pe rând)<textarea name="st" rows="6">${esc(r.st.join('\n'))}</textarea></label><button type="button" class="btn w" data-mesave>Salvează rețeta</button></div></div>`}
function mnReadEd(){const f=document.getElementById('mnef');if(!f||!mnEd)return;const g=n=>f.querySelector(`[name=${n}]`).value;mnEd.n=g('n').trim();mnEd.e=g('e').trim()||'🍽';mnEd.t=Math.max(1,+g('t')||20);mnEd.p=Math.max(1,+g('p')||2);mnEd.st=g('st').split('\n').map(x=>x.trim()).filter(Boolean);mnEd.ing=[...f.querySelectorAll('.mner')].map(x=>({n:x.querySelector('.men').value.trim(),q:x.querySelector('.meq').value.trim(),r:x.querySelector('.mer').value})).filter(i=>i.n)}
function mnShopItems(){if(!mnW)mnW=mnWk(today());mnFill(false);const m=MN(),t=today(),A={};mnDays().filter(d=>d>=t).forEach(d=>MSL.forEach(([s])=>{const e=(m.plan[d]||{})[s];if(!e||!e.rid||e.left)return;const r=mnGet(e.rid);if(!r)return;r.ing.forEach(i=>{if(mnHas(i.n))return;const k=mnN(i.n);if(m.shopHide[k])return;const a=A[k]=A[k]||{k,n:i.n,q:[],r:i.r||'alt',src:new Set(),auto:1};a.q.push(i.q);a.src.add(r.n)})}));
 m.shopX.forEach(x=>{const k=mnN(x.n);if(A[k]){A[k].xid=x.id;if(x.q)A[k].q.push(x.q);return}A[k]={k,n:x.n,q:[x.q].filter(Boolean),r:x.r||'alt',src:new Set(),id:x.id}});return Object.values(A).map(a=>({...a,qs:mnQty(a.q)}))}
function mnQty(Q){const fr={'½':.5,'¼':.25,'¾':.75},S={},o=[];Q.forEach(q=>{const m=String(q).trim().match(/^([\d.,]+|½|¼|¾)\s*(.*)$/);if(!m){if(q&&!o.includes(q))o.push(q);return}const n=fr[m[1]]!=null?fr[m[1]]:parseFloat(m[1].replace(',','.')),u=m[2].trim()||'buc';S[u]=(S[u]||0)+n});
 return[...Object.entries(S).map(([u,n])=>(Math.round(n*100)/100).toLocaleString('ro-RO')+' '+u),...o].join(' + ')}
function mnShopV(){const m=MN(),I=mnShopItems(),dn=I.filter(i=>m.shopDone[i.k]).length;
 return`${mnSeg()}<div class="card"><h2 style="display:flex;justify-content:space-between"><span>🛒 Lista de cumpărături</span><small class="mu">${dn}/${I.length} bifate</small></h2><small class="mu">Din planul săptămânii (fără ce ai în Cămară) + ce adaugi tu.</small>
 ${RAI.map(([k,n])=>{const L=I.filter(i=>i.r===k);return L.length?`<div class="mngrp">${n}</div>${L.map(i=>`<div class="mnck2${m.shopDone[i.k]?' on':''}"><button class="mnckb" data-mnsd="${esc(i.k)}"><i>${m.shopDone[i.k]?'✓':''}</i><span>${esc(i.n)}<small>${esc(i.qs)}${i.src.size?' · '+esc([...i.src].slice(0,2).join(', '))+(i.src.size>2?' +'+(i.src.size-2):''):''}</small></span></button><button class="btn s m" ${i.id?`data-mnsx="${i.id}"`:`data-mnsh="${esc(i.k)}" ${i.xid?`data-mnsx2="${i.xid}"`:''}`} aria-label="Scoate">✕</button></div>`).join('')}`:''}).join('')||'<div class="empty">Lista e goală. Ai tot ce îți trebuie pentru plan. 👍</div>'}
 <div class="mnadd"><input id="mnsn" placeholder="Adaugă produs"><input id="mnsq" placeholder="cât"><select id="mnsr">${RAI.map(([k,n])=>`<option value="${k}">${n.split(' ')[0]}</option>`).join('')}</select><button class="btn m" data-mnsa>＋</button></div></div>
 ${dn?`<button class="btn w" data-mnbuy>🧾 Am cumpărat ${dn} · trece în Buget și în Cămară</button>`:''}${Object.keys(m.shopHide).length?`<button class="btn s w" data-mnunh style="margin-top:8px">Arată din nou produsele scoase (${Object.keys(m.shopHide).length})</button>`:''}`}
function mnPanV(){const m=MN(),P=m.pantry,all=[...new Set([...PDEF,...P])],sug=[];try{const b=JSON.parse(localStorage.getItem('bugetul-meu-v1')||'{}'),lim=addD(today(),-30),known=new Set(mnAll().flatMap(r=>r.ing.map(i=>mnN(i.n))));(b.transactions||[]).filter(t=>t.date>=lim).forEach(t=>(t.items||[]).forEach(i=>{const k=mnN(i.n);if(k&&!mnHas(i.n)&&[...known].some(x=>x===k||x.startsWith(k)||k.startsWith(x))&&!sug.includes(i.n))sug.push(i.n)}))}catch(e){}
 const cook=mnAll().filter(r=>{const[h,n]=mnCov(r);return n-h<=1}).slice(0,8);
 return`${mnSeg()}<div class="card"><h2 style="display:flex;justify-content:space-between"><span>🥫 Cămara mea</span><small class="mu">${P.length} produse</small></h2><small class="mu">Atinge ce ai acasă. Se ține minte și se folosește la plan și la lista de cumpărături.</small><div class="ftg" style="margin-top:8px">${all.map(n=>`<button class="${P.includes(n)?'on':''}" data-mnpan="${esc(n)}">${esc(n)}</button>`).join('')}</div>
 <div class="mnadd"><input id="mnpn" placeholder="Alt produs (ex. Ciuperci)"><button class="btn m" data-mnpa>＋</button></div>${P.length?`<button class="btn s m" data-mnpclr style="margin-top:6px">S-a terminat tot · golește</button>`:''}</div>
 ${sug.length?`<div class="card"><h2>🧾 Cumpărate recent (din Buget)</h2><div class="ftg">${sug.slice(0,14).map(n=>`<button data-mnpan="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div></div>`:''}
 <div class="card"><h2>👩‍🍳 Poți găti acum</h2>${cook.map(r=>{const[h,n]=mnCov(r);return`<button class="mnrc" data-mnrec="${r.id}"><span class="mne">${r.e}</span><span><b>${esc(r.n)}</b><small>${n===h?'ai tot':'lipsește: '+esc(r.ing.find(i=>!mnHas(i.n)).n)} · ${r.t} min</small></span>${r.tg.includes('usor')?'<span class="mb g">ușor</span>':''}</button>`}).join('')||'<div class="empty">Bifează mai multe produse ca să vezi ce poți găti.</div>'}</div>`}
V.menu=()=>{if(!P())return onboard();return mnV==='slot'&&mnSlot?mnSlotV():mnV==='ret'?mnRetV():mnV==='rec'?mnRecV():mnV==='redit'&&mnEd?mnEditV():mnV==='shop'?mnShopV():mnV==='pan'?mnPanV():mnPlanV()};
function mnToggleP(n){const m=MN(),i=m.pantry.findIndex(x=>mnN(x)===mnN(n));if(i>=0)m.pantry.splice(i,1);else m.pantry.push(n)}
function mnCook(r,d,s){const t=d===today()?nowT():({mic:'08:00',pranz:'13:00',cina:'19:00'})[s]||'13:00';data.life.push({id:id(),pid,k:'food',date:d,time:t,mt:s,txt:r?r.n:'',items:r?r.ing.filter(i=>i.r!=='cond').map(i=>({n:i.n,q:i.q})):[],tags:r?(r.tg.includes('greu')?['gras','sare']:r.tg.includes('usor')?['usor']:[]):[],feel:'',rid:r&&r.id})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mnv],[data-mnw],[data-mns],[data-mnregen],[data-mnpers],[data-mnpost],[data-mnrec],[data-mnate],[data-mnnext],[data-mnfix],[data-mnclr],[data-mnown],[data-mnpick],[data-mnf],[data-mnnew],[data-mnback],[data-mnpan],[data-mnmiss],[data-mnaddp],[data-mncook],[data-mncopy],[data-mnedit],[data-mndel],[data-mesl],[data-metg],[data-mera],[data-merx],[data-mesave],[data-mnsd],[data-mnsx],[data-mnsh],[data-mnsa],[data-mnbuy],[data-mnunh],[data-mnpa],[data-mnpclr]');if(!b||tab!=='menu')return;const d=b.dataset,m=MN();
 const go=v=>{mnV=v;render();scrollTo(0,0)};
 if(d.mnv){mnQ='';go(d.mnv);return}if(d.mnw){mnW=addD(mnW,+d.mnw);render();return}if(d.mns){mnSlot=d.mns.split('|');mnQ='';go('slot');return}
 if('mnregen'in d){m.seed++;mnFill(true);mnDays().forEach(x=>{const P=m.plan[x];if(P)MSL.forEach(([s])=>{if(P[s]&&!P[s].fixed)P[s].fixed=1})});save();toast('Săptămână propusă. O poți schimba oricând.');return}
 if(d.mnpers){m.set.pers=+d.mnpers;save();return}if(d.mnpost!=null){const i=+d.mnpost,p=m.set.post=m.set.post||[];p.includes(i)?p.splice(p.indexOf(i),1):p.push(i);save();return}
 if(d.mnrec){mnR=d.mnrec;mnBack=mnV;go('rec');return}if('mnback'in d){go(mnBack&&mnBack!=='rec'&&mnBack!=='redit'?mnBack:'ret');return}
 if(d.mnf!=null){mnF=d.mnf;render();return}
 if(mnSlot&&mnV==='slot'){const[dd,s]=mnSlot,PP=m.plan[dd]=m.plan[dd]||{};
  if('mnate'in d){const x=PP[s];mnCook(x&&x.rid?mnGet(x.rid):null,dd,s);if(x&&!x.rid){const l=data.life[data.life.length-1];l.txt=x.txt;l.tags=[x.heavy&&'gras',x.salt&&'sare'].filter(Boolean)}save();toast('Trecut în jurnalul de mâncare');go('plan');return}
  if('mnnext'in d){const x=PP[s];if(!x)return;const nd=addD(dd,1);(m.plan[nd]=m.plan[nd]||{})[s]={...x,fixed:1,left:1};x.fixed=1;save();toast('Pus și pe '+fmtD(nd)+' (rămas)');go('plan');return}
  if('mnfix'in d){PP[s].fixed=1;save();go('plan');return}if('mnclr'in d){delete PP[s];save();go('plan');return}
  if('mnown'in d){const tx=document.getElementById('mntx').value.trim();if(!tx)return alert('Scrie ce gătești.');const hv=document.getElementById('mnhv').checked,sl=document.getElementById('mnsl').checked,nz=+document.getElementById('mndz').value;for(let i=0;i<nz;i++){const nd=addD(dd,i);(m.plan[nd]=m.plan[nd]||{})[s]={txt:tx,heavy:hv,salt:sl,fixed:1,...(i?{left:1}:{})}}mnFill(false);save();toast(nz>1?'Pus pe '+nz+' zile':'Pus în plan');go('plan');return}
  if(d.mnpick){PP[s]={rid:d.mnpick,fixed:1};save();go('plan');return}}
 if(d.mnpan){mnToggleP(d.mnpan);save();return}
 if('mnpa'in d){const v=document.getElementById('mnpn').value.trim();if(v&&!mnHas(v))m.pantry.push(v);save();return}if('mnpclr'in d){if(confirm('Golești cămara?')){m.pantry=[];save()}return}
 const r=mnGet(mnR);
 if('mnmiss'in d&&r){let n=0;r.ing.filter(i=>!mnHas(i.n)).forEach(i=>{const k=mnN(i.n);delete m.shopHide[k];if(!m.shopX.some(x=>mnN(x.n)===k)){m.shopX.push({id:id(),n:i.n,q:i.q,r:i.r});n++}});save();toast(n+' produse puse pe listă');return}
 if('mnaddp'in d&&r){const dd=document.getElementById('mnpd').value||today(),s=document.getElementById('mnps').value;(m.plan[dd]=m.plan[dd]||{})[s]={rid:r.id,fixed:1};save();toast('Pus în plan: '+fmtD(dd));return}
 if('mncook'in d&&r){const h=+nowT().slice(0,2);mnCook(r,today(),h<11?'mic':h<17?'pranz':'cina');save();toast('Trecut în jurnalul de mâncare');return}
 if('mncopy'in d&&r){mnEd={...JSON.parse(JSON.stringify(r)),id:'',lib:0,n:r.n+' (a mea)'};go('redit');return}
 if('mnedit'in d&&r){mnEd=JSON.parse(JSON.stringify(r));go('redit');return}
 if('mndel'in d&&r){if(!confirm('Ștergi rețeta „'+r.n+'”?'))return;m.my=m.my.filter(x=>x.id!==r.id);save();go('ret');return}
 if('mnnew'in d){mnEd={id:'',n:'',e:'🍽',sl:['pranz'],t:30,p:2,tg:[],ing:[{n:'',q:'',r:'leg'}],st:[],lib:0};mnBack='ret';go('redit');return}
 if(mnV==='redit'&&mnEd){mnReadEd();if(d.mesl){const i=mnEd.sl.indexOf(d.mesl);i<0?mnEd.sl.push(d.mesl):mnEd.sl.splice(i,1);render();return}if(d.metg){const i=mnEd.tg.indexOf(d.metg);i<0?mnEd.tg.push(d.metg):mnEd.tg.splice(i,1);render();return}
  if('mera'in d){mnEd.ing.push({n:'',q:'',r:'leg'});render();const L=document.querySelectorAll('.men');if(L.length)L[L.length-1].focus();return}
  if('merx'in d){const rows=[...document.querySelectorAll('#mner .mner')],k=rows.indexOf(b.closest('.mner'));mnReadEd();if(k>=0)mnEd.ing.splice(k,1);render();return}
  if('mesave'in d){if(!mnEd.n)return alert('Scrie numele rețetei.');if(!mnEd.sl.length)mnEd.sl=['pranz'];if(mnEd.id){const i=m.my.findIndex(x=>x.id===mnEd.id);if(i>=0)m.my[i]=mnEd}else{mnEd.id='u'+id();m.my.push(mnEd)}mnR=mnEd.id;mnEd=null;save();toast('Rețetă salvată');mnBack='ret';go('rec');return}}
 if(d.mnsd){m.shopDone[d.mnsd]=!m.shopDone[d.mnsd];if(!m.shopDone[d.mnsd])delete m.shopDone[d.mnsd];save();return}
 if(d.mnsx){m.shopX=m.shopX.filter(x=>x.id!==d.mnsx);save();return}if(d.mnsh){m.shopHide[d.mnsh]=1;if(b.dataset.mnsx2)m.shopX=m.shopX.filter(x=>x.id!==b.dataset.mnsx2);save();return}if('mnunh'in d){m.shopHide={};save();return}
 if('mnsa'in d){const n=document.getElementById('mnsn').value.trim();if(!n)return;m.shopX.push({id:id(),n,q:document.getElementById('mnsq').value.trim(),r:document.getElementById('mnsr').value});save();return}
 if('mnbuy'in d){const I=mnShopItems().filter(i=>m.shopDone[i.k]);if(!I.length)return;I.forEach(i=>{if(!mnHas(i.n))m.pantry.push(i.n);delete m.shopDone[i.k];if(i.id||i.xid)m.shopX=m.shopX.filter(x=>x.id!==i.id&&x.id!==i.xid)});save();
  try{localStorage.setItem('am-pending-buy',JSON.stringify({items:I.map(i=>i.n),at:Date.now()}));const pd=parent&&parent!==window?parent.document:null;if(pd){const a=pd.createElement('button');a.dataset.nv='b:add';a.hidden=true;pd.body.appendChild(a);a.click();a.remove()}else toast('Produsele au intrat în Cămară. Deschide Buget → Cheltuială.')}catch(x){toast('Produsele au intrat în Cămară.')}return}
});
let mnBack='ret';
document.addEventListener('input',e=>{if(e.target.id==='mnq'&&tab==='menu'){mnQ=e.target.value;const p=e.target.selectionStart;render();const i=document.getElementById('mnq');if(i){i.focus();try{i.setSelectionRange(p,p)}catch(_){}}}});
;(()=>{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready&&r.food){try{const m=MN(),P=m.plan[today()]||{};r.food.plan=MSL.map(([s,n])=>P[s]?n+': '+mnEntryName(P[s]).replace(/^✏️ /,''):'').filter(Boolean)}catch(e){}}return r}})();

/* ===== src/food2.js ===== */
/* Mâncare + Meniu unite: stil B (liste iPhone) + D (cronologie cu farfurii) */
let fzSel='';
const FZE={mic:'🥣',pranz:'🍲',cina:'🍽',gust:'🍎',bau:'🥤'},FZC={mic:'#f59e0b',pranz:'#6366f1',cina:'#0ea5e9',gust:'#ec4899',bau:'#06b6d4'},FZT={mic:'08:00',pranz:'13:00',cina:'19:00'};
function fzShopN(){try{return mnShopItems().filter(i=>!MN().shopDone[i.k]).length}catch(e){return 0}}
function fzSeg(a){const n=fzShopN();return`<div class="fzseg">${[['azi','Azi'],['sapt','Săptămâna'],['frig','Frigider'],['ret','Rețete'],['shop','🛒'+(n?' '+n:'')]].map(([k,l])=>`<button class="${a===k?'on':''}" data-fz="${k}">${l}</button>`).join('')}</div>`}
mnSeg=function(){return fzSeg(mnV==='shop'?'shop':mnV==='pan'?'frig':mnV==='ret'||mnV==='rec'||mnV==='redit'?'ret':'sapt')};
/* ---- termen de consum ---- */
const FZD={carne:2,lact:5,leg:7};
function fzRai(n){const k=mnN(n);for(const r of mnAll())for(const i of r.ing)if(mnN(i.n)===k)return i.r||'alt';if(/lapte|iaurt|branz|telemea|ou|smantan|unt|kefir|cascaval/.test(k))return'lact';if(/pui|curcan|porc|vita|peste|macrou|somon|carnat|sunca|parizer|ton/.test(k))return'carne';if(/ulei|orez|paste|faina|malai|fasole|linte|naut|ovaz|zahar|conserv|bulion|pasat/.test(k))return'cam';if(/piper|boia|cimbru|dafin|rozmarin|sare|oregano/.test(k))return'cond';return'leg'}
function fzExp(){const m=MN();m.exp=m.exp||{};return m.exp}
function fzDays(n){const e=fzExp()[mnN(n)];if(!e)return null;return Math.round((new Date(e+'T12:00')-new Date(today()+'T12:00'))/864e5)}
function fzBadge(n){const d=fzDays(n);if(d==null)return'';const c=d<=0?'r':d<=2?'y':'g';return`<small class="fzx ${c}">${d<0?'expirat':d===0?'azi':d===1?'mâine':d+' zile'}</small>`}
const _tog=mnToggleP;mnToggleP=function(n){const had=mnHas(n);_tog(n);const k=mnN(n),E=fzExp();if(!had){const r=fzRai(n);if(FZD[r]&&!E[k])E[k]=addD(today(),FZD[r])}else delete E[k]};
function fzSoon(){return MN().pantry.filter(n=>{const d=fzDays(n);return d!=null&&d<=2})}
/* ---- AZI ---- */
function fzPlate(e,big){return`<div class="fzp${big?' b':''}">${e}</div>`}
function fzMealRow(m){const op=fOpen===m.id,r=m.rid&&mnGet(m.rid),em=r?r.e:FZE[m.mt]||'🍽',c=fBad(m)>=2?'#dc2626':fBad(m)===1?'#f59e0b':'#16a34a';
 const it=(m.items||[]).map(i=>esc(i.n)+(i.q?' '+esc(i.q):'')).join(' · '),dk=(m.drinks||[]).map(i=>esc(i.n)+(i.q?' '+esc(i.q):'')).join(' · ');
 return`<div class="fzi" style="--c:${c}"><button class="fzh" data-fop="${esc(m.id)}">${fzPlate(em)}<span class="fzm"><em>${esc(m.time||'')} · ${fName(m.mt)} ✓</em><b>${esc(m.txt||fName(m.mt))}</b>${it&&!op?`<small>🧾 ${it}</small>`:''}${dk&&!op?`<small>🥤 ${dk}</small>`:''}${(m.tags||[]).length?`<span class="fchs">${fChips(m)}</span>`:''}</span><i class="fzar">${op?'▾':'›'}</i></button>
 ${op?`<div class="fzdet">${(m.items||[]).length?`<h4>🧾 Produse</h4>${m.items.map(i=>`<div class="fzl"><span>${esc(i.n)}</span><b>${esc(i.q||'')}</b></div>`).join('')}`:''}${(m.drinks||[]).length?`<h4>🥤 Băuturi · ${fMl(m)} ml</h4>${m.drinks.map(i=>`<div class="fzl"><span>${esc(i.n)}</span><b>${esc(i.q||'')}</b></div>`).join('')}`:''}${m.ph?`<img class="fph" src="${m.ph}" alt="Poza mesei">`:''}${fPills(m)?`<div class="fchs" style="margin-top:6px">${fPills(m)}</div>`:''}
 <div class="fzbt fzb36"><button class="btn m" data-fed="${esc(m.id)}">✎ Modifică</button><button class="btn m" data-fagain="${esc(m.id)}">↻ Din nou</button><button class="btn m fzmo" data-fzmore="${esc(m.id)}" aria-label="Mai mult">⋯</button></div></div>`:''}</div>`}
function fzPlanRow(d,s,e){const r=e.rid&&mnGet(e.rid),em=r?r.e:'✏️',nm=r?r.n:e.txt,cv=r?mnCov(r):null;
 return`<div class="fzi ghost" style="--c:${FZC[s]}">${fzPlate(em)}<span class="fzm"><em>${fName(s)} · din plan · când vrei</em><b>${esc(nm)}${e.left?' <small class="mu">(rămas)</small>':''}</b>${cv?`<small>${cv[1]-cv[0]?'lipsesc '+(cv[1]-cv[0])+': '+esc(r.ing.filter(i=>!mnHas(i.n)).map(i=>i.n).slice(0,2).join(', ')):'ai tot acasă'} · ${r.t} min</small>`:''}<span class="fzbt"><button class="btn m" data-fzate="${d}|${s}">✓ Am mâncat</button>${r?`<button class="btn s m" data-fzrec="${r.id}">📖 Rețeta</button>`:''}<button class="btn s m" data-fzalt="${d}|${s}">Altceva</button></span></span></div>`}
function fzWeek(d){const w=mnWk(d),t=today(),WD=['L','Ma','Mi','J','V','S','D'];return`<div class="fzwk"><button class="fzwn" data-fday="${addD(d,-7)}">‹</button>${[...Array(7)].map((_,i)=>{const x=addD(w,i),M=fMeals(x).filter(m=>m.mt!=='bau'),n=M.reduce((s,m)=>s+fBad(m),0);return`<button class="${x===d?'on':''}${x===t?' tdy':''}" data-fday="${x}" ${x>addD(t,6)?'disabled':''}>${WD[i]}<b>${+x.slice(8)}</b><i style="background:${M.length?fCol(Math.min(2,n)):'transparent'}"></i></button>`}).join('')}<button class="fzwn" data-fday="${addD(d,7)}">›</button></div>`}
function fDayV2(){const d=fDay||today(),t=today(),M=fMeals(d).sort((a,b)=>(a.time||'').localeCompare(b.time||'')),ME=M.filter(m=>m.mt!=='bau'),ml=M.reduce((s,m)=>s+fMl(m),0)+fDrinks(d).reduce((s,m)=>s+m.ml,0),salt=ME.filter(m=>(m.tags||[]).includes('sare')).length;
 let P={};try{if(!mnW||mnWk(d)!==mnW)mnW=mnWk(d);mnFill(false);P=MN().plan[d]||{}}catch(e){}
 const items=[...ME.map(m=>({t:m.time||'',h:fzMealRow(m)}))];if(d>=t)MSL.forEach(([s])=>{const e=P[s];if(!e)return;if(ME.some(m=>m.mt===s))return;items.push({t:'99:'+MSL.findIndex(x=>x[0]===s),h:fzPlanRow(d,s,e)})});items.sort((a,b)=>a.t.localeCompare(b.t));
 const bp=data.bp.filter(x=>x.pid===pid&&x.date===d).slice(-1)[0],hr=+nowT().slice(0,2),wr=d===t&&hr>=13&&ml<(hr>=19?1500:hr>=16?1200:800);
 const T=fTpl(),fav=T.length?`<div class="fzg"><div class="fzgh">⭐ Mese preferate</div><div class="ftg" style="padding:10px 12px">${T.map((x,i)=>`<button data-ftpl="${i}">${esc(x.name||x.txt)}</button>`).join('')}</div></div>`:'';
 const sn=fzSoon(),sh=fzShopN(),wkN=Object.keys(MN().plan).filter(x=>x>=mnWk(t)&&x<=addD(mnWk(t),6)&&Object.keys(MN().plan[x]).length).length;
 const lnk=[['📅','#5856d6','Săptămâna',wkN+' zile planificate','sapt'],['🧊','#0ea5e9','Frigider',sn.length?sn.length+' expiră curând: '+sn.slice(0,2).join(', '):MN().pantry.length+' produse','frig'],['🛒','#ff2d55','Cumpărături',sh?sh+' produse de luat':'lista e goală','shop'],['📖','#34c759','Rețete',mnAll().length+' rețete','ret'],['📊','#ff9500','Analiza săptămânii','sare, alcool, tensiune','an']];
 return`${fzSeg('azi')}${fzWeek(d)}
 <div class="f34sum">${[[ME.length,ME.length===1?'masă':'mese',Math.min(1,ME.length/3),'#16a34a'],[ml>=1000?(ml/1000).toLocaleString('ro-RO',{maximumFractionDigits:1})+' l':ml+' ml','din 2 l apă',Math.min(1,ml/2000),'#0ea5e9'],[bp?bp.sys+'/'+bp.dia:'—',bp?'tensiune':'fără tensiune',bp?1:0,bp?(bp.sys>=140||bp.dia>=90?'#ef4444':bp.sys>=130||bp.dia>=85?'#f59e0b':'#16a34a'):'#cbd5e1']].map(([v,l,p,c])=>`<div><span class="f34rg" style="--c:${c};--p:${Math.round(p*100)}%"></span><b>${v}</b><small>${l}</small></div>`).join('')}</div>${salt?`<div class="f34salt">🧂 ${salt} ${salt===1?'masă sărată':'mese sărate'} azi</div>`:''}
 ${wr?`<div class="warn fwr">💧 Ai băut doar <b>${ml.toLocaleString('ro-RO')} ml</b> azi. <button class="btn s m" data-fwq="250">+250 ml apă</button></div>`:''}
 ${d===t&&typeof ck34Sec==='function'?ck34Sec():''}
 <div class="fzgt">${d===t?'Azi':fmtD(d)} <span>${ME.length?ME.length+(ME.length===1?' masă':' mese'):''}</span></div>
 ${items.length?`<div class="fztl f34tl">${items.map(x=>x.h).join('')}</div>`:`<div class="f34emp">Nimic trecut${d===t?' azi':''} încă.</div>`}
 <div class="f34qa"><button data-fadd><i>🍽</i>Am mâncat</button><button data-ckadd><i>🍲</i>Am gătit</button><button data-fwq="250"><i>💧</i>＋250 ml</button></div><button class="btn s w cs-new" data-mgo>📋 Meniu pe 3 zile · listă automată</button>${d>=t?fzIdeasV(d):''}
 ${d===t&&hr>=15&&!ME.some(m=>m.mt==='cina')?fTipsCard():''}${fav}
 <div class="fzgt">Meniu și frigider</div><div class="fzg">${lnk.map(([i,c,n,s,k])=>`<button class="fzr" data-fz="${k}"><span class="fzic" style="background:${c}">${i}</span><span><b>${n}</b><small>${esc(s)}</small></span><i>›</i></button>`).join('')}</div>`}
V.food=()=>{if(!P())return onboard();if(!fDay)fDay=today();return fView==='drink'&&fDr?fDrinkV():fView==='add'&&fF?fAddV():fView==='week'?fzSeg('azi')+fWeekV():fDayV2()};
/* ---- FRIGIDER ---- */
mnPanV=function(){const m=MN(),P=m.pantry,sel=fzSel,sug=[];try{const b=JSON.parse(localStorage.getItem('bugetul-meu-v1')||'{}'),lim=addD(today(),-30);(b.transactions||[]).filter(t=>t.date>=lim).forEach(t=>(t.items||[]).forEach(i=>{if(i.n&&i.n.length<30&&!mnHas(i.n)&&!sug.includes(i.n))sug.push(i.n)}))}catch(e){}
 const G={};P.forEach(n=>{const r=fzRai(n);(G[r]=G[r]||[]).push(n)});Object.values(G).forEach(a=>a.sort((x,y)=>(fzDays(x)??99)-(fzDays(y)??99)));
 const soon=fzSoon(),score=r=>{const[h,n]=mnCov(r),ex=r.ing.filter(i=>soon.some(s=>mnN(s)===mnN(i.n))).length;return h/n*4+ex*3},cook=mnAll().filter(r=>{const[h,n]=mnCov(r);return n-h<=1}).sort((a,b)=>score(b)-score(a)).slice(0,6);
 const shelf=[['lact','🥛 Lactate și ouă'],['carne','🍗 Carne și pește'],['leg','🥬 Legume și fructe'],['cam','🥫 Cămară'],['cond','🌿 Condimente'],['alt','📦 Altele']];
 return`${mnSeg()}<div class="fzsum"><div><b>${P.length}</b><small>produse</small></div><div><b class="${soon.length?'er':'ok'}">${soon.length}</b><small>expiră curând</small></div><div><b>${cook.length}</b><small>rețete posibile</small></div></div>
 <div class="fzgt">🧊 Frigider și cămară <span>atinge un produs</span></div><div class="fzfr">${shelf.filter(([k])=>G[k]).map(([k,n])=>`<div class="fzsh"><div class="fzsl">${n}</div><div class="ftg">${G[k].map(x=>`<button class="fzit${sel===x?' on':''}" data-fzsel="${esc(x)}">${esc(x)} ${fzBadge(x)}</button>`).join('')}</div></div>`).join('')||'<div class="empty">Frigiderul e gol. Adaugă ce ai.</div>'}</div>
 ${sel&&P.includes(sel)?`<div class="fzg fzed"><div class="fzgh">${esc(sel)}</div><div class="fzer"><label>Expiră la<input type="date" id="fzexp" value="${fzExp()[mnN(sel)]||''}"></label><button class="btn s m" data-fzexps>Salvează</button><button class="btn d m" data-fzdone="${esc(sel)}">S-a terminat</button></div></div>`:''}
 <div class="fzg"><div class="mnadd" style="padding:10px 12px;margin:0"><input id="mnpn" placeholder="Adaugă produs (ex. Ciuperci)"><button class="btn m" data-mnpa>＋</button></div>
 <div class="fzgh" style="border-top:1px solid var(--ln)">Obișnuite (atinge ca să adaugi)</div><div class="ftg" style="padding:8px 12px 12px">${PDEF.filter(x=>!P.includes(x)).slice(0,24).map(n=>`<button data-mnpan="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div>
 ${sug.length?`<div class="fzgh" style="border-top:1px solid var(--ln)">🧾 Cumpărate recent (Buget)</div><div class="ftg" style="padding:8px 12px 12px">${sug.slice(0,14).map(n=>`<button data-mnpan="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div>`:''}</div>
 <div class="fzgt">👩‍🍳 Poți găti din ce ai <span>întâi ce expiră</span></div><div class="fzg">${cook.map(r=>{const[h,n]=mnCov(r),ex=r.ing.filter(i=>soon.some(s=>mnN(s)===mnN(i.n))).map(i=>i.n);return`<button class="fzr" data-mnrec="${r.id}">${fzPlate(r.e)}<span><b>${esc(r.n)}</b><small>${ex.length?'folosește '+esc(ex.join(', '))+' · ':''}${n===h?'ai tot':'lipsește: '+esc(r.ing.find(i=>!mnHas(i.n)).n)} · ${r.t} min</small></span><em class="fzpc ${n===h?'g':'y'}">${Math.round(h/n*100)}%</em></button>`}).join('')||'<div class="empty" style="padding:12px">Adaugă mai multe produse ca să vezi ce poți găti.</div>'}</div>
 <button class="btn w fzbig" data-fz3>✨ Fă-mi meniul pe 3 zile din frigider</button>${P.length?`<button class="btn s w" data-mnpclr style="margin-top:8px">Golește frigiderul</button>`:''}`};
function fz3(){const m=MN(),H=mnHealth(),t=today(),soon=fzSoon(),days=[t,addD(t,1),addD(t,2)],used={};let n=0;
 days.forEach(d=>{const P=m.plan[d]=m.plan[d]||{},post=(m.set.post||[]).includes((new Date(d+'T12:00').getDay()+6)%7);MSL.forEach(([s])=>{if(P[s]&&P[s].fixed)return;if(d===t&&fMeals(d).some(x=>x.mt===s))return;
  let best=null,bs=-1e9;mnAll().forEach(r=>{if(!r.sl.includes(s)||(post&&!r.tg.includes('post')))return;const[h,c]=mnCov(r),ex=r.ing.filter(i=>soon.some(x=>mnN(x)===mnN(i.n))).length;let sc=h/c*6+ex*4+mnRand(r.id+d+s+m.seed);if(r.tg.includes('greu'))sc-=H.htn||H.lip?10:6;if(used[r.id])sc-=8;if(s==='cina'&&r.tg.includes('usor'))sc+=1.5;if(sc>bs){bs=sc;best=r}});
  if(best){P[s]={rid:best.id,fixed:1};used[best.id]=1;n++}})});m.seed++;save();return n}
/* ---- folosește ingredientele la gătit ---- */
function fzUse(r){if(!r)return;const m=MN(),old=[...m.pantry],ex={...fzExp()},rm=r.ing.filter(i=>['carne','lact','leg'].includes(i.r)&&mnHas(i.n)).map(i=>i.n);if(!rm.length)return;
 m.pantry=m.pantry.filter(p=>!rm.some(x=>{const a=mnN(x),b=mnN(p);return a===b||a.includes(b)&&b.length>3||b.includes(a)&&a.length>3}));save();toast('Scos din frigider: '+rm.slice(0,4).join(', ')+(rm.length>4?'…':''),()=>{m.pantry=old;m.exp=ex;save()})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fz],[data-fzate],[data-fzalt],[data-fzrec],[data-fzsel],[data-fzexps],[data-fzdone],[data-fz3],[data-mncook]');if(!b||(tab!=='food'&&tab!=='menu'))return;const d=b.dataset;
 if(d.fz){e.stopImmediatePropagation();const k=d.fz;if(k==='azi'){tab='food';fView='day';fF=null}else if(k==='an'){tab='food';fView='week'}else{tab='menu';mnV={sapt:'plan',frig:'pan',ret:'ret',shop:'shop'}[k];mnQ=''}render();scrollTo(0,0);return}
 if(d.fzate){e.stopImmediatePropagation();const[dd,s]=d.fzate.split('|'),x=(MN().plan[dd]||{})[s];if(!x)return;const r=x.rid&&mnGet(x.rid);mnCook(r||null,dd,s);if(!r){const l=data.life[data.life.length-1];l.txt=x.txt;l.tags=[x.heavy&&'gras',x.salt&&'sare'].filter(Boolean)}save();if(r&&!x.left)fzUse(r);else toast('Trecut ca mâncat');return}
 if(d.fzalt){e.stopImmediatePropagation();mnSlot=d.fzalt.split('|');mnQ='';tab='menu';mnV='slot';render();scrollTo(0,0);return}
 if(d.fzrec){e.stopImmediatePropagation();mnR=d.fzrec;mnBack='ret';tab='menu';mnV='rec';render();scrollTo(0,0);return}
 if(d.fzsel){e.stopImmediatePropagation();fzSel=fzSel===d.fzsel?'':d.fzsel;render();return}
 if('fzexps'in d){e.stopImmediatePropagation();const v=document.getElementById('fzexp').value,E=fzExp();if(v)E[mnN(fzSel)]=v;else delete E[mnN(fzSel)];fzSel='';save();return}
 if(d.fzdone){e.stopImmediatePropagation();mnToggleP(d.fzdone);fzSel='';save();return}
 if('fz3'in d){e.stopImmediatePropagation();const n=fz3();mnV='plan';mnW=mnWk(today());render();scrollTo(0,0);toast(n?'Meniu pe 3 zile făcut din frigider ('+n+' mese)':'Ce ai fixat a rămas; nimic de schimbat');return}
 if('mncook'in d){const r=mnGet(mnR);setTimeout(()=>fzUse(r),50)}},true);

/* ===== src/v718.js ===== */
/* V7.18.0: acțiuni rapide din Acasă (bifare pastile, apă, „am mâncat”) + date suplimentare */
;(()=>{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(!r||!r.ready)return r;try{const t=today(),all=slotsOn(pid,t);
 r.pd={tot:all.length,done:all.filter(s=>state(s)==='taken').length};
 const K={};all.forEach(s=>{K[s.m.name+'|'+s.t]=s.m.id+'|'+s.t+'|'+t});r.pills.forEach(p=>{p.k=K[p.name+'|'+p.time]||''});
 if(r.food){r.food.ml2=(r.food.ml||0)+fDrinks(t).reduce((x,m)=>x+(m.ml||0),0);const P=(MN().plan[t])||{},L=data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.date===t);
  r.food.planK=MSL.filter(([s])=>P[s]&&!L.some(x=>x.mt===s)).map(([s,n])=>({s,n,txt:mnEntryName(P[s]).replace(/^✏️ /,''),k:t+'|'+s}))}
 const tm=addD(t,1);r.tom={appts:data.appts.filter(x=>x.pid===pid&&!x.done&&x.date===tm).map(x=>({title:x.title,time:x.time||''})),pills:slotsOn(pid,tm).length}}catch(e){}return r}})();
window.AGENDA_DO=(k,v)=>{try{if(!P())return false;
 if(k==='take'){(v||[]).forEach(x=>{const s=slotOf(x);if(s)setIntake(s,'taken')});save();render();return true}
 if(k==='water'){data.life.push({id:id(),pid,k:'water',date:today(),time:nowT(),q:+v||250});save();render();return true}
 if(k==='ate'){const[dd,s]=String(v).split('|'),x=(MN().plan[dd]||{})[s];if(!x)return false;const r=x.rid&&mnGet(x.rid);mnCook(r||null,dd,s);if(!r){const l=data.life[data.life.length-1];l.txt=x.txt;l.tags=[x.heavy&&'gras',x.salt&&'sare'].filter(Boolean)}save();if(r&&!x.left&&typeof fzUse==='function')try{fzUse(r)}catch(e){}render();return true}
}catch(e){console.error(e)}return false};
/* Sănătate în stil B+C: antet cu scor + alerte, 4 carduri, scurtături; restul ecranului rămâne */
{const f=V.home;V.home=function(){const h=f.apply(this,arguments);if(!P())return h;try{
 const D=document.createElement('div');D.innerHTML=h;const t=today(),S=healthScore(pid),a=pbp(pid),last=a.slice(-1)[0],ws=bpStats(pbp(pid,addD(t,-6),t),pid),all=slotsOn(pid,t),dn=all.filter(s=>state(s)==='taken').length,ad=adh(pid,addD(t,-29),t),act=wstats(pid,addD(t,-6),t).actMin,ml=data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.date===t).length,P2=(MN().plan[t])||{};
 const ch=[...D.querySelectorAll('.azc .azr')].map(b=>{const sp=b.querySelector('span'),tx=sp?(sp.childNodes[0]||{}).textContent||sp.textContent:b.textContent;return`<button data-azg="${esc(b.dataset.azg||'')}"><i>${(b.querySelector('i')||{}).textContent||'⚠️'}</i>${esc(tx.trim())}</button>`});
 D.querySelectorAll('.azc,.card.sc,.kk,.tiles,.hero,.grid').forEach(e=>e.remove());const td=D.querySelector('.card.today');const tdh=td?td.outerHTML:'';if(td)td.remove();
 const lbl=S.score==null?'':S.score>=85?'Foarte bun':S.score>=70?'Bun':S.score>=50?'De îmbunătățit':'Necesită atenție',cl=x=>x.sys>=140||x.dia>=90?'#ff8a8a':x.sys>=130||x.dia>=85?'#ffd666':'#ffffffcc';
 const rg=(p,tx)=>`<span class="shr" style="--p:${Math.max(0,Math.min(100,Math.round(p)))}%"><b>${tx}</b></span>`,pl=MSL.filter(([s])=>P2[s]).map(([s])=>mnEntryName(P2[s]).replace(/^✏️ /,'').split(/[ ,]/)[0].toLowerCase());
 const top=`<div class="shh"><small>${esc(pname(P()))}</small><h2>${S.score!=null?'Scor '+S.score+' · '+lbl:'Bună, '+esc(P().first||'')}</h2>${ch.length?`<div class="shc">${ch.join('')}</div>`:'<div class="shc ok"><button data-go="rep"><i>✅</i>Nimic de urmărit</button></div>'}</div>
 <div class="shw"><button class="tile s1" data-go="add"><small>❤️ Tensiune</small><b>${last?last.sys+'/'+last.dia:'—/—'}</b><span>${ws.n?'media 7z '+r0(ws.sys)+'/'+r0(ws.dia):last?esc(catOf(last.sys,last.dia).n):'măsoară prima dată'}</span>${a.length>1?`<span class="shs">${a.slice(-7).map(x=>`<i style="height:${Math.max(18,Math.min(100,(x.sys-80)/80*100))}%;background:${cl(x)}"></i>`).join('')}</span>`:''}</button>
 <button class="tile s2" data-go="meds"><small>💊 Pastile azi</small><b>${all.length?dn+' / '+all.length:'—'}</b><span>${ad.exp?'30 zile: '+r0(ad.pct)+'%':'nimic programat'}</span>${all.length?rg(dn/all.length*100,Math.round(dn/all.length*100)+'%'):''}</button>
 <button class="tile s3" data-go="life"><small>🏃 Activitate</small><b>${act} min</b><span>ultimele 7 zile</span></button>
 <button class="tile s4" data-go="food"><small>🍽 Mâncare</small><b>${ml} ${ml===1?'masă':'mese'}</b><span>${pl.length?'plan: '+esc(pl.join(', ')):'azi'}</span></button></div>
 <div class="shq"><button class="tile" data-go="dosar"><i>📁</i>Dosar</button><button class="tile" data-go="rep"><i>📊</i>Rapoarte</button><button data-go="dosar" data-dt="prog"><i>🗓</i>Programări</button><button data-emerg="1"><i>🆘</i>Urgență</button></div>`;
 return top+tdh+D.innerHTML}catch(e){console.error(e);return h}}}
/* V7.19.0: mesele nu au ore fixe — la „Am mâncat” alegi tu ora */
function fzAte(dd,s,tm){const x=(MN().plan[dd]||{})[s];if(!x)return false;const r=x.rid&&mnGet(x.rid);mnCook(r||null,dd,s);const l=data.life[data.life.length-1];if(l&&l.k==='food'){if(tm)l.time=tm;if(!r){l.txt=x.txt;l.tags=[x.heavy&&'gras',x.salt&&'sare'].filter(Boolean)}}save();if(r&&!x.left&&typeof fzUse==='function')try{fzUse(r)}catch(e){}return true}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fzate]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const[dd,s]=b.dataset.fzate.split('|');
 ask('Când ai mâncat?',[{n:'time',l:'Ora',t:'time',v:dd===today()?nowT():''}],v=>{if(fzAte(dd,s,v.time||nowT())){toast('✓ Trecut ca mâncat'+(v.time?' la '+v.time:''));render()}},'Salvează')},true);
{const _d=window.AGENDA_DO;window.AGENDA_DO=(k,v)=>{if(k==='ate'){try{const[dd,s,tm]=String(v).split('|');const ok=fzAte(dd,s,tm);if(ok)render();return ok}catch(e){console.error(e);return false}}return _d(k,v)}}
/* V7.21.0: fără plan automat — doar idei la cerere */
let fzIdea=0;
function fzIdeasV(d){if(!fzIdea)return`<button class="btn s w fzidb" data-fzidea="1">💡 Propune-mi ce să gătesc</button>`;
 const P=MN().plan[d]||{},R=mnAll().filter(r=>r.sl.some(s=>!P[s])).map(r=>{const[h,n]=mnCov(r);return{r,h,n,sc:5*h/Math.max(1,n)+mnRand(r.id+d+fzIdea)*3}}).sort((a,b)=>b.sc-a.sc).slice(0,3);
 return`<div class="fzgt">Idei${d===today()?' pentru azi':' pentru '+fmtD(d)} <span>din ce ai în frigider · doar idei</span></div><div class="fzid">${R.map(({r,h,n})=>`<div class="fzidr"><span class="fzide">${r.e}</span><span class="fzidt"><b>${esc(r.n)}</b><small>${h===n?'ai tot acasă':'lipsesc '+(n-h)}${' · '+r.t+' min'}</small></span><button class="btn s m" data-fzrec="${r.id}">📖</button><button class="btn m fzidp" data-fzidp="${r.id}|${d}">＋ În plan</button></div>`).join('')||'<div class="empty">Nicio idee — toate mesele zilei sunt deja în plan.</div>'}</div>
 <div class="fzidbb"><button class="btn s m" data-fzidea="${fzIdea+1}">🔄 Alte idei</button><button class="btn s m" data-fzidea="0">Ascunde</button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fzidea],[data-fzidp]');if(!b)return;e.stopImmediatePropagation();
 if(b.dataset.fzidea!=null){fzIdea=+b.dataset.fzidea;render();return}
 const[rid,d]=b.dataset.fzidp.split('|'),r=mnGet(rid);if(!r)return;const m=MN(),P=m.plan[d]=m.plan[d]||{},hr=d===today()?+nowT().slice(0,2):0,pref=hr>=16?['cina','pranz','mic']:hr>=11?['pranz','cina','mic']:['mic','pranz','cina'],s=pref.find(x=>r.sl.includes(x)&&!P[x])||pref.find(x=>!P[x]);
 if(!s){toast('Toate mesele zilei sunt deja în plan');return}P[s]={rid,fixed:1};fzIdea=0;save();toast('＋ '+r.n+' · '+fName(s)+' (o poți schimba)');render()},true);
/* curățare o singură dată: scoate mesele puse automat (nefixate, nemâncate) */
let mnCl=0;function mnClean(){if(mnCl||typeof data==='undefined'||!data||!data.settings||!data.life||!pid)return;mnCl=1;try{if(data.settings.mnNoAuto)return;let n=0;Object.entries(data.menu||{}).forEach(([p,m])=>{if(!m||!m.plan)return;Object.entries(m.plan).forEach(([d,P])=>{Object.keys(P).forEach(s=>{const e=P[s];if(e&&!e.fixed&&!data.life.some(x=>x.pid===p&&x.k==='food'&&x.date===d&&x.mt===s)){delete P[s];n++}});if(!Object.keys(P).length)delete m.plan[d]})});data.settings.mnNoAuto=1;save()}catch(e){console.error(e)}}
MN=(_m=>()=>{mnClean();return _m()})(MN);

/* ===== src/cooked.js ===== */
/* V7.22.0: mâncare gătită — pe aragaz / frigider / congelator, cu cât mai ține (ghiduri USDA/FSA) */
const CKK={mancare:['🍲','Mâncare / ciorbă',3],salata:['🥗','Salată cu ouă / maioneză',2],orez:['🍚','Orez, paste',1],peste:['🐟','Pește',3]},CKL={pot:['🔥','pe aragaz'],fridge:['🧊','frigider'],freezer:['❄️','congelator']},LUNI=['ian.','feb.','mar.','apr.','mai','iun.','iul.','aug.','sep.','oct.','nov.','dec.'];
const ckLv=c=>c.lv??1,ckQ=c=>c.bowl?(ckLv(c)>=.99?'bol plin':'~'+(ckLv(c)>=.625?'¾':ckLv(c)>=.375?'½':'¼')+' din bol'):c.por+' '+(c.por===1?'porție':'porții'),ckPor=c=>c.bowl?Math.max(1,Math.round(ckLv(c)*(c.estP||4))):c.por;
function ckList(){const m=MN();m.cooked=m.cooked||[];return m.cooked}
function ckKind(n,ing){n=mnN(n||'');const I=mnN((ing||[]).map(x=>x.n||x).join(' '));if(/salat|boeuf|maionez/.test(n))return'salata';return/orez|pilaf|risotto|paste|spaghete|macaroane|taitei|sushi/.test(n)?'orez':/peste|macrou|somon|hering|ton|pastrav|crap|sardine/.test(n)?'peste':'mancare'}
const ckTs=(d,t)=>new Date(d+'T'+(t||'12:00')+':00').getTime(),ckD=ms=>{const x=new Date(ms);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},ckHM=ms=>{const m=Math.max(0,Math.round(ms/6e4));return m>=60?Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m':m+' min'};
function ckExp(c){const now=Date.now(),t=today();
 if(c.loc==='pot'){const end=c.at+2*36e5,r=end-now;return r>0?{lvl:2,lbl:ckHM(r)+' rămase',end,hint:'Pune-o la frigider în max. 2 ore de la gătit.'}:{lvl:3,lbl:'peste 2 ore la cald',end,hint:'A stat mai mult de 2 ore nerefrigerată — ghidurile spun să o arunci.'}}
 if(c.loc==='freezer'){const end=(c.fzAt||c.at)+90*864e5,x=new Date(end);return{lvl:0,lbl:'până în '+LUNI[x.getMonth()],end}}
 const days=(CKK[c.kind]||CKK.mancare)[2],endD=addD(ckD(c.thawAt||c.at),days),diff=Math.round((new Date(endD)-new Date(t))/864e5);
 return diff<0?{lvl:3,lbl:'a expirat',end:endD,hint:'Trecut de '+days+(days===1?' zi':' zile')+' în frigider — mai bine arunc-o.'}:diff===0?{lvl:2,lbl:'azi ultima zi',end:endD}:diff===1?{lvl:1,lbl:'mai ține 1 zi',end:endD}:{lvl:0,lbl:'mai ține '+diff+' zile',end:endD}}
const CKC=['#16a34a','#d97706','#dc2626','#7f1d1d'];
function ckCard(c){const x=ckExp(c),k=CKK[c.kind]||CKK.mancare,l=CKL[c.loc]||CKL.fridge,d=ckD(c.at),hm=new Date(c.at).toTimeString().slice(0,5),when=d===today()?'azi '+hm:d===addD(today(),-1)?'ieri':fmtD(d).slice(0,5);
 const B=[];if(c.loc==='pot')B.push(`<button class="btn m" data-ckmv="${c.id}|fridge">🧊 Am pus-o în frigider</button>`);if(c.loc!=='freezer'&&x.lvl<3)B.push(`<button class="btn ${c.loc==='pot'?'s ':''}m" data-ckeat="${c.id}">🍽 Am mâncat o porție</button>`);
 if(c.loc==='fridge'&&x.lvl<3)B.push(`<button class="btn s m" data-ckmv="${c.id}|freezer">❄️ Congelez</button>`);if(c.loc==='freezer')B.push(`<button class="btn m" data-ckmv="${c.id}|thaw">🧊 Am scos la decongelat</button>`);
 if(c.loc!=='freezer'&&x.lvl<3)B.push(`<button class="btn s m" data-ckfin="${c.id}">✓ S-a terminat</button>`);B.push(`<button class="btn s m" data-cked="${c.id}" aria-label="Modifică">✎</button><button class="btn ${x.lvl>=3?'':'s '}m" data-ckdel="${c.id}" aria-label="Șterge">🗑${x.lvl>=3?' Aruncat':''}</button>`);
 return`<div class="ckc" style="--c:${c.loc==='freezer'?'#0ea5e9':CKC[x.lvl]}"><div class="ckt"><span class="cke">${c.loc==='pot'?'🔥':c.loc==='freezer'?'❄️':k[0]}</span><span class="ckn"><b>${esc(c.n)}</b><small>${l[0]} ${l[1]} · gătit${/ă$/.test(c.n)?'ă':''} ${when}${c.thawAt?' · decongelat '+fmtD(ckD(c.thawAt)).slice(0,5):''} · ${ckQ(c)}</small></span><span class="ckb">${x.lbl}</span></div>${x.hint?`<div class="ckh">${x.hint}</div>`:''}<div class="fzbt">${B.join('')}</div></div>`}
function ckSecV(){const L=ckList().slice().sort((a,b)=>{const x=ckExp(a),y=ckExp(b);return(y.lvl-x.lvl)||((a.loc==='freezer')-(b.loc==='freezer'))||(a.at-b.at)});
 return`<div class="fzgt">🍲 Mâncare gătită <span><button class="cka" data-ckadd>＋ Am gătit</button></span></div>${L.length?L.map(ckCard).join(''):`<div class="card ckemp"><span>Nimic gătit în frigider sau pe aragaz.</span><small class="mu">Apasă „＋ Am gătit” ca să știi cât mai ține.</small></div>`}
 <small class="mu ckinf">Cât ține: la cald max. 2 ore · frigider 3 zile (orez/paste 1 zi) · congelat 3 luni; după decongelare 3 zile. Ghiduri USDA / FSA.</small>`}
{const _p=mnPanV;mnPanV=function(){const h=_p.apply(this,arguments),s=mnSeg();return h.indexOf(s)===0?s+ckSecV()+h.slice(s.length):ckSecV()+h}}
function ckForm(c){const t=today(),nm=[...new Set([...MSL.map(([s])=>{const e=(MN().plan[t]||{})[s];return e?mnEntryName(e).replace(/^\S+ /,'').replace(/^✏️ /,''):''}).filter(Boolean),...mnAll().map(r=>r.n)])].slice(0,60);
 ask(c?'Modifică · '+c.n:'🍲 Am gătit',[{n:'n',l:'Ce ai gătit',w:1,v:c?c.n:'',list:nm,ph:'ex. Fasole cu cârnați'},{n:'d',l:'Data gătirii',t:'date',v:c?ckD(c.at):t},{n:'tm',l:'Ora',t:'time',v:c?new Date(c.at).toTimeString().slice(0,5):nowT()},{n:'loc',l:'Unde e acum',t:'select',w:1,o:[['pot','🔥 Pe aragaz / la cald'],['fridge','🧊 În frigider'],['freezer','❄️ În congelator']],v:c?c.loc:'pot'},...(c&&c.bowl?[]:[{n:'por',l:'Câte porții',t:'number',v:c?c.por:4}]),{n:'kind',l:'Tip (pentru cât ține)',t:'select',w:1,o:[['auto','Automat după nume'],...Object.entries(CKK).map(([k,v])=>[k,v[0]+' '+v[1]+' — '+v[2]+(v[2]===1?' zi':' zile')+' în frigider'])],v:c?c.kind:'auto'}],v=>{const n=(v.n||'').trim();if(!n)return;
  const o=c||{id:id()};Object.assign(o,{n,at:ckTs(v.d||t,v.tm),loc:v.loc||'pot',...(o.bowl?{}:{por:Math.max(1,Math.round(+v.por||1))}),kind:v.kind==='auto'||!v.kind?ckKind(n,o.ing):v.kind});if(o.loc==='freezer'&&!o.fzAt)o.fzAt=Date.now();if(!c)ckList().push(o);save();toast(c?'Modificat':'🍲 '+n+' · '+ckExp(o).lbl)},c?'Salvează':'Adaugă')}
function ckEatAsk(c){{const m=document.getElementById('ckmm');if(m)m.remove()}ask('🍽 '+c.n,[{n:'tm',l:'Când ai mâncat',t:'time',v:nowT()},c.bowl?{n:'np',l:'Cât ai mâncat (ai '+ckQ(c)+')',t:'select',o:[['.25','puțin'],['.5','jumătate'],['9','tot ce a rămas']],v:ckLv(c)>.5?'.5':'9'}:{n:'np',l:'Câte porții (ai '+c.por+')',t:'select',o:Array.from({length:Math.max(1,c.por)},(_,i)=>[String(i+1),(i+1)+(i?' porții':' porție')+(i+1===c.por?' · tot':'')]),v:'1'}],v=>{if(ckEat(c.id,v.tm,v.np)){toast(c.por>0?'✓ Mai ai '+ckQ(c):'✓ Ai terminat '+c.n);render()}},'Salvează')}
function ckMenu(c){let el=document.getElementById('ckmm');if(el)el.remove();el=document.createElement('div');el.id='ckmm';el.className='ivpm';const x=ckExp(c),k=CKK[c.kind]||CKK.mancare,l=CKL[c.loc]||CKL.fridge;
 el.innerHTML=`<div class="ivpb"><h2>${k[0]} ${esc(c.n)}</h2><small class="mu">${l[0]} ${l[1]} · ${x.lbl}${c.cost?' · ~'+Math.round(c.cost)+' lei':''}${c.ing&&c.ing.length?'<br>'+esc(c.ing.map(i=>i.n).join(', ')):''}</small>
 ${c.bowl?`<div class="ckpp"><span>Cât a rămas în bol</span><span class="ivlvb ckbl">${[1,2,3,4].map(j=>`<button type="button" class="${j<=Math.round(ckLv(c)*4)?'f':''}" data-cklv="${c.id}|${j/4}" aria-label="${j}/4"></button>`).join('')}<em>${ckQ(c)}</em></span></div>`:`<div class="ckpp"><span>Câte porții au rămas</span><div class="ipst"><button type="button" data-ckpp="${c.id}|-1" aria-label="Mai puține">−</button><b data-ckpv>${c.por} ${c.por===1?'porție':'porții'}</b><button type="button" data-ckpp="${c.id}|1" aria-label="Mai multe">+</button></div></div>`}
 <div class="ckma">${c.loc!=='freezer'&&x.lvl<3?`<button class="btn p" data-ckeat="${c.id}">🍽 Am mâncat</button>`:''}<button class="btn" data-ckfin="${c.id}">✓ S-a terminat (nu mai e)</button>${c.loc==='pot'?`<button class="btn" data-ckmv="${c.id}|fridge">🧊 Am pus-o în frigider</button>`:''}${c.loc==='fridge'&&x.lvl<3?`<button class="btn" data-ckmv="${c.id}|freezer">❄️ O congelez</button>`:''}${c.loc==='freezer'?`<button class="btn" data-ckmv="${c.id}|thaw">🧊 Am scos-o la decongelat</button>`:''}<button class="btn" data-cked="${c.id}">✎ Modifică (nume, dată, unde)</button><button class="btn d" data-ckdel="${c.id}">🗑 Am aruncat-o</button></div>
 <div class="sba"><button type="button" class="p" data-ckmx>Gata</button></div></div>`;document.body.appendChild(el);
 el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-ckmx]'))el.remove()})}
function ckEat(idv,tm,np){const L=ckList(),c=L.find(x=>x.id===idv);if(!c)return false;if(c.bowl){np=+np||(ckLv(c)>.5?.5:9);np=Math.min(np,ckLv(c))}else np=Math.max(1,Math.round(+np||1));const h=+(tm||nowT()).slice(0,2),mt=h<11?'mic':h<16?'pranz':'cina';
 data.life.push({id:id(),pid,k:'food',date:today(),time:tm||nowT(),mt,txt:c.n+' (gătit acasă)'+(c.bowl?' · '+(np>=ckLv(c)-.01?'tot ce a rămas':np>=.5?'jumătate':'puțin'):np>1?' · '+np+' porții':''),items:[],tags:[],feel:''});if(c.bowl){c.lv=+(ckLv(c)-np).toFixed(3);c.por=c.lv>.05?1:0}else c.por-=np;if(c.por<=0)L.splice(L.indexOf(c),1);save();return true}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ckadd],[data-ckeat],[data-ckmv],[data-ckdel],[data-cked],[data-ckfin],[data-ckmenu],[data-ckpp],[data-cklv]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
 if('ckadd'in d){ckForm();return}const L=ckList();
 if(d.ckmenu){const c=L.find(x=>x.id===d.ckmenu);if(c)ckMenu(c);return}
 if(d.cklv){const[i,v]=d.cklv.split('|'),c=L.find(x=>x.id===i);if(!c)return;c.lv=+v;save();ckMenu(c);render();return}
 if(d.ckpp){const[i,dl]=d.ckpp.split('|'),c=L.find(x=>x.id===i);if(!c)return;c.por=Math.max(1,c.por+ +dl);save();const el=document.querySelector('#ckmm [data-ckpv]');if(el)el.textContent=c.por+(c.por===1?' porție':' porții');render();return}
 if(d.ckfin){const i=L.findIndex(x=>x.id===d.ckfin);if(i<0)return;const c=L[i];L.splice(i,1);save();const m=document.getElementById('ckmm');if(m)m.remove();render();toast('✓ '+c.n+' s-a terminat',()=>{L.splice(i,0,c);save();render()});return}
 if(d.cked){const c=L.find(x=>x.id===d.cked);{const m=document.getElementById('ckmm');if(m)m.remove()}if(c)ckForm(c);return}
 if(d.ckeat){const c=L.find(x=>x.id===d.ckeat);if(!c)return;ckEatAsk(c);return}
 if(d.ckmv){const[i,to]=d.ckmv.split('|'),c=L.find(x=>x.id===i);if(!c)return;{const m=document.getElementById('ckmm');if(m)m.remove()}if(to==='thaw'){c.loc='fridge';c.thawAt=Date.now()}else{c.loc=to;if(to==='freezer')c.fzAt=Date.now()}save();toast(to==='freezer'?'❄️ Congelată — ține ~3 luni':to==='thaw'?'🧊 Decongelezi — mănânc-o în 3 zile':'🧊 În frigider · '+ckExp(c).lbl);render();return}
 if(d.ckdel){const i=L.findIndex(x=>x.id===d.ckdel);if(i<0)return;const c=L[i];L.splice(i,1);save();{const m=document.getElementById('ckmm');if(m)m.remove()}render();toast('🗑 '+c.n+' scoasă',()=>{L.splice(i,0,c);save();render()})}},true);
/* după „Am mâncat” din plan: au rămas porții? */
{const _a=fzAte;fzAte=function(dd,s,tm){const ok=_a.apply(this,arguments);if(ok&&dd===today()){const x=(MN().plan[dd]||{})[s],r=x&&x.rid&&mnGet(x.rid),n=r?r.n:x&&x.txt;if(n&&!window.__ckNoAsk)setTimeout(()=>ask('Ți-a rămas '+n+'?',[{n:'por',l:'Porții rămase (0 = nu a rămas)',t:'number',v:0},{n:'loc',l:'Unde o pui',t:'select',w:1,o:[['fridge','🧊 În frigider'],['pot','🔥 Rămâne pe aragaz deocamdată'],['freezer','❄️ În congelator']],v:'fridge'}],v=>{const p=Math.round(+v.por||0);if(p>0){ckList().push({id:id(),n,at:ckTs(dd,tm||nowT()),loc:v.loc||'fridge',por:p,kind:ckKind(n),...(v.loc==='freezer'?{fzAt:Date.now()}:{})});save();toast('🍲 '+p+(p===1?' porție pusă':' porții puse')+' la '+(CKL[v.loc]||CKL.fridge)[1]);render()}},'Salvează'),250)}return ok}}
/* pentru Acasă */
{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready)try{r.cooked=ckList().map(c=>{const x=ckExp(c);return{id:c.id,n:c.n,e:c.loc==='pot'?'🔥':c.loc==='freezer'?'❄️':(CKK[c.kind]||CKK.mancare)[0],loc:c.loc,por:ckPor(c),q:ckQ(c),bowl:!!c.bowl,lvl:x.lvl,lbl:x.lbl}})}catch(e){}return r}}
{const _d=window.AGENDA_DO;window.AGENDA_DO=(k,v)=>{if(k==='ate'){window.__ckNoAsk=1;try{return _d(k,v)}finally{window.__ckNoAsk=0}}if(k==='ckeat'){const[i,tm]=String(v).split('|');const ok=ckEat(i,tm);if(ok)render();return ok}if(k==='ckfr'){const c=ckList().find(x=>x.id===v);if(!c)return false;c.loc='fridge';save();render();return true}return _d(k,v)}}
{const _g=window.AGENDA_GO;window.AGENDA_GO=k=>{if(k==='cookadd'){_g('food');setTimeout(()=>{const b=document.querySelector('[data-fz=frig]');if(b)b.click();setTimeout(()=>ckForm(),120)},80);return}return _g(k)}}

/* ===== src/cuisine.js ===== */
/* V7.25.0: bucătării, preferate, cantități pe 1–2 persoane, „Gătesc asta”, listă automată pe 7 zile */
const CZ=[['trad','🇷🇴','Tradițională','sarmale, salată de boeuf, ciorbe'],['ital','🇮🇹','Italiană','paste de toate felurile, risotto'],['post','🌿','De post','fără carne, lapte, ouă'],['grec','🇬🇷','Grecească','musaca, souvlaki, tzatziki'],
 ['asia','🥢','Asiatică','wok, curry, orez prăjit'],['mex','🌮','Mexicană','chili, burrito, quesadilla'],['fr','🇫🇷','Franțuzească','quiche, ratatouille, crêpes'],['rapid','⚡','Rapid · 20 min','din toate bucătăriile'],['usor','💚','Pentru tensiune','ușor, puțină sare'],['fav','❤️','Preferatele mele','ce-ți place cel mai mult'],['mine','📝','Rețetele mele','scrise de tine']];
const CTY=[['','Toate'],['acum','👩‍🍳 Poți face acum'],['paste','🍝 Paste'],['ciorba','🍲 Ciorbe și supe'],['principal','🍽 Feluri principale'],['salata','🥗 Salate'],['mic','☀️ Mic dejun'],['desert','🍰 Desert']];
let mnCz='',mnTy='';
function czIn(r,c){return c==='rapid'?r.t<=20:c==='fav'?(MN().fav||[]).includes(r.id):c==='mine'?!r.lib:r.tg.includes(c)}
function czFav(){const m=MN();if(!m.fav){m.fav=['t1','t3','t18','i1','i2','i5','i9','i10','i11'];m.favSeed=1}return m.fav}
const czPers=()=>Math.max(1,Math.min(8,MN().set.pers||1));
function scQ(q,f){if(f===1)return q;const fr={'½':.5,'¼':.25,'¾':.75},m=String(q).trim().match(/^([\d.,]+|½|¼|¾)\s*(.*)$/);if(!m)return q;const n=(fr[m[1]]!=null?fr[m[1]]:parseFloat(m[1].replace(',','.')))*f,u=m[2];
 const v=/buc|cutii|cutie|felii|felie|căței|cățel|fire|file|foaie|ouă|căpățână|tulpină|bucată/.test(u)?Math.max(1,Math.round(n*2)/2):(/g$|ml$/.test(u)&&n>=20?Math.round(n/10)*10:Math.round(n*100)/100);return(v===.5?'½':String(v).replace('.',','))+(u?' '+u:'')}
const czF=r=>czPers()/(r.p||1);
/* listă: plan pe următoarele 7 zile + ce adaugi; cantități pe numărul de persoane */
mnShopItems=function(){if(!mnW)mnW=mnWk(today());const m=MN(),t=today(),A={},D=new Set(mnDays().filter(d=>d>=t));for(let i=0;i<8;i++)D.add(addD(t,i));
 [...D].forEach(d=>MSL.forEach(([s])=>{const e=(m.plan[d]||{})[s];if(!e||!e.rid||e.left)return;const r=mnGet(e.rid);if(!r)return;const f=czF(r);r.ing.forEach(i=>{if(mnHas(i.n))return;const k=mnN(i.n);if(m.shopHide[k])return;const a=A[k]=A[k]||{k,n:i.n,q:[],r:i.r||'alt',src:new Set(),auto:1};a.q.push(scQ(i.q,f));a.src.add(r.n)})}));
 m.shopX.forEach(x=>{const k=mnN(x.n);if(A[k]){A[k].xid=x.id;if(x.q)A[k].q.push(x.q);if(x.src)A[k].src.add(x.src);return}A[k]={k,n:x.n,q:[x.q].filter(Boolean),r:x.r||'alt',src:new Set(x.src?[x.src]:[]),id:x.id}});return Object.values(A).map(a=>({...a,qs:mnQty(a.q)}))};
/* Rețete: bucătării */
{const _r=mnRetV;mnRetV=function(){czFav();if(mnQ||mnF)return _r.apply(this,arguments);
 if(!mnCz){const L=mnAll(),cnt=c=>{const X=L.filter(r=>czIn(r,c));return[X.length,X.filter(r=>{const[h,n]=mnCov(r);return n-h===0}).length,X.filter(r=>{const[h,n]=mnCov(r);return n-h===1}).length]};
  const fv=L.filter(r=>czIn(r,'fav')).slice(0,8);
  return`${mnSeg()}<div class="card"><input class="lsrch" id="mnq" type="search" placeholder="🔍 Caută rețetă sau ingredient…" value=""><small class="mu" style="display:block;margin-top:6px">Alege bucătăria. Verde = poți face acum din ce ai în frigider.</small></div>
  ${fv.length?`<div class="czh">❤️ Preferatele tale</div><div class="czfv">${fv.map(r=>{const[h,n]=mnCov(r);return`<button data-mnrec="${r.id}"><span>${r.e}</span><b>${esc(r.n)}</b><small class="${n-h?'':'ok'}">${n-h?'lipsesc '+(n-h):'ai tot'}</small></button>`}).join('')}</div>`:''}
  <div class="czg">${CZ.map(([k,e,n,d])=>{const[a,b,c]=cnt(k);return a||k==='fav'||k==='mine'?`<button class="czc" data-cz="${k}"><span class="cze">${e}</span><b>${n}</b><small>${esc(d)} · ${a}</small>${b?`<em>${b}</em>`:c?`<em class="o">${c}</em>`:''}</button>`:''}).join('')}</div>
  <button class="btn w" data-mnnew>＋ Rețeta mea</button><small class="mu">${L.length} rețete. Cantitățile se calculează pentru ${czPers()} ${czPers()===1?'persoană':'persoane'}. Sugestii generale, nu diete medicale.</small>`}
 const c=CZ.find(x=>x[0]===mnCz)||CZ[0];let L=mnAll().filter(r=>czIn(r,mnCz));if(mnTy==='acum')L=L.filter(r=>{const[h,n]=mnCov(r);return n-h<=1});else if(mnTy)L=L.filter(r=>r.tg.includes(mnTy)||r.sl.includes(mnTy)||(mnTy==='desert'&&r.sl.includes('gust')&&r.tg.includes('desert')));
 L.sort((a,b)=>{const ca=mnCov(a),cb=mnCov(b);return(ca[1]-ca[0])-(cb[1]-cb[0])||a.t-b.t});const ty=CTY.filter(([k])=>!k||k==='acum'||mnAll().some(r=>czIn(r,mnCz)&&(r.tg.includes(k)||r.sl.includes(k))));
 return`${mnSeg()}<div class="card czt"><button class="btn s m" data-cz="">‹ Bucătării</button><h2>${c[1]} ${c[2]}</h2><small class="mu">ordonat după ce ai în frigider · pentru ${czPers()} ${czPers()===1?'persoană':'persoane'}</small><div class="ftg" style="margin-top:8px">${ty.map(([k,n])=>`<button class="${mnTy===k?'on':''}" data-czt="${k}">${n}</button>`).join('')}</div></div>
 <div class="card mnrl">${L.map(r=>{const[h,n]=mnCov(r),ms=n-h,fav=(MN().fav||[]).includes(r.id);return`<button class="mnrc" data-mnrec="${r.id}"><span class="mne">${r.e}</span><span><b>${fav?'❤️ ':''}${esc(r.n)}</b><small>${r.t} min${r.tg.includes('post')&&mnCz!=='post'?' · post':''}</small></span><span class="czcv ${ms===0?'ok':ms<=2?'o':'r'}">${ms===0?'ai tot':ms===1?'lipsește 1':'lipsesc '+ms}<i style="width:${Math.round(h/n*100)}%"></i></span></button>`}).join('')||'<div class="empty">Nicio rețetă aici încă.</div>'}</div>`}}
/* Rețeta: 1–2 persoane, cantități, preferată, „Gătesc asta” */
{const _d=mnRecV;mnRecV=function(){const h=_d.apply(this,arguments),r=mnGet(mnR);if(!r)return h;const f=czF(r),p=czPers(),fav=(czFav()).includes(r.id);const X=document.createElement('div');X.innerHTML=h;
 X.querySelectorAll('.mnck').forEach((b,i)=>{const q=b.querySelector('b');if(q&&r.ing[i])q.textContent=scQ(r.ing[i].q,f)});
 const tg=X.querySelector('.ftg');if(tg){const pp=tg.querySelector('.mb:nth-child(2)');if(pp)pp.remove();tg.insertAdjacentHTML('afterend',`<div class="czpp"><button class="${p===1?'on':''}" data-czp="1">1 persoană</button><button class="${p===2?'on':''}" data-czp="2">2 persoane</button><button class="czfvb${fav?' on':''}" data-czfav="${r.id}" aria-label="Preferată">${fav?'❤️':'🤍'}</button></div>`)}
 const[hv,n]=mnCov(r),miss=n-hv,mb=X.querySelector('[data-mnmiss]');if(mb)mb.remove();
 const ing=X.querySelectorAll('.card')[1];if(ing)ing.insertAdjacentHTML('afterend',`<div class="czgo"><button class="btn w" data-czgo="${r.id}">🛒 Gătesc asta${miss?' · pune '+miss+' pe listă':''}</button>${miss?`<button class="btn s w" data-czls="${r.id}">Doar pune pe listă ce lipsește (${miss})</button>`:''}</div>`);
 return X.innerHTML}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cz],[data-czt],[data-czp],[data-czfav],[data-czgo],[data-czls]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,m=MN();
 if(d.cz!=null){mnCz=d.cz;mnTy='';mnV='ret';render();scrollTo(0,0);return}if(d.czt!=null){mnTy=d.czt;render();return}
 if(d.czp){m.set.pers=+d.czp;save();render();return}
 if(d.czfav){const F=czFav(),i=F.indexOf(d.czfav);i<0?F.push(d.czfav):F.splice(i,1);save();toast(i<0?'❤️ La preferate':'Scoasă de la preferate');render();return}
 const r=mnGet(d.czgo||d.czls);if(!r)return;
 if(d.czls){let k=0;const f=czF(r);r.ing.filter(i=>!mnHas(i.n)).forEach(i=>{const kk=mnN(i.n);delete m.shopHide[kk];if(!m.shopX.some(x=>mnN(x.n)===kk)){m.shopX.push({id:id(),n:i.n,q:scQ(i.q,f),r:i.r,src:r.n});k++}});save();toast('🛒 '+k+' produse pe listă');render();return}
 const t=today(),DN=['dum.','lun.','mar.','mie.','joi','vin.','sâm.'],days=[0,1,2,3,4,5,6].map(i=>{const x=addD(t,i);return[x,i===0?'Azi':i===1?'Mâine':DN[new Date(x+'T12:00').getDay()]+' '+x.slice(8)]}),hr=+nowT().slice(0,2),s0=r.sl.includes('cina')&&hr>=15?'cina':r.sl.includes('pranz')?'pranz':r.sl[0];
 ask('🛒 Gătesc: '+r.n,[{n:'d',l:'Când',t:'select',w:1,o:days,v:t},{n:'s',l:'La ce masă',t:'select',w:1,o:MSL.map(([k,n])=>[k,n]),v:s0},{n:'p',l:'Pentru',t:'select',w:1,o:[1,2,3,4,5,6].map(k=>[String(k),k+(k===1?' persoană':' persoane')]),v:String(czPers())}],v=>{m.set.pers=+v.p||1;const P=m.plan[v.d]=m.plan[v.d]||{};P[v.s]={rid:r.id,fixed:1};save();
  const[h2,n2]=mnCov(r);toast(n2-h2?'📅 În plan · '+(n2-h2)+' produse pe listă':'📅 În plan · ai tot ce-ți trebuie');render()},'Salvează')},true);
/* pentru Acasă */
{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready)try{const m=MN(),I=mnShopItems().filter(i=>!m.shopDone[i.k]),src=new Set();I.forEach(i=>i.src.forEach(x=>src.add(x)));r.shop={n:I.length,items:I.slice(0,6).map(i=>i.n+(i.qs?' '+i.qs:'')),src:[...src].slice(0,3)}}catch(e){}return r}}
{const _g=window.AGENDA_GO;window.AGENDA_GO=k=>{if(k==='shop'){_g('food');setTimeout(()=>{const b=document.querySelector('[data-fz=shop]');if(b)b.click()},80);return}if(k==='recipes'){_g('food');setTimeout(()=>{mnCz='';const b=document.querySelector('[data-fz=ret]');if(b)b.click()},80);return}return _g(k)}}

/* ===== src/inv.js ===== */
/* V7.26.0: frigider + cămară pe zone, cu data cumpărării, expirare și „după deschidere” */
const IZ=[['fr','🧊','Frigider · raft'],['sr','🥩','Frigider · sertar'],['us','🚪','Ușa frigiderului'],['cg','❄️','Congelator'],['cm','🥫','Cămară'],['bl','🧺','Pe blat'],['bv','🥤','Băuturi']];
const IZN=k=>(IZ.find(z=>z[0]===k)||IZ[0]);
/* [regex, zonă, zile de la cumpărare, zile după deschidere, emoji] — estimări generale */
const ISL=[[/congelat|inghetat|înghețat|frozen/,'cg',180,2,'❄️'],[/carne tocat|pui|piept|pulp|curcan|vit[aă]|porc|ficat|peste|pește|somon|macrou|creve/,'sr',3,1,'🥩'],[/c[aâ]rna[tț]i|crenvur|salam|parizer|[sș]unc[aă]|bacon|pancetta|guanciale/,'sr',10,4,'🌭'],
 [/icre|salat[aă] de/,'fr',7,3,'🐟'],[/telemea|brânz|branz|feta|mozzarella|ricotta|mascarpone/,'fr',14,5,'🧀'],[/ca[sș]caval|parmezan|pecorino|gouda/,'fr',30,21,'🧀'],[/ou[aă]|ouă/,'fr',21,0,'🥚'],[/unt\b|margarin|delma|rama/,'fr',60,30,'🧈'],
 [/sm[aâ]nt[aâ]n|iaurt|chefir|lapte\b/,'fr',10,4,'🥛'],[/m[aă]slin/,'fr',180,14,'🫒'],[/pesto/,'us',180,5,'🌿'],[/maionez/,'us',180,60,'🥚'],[/mu[sș]tar/,'us',365,90,'🟡'],[/ketchup/,'us',365,60,'🍅'],
 [/sos|passata|bulion|pastă de|pasta de|zacusc/,'us',365,5,'🍝'],[/ro[sș]ii (decojite|tocate|conserv)|ro[sș]ii \(conserv|conserv[aă] de ro/,'us',730,4,'🥫'],[/suc de l[aă]m|l[aă]m[aâ]ie \(suc|lămâie suc/,'us',365,60,'🍋'],
 [/sfecl|castrave[tț]i mura|varz[aă] murat|mur[aă]tur/,'us',365,30,'🫙'],[/gem|dulcea|magiun/,'cm',365,30,'🍯'],[/sirop/,'cm',365,60,'🍇'],[/dulcea|gem\b|magiun/,'cm',365,30,'🍯'],[/fructe de p[aă]dure|zmeur|afine|c[aă]p[sș]un/,'fr',5,3,'🫐'],
 [/spaghet|linguin|penne|paccheri|fusilli|tagliatel|paste|macaroan|gnocchetti|orzo|fettuc|bucatini|lasagn|t[aă]i[tț]ei/,'cm',365,180,'🍝'],[/gnocchi/,'fr',30,3,'🥔'],[/cuscus|couscous|orez|arborio|linte|n[aă]ut|fasole uscat/,'cm',365,180,'🍚'],
 [/f[aă]in[aă]/,'cm',180,120,'🌾'],[/m[aă]lai|gri[sș]/,'cm',180,90,'🌽'],[/fulgi de ov[aă]z|ov[aă]z|musli|cereal/,'cm',180,90,'🥣'],[/lipii|tortilla|pita/,'cm',14,5,'🫓'],[/p[aâ]ine|chifl/,'bl',4,3,'🍞'],
 [/conserv|ton\b|porumb|maz[aă]re \(con|fasole \(con|cutie/,'cm',730,3,'🥫'],[/ceap[aă]/,'bl',30,0,'🧅'],[/usturoi/,'bl',30,0,'🧄'],[/mandarin|portocal|l[aă]m[aâ]i|m[aă]r\b|mere|banan|pere/,'bl',10,0,'🍊'],
 [/cartof/,'bl',30,0,'🥔'],[/ro[sș]ii|castrave|ardei|salat[aă] verde|spanac|morcov|dovlecel|vinete|broccoli|ciuperci|varz/,'fr',7,0,'🥬'],[/bere|timi[sș]orean|ursus/,'bv',180,1,'🍺'],[/ap[aă]\b|tu[sș]nad|borsec|apă/,'bv',365,5,'💧'],
 [/fanta|cola|suc|nectar/,'bv',180,3,'🥤'],[/vin\b|vin /,'bv',730,5,'🍷'],[/ulei|o[tț]et/,'cm',365,180,'🫗'],[/zah[aă]r|sare|piper|boia|cimbru|oregano|condiment|foi de dafin|chimion/,'cm',730,365,'🧂']];
function iGuess(n){const s=mnN(n);for(const r of ISL)if(r[0].test(s))return{z:r[1],d:r[2],od:r[3],e:r[4]};const ra=typeof fzRai==='function'?fzRai(n):'alt';return{z:ra==='cam'||ra==='cond'?'cm':'fr',d:ra==='carne'?3:ra==='lact'?7:ra==='leg'?7:180,od:3,e:'📦'}}
const IPH=[['Cârnați oltenești','400 g','sr'],['Cașcaval','1 buc','sr'],['Unt','1 buc','sr'],['Sos de roșii (cutie de carton)','3 cutii','sr'],['Sos de roșii (borcan)','2 borcane','sr'],['Telemea de vacă','1 buc','fr'],['Ouă','8 buc','fr'],['Margarină Delma','225 g','fr'],['Salată de icre de crap','1 cutie','fr'],['Măsline marinate','1 cutie','fr'],['Muștar crenvurștilă','270 g','fr'],['Brânză (cutie Benedek)','1 cutie','fr'],['Fructe de pădure','1 caserolă','fr'],['Ketchup','1 sticlă','fr'],
 ['Maioneză','1 sticlă','us'],['Sos burger / muștar dulce','1 sticlă','us'],['Sos de paste','1 borcan','us'],['Pesto genovese','1 borcan','us'],['Pesto rosso Tigullio','1 borcan','us'],['Sfeclă roșie murată','1 borcan','us'],['Gem','1 borcan','us'],['Pastă de ardei','1 borcan','us'],['Roșii decojite (conservă)','2 cutii','us'],['Suc de lămâie','1 sticlă','us'],
 ['Bere Timișoreana','6 doze','bv'],['Apă Tușnad','6 × 2 L','bv'],['Fanta Zero grepfrut','1 sticlă','bv'],['Sirop fructe de pădure','500 ml','cm'],
 ['Spaghettini Barilla nr. 3','500 g','cm'],['Linguine al bronzo','500 g','cm'],['Paccheri','½ pachet','cm'],['Gnocchetti sardi','500 g','cm'],['Macaroane (cornetti)','½ pachet','cm'],['Cuscus Panzani','½ pachet','cm'],['Făină 000','1 kg','cm'],['Mălai','1 kg','cm'],['Lipii / tortilla','1 pachet','cm'],['Conserve (ton / pateu)','2 cutii','cm'],['Porumb (conservă)','1 cutie','cm'],['Dulceață de zmeură (borcane)','4 borcane','cm'],
 ['Carne de porc (cotlete) congelată','1 pungă','cg'],['Legume congelate (julienne)','1 pungă','cg'],['Orez cu legume și curry (plic)','1 plic','cg'],['Pâine / chifle congelate','1 pungă','cg'],['Ceapă','8 buc','bl'],['Usturoi','2 căpățâni','bl'],['Mandarine','10 buc','bl'],['Lămâie','1 buc','bl'],['Fulgi de ovăz','1 cutie','bl'],['Musli','1 cutie','bl'],['Pâine feliată Vel Pitar','500 g','bl'],['Pâine','1 buc','bl']];
function INV(){const m=MN();if(!m.inv){m.inv=[];(m.pantry||[]).forEach(n=>{const g=iGuess(n),x=(m.exp||{})[mnN(n)];m.inv.push({id:id(),n,z:g.z,q:'',b:today(),x:x||addD(today(),g.d),od:g.od,est:x?0:1})})}return m.inv}
const iEff=i=>{let x=i.x||'';if(i.o&&i.od){const y=addD(i.o,i.od);if(!x||y<x)x=y}return x};
const iDays=i=>{const x=iEff(i);return x?Math.round((new Date(x+'T12:00')-new Date(today()+'T12:00'))/864e5):null};
function iLbl(i){const d=iDays(i),x=iEff(i),z=i.z;if(d==null)return['fără termen','k'];if(d<0)return[d===-1?'expirat ieri':'expirat de '+(-d)+' z','x'];if(d===0)return['azi ultima zi','x'];
 const pre=i.est?'~':'';if(d<=3)return[pre+(d===1?'mâine':'încă '+d+' zile'),'o'];if(d<=30)return[pre+'exp. '+x.slice(8)+'.'+x.slice(5,7),'g'];return[pre+'exp. '+x.slice(5,7)+'.'+x.slice(0,4),z==='cm'||z==='bv'?'g':'g']}
function iSync(){const m=MN(),L=INV(),P=m.pantry,E=fzExp();for(let k=L.length-1;k>=0;k--)if(!P.some(p=>mnN(p)===mnN(L[k].n)))L.splice(k,1);P.forEach(n=>{if(!L.some(i=>mnN(i.n)===mnN(n))){const g=iGuess(n);L.push({id:id(),n,z:g.z,q:'',b:today(),x:addD(today(),g.d),od:g.od,est:1})}});
 Object.keys(E).forEach(k=>delete E[k]);L.forEach(i=>{const x=iEff(i);if(x){const k=mnN(i.n);if(!E[k]||x<E[k])E[k]=x}})}
function iAdd(o){const m=MN(),L=INV();L.push(o);if(!m.pantry.some(p=>mnN(p)===mnN(o.n)))m.pantry.push(o.n);iSync()}
function iDel(idv){const m=MN(),L=INV(),k=L.findIndex(i=>i.id===idv);if(k<0)return null;const it=L.splice(k,1)[0];if(!L.some(i=>mnN(i.n)===mnN(it.n)))m.pantry=m.pantry.filter(p=>mnN(p)!==mnN(it.n));iSync();return[k,it]}
let iZ='',iPh=0;const iOpen=new Set();
const iZH=(k,e,n,A)=>{const o=iOpen.has(k),f=A.find(i=>iDays(i)!=null),d=f?iDays(f):null,x=f?iEff(f):'';return`<button class="ivzh${o?' on':''}" data-ivzt="${k}"><span class="ive">${e}</span><span class="ivn">${esc(n)} · ${A.length}<small>${d!=null&&d<=30?'cel mai curând: '+esc(f.n)+' '+x.slice(8)+'.'+x.slice(5,7):esc(A.slice(0,3).map(i=>i.n).join(' · '))}</small></span>${d!=null&&d>30?'<span class="ivb g">ok</span>':''}<span class="ivar">${o?'▾':'▸'}</span></button>`};
let iRow=i=>{const[l,c]=iLbl(i),g=iGuess(i.n),z=IZN(i.z),b=i.b?i.b.slice(8)+'.'+i.b.slice(5,7):'';return`<button class="ivr" data-ived="${i.id}"><span class="ive">${g.e}</span><span class="ivn">${esc(i.n)}${i.q?' · '+esc(i.q):''}<small>${iZ?'':z[1]+' '+esc(z[2].replace('Frigider · ',''))+' · '}${i.o?'deschis '+i.o.slice(8)+'.'+i.o.slice(5,7)+(i.od?' · ține '+i.od+' z':''):b?'cumpărat '+b:''}</small></span><span class="ivb ${c}">${l}</span></button>`};
mnPanV=function(){iSync();const L=INV(),Z=iZ?L.filter(i=>i.z===iZ):L,srt=a=>a.slice().sort((x,y)=>(iDays(x)??9999)-(iDays(y)??9999)),ex=L.filter(i=>(iDays(i)??1)<0).length,sn=L.filter(i=>{const d=iDays(i);return d!=null&&d>=0&&d<=3}).length;
 const urg=srt(Z.filter(i=>{const d=iDays(i);return d!=null&&d<=3})),cnt=k=>L.filter(i=>i.z===k).length,sh='';
 return`${mnSeg()}${sh}<div class="ivz">${[['','📦','Toate']].concat(IZ).map(([k,e,n])=>{const c=k?cnt(k):L.length;return c||!k?`<button class="${iZ===k?'on':''}" data-ivz="${k}">${e} ${esc(n.replace('Frigider · ','').replace('Ușa frigiderului','Ușa'))} ${c}</button>`:''}).join('')}</div>
 <div class="ivs"><div class="x"><small>Expirate</small><b>${ex}</b></div><div class="o"><small>În 3 zile</small><b>${sn}</b></div><div class="g"><small>OK</small><b>${L.length-ex-sn}</b></div></div>
 ${!MN().invPh&&L.length<15?`<button class="btn w ivph" data-ivph>📸 Încarcă ce am văzut în pozele tale (${IPH.length} produse)</button>`:''}
 ${urg.length?`<div class="ivh">⚠️ De folosit primul</div><div class="ivl">${urg.map(iRow).join('')}</div>`:''}
 ${(iZ?[IZN(iZ)]:IZ).map(([k,e,n])=>{const A=srt(Z.filter(i=>i.z===k&&!urg.includes(i)));return A.length?(iZ?'':iZH(k,e,n,A))+`<div class="ivh${iZ?'':' ivzx'}${iZ||iOpen.has(k)?'':' cl'}" data-ivzs="${k}">${e} ${esc(n)}<button data-ivadd="${k}">＋ Adaugă</button></div><div class="ivl${iZ||iOpen.has(k)?'':' cl'}" data-ivzs="${k}">${A.map(iRow).join('')}</div>`:''}).join('')||(L.length?'':'<div class="card empty">Frigiderul e gol în aplicație. Apasă „＋ Produs”.</div>')}
 <button class="btn w" data-ivadd="${iZ||'fr'}" style="margin-top:10px">＋ Produs</button>
 <small class="mu ivinf">„~” = dată estimată după tip (carne 3 zile, lactate 7–14, conserve 1–2 ani). Corecteaz-o după etichetă. Sugestii generale.</small>`};
function iForm(it,z0){const t=today(),nm=[...new Set([...PDEF,...IPH.map(x=>x[0])])],g=it?iGuess(it.n):{d:7,od:3};
 ask(it?'✎ '+it.n:'＋ Produs',[{n:'n',l:'Ce e',w:1,v:it?it.n:'',list:nm,ph:'ex. Cârnați oltenești'},{n:'q',l:'Cantitate',v:it?it.q:'',ph:'400 g'},{n:'z',l:'Unde',t:'select',o:IZ.map(([k,e,n])=>[k,e+' '+n]),v:it?it.z:z0||'fr'},
  {n:'b',l:'📅 Cumpărat',t:'date',v:it?it.b:t},{n:'x',l:'⏳ Expiră (gol = estimez eu)',t:'date',v:it&&!it.est?it.x:''},{n:'od',l:'🔓 După deschidere ține',t:'select',o:[['0','nu contează'],['1','1 zi'],['3','3 zile'],['5','5 zile'],['7','1 săptămână'],['14','2 săptămâni'],['30','1 lună'],['60','2 luni']],v:String(it?it.od||0:3)},
  {n:'o',l:'Deschis pe (dacă e deschis)',t:'date',v:it?it.o||'':''},...(it?[]:[{n:'pr',l:'Preț (opțional → și în Buget)',t:'number',v:''}])],v=>{const n=(v.n||'').trim();if(!n)return;const gg=iGuess(n),b=v.b||t,est=!v.x;
  const o={n,q:(v.q||'').trim(),z:v.z||gg.z,b,x:v.x||addD(b,gg.d),od:+v.od||0,o:v.o||'',est:est?1:0};
  if(it){Object.assign(it,o);if(mnN(it.n)!==mnN(n)){}iSync();save();toast('Salvat');render();return}
  if(!v.od&&gg.od)o.od=gg.od;iAdd({id:id(),...o});save();const d=iDays(o);toast('＋ '+n+(d!=null?' · '+iLbl(o)[0]:''));
  if(+v.pr>0){try{localStorage.setItem('am-pending-buy',JSON.stringify({items:[n],price:+v.pr,at:Date.now()}));const pd=parent&&parent!==window?parent.document:null;if(pd){const a=pd.createElement('button');a.dataset.nv='b:add';a.hidden=true;pd.body.appendChild(a);a.click();a.remove()}}catch(e){}}
  render()},it?'Salvează':'Adaugă')}
function iMenu(it){const d=iDays(it);ask(it.n,[{n:'a',l:'Ce faci?',t:'select',w:1,o:[['ed','✎ Modific datele'],...(it.o?[]:[['op','🔓 Am deschis azi']]),['fin','✓ Am terminat (îl scot)'],['mv','↪ Îl mut în altă zonă'],['shop','🛒 Am terminat și îl pun pe listă']],v:'ed'}],v=>{
  if(v.a==='ed'){setTimeout(()=>iForm(it),60);return}
  if(v.a==='op'){it.o=today();if(!it.od)it.od=iGuess(it.n).od||3;iSync();save();toast('🔓 Deschis azi · '+iLbl(it)[0]);render();return}
  if(v.a==='mv'){setTimeout(()=>ask('Mută '+it.n,[{n:'z',l:'Unde',t:'select',w:1,o:IZ.map(([k,e,n])=>[k,e+' '+n]),v:it.z}],w=>{it.z=w.z;if(w.z==='cg'){it.x=addD(today(),90);it.est=1}save();render()},'Mută'),60);return}
  const r=iDel(it.id);if(v.a==='shop'){const m=MN();if(!m.shopX.some(x=>mnN(x.n)===mnN(it.n)))m.shopX.push({id:id(),n:it.n,q:it.q||'',r:typeof fzRai==='function'?fzRai(it.n):'alt'})}save();render();if(r)toast('✓ '+it.n+' scos'+(v.a==='shop'?' · pe listă':''),()=>{INV().splice(r[0],0,r[1]);if(!MN().pantry.some(p=>mnN(p)===mnN(it.n)))MN().pantry.push(it.n);iSync();save();render()})},'OK')}
function iPhotos(){const L=INV(),have=n=>L.some(i=>mnN(i.n)===mnN(n));let el=document.getElementById('ivpm');if(el)el.remove();el=document.createElement('div');el.id='ivpm';el.className='ivpm';
 el.innerHTML=`<div class="ivpb"><h2>📸 Din pozele tale</h2><small class="mu">Debifează ce nu mai ai. Datele de expirare le estimez (le corectezi după etichetă).</small><div class="ivpl">${IZ.map(([k,e,n])=>{const A=IPH.filter(x=>x[2]===k);return A.length?`<div class="ivh">${e} ${esc(n)}</div>${A.map((x,j)=>`<label class="ivpc"><input type="checkbox" data-ivp="${IPH.indexOf(x)}" ${have(x[0])?'disabled':'checked'}><span>${esc(x[0])}<small>${esc(x[1])}${have(x[0])?' · îl ai deja':''}</small></span></label>`).join('')}`:''}).join('')}</div>
 <div class="sba"><button type="button" data-ivpx>Anulează</button><button type="button" class="p" data-ivps>Adaugă bifatele</button></div></div>`;document.body.appendChild(el);
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===el||b&&b.hasAttribute('data-ivpx')){el.remove();return}if(b&&b.hasAttribute('data-ivps')){let n=0;el.querySelectorAll('[data-ivp]:checked:not(:disabled)').forEach(c=>{const[nm,q,z]=IPH[+c.dataset.ivp],g=iGuess(nm);iAdd({id:id(),n:nm,q,z,b:today(),x:addD(today(),z==='cg'?(/carne|porc|pui|vit/i.test(nm)?120:90):g.d),od:g.od,o:/roșii decojite|sos de paste/i.test(nm)?addD(today(),-2):'',est:1});n++});MN().invPh=1;save();el.remove();toast('📸 '+n+' produse adăugate');render()}})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ivz],[data-ived],[data-ivadd],[data-ivph]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
 if(d.ivz!=null){iZ=d.ivz;render();return}if(d.ivadd!=null){iForm(null,d.ivadd);return}if('ivph'in d){iPhotos();return}const it=INV().find(i=>i.id===d.ived);if(it)iMenu(it)},true);
/* rețete: „Am cumpărat” din listă → în inventar cu data de azi */
{const _t=mnToggleP;mnToggleP=function(n){const had=mnHas(n);_t(n);if(!had){const g=iGuess(n);INV().push({id:id(),n,z:g.z,q:'',b:today(),x:addD(today(),g.d),od:g.od,est:1})}iSync()}}
/* Acasă */
{const _a=window.AGENDA_API;window.AGENDA_API=()=>{const r=_a();if(r&&r.ready)try{iSync();const L=INV().map(i=>({i,d:iDays(i)})).filter(x=>x.d!=null&&x.d<=3).sort((a,b)=>a.d-b.d);
 const sn=L.map(x=>mnN(x.i.n)),best=mnAll().map(rc=>({rc,k:rc.ing.filter(g=>sn.some(s=>s.includes(mnN(g.n))||mnN(g.n).includes(s)&&s.length>3)).length})).filter(x=>x.k>=2).sort((a,b)=>b.k-a.k)[0];
 r.inv={n:L.length,ex:L.filter(x=>x.d<0).map(x=>x.i.n),items:L.slice(0,6).map(x=>({n:x.i.n,l:iLbl(x.i)[0],d:x.d})),idea:best?{n:best.rc.n,k:best.k,id:best.rc.id}:null}}catch(e){console.error(e)}return r}}
{const _g=window.AGENDA_GO;window.AGENDA_GO=k=>{if(k==='fridge'){_g('food');setTimeout(()=>{iZ='';const b=document.querySelector('[data-fz=frig]');if(b)b.click()},80);return}return _g(k)}}
/* V7.26.1: golește + adaugă mai multe deodată, cu datele tale */
function iClear(){const L=INV(),fz=['fr','sr','us'],o=[['exp','⏳ Doar ce a expirat ('+L.filter(i=>(iDays(i)??1)<0).length+')'],['frig','🧊 Doar frigiderul: raft, sertar, ușă ('+L.filter(i=>fz.includes(i.z)).length+')'],...(iZ?[['zone',IZN(iZ)[1]+' Doar '+IZN(iZ)[2]+' ('+L.filter(i=>i.z===iZ).length+')']]:[]),['all','🗑 Tot: frigider, congelator, cămară, blat ('+L.length+')']];
 ask('🗑 Golește',[{n:'w',l:'Ce scot?',t:'select',w:1,o,v:iZ?'zone':'exp'}],v=>{const m=MN(),old=JSON.stringify({inv:m.inv,pantry:m.pantry,exp:m.exp}),f=v.w==='all'?()=>true:v.w==='frig'?i=>fz.includes(i.z):v.w==='zone'?i=>i.z===iZ:i=>(iDays(i)??1)<0;
  const rm=L.filter(f);if(!rm.length){toast('Nimic de scos');return}rm.forEach(i=>iDel(i.id));m.invPh=1;save();render();toast('🗑 Am scos '+rm.length+(rm.length===1?' produs':' produse'),()=>{const o2=JSON.parse(old);m.inv=o2.inv;m.pantry=o2.pantry;m.exp=o2.exp;save();render()})},'Golește')}
function iBulk(z0){const t=today(),nm=[...new Set([...PDEF,...IPH.map(x=>x[0])])];let el=document.getElementById('ivbm');if(el)el.remove();el=document.createElement('div');el.id='ivbm';el.className='ivpm';
 const row=()=>`<div class="ivbr"><input data-bn placeholder="Produs" list="ivbl" autocomplete="off"><input data-bq placeholder="cât"><input type="date" data-bx title="Expiră"><button type="button" data-brm aria-label="Șterge rândul">✕</button></div>`;
 el.innerHTML=`<div class="ivpb"><h2>＋ Adaug mai multe</h2><small class="mu">Scrii numele, cât ai și data de pe etichetă. Data goală = o estimez eu (cu „~”).</small>
 <div class="ivbt"><label>Unde<select data-bz>${IZ.map(([k,e,n])=>`<option value="${k}"${k===(z0||'fr')?' selected':''}>${e} ${n}</option>`).join('')}</select></label><label>📅 Cumpărat<input type="date" data-bb value="${t}"></label></div>
 <div class="ivbh"><span>Produs</span><span>Cât</span><span>⏳ Expiră</span><span></span></div><div class="ivpl" data-brs>${row()+row()+row()+row()+row()}</div><datalist id="ivbl">${nm.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
 <button type="button" class="btn s w" data-badd>＋ Încă un rând</button><div class="sba"><button type="button" data-bx2>Anulează</button><button type="button" class="p" data-bsv>Salvează</button></div></div>`;document.body.appendChild(el);setTimeout(()=>{const f=el.querySelector('[data-bn]');if(f)f.focus()},80);
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===el||b&&b.hasAttribute('data-bx2')){el.remove();return}if(!b)return;
  if(b.hasAttribute('data-badd')){el.querySelector('[data-brs]').insertAdjacentHTML('beforeend',row());const r=el.querySelectorAll('[data-bn]');r[r.length-1].focus();return}
  if(b.hasAttribute('data-brm')){b.closest('.ivbr').remove();return}
  if(b.hasAttribute('data-bsv')){const z=el.querySelector('[data-bz]').value,bb=el.querySelector('[data-bb]').value||t;let n=0;el.querySelectorAll('.ivbr').forEach(r=>{const nmv=r.querySelector('[data-bn]').value.trim();if(!nmv)return;const g=iGuess(nmv),x=r.querySelector('[data-bx]').value;
   iAdd({id:id(),n:nmv,q:r.querySelector('[data-bq]').value.trim(),z,b:bb,x:x||addD(bb,z==='cg'?90:g.d),od:g.od,o:'',est:x?0:1});n++});if(!n){toast('Scrie măcar un produs');return}MN().invPh=1;save();el.remove();toast('＋ '+n+(n===1?' produs':' produse')+' în '+IZN(z)[2]);render()}});
 el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-bn],[data-bq]')){e.preventDefault();const r=e.target.closest('.ivbr'),nx=r.nextElementSibling;if(e.target.matches('[data-bn]'))r.querySelector('[data-bq]').focus();else if(nx)nx.querySelector('[data-bn]').focus();else el.querySelector('[data-badd]').click()}})}
{const _v=mnPanV;mnPanV=function(){const h=_v.apply(this,arguments);return h.replace('<button class="btn w" data-ivadd="'+(iZ||'fr')+'" style="margin-top:10px">＋ Produs</button>',`<div class="ivact"><button class="btn m" data-ivadd="${iZ||'fr'}">＋ Produs</button><button class="btn m" data-ivbulk="${iZ||'fr'}">＋ Mai multe</button><button class="btn s m" data-ivclr>🗑 Golește</button></div>`).replace('<div class="ivs">',`<div class="ivact top"><button class="btn s m" data-ivbulk="${iZ||'fr'}">＋ Adaug eu produsele</button><button class="btn s m" data-ivclr>🗑 Golește</button></div><div class="ivs">`)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ivbulk],[data-ivclr]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();if(b.dataset.ivbulk!=null)iBulk(b.dataset.ivbulk);else iClear()},true);
/* inventar azi: golești (opțional), apoi treci zonă cu zonă */
let iInvZ=-1;
function iInventory(){ask('📋 Inventar azi',[{n:'c',l:'Ce fac cu ce e trecut acum?',t:'select',w:1,o:[['clr','🗑 Șterg tot și o iau de la zero'],['keep','Păstrez și doar adaug']],v:'clr'}],v=>{const m=MN();if(v.c==='clr'){INV().slice().forEach(i=>iDel(i.id));m.invPh=1;save()}iInvZ=0;render();setTimeout(()=>iBulk(IZ[0][0]),80)},'Încep')}
{const _b=iBulk;iBulk=function(z){_b(z);const el=document.getElementById('ivbm');if(!el||iInvZ<0)return;const k=IZ.findIndex(x=>x[0]===z);iInvZ=k;const nx=IZ[k+1];
 el.querySelector('h2').textContent='📋 Inventar · '+IZ[k][1]+' '+IZ[k][2]+' ('+(k+1)+'/'+IZ.length+')';el.querySelector('[data-bz]').value=z;
 const sv=el.querySelector('[data-bsv]');sv.textContent=nx?'Salvează · '+nx[1]+' '+nx[2].replace('Frigider · ','')+' →':'Salvează · gata ✓';
 const sk=document.createElement('button');sk.type='button';sk.textContent=nx?'Sar peste →':'Gata';sk.addEventListener('click',()=>{el.remove();if(nx)iBulk(nx[0]);else{iInvZ=-1;toast('📋 Inventar gata · '+INV().length+' produse');render()}});el.querySelector('[data-bx2]').replaceWith(sk);
 sv.addEventListener('click',()=>{setTimeout(()=>{if(document.getElementById('ivbm'))return;if(nx)iBulk(nx[0]);else{iInvZ=-1;toast('📋 Inventar gata · '+INV().length+' produse');render()}},60)})}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ivinv]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();iInventory()},true);
{const _v=mnPanV;mnPanV=function(){return _v.apply(this,arguments).replace('<div class="ivact top">','<button class="btn w ivinvb" data-ivinv>📋 Fac inventarul azi (zonă cu zonă)</button><div class="ivact top">')}}

/* ===== src/stock.js ===== */
/* V7.27.0: actualizare stoc, „Gătit” ca zonă, ce pot face din ce am, refă meniul după stoc */
let iCk=0;
/* 1) Actualizează stocul: o listă cu tot, bifezi ce mai ai, schimbi cantitatea și data */
function iStock(){iSync();const L=INV();let el=document.getElementById('ivsm');if(el)el.remove();el=document.createElement('div');el.id='ivsm';el.className='ivpm';
 el.innerHTML=`<div class="ivpb"><h2>🔄 Actualizează stocul</h2><small class="mu">Debifează ce s-a terminat. Schimbă cantitatea sau data dacă trebuie.</small>
 <div class="ivpl">${IZ.map(([k,e,n])=>{const A=L.filter(i=>i.z===k).sort((a,b)=>(iDays(a)??9999)-(iDays(b)??9999));return A.length?`<div class="ivh">${e} ${esc(n)} · ${A.length}</div>${A.map(i=>{const[l,c]=iLbl(i);return`<div class="ivsr" data-sid="${i.id}"><input type="checkbox" checked data-sk aria-label="Încă am"><span class="ivsn">${esc(i.n)}<small class="ivb ${c}">${l}</small></span><input data-sq value="${esc(i.q||'')}" placeholder="cât"><input type="date" data-sx value="${i.est?'':iEff(i)||''}" title="Expiră"></div>`}).join('')}`:''}).join('')||'<div class="empty">Nimic în stoc încă.</div>'}</div>
 <div class="sba"><button type="button" data-sx2>Anulează</button><button type="button" class="p" data-ssv>Salvează stocul</button></div></div>`;document.body.appendChild(el);
 el.addEventListener('change',e=>{if(e.target.matches('[data-sk]'))e.target.closest('.ivsr').classList.toggle('off',!e.target.checked)});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===el||b&&b.hasAttribute('data-sx2')){el.remove();return}if(!b||!b.hasAttribute('data-ssv'))return;let rm=0,ch=0;
  el.querySelectorAll('.ivsr').forEach(r=>{const it=INV().find(i=>i.id===r.dataset.sid);if(!it)return;if(!r.querySelector('[data-sk]').checked){iDel(it.id);rm++;return}const q=r.querySelector('[data-sq]').value.trim(),x=r.querySelector('[data-sx]').value;if(q!==(it.q||'')){it.q=q;ch++}if(x&&x!==iEff(it)){it.x=x;it.o='';it.est=0;ch++}});
  iSync();const m=MN();m.shopX=m.shopX.filter(x=>!mnHas(x.n));m.stockAt=today();save();el.remove();toast('🔄 Stoc actualizat'+(rm?' · '+rm+' terminate':'')+(ch?' · '+ch+' schimbate':''));render()})}
/* 2) ce pot face din ce am (stoc + gătit) */
function iCan(){const C=(typeof ckList==='function'?ckList():[]).filter(c=>c.loc!=='freezer'&&ckExp(c).lvl<3),soon=INV().filter(i=>{const d=iDays(i);return d!=null&&d<=3}).map(i=>mnN(i.n)),F=MN().fav||[];
 const R=mnAll().map(r=>{const[h,n]=mnCov(r),ex=r.ing.filter(g=>soon.some(s=>s===mnN(g.n)||(s.length>3&&(s.includes(mnN(g.n))||mnN(g.n).includes(s))))).length;return{r,h,n,ms:n-h,ex,sc:(n-h===0?10:n-h===1?6:n-h===2?2:-5)+ex*3+(F.includes(r.id)?2:0)+h/n}}).filter(x=>x.ms<=2).sort((a,b)=>b.sc-a.sc);return{C,R}}
function iCanV(){const{C,R}=iCan(),A=R.filter(x=>x.ms===0),B=R.filter(x=>x.ms>0);
 const card=x=>`<button class="ivcr" data-mnrec="${x.r.id}" data-cz=""><span class="ive">${x.r.e}</span><span class="ivn">${esc(x.r.n)}<small>${x.r.t} min${x.ex?' · folosește '+x.ex+' care expiră':''}${x.ms?' · lipsește: '+esc(x.r.ing.filter(g=>!mnHas(g.n)).map(g=>g.n).slice(0,2).join(', ')):''}</small></span><span class="ivb ${x.ms?'o':'g'}">${x.ms?'lipsesc '+x.ms:'ai tot'}</span></button>`;
 return`<div class="ivh">👩‍🍳 Din ce ai acum<span class="mu" style="text-transform:none;letter-spacing:0;font-weight:600">${A.length} gata · ${B.length} aproape</span></div>
 <div class="ivl">${C.length?C.slice(0,3).map(c=>`<div class="ivcr"><span class="ive">🍲</span><span class="ivn">${esc(c.n)} <small>gătit · ${ckQ(c)} · ${ckExp(c).lbl}</small></span><button class="btn s m" data-ckeat="${c.id}">Mănânc</button></div>`).join(''):''}${A.slice(0,4).map(card).join('')}${B.slice(0,3).map(card).join('')||''}${!C.length&&!R.length?'<div class="empty">Trece ce ai în stoc și îți arăt ce poți găti.</div>':''}</div>
 <div class="ivact"><button class="btn m" data-ivrp>🔄 Refă meniul după ce am</button><button class="btn s m" data-fz="ret" data-cz="">Toate rețetele</button></div>`}
/* 3) refă meniul pe N zile după stoc: întâi gătitul, apoi rețetele cu tot / care folosesc ce expiră */
function iReplan(N,S,keep){const m=MN(),t=today(),{C,R}=iCan(),used={},days=[...Array(N)].map((_,i)=>addD(t,i)),hr=+nowT().slice(0,2);let n=0,cl=0;
 days.forEach(d=>{const P=m.plan[d]=m.plan[d]||{};Object.keys(P).forEach(s=>{const e=P[s],ate=data.life.some(x=>x.pid===pid&&x.k==='food'&&x.date===d&&x.mt===s);if(ate||(keep&&e.fixed&&!e.auto))return;delete P[s];cl++})});
 const por=C.map(c=>({c,left:ckPor(c)}));
 days.forEach(d=>{const P=m.plan[d];S.forEach(s=>{if(P[s])return;if(d===t&&((s==='mic'&&hr>=11)||(s==='pranz'&&hr>=16)))return;if(data.life.some(x=>x.pid===pid&&x.k==='food'&&x.date===d&&x.mt===s))return;
  const p=por.find(x=>x.left>=czPers()&&s!=='mic');if(p){P[s]={txt:p.c.n+' (gătit)',fixed:1,auto:1,ck:p.c.id};p.left-=czPers();n++;return}
  const c=R.filter(x=>x.r.sl.includes(s)&&!used[x.r.id]).sort((a,b)=>b.sc-a.sc)[0];if(c){P[s]={rid:c.r.id,fixed:1,auto:1};used[c.r.id]=1;n++;
   if(c.r.p>=3&&czPers()<c.r.p&&s!=='mic'){const nd=addD(d,1),NP=m.plan[nd]=m.plan[nd]||{},ns=s==='pranz'?'cina':'pranz',tgt=days.includes(nd)?(NP[s]?null:[nd,s]):null;if(tgt&&!data.life.some(x=>x.pid===pid&&x.date===nd&&x.mt===s)){NP[s]={rid:c.r.id,fixed:1,auto:1,left:1}}}}})});
 m.shopX=m.shopX.filter(x=>!mnHas(x.n));save();return{n,cl}}
function iReplanAsk(){ask('🔄 Refă meniul după ce am',[{n:'d',l:'Pe câte zile',t:'select',w:1,o:[['3','3 zile'],['5','5 zile'],['7','7 zile']],v:'3'},{n:'s',l:'Ce mese planific',t:'select',w:1,o:[['pc','Prânz și cină (2 mese)'],['mpc','Mic dejun, prânz și cină'],['p','Doar prânzul'],['c','Doar cina']],v:'pc'},{n:'k',l:'Ce am pus eu în plan',t:'select',w:1,o:[['1','Păstrez'],['0','Șterg și refac tot']],v:'1'}],v=>{
  const S={pc:['pranz','cina'],mpc:['mic','pranz','cina'],p:['pranz'],c:['cina']}[v.s],r=iReplan(+v.d,S,v.k==='1'),I=mnShopItems().filter(i=>!MN().shopDone[i.k]);toast('🔄 Meniu refăcut: '+r.n+' mese'+(I.length?' · '+I.length+' pe listă':' · ai tot'));
  if(typeof fView!=='undefined')fView='week';render()},'Refă meniul')}
/* integrare în Frigider: zona 🍲 Gătit, butoane, secțiunea „din ce ai” */
{const _v=mnPanV;mnPanV=function(){if(iCk){const sh=typeof ckSecV==='function'?ckSecV():'';return`${mnSeg()}<div class="ivz"><button data-ivz="">📦 Toate</button><button class="on" data-ivck>🍲 Gătit ${typeof ckList==='function'?ckList().length:0}</button></div>${sh}${iCanV()}`}
 const C=typeof ckList==='function'?ckList().length:0;let h=_v.apply(this,arguments);
 h=h.replace('<div class="ivz">',`<div class="ivz"><button data-ivck>🍲 Gătit ${C}</button>`).replace('<div class="ivact top">',`<div class="ivact top"><button class="btn m" data-ivstk>🔄 Actualizează stocul</button>`);
 const sec=typeof ckSecV==='function'?`<div class="ivck">${ckSecV()}</div>`:'';
 return h.replace('<div class="ivs">',sec+'<div class="ivs">').replace('<div class="ivact"><button class="btn m" data-ivadd',iCanV()+'<div class="ivact"><button class="btn m" data-ivadd')}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ivstk],[data-ivck],[data-ivrp]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
 if(b.hasAttribute('data-ivstk'))iStock();else if(b.hasAttribute('data-ivck')){iCk=1;render()}else iReplanAsk()},true);
/* Azi: dacă planul are gătit → „Am mâncat” scade porția */
{const _f=fzAte;fzAte=function(dd,s,tm){const e=(MN().plan[dd]||{})[s];if(e&&e.ck&&typeof ckEat==='function'){const ok=ckEat(e.ck,tm||nowT());if(ok){const l=data.life[data.life.length-1];if(l&&l.k==='food')l.mt=s;delete MN().plan[dd][s];save()}return ok}return _f.apply(this,arguments)}}
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('[data-ivz]'))iCk=0},true);
/* 4) la cumpărături: trec data cumpărării și când expiră fiecare produs */
let iBuyGo=0;
function iBuy(I){const t=today();let el=document.getElementById('ivbym');if(el)el.remove();el=document.createElement('div');el.id='ivbym';el.className='ivpm';
 const qv=i=>Array.isArray(i.q)?(i.q.length===1?i.q[0]:''):(i.q||'');
 el.innerHTML=`<div class="ivpb"><h2>🛒 Am cumpărat</h2><small class="mu">Trec în frigider și cămară. Pune data de pe etichetă; goală = o estimez eu (cu „~”).</small>
 <div class="ivbt"><label>📅 Cumpărat<input type="date" data-yb value="${t}"></label><label>Produse<input value="${I.length}" disabled></label></div>
 <div class="ivyh"><span>Produs · unde</span><span>Cât</span><span>⏳ Expiră</span></div><div class="ivpl">${I.map((i,k)=>{const g=iGuess(i.n);return`<div class="ivyr" data-yk="${k}"><span class="ivyn">${esc(i.n)}<select data-yz aria-label="Unde">${IZ.map(([z,e,n])=>`<option value="${z}"${z===g.z?' selected':''}>${e} ${n.replace('Frigider · ','').replace('Ușa frigiderului','Ușă').replace(/^./,c=>c.toUpperCase())}</option>`).join('')}</select></span><input data-yq value="${esc(qv(i))}" placeholder="cât"><input type="date" data-yx title="Expiră" placeholder="~${addD(t,g.d)}"></div>`}).join('')}</div>
 <div class="sba"><button type="button" data-yskip>Fără date</button><button type="button" class="p" data-ysv>Salvează</button></div></div>`;document.body.appendChild(el);
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===el){el.remove();return}if(!b||!(b.hasAttribute('data-ysv')||b.hasAttribute('data-yskip')))return;const sk=b.hasAttribute('data-yskip'),bb=el.querySelector('[data-yb]').value||t;let n=0,nx=0;
  el.querySelectorAll('.ivyr').forEach(r=>{const i=I[+r.dataset.yk],g=iGuess(i.n),z=r.querySelector('[data-yz]').value,q=r.querySelector('[data-yq]').value.trim(),x=sk?'':r.querySelector('[data-yx]').value,X=x||addD(bb,z==='cg'?90:g.d);if(x)nx++;
   const old=INV().find(o=>mnN(o.n)===mnN(i.n));if(old){Object.assign(old,{q:q||old.q,z,b:bb,x:X,o:'',est:x?0:1,od:g.od})}else iAdd({id:id(),n:i.n,q,z,b:bb,x:X,od:g.od,o:'',est:x?0:1});n++});
  iSync();MN().invPh=1;MN().stockAt=today();save();el.remove();toast('🛒 '+n+' în frigider/cămară'+(nx?' · '+nx+' cu dată':''));
  iBuyGo=1;const h=document.createElement('button');h.dataset.mnbuy='';h.hidden=true;document.body.appendChild(h);h.click();h.remove();iBuyGo=0})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mnbuy]');if(!b||iBuyGo)return;const m=MN(),I=mnShopItems().filter(i=>m.shopDone[i.k]);if(!I.length)return;e.stopImmediatePropagation();e.preventDefault();iBuy(I)},true);

/* ===== src/units.js ===== */
/* V7.28.0: cantități unice (câte × cât are unul), desfăcut / nedesfăcut, zone strânse, căutare */
const IU=[['buc','buc','buc'],['pachet','pachet','pachete'],['borcan','borcan','borcane'],['cutie','cutie','cutii'],['sticlă','sticlă','sticle'],['caserolă','caserolă','caserole'],['pungă','pungă','pungi'],['doză','doză','doze'],['plic','plic','plicuri'],['felie','felie','felii'],['căpățână','căpățână','căpățâni'],['cățel','cățel','căței'],['legătură','legătură','legături']];
const IUR=[[/^buc/,'buc'],[/^pach/,'pachet'],[/^borc/,'borcan'],[/^cut/,'cutie'],[/^stic/,'sticlă'],[/^caser/,'caserolă'],[/^pung/,'pungă'],[/^doz/,'doză'],[/^plic/,'plic'],[/^feli/,'felie'],[/^capat/,'căpățână'],[/^cat(ei|el)/,'cățel'],[/^legat/,'legătură']];
const iSU=w=>{w=String(w).toLowerCase();return/^kg/.test(w)?'kg':/^ml/.test(w)?'ml':/^(l|litr)/.test(w)?'l':'g'};
const iUW=w=>{const k=mnN(w);for(const[r,u]of IUR)if(r.test(k))return u;return''};
const iNum=x=>x==='½'?0.5:x==='¼'?0.25:parseFloat(String(x).replace(',','.'));
const iCs=c=>c===0.5?'½':c===0.25?'¼':String(+(+c).toFixed(2)).replace('.',',');
const iSz=(s,su)=>su==='g'&&s>=1000?iCs(s/1000)+' kg':su==='ml'&&s>=1000?iCs(s/1000)+' l':iCs(s)+' '+su;
const iPl=(c,u)=>{const r=IU.find(x=>x[0]===u);return r?(c>1?r[2]:r[1]):u};
const SZR=/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(kg|gr|g|grame|ml|l|litri|litru)\b\.?/i;
/* „Mălai 375 gr” + „2 buc” → {n:'Mălai', c:2, u:'buc', s:375, su:'g'} */
function iParse(n,q){let name=String(n||'').trim(),c=null,u='',s=null,su='',qn='';const N='(\\d+(?:[.,]\\d+)?|½|¼)';
 const mm=name.match(SZR);if(mm&&name.replace(mm[0],'').trim().length>1){s=iNum(mm[1]);su=iSU(mm[2]);name=name.replace(mm[0],' ').replace(/\s+/g,' ').replace(/\s+([,)])/g,'$1').trim()}
 q=String(q||'').trim();let r;
 if(!q){}
 else if(r=q.match(new RegExp('^'+N+'\\s*(?:([a-zăâîșțA-Z]+)\\s*)?[x×]\\s*'+N+'\\s*(kg|gr|g|grame|ml|l|litri|litru)\\b','i'))){c=iNum(r[1]);u=r[2]?iUW(r[2]):'';s=iNum(r[3]);su=iSU(r[4])}
 else if(r=q.match(new RegExp('^'+N+'\\s*(kg|gr|g|grame|ml|l|litri|litru)\\.?$','i'))){if(s==null){c=1;s=iNum(r[1]);su=iSU(r[2])}else{c=1;qn=''}}
 else if(r=q.match(new RegExp('^'+N+'\\s*([a-zăâîșțA-ZĂÂÎȘȚ]+)\\.?$')))
  {c=iNum(r[1]);u=iUW(r[2])||r[2].toLowerCase()}
 else if(r=q.match(new RegExp('^'+N+'$'))){c=iNum(r[1])}
 else qn=q;
 {const w=name.replace(/\([^)]*\)/g,'').match(/(?:^|\s)(borcan|cutie|cutii|sticl[aă]|pung[aă]|caserol[aă]|plic|pachet|doz[aă])(?=\s|$)/i);if(w&&(!u||u==='buc')&&name.replace(w[0],'').trim().length>2){u=iUW(w[1]);name=name.replace(w[0],' ').replace(/\s+/g,' ').trim()}}
 if(c==null)c=1;if(u==='buc'&&s==null&&c===1&&!q)u='';return{n:name,c,u,s,su,qn}}
function iFmt(i){if(i.qn)return i.qn;const c=i.c??1;if(i.s){const one=iSz(i.s,i.su);if(c===1&&(!i.u||i.u==='buc'))return one;return(i.u&&i.u!=='buc'?iCs(c)+' '+iPl(c,i.u):iCs(c))+' × '+one}return i.u?iCs(c)+' '+iPl(c,i.u):c!==1?iCs(c)+' buc':''}
const iTot=i=>i.s&&!i.qn&&(i.c||1)>1?iSz(i.s*(i.c||1),i.su):'';
/* normalizare: la produse noi (fără c) sau când cantitatea a fost scrisă de mână (q schimbat) */
function iNorm(i){const m=MN(),old=i.n,oq=i.q||'';if(i.c==null){const p=iParse(i.n,i.q);Object.assign(i,{c:p.c,u:p.u,s:p.s,su:p.su,qn:p.qn});if(p.n&&p.n!==old){i.n=p.n;const k=m.pantry.findIndex(x=>mnN(x)===mnN(old));if(k>=0){if(m.pantry.some(x=>mnN(x)===mnN(p.n)))m.pantry.splice(k,1);else m.pantry[k]=p.n}}}
 else{const p=iParse('',i.q);i.c=p.c;if(p.u)i.u=p.u;else if(!p.qn&&/^\s*[\d½¼.,]+\s*$/.test(i.q||''))i.u=i.u||'';if(p.s!=null){i.s=p.s;i.su=p.su}i.qn=p.qn}
 i.q=iFmt(i);i._qf=i.q;return old!==i.n||oq!==i.q}
{const _s=iSync;iSync=function(){const m=MN(),L=INV();let n=0;L.forEach(i=>{if(i.c==null||i.q!==i._qf){if(iNorm(i)&&i.b&&i.b<=today())n++}});_s();
 if(!m.unitMig){m.unitMig=1;if(n)setTimeout(()=>{save();toast('🧹 Am aranjat cantitățile la '+n+(n===1?' produs':' produse'))},400)}}}
/* rând: nume curat + cantitate unică + desfăcut/nedesfăcut + „−” */
const iDD=d=>d.slice(8)+'.'+d.slice(5,7);
iRow=i=>{const[l,c]=iLbl(i),g=iGuess(i.n),z=IZN(i.z),q=iFmt(i),t=iTot(i);
 return`<div class="ivr" data-ived="${i.id}" data-nm="${esc(mnN(i.n))}" role="button" tabindex="0"><span class="ive">${g.e}</span><span class="ivn">${esc(i.n)}<small>${q?`<b class="ivq">${esc(q)}</b>`:''}${t?t+' · ':''}<button class="ivop${i.o?' on':''}" data-ivop="${i.id}">${i.o?'🔓 desfăcut '+iDD(i.o):'🔒 sigilat'}</button>${!iZ&&(iDays(i)??99)<=3?' '+z[1]+' '+esc(z[2].replace('Frigider · ','')):''}</small></span><span class="ivb ${c}">${l}</span><button class="ivmn" data-ivm="${i.id}" aria-label="Am folosit unul">−</button></div>`};
function iOpenT(it){if(it.o){it.o='';toast('🔒 '+it.n+' · sigilat')}else{it.o=today();if(!it.od)it.od=iGuess(it.n).od||3;toast('🔓 '+it.n+' desfăcut azi · '+iLbl(it)[0])}iSync();save();render()}
function iUse(it){const c=it.c??1,nc=c>1?c-1:c===1?0:0;if(nc<=0){const r=iDel(it.id);save();render();if(r)toast('✓ '+it.n+' terminat',()=>{INV().splice(r[0],0,r[1]);if(!MN().pantry.some(p=>mnN(p)===mnN(it.n)))MN().pantry.push(it.n);iSync();save();render()});return}
 const prev={c:it.c,o:it.o,q:it.q};it.c=nc;const wasO=!!it.o;if(wasO)it.o='';it.q=iFmt(it);it._qf=it.q;iSync();save();render();toast('− '+it.n+' · a rămas '+it.q+(wasO?' (sigilat)':''),()=>{Object.assign(it,prev);it._qf=it.q;iSync();save();render()})}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ivop],[data-ivm],[data-ivzt],[data-ivbas]');if(!b)return;
 if(b.dataset.ivzt!=null){e.stopImmediatePropagation();e.preventDefault();const k=b.dataset.ivzt;iOpen.has(k)?iOpen.delete(k):iOpen.add(k);render();return}
 if(b.hasAttribute('data-ivbas')){e.stopImmediatePropagation();const m=MN();m.set=m.set||{};m.set.basic=b.checked?1:0;save();setTimeout(render,0);return}
 e.stopImmediatePropagation();e.preventDefault();const it=INV().find(i=>i.id===(b.dataset.ivop||b.dataset.ivm));if(!it)return;if(b.dataset.ivop)iOpenT(it);else iUse(it)},true);
/* căutare: filtrează pe loc, fără re-randare */
document.addEventListener('input',e=>{if(!e.target.matches||!e.target.matches('[data-ivq]'))return;const q=mnN(e.target.value),R=document.querySelector('.ivroot');if(!R)return;R.classList.toggle('ivsq',!!q);
 R.querySelectorAll('.ivr').forEach(r=>{r.hidden=!!q&&!(r.dataset.nm||'').includes(q)});R.querySelectorAll('.ivl').forEach(l=>{const v=[...l.querySelectorAll('.ivr')].some(r=>!r.hidden),h=l.previousElementSibling;l.hidden=!!q&&!v;if(h&&h.classList.contains('ivh'))h.hidden=!!q&&!v})});
/* formular nou: câte × cât are unul, desfăcut sau nu */
iForm=function(it,z0){const t=today(),nm=[...new Set([...PDEF,...IPH.map(x=>x[0])])];
 ask(it?'✎ '+it.n:'＋ Produs',[{n:'n',l:'Ce e',w:1,v:it?it.n:'',list:nm,ph:'ex. Mălai'},
  {n:'c',l:'Câte am',t:'number',step:'0.5',min:0,im:'decimal',v:it?(it.qn?'':it.c??1):1},{n:'u',l:'Ce fel',t:'select',o:[['','—'],...IU.map(x=>[x[0],x[2]])],v:it?it.u||'':'buc'},
  {n:'s',l:'Cât are unul',t:'number',step:'any',min:0,im:'decimal',v:it&&it.s?it.s:'',ph:'375'},{n:'su',l:'Unitate',t:'select',o:[['g','g'],['kg','kg'],['ml','ml'],['l','l']],v:it&&it.su?it.su:'g'},
  {n:'z',l:'Unde',t:'select',o:IZ.map(([k,e,n])=>[k,e+' '+n]),v:it?it.z:z0||'fr'},{n:'b',l:'📅 Cumpărat',t:'date',v:it?it.b:t},{n:'x',l:'⏳ Expiră (gol = estimez)',t:'date',v:it&&!it.est?it.x:''},
  {n:'d',l:'Desfăcut?',t:'select',o:[['0','🔒 Nu, e sigilat'],['1','🔓 Da, e desfăcut / început']],v:it&&it.o?'1':'0'},{n:'o',l:'Desfăcut pe',t:'date',v:it&&it.o?it.o:t},
  {n:'od',l:'🔓 După desfacere ține',t:'select',o:[['0','nu contează'],['1','1 zi'],['3','3 zile'],['5','5 zile'],['7','1 săptămână'],['14','2 săptămâni'],['30','1 lună'],['60','2 luni']],v:String(it?it.od||0:3)},
  ...(it?[]:[{n:'pr',l:'Preț (opțional → și în Buget)',t:'number',v:''}])],v=>{const raw=(v.n||'').trim();if(!raw)return;const p=iParse(raw,''),n=p.n||raw,gg=iGuess(n),b=v.b||t;
  const S=+v.s>0?+v.s:p.s,SU=+v.s>0?v.su:p.su;const o={n,c:+v.c>0?+v.c:1,u:v.u,s:S||null,su:S?SU:'',qn:'',z:v.z||gg.z,b,x:v.x||addD(b,(v.z||gg.z)==='cg'?90:gg.d),od:+v.od||gg.od||0,o:v.d==='1'?(v.o||t):'',est:v.x?0:1};o.q=iFmt(o);o._qf=o.q;
  if(it){const on=it.n;Object.assign(it,o);if(mnN(on)!==mnN(n)){const m=MN(),k=m.pantry.findIndex(x=>mnN(x)===mnN(on));if(k>=0)m.pantry[k]=n;else m.pantry.push(n)}iSync();save();toast('Salvat · '+(o.q||n));render();return}
  iAdd({id:id(),...o});save();toast('＋ '+n+(o.q?' · '+o.q:'')+' · '+iLbl(o)[0]);
  if(+v.pr>0){try{localStorage.setItem('am-pending-buy',JSON.stringify({items:[n],price:+v.pr,at:Date.now()}));const pd=parent&&parent!==window?parent.document:null;if(pd){const a=pd.createElement('button');a.dataset.nv='b:add';a.hidden=true;pd.body.appendChild(a);a.click();a.remove()}}catch(e){}}
  render()},it?'Salvează':'Adaugă','Anulează',d=>{const F=d.querySelector('form')||d,g=k=>F.querySelector('[name='+k+']');const pv=document.createElement('div');pv.className='ivpv w';const lo=g('o')&&g('o').closest('label');
   const up=()=>{const p=iParse(g('n').value,''),S=+g('s').value>0?+g('s').value:p.s,o={c:+g('c').value>0?+g('c').value:1,u:g('u').value,s:S,su:+g('s').value>0?g('su').value:p.su};const q=iFmt(o),tt=iTot(o);pv.textContent=q?'= '+q+(tt?' · total '+tt:''):'';pv.hidden=!q;if(lo)lo.hidden=g('d').value!=='1'};
   const a=g('od')&&g('od').closest('label');if(a)a.after(pv);else F.appendChild(pv);F.addEventListener('input',up);F.addEventListener('change',up);up()})};
/* ecranul frigiderului: căutare, butoane pe 3 coloane, comutator condimente */
{const _v=mnPanV;mnPanV=function(){const h=_v.apply(this,arguments);if(iCk)return'<div class="ivroot">'+h+'</div>';const bs=(MN().set||{}).basic!==0;
 return'<div class="ivroot">'+h.replace('<div class="ivs">','<input class="ivsrch" data-ivq type="search" placeholder="🔍 Caut produs… (ex. roșii)" autocomplete="off"><div class="ivs">')
  .replace(/(<div class="ivh">[^<]*Din ce ai acum[\s\S]*?<\/div>)/,`$1<label class="ivbas"><input type="checkbox" data-ivbas${bs?' checked':''}> 🧂 Sare, piper, boia, ulei – le am mereu</label>`)+'</div>'}}
/* V7.28.1: produsele trecute la cheltuieli în Buget intră și în frigider / cămară */
function iPendInv(){let P;try{P=JSON.parse(localStorage.getItem('am-pending-inv')||'null')}catch(e){}if(!P||!P.length||typeof pid==='undefined'||!pid)return;localStorage.removeItem('am-pending-inv');let n=0;const t=today();
 P.forEach(g=>{const b=g.b&&g.b<=t?g.b:t;(g.items||[]).forEach(i=>{const p=iParse(i.n,''),nm=p.n||i.n,gg=iGuess(nm),z=i.z||gg.z,s=i.s||p.s,su=i.s?i.su:p.su;
  const o={n:nm,c:i.c||1,u:i.u==='buc'&&!s&&(i.c||1)===1?'':i.u||'',s:s||null,su:s?su:'',qn:'',z,b,x:i.x||addD(b,z==='cg'?90:gg.d),od:gg.od||0,o:'',est:i.x?0:1};o.q=iFmt(o);o._qf=o.q;
  const old=INV().find(x=>mnN(x.n)===mnN(nm));if(old){if((old.s||null)===(o.s||null)&&(old.su||'')===(o.su||'')&&!old.qn){o.c=+((old.c??1)+o.c).toFixed(2);if(!o.u)o.u=old.u||'';o.q=iFmt(o);o._qf=o.q}if(!i.z)o.z=old.z;if(!i.x)o.x=addD(b,o.z==='cg'?90:gg.d);Object.assign(old,o)}else iAdd({id:id(),...o});n++})});
 if(n){iSync();{const m=MN();m.shopX=(m.shopX||[]).filter(x=>!mnHas(x.n))}MN().stockAt=t;save();try{render()}catch(e){}toast('🧊 '+n+(n===1?' produs intrat':' produse intrate')+' în frigider / cămară')}}
window.addEventListener('storage',e=>{if(e.key==='am-pending-inv')setTimeout(iPendInv,100)});setInterval(iPendInv,3000);setTimeout(iPendInv,1500);

window.AM_SHOP=()=>{try{if(typeof pid==='undefined'||!pid)return[];const m=MN();return mnShopItems().filter(i=>!m.shopDone[i.k]).map(i=>({n:i.n,q:i.qs||''}))}catch(e){return[]}};

/* ===== src/consume.js ===== */
/* V7.29.0: stocul scade singur când mănânci / gătești · „început” cu nivel · masă din frigider · istoric stoc */
const ICONT=/salat|icre|zacusc|sm[aâ]nt[aâ]n|\bunt\b|br[aâ]nz|telemea|ca[sș]caval|gem|dulcea|miere|\bsos|pesto|mu[sș]tar|ketchup|maionez|humus|hummus|pate|pat[eé]u|delma|untur|iaurt grec|kefir|lapte|smant|cremă|crema|ulei|o[tț]et|zah[aă]r|f[aă]in[aă]|orez|m[aă]lai|ov[aă]z|paste|spaghet|cafea|ceai|condiment|boia|piper|sare/i;
const iLvS=l=>l>=.875?'':l>=.625?'¾':l>=.375?'½':l>.05?'¼':'gol';
const iIsCnt=it=>!ICONT.test(mnN(it.n))&&(!it.s||!/^(ml|l|kg)$/.test(it.su))&&!(it.s&&it.su==='g'&&it.s>=500&&(it.c??1)<=2)&&['','buc','felie','cățel','căpățână','legătură','doză','plic'].includes(it.u||'');
const iSnapI=it=>JSON.parse(JSON.stringify(it));
const iRem=it=>it.s&&(it.lv??1)<.99?'rămas '+iSz(+(((it.c??1)-1+(it.lv??1))*it.s).toFixed(2),it.su):'';
const iQd=it=>iRem(it)||(iFmt(it)||'1 buc')+(it.o&&it.lv!=null&&it.lv<.99&&iLvS(it.lv)?' (~'+iLvS(it.lv)+')':'');
/* potrivire „Cremvurști” ↔ „Crenvurști mici”, „Pâine” ↔ „Pâine feliată Vel Pitar” */
const iLev=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]};
const iTok=s=>mnN(s).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=3&&!['din','cu','de','la','si','pe','fara','pentru'].includes(w));
function iMatch(n){const A=iTok(n);if(!A.length)return null;let best=null,bs=0;INV().forEach(it=>{const B=iTok(it.n);let k=0;A.forEach(a=>{if(B.some(b=>b===a||(a.length>=4&&b.length>=4&&(b.startsWith(a.slice(0,5))||a.startsWith(b.slice(0,5))))||iLev(a,b)<=(a.length>5?2:1)))k++});
 if(k===A.length){const sc=k*10-B.length+(it.o?3:0)-((iDays(it)??99)/100)+(it.z==='cg'?-5:0);if(sc>bs){bs=sc;best=it}}});return best}
/* ce înseamnă cantitatea scrisă la masă */
const IPW=[[/cartof/,150],[/ceap/,100],[/rosi/,120],[/morcov/,80],[/ardei/,120],[/castrav/,150],[/\bmer|\bmar\b/,150],[/banan/,120],[/lama/,100],[/usturoi/,5],[/dovlec/,300],[/vinet/,300]];
function iUseOf(q,it){q=String(q||'').trim().toLowerCase();let r;{const m=q.match(/^([\d.,]+)\s*(buc|bucati|bucăți)?\s*$/),w=IPW.find(x=>x[0].test(mnN(it.n)));if(m&&w&&!iIsCnt(it)&&it.s&&/^(g|kg)$/.test(it.su))return{t:'amt',v:parseFloat(m[1].replace(',','.'))*w[1],u:'g'}}
 if(/^pu[tț]in/.test(q))return{t:'lv',v:.25};if(/^jum/.test(q))return{t:'lv',v:.5};if(/^tot/.test(q))return{t:'lv',v:1};
 if(r=q.match(/^([\d.,]+|½|¼)\s*(kg|gr|g|grame|ml|l|litri|litru)\b/))return{t:'amt',v:iNum(r[1])*(/^kg$/.test(r[2])||/^(l|litr)/.test(r[2])?1000:1),u:/^(ml|l|litr)/.test(r[2])?'ml':'g'};
 if(r=q.match(/^([\d.,]+|½|¼)/)){const n=iNum(r[1]);return iIsCnt(it)?{t:'cnt',v:n}:{t:'lv',v:.25}}
 return iIsCnt(it)?{t:'cnt',v:1}:{t:'lv',v:.25}}
/* aplică: întoarce false dacă produsul s-a terminat (se scoate) */
function iApply(it,u){const c=it.c??1;if(!it.od)it.od=iGuess(it.n).od||3;
 if(u.t==='cnt'&&iIsCnt(it)){it.c=Math.max(0,+(c-u.v).toFixed(2));if(it.c<=0)return false}
 else if(u.t==='amt'&&it.s){const base=(it.su==='kg'||it.su==='l')?it.s*1000:it.s,lv=it.lv??1;let rem=(c-1)*base+lv*base-u.v;if(rem<=base*.02)return false;const nc=Math.ceil(rem/base-1e-9);it.c=nc;it.lv=+((rem-(nc-1)*base)/base).toFixed(3);if(it.lv<.99){it.o=it.o||today()}else{it.lv=1;it.o=''}}
 else{const f=u.t==='lv'?u.v:u.t==='amt'?.25:Math.min(1,.25*(u.v||1));if(!it.o){it.o=today();it.lv=1}let lv=(it.lv??1)-f;if(lv<=.05){it.c=c-1;if(it.c<=0)return false;it.o='';it.lv=1}else it.lv=+lv.toFixed(3)}
 it.q=iFmt(it);it._qf=it.q;return true}
function iRestore(sn,idv){const L=INV(),k=L.findIndex(x=>x.id===idv);if(!sn){if(k>=0)L.splice(k,1);return}if(k>=0){Object.keys(L[k]).forEach(x=>delete L[k][x]);Object.assign(L[k],iSnapI(sn))}else L.push(iSnapI(sn));const m=MN();if(!m.pantry.some(p=>mnN(p)===mnN(sn.n)))m.pantry.push(sn.n)}
function iPost(idv){const it=INV().find(x=>x.id===idv);return it?iSnapI(it):null}
/* istoric */
const iLog=()=>{const m=MN();return m.stLog||(m.stLog=[])};
function iLogAdd(k,title,rows){rows=rows.filter(r=>r.txt);if(!rows.length)return null;const e={id:id(),d:today(),t:nowT(),k,title,rows};iLog().unshift(e);if(iLog().length>150)iLog().length=150;return e}
function iDiffTxt(a,b){if(!a&&b)return'+ '+(iFmt(b)||'1 buc');if(a&&!b)return'scos';if(!a||!b)return'';const p=[];const qa=iRem(a)?iRem(a).replace('rămas ',''):iFmt(a),qb=iRem(b)?iRem(b).replace('rămas ',''):iFmt(b);if(qa!==qb)p.push((qa||'1 buc')+' → '+(qb||'1 buc'));if(!a.o&&b.o)p.push('🔓 început'+(!b.s&&iLvS(b.lv??1)?' · ~'+iLvS(b.lv??1):''));if(a.o&&!b.o&&qa===qb)p.push('🔒 sigilat');if(a.o&&b.o&&(a.lv??1)!==(b.lv??1)&&!b.s)p.push('~'+(iLvS(a.lv??1)||'plin')+' → ~'+iLvS(b.lv??1));if(a.x!==b.x&&!p.length)p.push('expiră '+iDD(b.x));if(a.z!==b.z&&!p.length)p.push('mutat');if(a.n!==b.n&&!p.length)p.push('redenumit');return p.join(' · ')}
function iDiff(S0){const A=new Map(S0.map(x=>[x.id,x])),B=new Map(INV().map(x=>[x.id,iSnapI(x)])),rows=[];new Set([...A.keys(),...B.keys()]).forEach(k=>{const a=A.get(k)||null,b=B.get(k)||null;if(JSON.stringify(a)===JSON.stringify(b))return;const txt=iDiffTxt(a,b);if(txt)rows.push({id:k,n:(b||a).n,txt,snap:a,post:b})});return rows}
/* foaia „Am scăzut din frigider” */
let iEP=null;
function iEatSheet(title,R,kind){if(!R.length)return;const auto=R.filter(r=>r.it);R.forEach(r=>{if(r.it){r.snap=iSnapI(r.it);r.on=1;r.alive=iApply(r.it,r.u);if(!r.alive)iDel(r.it.id);r.post=r.alive?iPost(r.it.id):null}});iSync();save();
 const lg=iLogAdd(kind,title,auto.map(r=>({id:r.it.id,n:r.it.n,txt:iDiffTxt(r.snap,r.post),snap:r.snap,post:r.post})));
 if(R.every(r=>r.pick)&&auto.length===R.length){toast('📦 Scăzut din stoc: '+auto.map(r=>r.it.n.split(' ')[0]).join(', '),()=>{auto.forEach(r=>iRestore(r.snap,r.it.id));if(lg)lg.undone=1;iSync();save();render()});return}
 iEP={R,lg};let el=document.getElementById('iesm');if(el)el.remove();el=document.createElement('div');el.id='iesm';el.className='ivpm';const lvs=[['¾',.75],['½',.5],['¼',.25],['gol',0]];
 const row=(r,k)=>r.it?`<label class="iesr"><input type="checkbox" data-iek="${k}" ${r.on?'checked':''}><span><b>${esc(r.it.n)}</b><small class="iea" data-iea="${k}">${esc(iDiffTxt(r.snap,r.post)||'—')}</small>${!r.alive||iIsCnt(r.it)||r.u.t==='amt'?'':`<span class="ielv">${lvs.map(([l,v])=>`<button type="button" data-iel="${k}|${v}" class="${r.post&&Math.abs((r.post.lv??1)-v)<.13&&v?'on':''}">${l}</button>`).join('')}</span>`}</span></label>`:`<div class="iesr off"><input type="checkbox" disabled><span><b>${esc(r.n)}</b><small>nu e în stoc</small></span></div>`;
 el.innerHTML=`<div class="ivpb"><h2>📦 ${kind==='cook'?'Am scăzut ingredientele':'Am scăzut din frigider'}</h2><small class="mu">${esc(title)} · debifează ce nu vrei scăzut.</small><div class="ivpl">${R.map(row).join('')}</div>
 <div class="sba"><button type="button" data-ieu>Anulează tot</button><button type="button" class="p" data-ieok>Gata</button></div></div>`;document.body.appendChild(el)}
function iEpUpd(k){const r=iEP.R[k],a=document.querySelector(`[data-iea="${k}"]`);if(a)a.textContent=r.on?iDiffTxt(r.snap,r.post)||'—':'nu se scade';if(iEP.lg){iEP.lg.rows=iEP.R.filter(x=>x.it&&x.on).map(x=>({id:x.it.id,n:x.it.n,txt:iDiffTxt(x.snap,x.post),snap:x.snap,post:x.post})).filter(x=>x.txt);if(!iEP.lg.rows.length)iLog().splice(iLog().indexOf(iEP.lg),1)}iSync();save()}
document.addEventListener('click',e=>{const el=document.getElementById('iesm');if(!el||!el.contains(e.target)||!iEP)return;const b=e.target.closest('button,input');if(e.target===el){el.remove();iEP=null;render();return}if(!b)return;
 if(b.dataset.iek!=null){const k=+b.dataset.iek,r=iEP.R[k];r.on=b.checked?1:0;if(r.on){const it=INV().find(x=>x.id===r.it.id)||(iRestore(r.snap,r.it.id),INV().find(x=>x.id===r.it.id));Object.assign(it,iSnapI(r.post||r.snap));if(!r.post)iDel(r.it.id)}else iRestore(r.snap,r.it.id);iEpUpd(k);return}
 if(b.dataset.iel){const[k,v]=b.dataset.iel.split('|'),r=iEP.R[+k];iRestore(r.snap,r.it.id);const it=INV().find(x=>x.id===r.it.id);const lv=+v;if(lv>0){it.o=it.o||today();if(!it.od)it.od=iGuess(it.n).od||3;it.lv=lv;it.q=iFmt(it);it._qf=it.q;r.post=iSnapI(it);r.alive=true}else{it.c=(it.c??1)-1;if(it.c<=0){iDel(it.id);r.post=null;r.alive=false}else{it.o='';it.lv=1;it.q=iFmt(it);it._qf=it.q;r.post=iSnapI(it)}}r.on=1;const cb=el.querySelector(`[data-iek="${k}"]`);if(cb)cb.checked=true;el.querySelectorAll(`[data-iel^="${k}|"]`).forEach(x=>x.classList.toggle('on',x===b&&lv>0));iEpUpd(+k);return}
 if(b.hasAttribute('data-ieu')){iEP.R.forEach(r=>{if(r.it&&r.on)iRestore(r.snap,r.it.id)});if(iEP.lg){const i=iLog().indexOf(iEP.lg);if(i>=0)iLog().splice(i,1)}iSync();save();el.remove();iEP=null;toast('Nu s-a scăzut nimic');render();return}
 if(b.hasAttribute('data-ieok')){el.remove();iEP=null;render()}});
/* scanare: mese și mâncare gătită noi → scad din stoc */
window.iPick={};let iScT=0,iScOn=0;
function iScan(){if(iScOn||typeof pid==='undefined'||!pid||!data||!data.life)return;iScOn=1;try{const m=MN();const F=data.life.filter(x=>x.pid===pid&&x.k==='food'&&!x.stk),C=ckList().filter(c=>!c.stk);
 if(!m.stkV){m.stkV=1;F.forEach(x=>x.stk=1);C.forEach(c=>c.stk=1);if(F.length||C.length)save();return}
 if(!F.length&&!C.length)return;iSync();F.forEach(x=>x.stk=1);C.forEach(c=>c.stk=1);if((m.set||{}).autoStk===0){save();return}
 F.filter(x=>x.mt!=='bau'&&((x.items||[]).length||(x.drinks||[]).length)).forEach(x=>{const R=[];[...(x.items||[]).filter(i=>!i.ck),...(x.drinks||[]).filter(d=>iMatch(d.n))].forEach(i=>{const pk=window.iPick[mnN(i.n)+'|'+i.q];let it=pk?INV().find(z=>z.id===pk.sid):null;if(!it)it=iMatch(i.n);if(it&&R.some(r=>r.it===it))return;R.push(it?{it,u:pk?pk.u:iUseOf(i.q,it),pick:!!pk}:{n:i.n})});window.iPick={};if(R.some(r=>r.it))iEatSheet('🍽 '+(FT.find(t=>t[0]===x.mt)||['','Masă'])[1]+' · '+(x.time||''),R,'meal');else save()});
 C.forEach(c=>{const r=mnAll().find(r=>mnN(r.n)===mnN(c.n));if(!r){save();return}const f=czF(r),R=[];r.ing.forEach(i=>{if((m.set||{}).basic!==0&&mnHas(i.n)&&!iMatch(i.n))return;const it=iMatch(i.n);if(it&&R.some(x=>x.it===it))return;R.push(it?{it,u:iUseOf(scQ(i.q,f),it)}:{n:i.n})});if(R.some(x=>x.it))iEatSheet('👩‍🍳 '+c.n+' · '+czPers()+' pers.',R,'cook');else save()})
 }finally{iScOn=0}}
setTimeout(iScan,700);{const _sv=Store.save;Store.save=function(){const r=_sv.apply(this,arguments);clearTimeout(iScT);iScT=setTimeout(iScan,200);return r}}
/* D · masa direct din frigider */
let iPkSel={};
function iPicker(){if(typeof fRead==='function')fRead();try{iSync()}catch(e){}iPkSel={};let el=document.getElementById('ipkm');if(el)el.remove();el=document.createElement('div');el.id='ipkm';el.className='ivpm';
 const L=INV().filter(i=>i.z!=='cg').sort((a,b)=>(iDays(a)??999)-(iDays(b)??999));
 const ctl=it=>iIsCnt(it)?`<span class="ipst"><button type="button" data-ipm="${it.id}|-1">−</button><b data-ipv="${it.id}">0</b><button type="button" data-ipm="${it.id}|1">+</button></span>`:it.s&&/^(ml|l)$/.test(it.su)?`<span class="ielv">${[[250,'250 ml'],[500,'500 ml'],[1000,'1 l']].map(([v,l])=>`<button type="button" data-ipa="${it.id}|${v}|ml|${l}">${l}</button>`).join('')}</span>`:`<span class="ielv">${[['.25','puțin'],['.5','jumătate'],['1','tot']].map(([v,l])=>`<button type="button" data-ipl="${it.id}|${v}|${l}">${l}</button>`).join('')}</span>`;
 el.innerHTML=`<div class="ivpb"><h2>🧊 Din frigider</h2><small class="mu">Alege ce iei la masă. La salvare scade exact.</small><input class="ivsrch" data-ipq type="search" placeholder="🔍 Caut…"><div class="ippk" data-ipsum></div><div class="ivpl">${L.map(it=>`<div class="iprr" data-ipn="${esc(mnN(it.n))}"><span class="ive">${iGuess(it.n).e}</span><span class="ivn">${esc(it.n)}<small>ai ${esc(iQd(it))}</small></span>${ctl(it)}</div>`).join('')}</div>
 <div class="sba"><button type="button" data-ipx>Renunț</button><button type="button" class="p" data-ipok>Pun la masă</button></div></div>`;document.body.appendChild(el)}
function iPkSum(){const el=document.getElementById('ipkm');if(!el)return;const S=Object.entries(iPkSel).filter(([,v])=>v);el.querySelector('[data-ipsum]').innerHTML=S.map(([k,v])=>{const it=INV().find(x=>x.id===k);return`<i>${esc(it.n)} · ${esc(v.q)}</i>`}).join('');el.querySelector('[data-ipok]').textContent=S.length?'Pun la masă ('+S.length+')':'Pun la masă'}
document.addEventListener('click',e=>{const el=document.getElementById('ipkm');if(!el||!el.contains(e.target))return;if(e.target===el){el.remove();return}const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.ipm){const[k,s]=d.ipm.split('|'),it=INV().find(x=>x.id===k),cur=iPkSel[k]?iPkSel[k].u.v:0,n=Math.max(0,Math.min(it.c??1,cur+ +s));const g=iGuess(it.n);iPkSel[k]=n?{q:n+' '+(it.u==='felie'?(n>1?'felii':'felie'):it.u&&it.u!=='buc'?iPl(n,it.u):'buc'),u:{t:'cnt',v:n}}:null;el.querySelector(`[data-ipv="${k}"]`).textContent=n;iPkSum();return}
 if(d.ipl||d.ipa){const p=(d.ipl||d.ipa).split('|'),k=p[0],on=b.classList.contains('on');b.parentNode.querySelectorAll('button').forEach(x=>x.classList.remove('on'));if(on){iPkSel[k]=null}else{b.classList.add('on');iPkSel[k]=d.ipl?{q:p[2],u:{t:'lv',v:+p[1]}}:{q:p[3],u:{t:'amt',v:+p[1],u:p[2]}}}iPkSum();return}
 if('ipx'in d){el.remove();return}
 if('ipok'in d){const S=Object.entries(iPkSel).filter(([,v])=>v);S.forEach(([k,v])=>{const it=INV().find(x=>x.id===k);const isDr=/^(ml)$/.test(v.u.u||'')&&/ap[aă]|suc|lapte|kefir|bere|vin/i.test(it.n);(isDr?(fF.drinks=fF.drinks||[]):fF.items).push({n:it.n,q:v.q});window.iPick[mnN(it.n)+'|'+v.q]={sid:k,u:v.u}});el.remove();render();if(S.length)toast('🧊 '+S.length+' din frigider')}},true);
document.addEventListener('input',e=>{if(!e.target.matches||!e.target.matches('[data-ipq]'))return;const q=mnN(e.target.value);document.querySelectorAll('#ipkm .iprr').forEach(r=>r.hidden=!!q&&!r.dataset.ipn.includes(q))});
/* butonul „🧊 Din frigider” în formularul de masă */
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{const b=document.querySelector('#ffm [data-fpa]');if(b&&!document.querySelector('#ffm [data-ipk]')&&INV().length)b.insertAdjacentHTML('afterend','<button type="button" class="btn m" data-ipk>🧊 Din frigider</button>')}catch(e){}return r}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ipk]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();iPicker()},true);
/* E · nivelul „început” pe bară + aproape terminate */
{const _row=iRow;iRow=i=>{let h=_row(i);const rm=iRem(i);if(rm)h=h.replace(/(<b class="ivq">[^<]*<\/b>)/,'$1<b class="ivq">'+esc(rm)+'</b>');if(i.o&&!iIsCnt(i)&&!i.s){const lv=i.lv??1,k=Math.max(0,Math.round(lv*4));h=h.replace('</small></span>',`</small><span class="ivlvb" aria-label="cât a rămas">${[1,2,3,4].map(j=>`<button type="button" class="${j<=k?'f':''}" data-ivlv="${i.id}|${j/4}" aria-label="${j}/4"></button>`).join('')}<em>${lv>=.99?'plin':'~'+iLvS(lv)}</em></span></span>`)}return h}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ivlv],[data-ivlst],[data-ivhis],[data-ihu],[data-ihx],[data-ihauto]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
 if(d.ivlv){const[k,v]=d.ivlv.split('|'),it=INV().find(x=>x.id===k);if(!it)return;const s0=iSnapI(it);it.lv=+v;it.q=iFmt(it);it._qf=it.q;iLogAdd('lvl','🔓 Cât a rămas',[{id:k,n:it.n,txt:iDiffTxt(s0,it),snap:s0,post:iSnapI(it)}]);save();render();return}
 if(d.ivlst){const it=INV().find(x=>x.id===d.ivlst),m=MN();if(!it)return;if(!m.shopX.some(x=>mnN(x.n)===mnN(it.n))){m.shopX.push({id:id(),n:it.n,q:'',src:'stoc'});delete m.shopHide[mnN(it.n)]}save();toast('🛒 '+it.n+' pe listă');render();return}
 if('ivhis'in d){iHist();return}
 if(d.ihu){const g=iLog().find(x=>x.id===d.ihu);if(!g||g.undone)return;g.rows.forEach(r=>iRestore(r.snap,r.id));g.undone=1;iSync();save();toast('↩︎ Anulat: '+g.title);iHist();return}
 if('ihx'in d){const el=document.getElementById('ihsm');if(el)el.remove();render();return}
 if('ihauto'in d){const m=MN();m.set=m.set||{};m.set.autoStk=m.set.autoStk===0?1:0;save();iHist();return}},true);
const iLow=()=>INV().filter(i=>i.z!=='cg'&&((i.o&&!iIsCnt(i)&&(i.lv??1)<=.3&&(i.c??1)<=1)||(iIsCnt(i)&&i.c0&&(i.c??1)<=Math.max(1,Math.floor(i.c0/4)))));
{const _s=iSync;iSync=function(){INV().forEach(i=>{if(i.c0==null||(i.c??1)>i.c0)i.c0=i.c??1});return _s.apply(this,arguments)}}
/* F · istoric stoc */
function iHist(){let el=document.getElementById('ihsm');if(el)el.remove();el=document.createElement('div');el.id='ihsm';el.className='ivpm';const G={},t=today(),au=(MN().set||{}).autoStk!==0;iLog().forEach(g=>{(G[g.d]=G[g.d]||[]).push(g)});
 const dl=d=>d===t?'Azi':d===addD(t,-1)?'Ieri':iDD(d);
 el.innerHTML=`<div class="ivpb"><h2>📜 Istoric stoc</h2><label class="ivbas"><input type="checkbox" data-ihauto${au?' checked':''}> 📦 Scad automat din stoc când mănânc / gătesc</label><div class="ivpl">${Object.keys(G).length?Object.entries(G).map(([d,L])=>`<div class="ihd">${dl(d)}</div>${L.map(g=>`<div class="ihr${g.undone?' un':''}"><span class="iht">${esc(g.t)}</span><span class="ivn">${esc(g.title)}<small>${g.rows.map(r=>esc(r.n.split(' ').slice(0,3).join(' '))+' '+esc(r.txt)).join(' · ')}</small></span>${g.undone?'<em>anulat</em>':`<button type="button" class="ihu" data-ihu="${g.id}" aria-label="Anulează">↩︎</button>`}</div>`).join('')}`).join(''):'<p class="mu">Nimic încă. Aici apar mesele, gătitul, cumpărăturile și actualizările de stoc.</p>'}</div>
 <div class="sba"><button type="button" class="p" data-ihx>Închide</button></div></div>`;document.body.appendChild(el)}
/* jurnal automat pentru: actualizare stoc, cumpărături, „−”, meniul produsului, golește, din Buget */
let iS0=null;
window.addEventListener('pointerdown',e=>{const t=e.target;if(!t.closest||document.getElementById('iesm'))return;const ctx=t.closest('#ivsm')?['stock','🔄 Actualizare stoc']:t.closest('#ivbym')?['buy','🛒 Cumpărături']:t.closest('[data-ivm]')?['use','− Folosit']:t.closest('[data-ivop]')?['open','🔓 Desfăcut / sigilat']:t.closest('dialog,.ask,#askm')?['edit','✎ Modificare în frigider']:null;if(!ctx||typeof pid==='undefined'||!pid)return;
 const S0=INV().map(iSnapI),L0=iLog()[0];setTimeout(()=>{if(iLog()[0]!==L0||document.getElementById('iesm'))return;const rows=iDiff(S0);if(rows.length){iLogAdd(ctx[0],ctx[1],rows);save()}},700)},true);
{const _p=iPendInv;iPendInv=function(){const S0=typeof pid!=='undefined'&&pid?INV().map(iSnapI):null;const r=_p.apply(this,arguments);if(S0){const rows=iDiff(S0);if(rows.length){iLogAdd('buy','🛒 Din Buget',rows);save()}}return r}}
/* ecran frigider: buton istoric + aproape terminate */
{const _v=mnPanV;mnPanV=function(){let h=_v.apply(this,arguments);if(iCk)return h;h=h.replace('<input class="ivsrch" data-ivq','<div class="ivsrw"><input class="ivsrch" data-ivq').replace(/(data-ivq type="search"[^>]*>)/,'$1<button type="button" class="btn s m" data-ivhis>📜 Istoric</button></div>');
 const L=iLow();if(L.length)h=h.replace('<div class="ivs">',`<div class="ivh">🛒 Aproape terminate</div><div class="ivl">${L.map(i=>{const inL=MN().shopX.some(x=>mnN(x.n)===mnN(i.n));return`<div class="ivr"><span class="ive">${iGuess(i.n).e}</span><span class="ivn">${esc(i.n)}<small>${esc(iQd(i))}</small></span>${inL?'<span class="ivb g">✓ în listă</span>':`<button type="button" class="ivop" data-ivlst="${i.id}">＋ în listă</button>`}</div>`}).join('')}</div><div class="ivs">`);return h}}

/* ===== src/week.js ===== */
/* V7.33.0: date pentru „Săptămâna ta” (Acasă) */
window.AM_WEEK=function(off){try{if(typeof pid==='undefined'||!pid)return null;off=+off||0;const t=today(),to=addD(t,-7*off),from=addD(to,-6),pf=addD(from,-7),pt=addD(from,-1),r0=x=>Math.round(x);
 const B=pbp(pid,from,to),S=bpStats(B,pid),S0=bpStats(pbp(pid,pf,pt),pid),days=[];
 for(let d=from;d<=to;d=addD(d,1)){const L=B.filter(x=>x.date===d);days.push({d,sys:L.length?r0(Math.max(...L.map(x=>+x.sys))):null,dia:L.length?r0(Math.max(...L.map(x=>+x.dia))):null})}
 const mx=B.slice().sort((a,b)=>(b.sys-a.sys)||(b.dia-a.dia))[0],hi=B.filter(x=>x.sys>=140||x.dia>=90).length;
 const A=adh(pid,from,to),miss=Object.entries(A.days||{}).filter(([,ok])=>!ok).map(([d])=>d);
 let st=0;{const A2=adh(pid,addD(t,-120),t);for(let d=t;d>=addD(t,-120);d=addD(d,-1)){const v=A2.days[d];if(v===undefined){if(d===t)continue;if(st)break;else continue}if(v)st++;else break}}
 const F=data.life.filter(x=>x.pid===pid&&x.k==='food'&&x.date>=from&&x.date<=to&&x.mt!=='bau'),home=F.filter(x=>/gătit acasă/.test(x.txt||'')).length;
 const W=data.life.filter(x=>x.pid===pid&&x.k==='water'&&x.date>=from&&x.date<=to).reduce((s,x)=>s+(+x.q||+x.ml||0),0);
 let thrown=0;try{(MN().stLog||[]).filter(g=>g.d>=from&&g.d<=to&&!g.undone).forEach(g=>g.rows.forEach(r=>{if(r.txt==='scos')thrown++}))}catch(e){}
 const ex=[];try{INV().forEach(i=>{const d=iDays(i);if(d!=null&&d>=0&&d<=3)ex.push([i.n,d])})}catch(e){}ex.sort((a,b)=>a[1]-b[1]);
 return{from,to,bp:{n:S.n||0,sys:S.n?r0(S.sys):null,dia:S.n?r0(S.dia):null,psys:S0.n?r0(S0.sys):null,pdia:S0.n?r0(S0.dia):null,days,max:mx?{sys:+mx.sys,dia:+mx.dia,d:mx.date,t:mx.time}:null,hi},
  pills:{pct:A.pct==null?null:r0(A.pct),exp:A.exp,taken:A.taken,miss},streak:st,meals:{n:F.length,home},water:r0(W/7),thrown,expire:ex.slice(0,3)}}catch(e){console.error(e);return null}};

/* ===== src/meal34.js ===== */
/* V7.34.0: Rețete → Am gătit → Masă · „📦 Din ce am acasă” (tot inventarul) · bol în loc de porții */

/* ---------- utilitare ---------- */
const ZN=z=>{const r=IZ.find(x=>x[0]===z)||['','📦','Altele'];return[r[1],r[2].replace('Frigider · ','').replace('Ușa frigiderului','ușă')]};
const aLbl=(it,u)=>{if(!u)return'';if(u.t==='lv'&&it&&it.o&&(it.lv??1)<.99&&u.v>=(it.lv??1)-.01)return'tot ce a rămas';if(u.t==='cnt'){const n=u.v;return n+' '+(it.u==='felie'?(n>1?'felii':'felie'):it.u&&it.u!=='buc'?iPl(n,it.u):'buc')}if(u.t==='amt')return u.v>=1000?(u.v/1000+'').replace('.',',')+(u.u==='ml'?' l':' kg'):u.v+(u.u==='ml'?' ml':' g');return u.v>=.99?'tot':u.v>=.6?'¾':u.v>=.4?'½':'puțin'};
const aAfter=(it,u)=>{const x=iSnapI(it);const ok=iApply(x,u);return ok?'rămân '+iQd(x).replace(/^rămas /,''):'se termină → 🛒'};
function aUse(){const U={};try{(MN().stLog||[]).forEach(g=>g.rows.forEach(r=>{U[r.id]=(U[r.id]||0)+1}))}catch(e){}try{data.life.filter(x=>x.pid===pid&&x.k==='food').slice(-80).forEach(m=>(m.items||[]).forEach(i=>{const it=iMatch(i.n);if(it)U[it.id]=(U[it.id]||0)+1}))}catch(e){}return U}
/* control de cantitate (aceeași formă în listă și în „Am gătit”) */
function aCtl(it,u,pf){const cnt=iIsCnt(it),liq=it.s&&/^(ml|l)$/.test(it.su);
 if(cnt){const v=u&&u.t==='cnt'?u.v:0;return`<span class="pa-st${v?' on':''}"><button type="button" data-${pf}m="${it.id}|-1" aria-label="Mai puțin">−</button><b>${v}</b><button type="button" data-${pf}m="${it.id}|1" aria-label="Mai mult">+</button></span>`}
 const O=liq?[['amt',250,'250 ml'],['amt',500,'500 ml'],['lv',1,'tot']]:[['lv',.25,'puțin'],['lv',.5,'½'],['lv',1,'tot']];
 const ex=u&&u.t==='amt'&&!O.some(o=>o[0]==='amt'&&o[1]===u.v)?`<button type="button" class="on" data-${pf}l="${it.id}|amt|${u.v}|${u.u||'g'}">${aLbl(it,u)}</button>`:'';
 return`<span class="pa-lv">${ex}${O.map(([t,v,l])=>`<button type="button" class="${u&&u.t===t&&Math.abs(u.v-v)<.01?'on':''}" data-${pf}l="${it.id}|${t}|${v}|${liq?'ml':'g'}">${l}</button>`).join('')}</span>`}
function aStep(it,cur,d){const max=it.c??1,v=Math.max(0,Math.min(max,(cur&&cur.t==='cnt'?cur.v:0)+d));return v?{t:'cnt',v}:null}

/* ---------- C · „📦 Din ce am acasă” ---------- */
let PA=null;
const paGone=q=>{try{const t=today(),G=(MN().stLog||[]).filter(g=>!g.undone&&g.d>=addD(t,-3)).flatMap(g=>g.rows.filter(r=>r.txt==='scos'&&mnN(r.n).includes(q)).map(r=>({n:r.n,g})));if(!G.length)return'';const x=G[0];return`<small>${esc(x.n)} s-a terminat ${x.g.d===t?'azi':x.g.d===addD(t,-1)?'ieri':'pe '+x.g.d.slice(8)+'.'+x.g.d.slice(5,7)} (${esc(x.g.title)}). Dacă a fost greșit: Frigider → 📜 Istoric → ↩︎</small>`}catch(e){return''}};
function paOpen(opt){if(typeof fRead==='function'&&!opt.keepForm)fRead();try{iSync()}catch(e){}PA={sel:{...(opt.pre||{})},q:'',z:'',opt};paR()}
function paR(){let el=document.getElementById('pam');if(!el){el=document.createElement('div');el.id='pam';el.className='ivpm';document.body.appendChild(el)}
 const L=INV(),U=aUse(),q=mnN(PA.q),Z=[...new Set(L.map(i=>i.z))].sort((a,b)=>IZ.findIndex(x=>x[0]===a)-IZ.findIndex(x=>x[0]===b));
 const row=it=>{const u=PA.sel[it.id],[ze,zn]=ZN(it.z),d=iDays(it);return`<div class="pa-r${u?' sel':''}"><span class="pa-e">${iGuess(it.n).e}</span><span class="pa-n"><b>${esc(it.n)}</b><small><i class="pa-z">${ze} ${esc(zn)}</i>ai ${esc(iQd(it))}${d!=null&&d<=3?` · <em class="${d<=1?'r':''}">${d<0?'expirat':d===0?'azi':d===1?'mâine':'în '+d+' zile'}</em>`:''}</small></span>${aCtl(it,u,'pa')}</div>`};
 let body='';const F=L.filter(it=>(!PA.z||it.z===PA.z)&&(!q||mnN(it.n).includes(q)));
 if(q||PA.z)body=F.sort((a,b)=>a.n.localeCompare(b.n,'ro')).map(row).join('')+(q&&!PA.z?`<button type="button" class="pa-add" data-paadd="${esc(PA.q.trim())}">＋ Adaug „${esc(PA.q.trim())}” – nu e în stoc, nu scad nimic${paGone(q)}</button>`:'')||'<p class="mu">Nimic găsit.</p>';
 else{const soon=F.filter(i=>{const d=iDays(i);return d!=null&&d<=3}).sort((a,b)=>iDays(a)-iDays(b)),S=new Set(soon.map(i=>i.id)),fav=F.filter(i=>!S.has(i.id)&&U[i.id]).sort((a,b)=>U[b.id]-U[a.id]).slice(0,6),FV=new Set(fav.map(i=>i.id)),rest=F.filter(i=>!S.has(i.id)&&!FV.has(i.id)).sort((a,b)=>a.n.localeCompare(b.n,'ro'));
  body=(soon.length?`<div class="pa-g">Expiră curând</div>${soon.map(row).join('')}`:'')+(fav.length?`<div class="pa-g">Folosite des</div>${fav.map(row).join('')}`:'')+(rest.length?`<div class="pa-g">${soon.length||fav.length?'Restul (A–Z)':'Toate (A–Z)'}</div>${rest.map(row).join('')}`:'')}
 const S=Object.entries(PA.sel).filter(([,v])=>v);
 el.innerHTML=`<div class="ivpb pa-b"><h2>📦 ${esc(PA.opt.title||'Din ce am acasă')}</h2><small class="mu">${esc(PA.opt.sub||'Frigider, cămară, congelator, blat – tot. La salvare scade exact.')}</small>
 <input class="ivsrch pa-q" data-paq type="search" placeholder="🔍 Caut… (ex. cartofi)" value="${esc(PA.q)}" autocomplete="off">
 <div class="pa-zf"><button type="button" class="${PA.z?'':'on'}" data-paz="">Toate ${L.length}</button>${Z.map(z=>{const[e,n]=ZN(z);return`<button type="button" class="${PA.z===z?'on':''}" data-paz="${z}">${e} ${esc(n)} ${L.filter(i=>i.z===z).length}</button>`}).join('')}</div>
 ${S.length?`<div class="pa-tray">${S.map(([k,v])=>{const it=L.find(x=>x.id===k);return it?`<button type="button" data-pax="${k}">${esc(it.n)} · ${esc(aLbl(it,v))} ✕</button>`:''}).join('')}</div>`:''}
 <div class="ivpl pa-l">${body||'<p class="mu">Inventarul e gol. Adaugă produse din Frigider.</p>'}</div>
 <div class="sba"><button type="button" data-pacl>Renunț</button><button type="button" class="p" data-paok>${S.length?'Gata · '+S.length+(S.length===1?' ales':' alese'):'Gata'}</button></div></div>`;
 const qi=el.querySelector('[data-paq]');if(PA.focus&&qi){qi.focus();qi.setSelectionRange(qi.value.length,qi.value.length);PA.focus=0}}
document.addEventListener('click',e=>{const el=document.getElementById('pam');if(!el||!PA)return;if(e.target===el){el.remove();PA=null;return}if(!el.contains(e.target))return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;e.stopImmediatePropagation();
 const it=k=>INV().find(x=>x.id===k);
 if(d.pam){const[k,s]=d.pam.split('|');PA.sel[k]=aStep(it(k),PA.sel[k],+s);paR();return}
 if(d.pal){const[k,t,v,uu]=d.pal.split('|'),cur=PA.sel[k],nv={t,v:+v,...(t==='amt'?{u:uu}:{})};PA.sel[k]=cur&&cur.t===nv.t&&Math.abs(cur.v-nv.v)<.01?null:nv;paR();return}
 if(d.paz!=null){PA.z=d.paz;paR();return}
 if(d.pax){PA.sel[d.pax]=null;paR();return}
 if(d.paadd){const n=d.paadd,o=PA.opt;el.remove();PA=null;if(o.free)o.free(n);else{fF.items.push({n:n.charAt(0).toUpperCase()+n.slice(1),q:''});render();toast('＋ '+n+' (nu se scade din stoc)')}return}
 if('pacl'in d){el.remove();PA=null;return}
 if('paok'in d){const S=Object.entries(PA.sel).filter(([,v])=>v).map(([k,u])=>({it:it(k),u})).filter(x=>x.it),o=PA.opt;el.remove();PA=null;o.ok&&o.ok(S)}},true);
document.addEventListener('input',e=>{if(!e.target.matches||!e.target.matches('[data-paq]')||!PA)return;PA.q=e.target.value;PA.focus=1;paR()});

/* „Din ce am” la masă (înlocuiește „Din frigider”) */
iPicker=function(){const pre={};paOpen({pre,ok:S=>{S.forEach(({it,u})=>{const q=aLbl(it,u),isDr=it.s&&/^(ml|l)$/.test(it.su)&&/ap[aă]|suc|lapte|kefir|bere|vin|sirop/i.test(it.n)&&u.t==='amt';(isDr?(fF.drinks=fF.drinks||[]):fF.items).push({n:it.n,q:isDr?u.v+' ml':q});window.iPick[mnN(it.n)+'|'+(isDr?u.v+' ml':q)]={sid:it.id,u}});render();if(S.length)toast('📦 '+S.length+' din ce ai acasă')}})};

/* ---------- B · formularul de masă: surse și „din ce ai gătit” ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fsrc],[data-fdet],[data-fck]');if(!b||tab!=='food'||!fF)return;e.stopImmediatePropagation();e.preventDefault();fRead();const d=b.dataset;
 if(d.fsrc){fF.src=fF.src===d.fsrc?'':d.fsrc;render();return}
 if('fdet'in d){fF.det=!(fF.det||fF.tags.length||fF.feel||fF.ph);render();return}
 if(d.fck){const[i,v,l]=d.fck.split('|'),c=ckList().find(x=>x.id===i);if(!c)return;fF.items=fF.items.filter(x=>x.ck!==i);fF.items.unshift({n:c.n,q:c.bowl?(v==='9'?'tot ce a rămas':l):l,ck:i,amt:+v});if(!fF.txt)fF.txt=c.n;fF.src='';render();toast('🍲 '+c.n+' · '+l)}},true);
/* la salvare: scad din „Gătit” doar porția / cât din bol */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fsave]');if(!b||tab!=='food'||!fF)return;fRead();const P=fF.items.filter(i=>i.ck),ed=fEdit,n0=data.life.length;if(!P.length)return;
 setTimeout(()=>{const m=ed?data.life.find(x=>x.id===ed):data.life.length>n0?data.life[data.life.length-1]:null;if(!m||m.ckd)return;const L=ckList(),done=[];P.forEach(p=>{const c=L.find(x=>x.id===p.ck);if(!c)return;if(c.bowl){c.lv=+(ckLv(c)-Math.min(p.amt,ckLv(c))).toFixed(3);c.por=c.lv>.05?1:0}else c.por-=Math.max(1,Math.round(p.amt));done.push(c.por>0?c.n+': '+ckQ(c):c.n+': terminat');if(c.por<=0)L.splice(L.indexOf(c),1)});m.ckd=1;save();render();if(done.length)toast('🍲 '+done.join(' · '))},0)},true);

/* ---------- A · „🍲 De mâncat” pe ecranul Mâncare ---------- */
function ck34Sec(){const C=ckList().filter(c=>c.loc!=='freezer').sort((a,b)=>(ckExp(b).lvl-ckExp(a).lvl)||(a.at-b.at)),FZ=ckList().filter(c=>c.loc==='freezer');
 if(!C.length&&!FZ.length)return`<div class="fzgt">🍲 De mâncat <span><button class="f34lk" data-ckadd>＋ Am gătit</button></span></div><div class="f34emp">Nimic gătit. Când faci mâncare, apasă „🍲 Am gătit” – scazi ingredientele o dată și o mănânci pe rând.</div>`;
 const DN=['duminică','luni','marți','miercuri','joi','vineri','sâmbătă'],until=c=>{const x=ckExp(c);if(c.loc==='pot')return x.lbl;if(x.lvl>=3)return x.lbl;const d=x.end&&typeof x.end==='string'?x.end:null;if(!d)return x.lbl;const k=Math.round((new Date(d)-new Date(today()))/864e5);return k<=0?'mănânc-o azi':k===1?'până mâine':'până '+DN[new Date(d+'T12:00').getDay()]};const PT=(MN().plan||{})[today()]||{},pl=c=>{const s=Object.keys(PT).find(k=>PT[k]&&PT[k].ck===c.id);return s?' · 📅 la '+fName(s).toLowerCase():''};
 return`<div class="fzgt">🍲 De mâncat <span><button class="f34lk" data-ckadd>＋ Am gătit</button></span></div>${C.map(c=>{const x=ckExp(c),k=CKK[c.kind]||CKK.mancare,lv=ckLv(c);return`<div class="f34ck${x.lvl>=3?' bad':x.lvl>=2?' warn':''}" data-ckmenu="${c.id}" role="button"><span class="f34cke">${c.loc==='pot'?'🔥':k[0]}</span><span class="f34ckt"><b>${esc(c.n)}</b><small>${esc(ckQ(c))} · ${esc(until(c))}${esc(pl(c))}${c.cost?' · ~'+Math.round(c.cost)+' lei':''}</small>${c.bowl?`<span class="f34bar">${[1,2,3,4].map(j=>`<i class="${j<=Math.round(lv*4)?'f':''}"></i>`).join('')}</span>`:''}</span>${x.lvl>=3?`<button class="btn d m" data-ckdel="${c.id}">🗑</button>`:`<button class="btn m" data-ckeat="${c.id}">Mănânc</button>`}</div>`}).join('')}${FZ.length?`<button class="f34fz" data-fz="frig">❄️ ${FZ.length} în congelator: ${esc(FZ.map(c=>c.n).slice(0,2).join(', '))} ›</button>`:''}`}

/* ---------- D · „🍲 Am gătit” – din tot inventarul ---------- */
let CF=null;
const SHN=s=>iTok(s).map(w=>w.slice(0,5));
function cfRec(n){const A=SHN(n);if(A.length<1)return null;let best=null,bs=-1;mnAll().forEach(r=>{const B=SHN(r.n);if(A.every(a=>B.some(b=>b===a||iLev(a,b)<=1))){const sc=100-(B.length-A.length);if(sc>bs){bs=sc;best=r}}});return best}
function cfMatch(n){const A=SHN(n);if(!A.length)return null;let best=null,bs=-1;INV().forEach(it=>{const B=SHN(it.n);if(!B.length)return;const h=B[0]===A[0]||iLev(B[0],A[0])<=1;if(!h)return;const k=A.filter(a=>B.some(b=>b===a||iLev(a,b)<=1)).length,sc=k*10-B.length+(it.o?2:0)-((iDays(it)??99)/100);if(sc>bs){bs=sc;best=it}});return best}
function cfFromRec(r){const f=czF(r),rows=[],miss=[];r.ing.forEach(i=>{const it=cfMatch(i.n);if(it){if(rows.some(x=>x.sid===it.id))return;rows.push({sid:it.id,u:iUseOf(scQ(i.q,f),it),rec:i.n})}else if(!((MN().set||{}).basic!==0&&mnHas(i.n)))miss.push(i.n)});return{rows,miss}}
function cfPrices(){const M=new Map();try{const B=JSON.parse(localStorage.getItem('bugetul-meu-v1')||'{}');(B.transactions||[]).filter(t=>t.type==='expense'&&Array.isArray(t.items)).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).forEach(t=>t.items.forEach(i=>{if(i.n&&+i.s>0)M.set(i.n,{s:+i.s,c:+i.c||1})}))}catch(e){}return M}
function cfCost(rows){const M=cfPrices();if(!M.size)return 0;let tot=0,n=0;rows.forEach(r=>{const it=INV().find(x=>x.id===r.sid);if(!it)return;const A=SHN(it.n);let p=null;for(const[k,v]of M){const B=SHN(k);if(A[0]&&B.some(b=>b===A[0]||iLev(b,A[0])<=1)){p=v}}if(!p)return;const pk=p.s/(p.c||1),u=r.u;let v=0;if(u.t==='cnt')v=pk*u.v;else if(u.t==='lv')v=pk*u.v;else if(u.t==='amt'&&it.s){const base=(it.su==='kg'||it.su==='l')?it.s*1000:it.s;v=pk*u.v/base}else v=pk*.25;tot+=v;n++});return n?tot:0}
function cfKind(){const it=CF.rows.map(r=>r.free?r.n:(INV().find(x=>x.id===r.sid)||{}).n||'');return ckKind(CF.n,it)}
function cfEst(){const r=CF.rid&&mnGet(CF.rid);if(!r)return Math.max(2,czPers()*2);let ra=[];CF.rows.forEach(x=>{const ri=r.ing.find(i=>mnN(i.n)===mnN(x.rec||''));if(ri&&x.u.t==='cnt'){const m=String(ri.q).match(/[\d.,]+/);if(m)ra.push(x.u.v/parseFloat(m[0].replace(',','.')))}});const k=ra.length?ra.reduce((a,b)=>a+b,0)/ra.length:1;return Math.max(1,Math.round((r.p||2)*k))}
function ck34Open(o){o=o||{};try{iSync()}catch(e){}CF={n:'',rid:'',rows:[],miss:[],mode:'bowl',por:0,for:'2',loc:'fridge',eat:false,auto:1};if(o.rid){const r=mnGet(o.rid);if(r){CF.n=r.n;CF.rid=r.id;const x=cfFromRec(r);CF.rows=x.rows;CF.miss=x.miss}}CF.por=cfEst();cfR()}
function cfR(){let el=document.getElementById('cfm');if(!el){el=document.createElement('div');el.id='cfm';el.className='ivpm';document.body.appendChild(el)}
 const r=CF.rid&&mnGet(CF.rid),k=cfKind(),kd=(CKK[k]||CKK.mancare),DN=['duminică','luni','marți','miercuri','joi','vineri','sâmbătă'],end=addD(today(),kd[2]),cost=cfCost(CF.rows),L=INV();
 const rows=CF.rows.map((x,ix)=>{if(x.free){const g=iGuess(x.n);return`<div class="pa-r sel cf-fr"><span class="pa-e">${g.e}</span><span class="pa-n"><b>${esc(x.n)}</b><small><i class="pa-z">✍️ nu e în stoc</i>nu se scade nimic</small></span><input class="cf-fq" data-cfq="${ix}" value="${esc(x.q||'')}" placeholder="cât"><button type="button" class="cf-inb${x.inE?' on':''}" data-cfin="${ix}">📦 Îl am acasă</button><button type="button" class="cf-x" data-cfxf="${ix}" aria-label="Scoate">✕</button>${x.inE?`<div class="cf-ine"><b>Îl trec în stoc, apoi scad cât ai pus</b><div class="cf-inr"><input data-cfinq="${ix}" placeholder="cât ai în total (ex. 4 kg)" value="${esc(x.tot||'')}"><select data-cfinz="${ix}">${IZ.map(([z,e,n])=>`<option value="${z}"${z===(x.z||g.z)?' selected':''}>${e} ${esc(n.replace('Frigider · ',''))}</option>`).join('')}</select></div><button type="button" class="btn m" data-cfins="${ix}">＋ Trec în stoc</button></div>`:''}</div>`}const it=L.find(i=>i.id===x.sid);if(!it)return'';const[ze,zn]=ZN(it.z);return`<div class="pa-r sel"><span class="pa-e">${iGuess(it.n).e}</span><span class="pa-n"><b>${esc(it.n)}</b><small><i class="pa-z">${ze} ${esc(zn)}</i>${esc(aAfter(it,x.u))}${x.added?' · <b class="cf-new">trecut acum în stoc</b>':''}${x.rec&&mnN(x.rec)!==mnN(it.n)&&!mnN(it.n).includes(mnN(x.rec))?' · în loc de '+esc(x.rec.toLowerCase()):''}</small></span>${aCtl(it,x.u,'cf')}<button type="button" class="cf-x" data-cfx="${x.sid}" aria-label="Scoate">✕</button></div>`}).join('');
 const nm=[...new Set([...mnAll().map(r=>r.n),...ckList().map(c=>c.n)])].slice(0,200);
 el.innerHTML=`<div class="ivpb cf-b"><div class="cf-h"><h2>🍲 Am gătit</h2><button type="button" data-cfcl>Anulează</button></div>
 <div class="cf-c"><div class="m34l">Ce ai gătit</div><input class="m34big" id="cfn" list="cfnl" value="${esc(CF.n)}" placeholder="ex. Salată orientală" autocomplete="off"><datalist id="cfnl">${nm.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
 ${r?`<div class="cf-rec">📖 ${mnN(r.n)===mnN(CF.n)?'Rețeta':'Seamănă cu rețeta'} „${esc(r.n)}” – am pus ingredientele <button type="button" data-cfnr>✕</button></div>`:''}</div>
 <div class="cf-c"><div class="m34l">Ce ai folosit <button type="button" data-cfpk>📦 din ce am</button></div>${rows||'<small class="mu m34hint">Alege din „📦 din ce am” – frigider, cămară, congelator, tot.</small>'}${CF.miss.filter(m=>!CF.rows.some(x=>x.free&&mnN(x.n)===mnN(m))).length?`<div class="cf-miss">Din rețetă, dar nu sunt în stoc – atinge dacă le-ai pus: ${CF.miss.filter(m=>!CF.rows.some(x=>x.free&&mnN(x.n)===mnN(m))).map(m=>`<button type="button" data-cfadd="${esc(m)}">＋ ${esc(m)}</button>`).join('')}</div>`:''}<div class="cf-add"><input id="cfa" placeholder="＋ Altceva: ex. ouă, sos făcut de mine" autocomplete="off"><button type="button" data-cfa>Adaug</button></div><small class="mu m34hint">Ce nu e în stoc (sau făcut de tine) intră în mâncare, dar nu se scade nimic.</small></div>
 <div class="cf-c"><div class="m34l">Cât a ieșit</div><div class="cf-seg"><button type="button" class="${CF.mode==='bowl'?'on':''}" data-cfm="bowl">🥣 Un bol / o oală</button><button type="button" class="${CF.mode==='por'?'on':''}" data-cfm="por">🍽 Porții</button></div>
 ${CF.mode==='por'?`<div class="cf-por"><span>Câte porții</span><span class="pa-st on"><button type="button" data-cfp="-1">−</button><b>${CF.por}</b><button type="button" data-cfp="1">+</button></span></div>`:'<small class="mu m34hint">Nu numeri porții: când mănânci alegi „puțin / jumătate / tot ce a rămas”.</small>'}
 <div class="m34l" style="margin-top:10px">Pentru</div><div class="cf-ch">${[['1','Doar azi'],['2','Azi + mâine'],['3','2–3 zile'],['fz','❄️ Congelez o parte']].map(([v,l])=>`<button type="button" class="${CF.for===v?'on':''}" data-cff="${v}">${l}</button>`).join('')}</div>
 <div class="m34l" style="margin-top:10px">Unde e acum</div><div class="cf-seg"><button type="button" class="${CF.loc==='fridge'?'on':''}" data-cfl="fridge">🧊 Frigider</button><button type="button" class="${CF.loc==='pot'?'on':''}" data-cfl="pot">🔥 Pe aragaz</button></div>
 <div class="cf-tine">⏳ ${esc(kd[1])} → ține ${kd[2]} ${kd[2]===1?'zi':'zile'} în frigider · până ${DN[new Date(end+'T12:00').getDay()]}${cost?' · ~'+Math.round(cost)+' lei':''}</div>
 <label class="cf-eat"><input type="checkbox" data-cfe ${CF.eat?'checked':''}> 🍽 Am mâncat și acum</label></div>
 <div class="sba"><button type="button" class="p" data-cfsv>${CF.rows.filter(x=>!x.free).length?'Salvează · scad '+CF.rows.filter(x=>!x.free).length+(CF.rows.filter(x=>!x.free).length===1?' produs':' produse'):'Salvează'}</button></div></div>`}
function cfAddFree(n,tryStock){if(tryStock){const it=iMatch(n);if(it&&!CF.rows.some(x=>x.sid===it.id)){const u=iIsCnt(it)?{t:'cnt',v:1}:{t:'lv',v:.5};CF.rows.push({sid:it.id,u});CF.miss=CF.miss.filter(m=>mnN(m)!==mnN(n));cfR();toast('📦 '+it.n+' – din stoc');return}}if(CF.rows.some(x=>x.free&&mnN(x.n)===mnN(n)))return;CF.rows.push({free:1,n:n.charAt(0).toUpperCase()+n.slice(1),q:''});cfR();const q=document.querySelector('#cfm .cf-fq:last-of-type');}
function cfName(v){CF.n=v;const r=cfRec(v);if(r&&r.id!==CF.rid&&CF.auto){const x=cfFromRec(r);CF.rid=r.id;CF.rows=[...CF.rows.filter(y=>!y.rec&&!x.rows.some(z=>z.sid===y.sid)),...x.rows];CF.miss=x.miss;CF.por=cfEst();cfR();const i=document.getElementById('cfn');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}}
let cfT=0;document.addEventListener('input',e=>{if(e.target.id==='cfn'&&CF){CF.n=e.target.value;clearTimeout(cfT);cfT=setTimeout(()=>cfName(e.target.value),450)}});
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('.cf-fq')&&CF){const r=CF.rows[+e.target.dataset.cfq];if(r)r.q=e.target.value}if(e.target.matches&&e.target.matches('[data-cfinq]')&&CF){const r=CF.rows[+e.target.dataset.cfinq];if(r)r.tot=e.target.value}});
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-cfinz]')&&CF){const r=CF.rows[+e.target.dataset.cfinz];if(r)r.z=e.target.value}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='cfa'&&CF){e.preventDefault();const v=e.target.value.trim();if(v)cfAddFree(v,1)}});
document.addEventListener('change',e=>{if(e.target.id==='cfn'&&CF){clearTimeout(cfT);cfName(e.target.value)}if(e.target.matches&&e.target.matches('[data-cfe]')&&CF)CF.eat=e.target.checked});
document.addEventListener('click',e=>{const el=document.getElementById('cfm');if(!el||!CF||!el.contains(e.target))return;if(e.target===el)return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;e.stopImmediatePropagation();const i0=document.getElementById('cfn');if(i0)CF.n=i0.value;
 const rw=k=>CF.rows.find(x=>x.sid===k),it=k=>INV().find(x=>x.id===k);
 if(d.cfm){const[k,s]=d.cfm.split('|');if(s==null){CF.mode=d.cfm;cfR();return}const x=rw(k),nu=aStep(it(k),x&&x.u,+s);if(nu)x.u=nu;cfR();return}
 if(d.cfl&&d.cfl.includes('|')){const[k,t,v,uu]=d.cfl.split('|'),x=rw(k);if(x)x.u={t,v:+v,...(t==='amt'?{u:uu}:{})};cfR();return}
 if(d.cfl){CF.loc=d.cfl;cfR();return}
 if(d.cfx){CF.rows=CF.rows.filter(x=>x.sid!==d.cfx);cfR();return}
 if(d.cfxf!=null){CF.rows.splice(+d.cfxf,1);cfR();return}
 if(d.cfin!=null){const x=CF.rows[+d.cfin];if(x){x.inE=!x.inE;cfR();if(x.inE){const i=document.querySelector(`[data-cfinq="${d.cfin}"]`);if(i)i.focus()}}return}
 if(d.cfins!=null){const ix=+d.cfins,x=CF.rows[ix];if(!x)return;const q=(document.querySelector(`[data-cfinq="${ix}"]`)||{}).value||'',z=(document.querySelector(`[data-cfinz="${ix}"]`)||{}).value||iGuess(x.n).z;if(!q.trim()){alert('Scrie cât ai în total (ex. 4 kg, 10 buc).');return}const g=iGuess(x.n),t=today(),o={id:id(),n:x.n,q:q.trim(),z,b:t,x:addD(t,z==='cg'?90:g.d),od:g.od||0,o:'',est:1};iAdd(o);try{iSync()}catch(_){}const it=INV().find(i=>i.id===o.id);if(!it)return;let u=iUseOf(x.q||'1',it);if(u.t==='cnt'&&u.v>(it.c??1))u={t:'lv',v:.5};CF.rows[ix]={sid:it.id,u,added:1};CF.miss=CF.miss.filter(m=>mnN(m)!==mnN(x.n));CF.added=(CF.added||[]).concat(o.id);cfR();toast('📦 '+x.n+' · '+iQd(it)+' trecut în stoc');return}
 if(d.cfadd){cfAddFree(d.cfadd);return}
 if('cfa'in d){const i=document.getElementById('cfa');if(i&&i.value.trim())cfAddFree(i.value.trim(),1);return}
 if(d.cfp){CF.por=Math.max(1,CF.por+ +d.cfp);cfR();return}
 if(d.cff){CF.for=d.cff;cfR();return}
 if('cfnr'in d){CF.rows=CF.rows.filter(x=>!x.rec);CF.rid='';CF.miss=[];CF.auto=0;cfR();return}
 if('cfcl'in d){(CF.added||[]).forEach(k=>iDel(k));if((CF.added||[]).length){save();toast('Am scos și ce trecusem acum în stoc')}el.remove();CF=null;return}
 if('cfpk'in d){const pre={};CF.rows.forEach(x=>pre[x.sid]=x.u);el.style.display='none';paOpen({keepForm:1,pre,title:'Ce ai folosit',sub:'Din tot ce ai acasă. Se scade când salvezi.',free:n=>{el.style.display='';cfAddFree(n)},ok:S=>{CF.rows=[...S.map(({it,u})=>({sid:it.id,u,rec:(rw(it.id)||{}).rec})),...CF.rows.filter(x=>x.free)];el.style.display='';CF.por=cfEst();cfR()}});const w=setInterval(()=>{if(!document.getElementById('pam')){clearInterval(w);if(el.isConnected)el.style.display=''}},300);return}
 if('cfsv'in d)cfSave()},true);
function cfSave(){const n=(CF.n||'').trim()||(CF.rid&&mnGet(CF.rid)||{}).n;if(!n){alert('Scrie ce ai gătit.');return}const S0=INV().map(iSnapI),used=[],cost0=cfCost(CF.rows);
 CF.rows.forEach(x=>{if(x.free){used.push({n:x.n,q:x.q||'',alive:true,free:1});return}const it=INV().find(i=>i.id===x.sid);if(!it)return;const before=iSnapI(it),alive=iApply(it,x.u);if(!alive)iDel(it.id);used.push({id:x.sid,n:it.n,q:aLbl(before,x.u),alive,low:alive&&((it.o&&!iIsCnt(it)&&(it.lv??1)<=.3)||(iIsCnt(it)&&(it.c??1)<=1))})});
 try{iSync()}catch(e){}const rows=iDiff(S0),lg=iLogAdd('cook','👩‍🍳 Am gătit '+n,rows);
 const kind=ckKind(n,used.map(u=>u.n)),cost=cost0||0,base={n,at:Date.now(),loc:CF.loc,kind,stk:1,ing:used.map(u=>({n:u.n,q:u.q})),...(CF.rid?{rid:CF.rid}:{}),...(cost?{cost:Math.round(cost*100)/100}:{}),for:CF.for},C=ckList(),made=[];
 if(CF.mode==='bowl'){const a={id:id(),...base,bowl:1,lv:CF.for==='fz'?.5:1,por:1,estP:CF.por};C.push(a);made.push(a);if(CF.for==='fz'){const b={id:id(),...base,bowl:1,lv:.5,por:1,estP:CF.por,loc:'freezer',fzAt:Date.now()};C.push(b);made.push(b)}}
 else{const p=CF.por,h=CF.for==='fz'?Math.ceil(p/2):p,a={id:id(),...base,por:h};C.push(a);made.push(a);if(CF.for==='fz'&&p-h>0){const b={id:id(),...base,por:p-h,loc:'freezer',fzAt:Date.now()};C.push(b);made.push(b)}}
 save();const eat=CF.eat;document.getElementById('cfm').remove();CF=null;render();cfDone(made,used,lg,S0,eat)}
function cfDone(made,used,lg,S0,eat){const c=made[0],x=ckExp(c);let el=document.getElementById('cfd');if(el)el.remove();el=document.createElement('div');el.id='cfd';el.className='ivpm';
 const ends=used.filter(u=>!u.free&&(!u.alive||u.low)),fr=used.filter(u=>u.free),inL=n=>MN().shopX.some(s=>mnN(s.n)===mnN(n));
 el.innerHTML=`<div class="ivpb"><div class="pdoki" style="text-align:center;font-size:34px">✅</div><h2 style="text-align:center">${esc(c.n)}</h2><p class="mu" style="text-align:center;margin:0 0 8px">${esc(ckQ(c))}${made[1]?' + '+esc(ckQ(made[1]))+' în congelator':''} · ${esc(x.lbl)}${c.cost?' · ~'+Math.round(c.cost)+' lei':''}</p>
 <div class="cf-dl">${used.some(u=>!u.free)?`<div><i>📦</i><span>Scăzut: ${esc(used.filter(u=>!u.free).map(u=>u.n+' '+u.q).join(' · '))}</span></div>`:''}${fr.length?`<div><i>✍️</i><span>Fără stoc (nu s-a scăzut): ${esc(fr.map(u=>u.n+(u.q?' '+u.q:'')).join(' · '))}</span></div>`:''}
 ${ends.map(u=>`<div><i>🛒</i><span>${esc(u.n)} ${u.alive?'– aproape terminat':'s-a terminat'}</span>${inL(u.n)?'<em>✓ în listă</em>':`<button type="button" class="btn s m" data-cfls="${esc(u.n)}">＋ pe listă</button>`}</div>`).join('')}
 ${used.length&&!(c.rid&&mnGet(c.rid)&&mnGet(c.rid).id.startsWith('u'))?`<div><i>⭐</i><span>Salvez ca rețeta mea<small>data viitoare ingredientele se pun singure</small></span><button type="button" class="btn s m" data-cfmy="${c.id}">＋</button></div>`:''}</div>
 <div class="sba"><button type="button" data-cfun>Anulează tot</button><button type="button" class="p" data-cfok>${eat?'Gata · trec ce am mâncat':'Gata'}</button></div></div>`;document.body.appendChild(el);
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.cfls){const m=MN();if(!inL(d.cfls)){m.shopX.push({id:id(),n:d.cfls,q:'',src:'gătit'});delete m.shopHide[mnN(d.cfls)]}save();b.outerHTML='<em>✓ în listă</em>';return}
  if(d.cfmy){const m=MN(),r=c.rid&&mnGet(c.rid);m.my.push({id:'u'+id(),n:c.n+(r&&mnN(r.n)===mnN(c.n)?' (a mea)':''),e:(CKK[c.kind]||CKK.mancare)[0],sl:['pranz','cina'],t:r?r.t:30,p:czPers(),tg:r?[...(r.tg||[])]:[],ing:used.map(u=>({n:u.n,q:u.q,r:fzRai(u.n)})),st:r?[...(r.st||[])]:[],lib:0});save();b.outerHTML='<em>✓ salvată</em>';toast('⭐ Rețeta ta e la Rețete');return}
  if('cfun'in d){S0.forEach(s=>iRestore(s,s.id));INV().filter(i=>!S0.some(s=>s.id===i.id)).forEach(i=>iDel(i.id));const L=ckList();made.forEach(m=>{const k=L.indexOf(m);if(k>=0)L.splice(k,1)});if(lg)lg.undone=1;try{iSync()}catch(_){}save();el.remove();render();toast('Anulat – nimic scăzut');return}
  if('cfok'in d){el.remove();render();if(eat)setTimeout(()=>ckEatAsk(c),150)}})}

/* „＋ Am gătit” peste tot (FAB, Frigider, Mâncare) → formularul nou; ✎ rămâne dialogul vechi */
{const _f=ckForm;ckForm=function(c){if(c)return _f.apply(this,arguments);ck34Open()}}
/* din rețetă: „👩‍🍳 Am gătit-o acum” */
{const _r=mnRecV;mnRecV=function(){const h=_r.apply(this,arguments),r=mnGet(mnR);if(!r)return h;return h.replace('<div class="czgo">',`<div class="czgo"><button class="btn w" data-ckrec="${r.id}">👩‍🍳 Am gătit-o acum</button>`)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ckrec]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();ck34Open({rid:b.dataset.ckrec})},true);

/* sinonime și la scăderea din stoc (bulion = pastă de tomate) */
{const _m=iMatch;iMatch=function(n){const r=_m(n);if(r)return r;for(const x of mnSyn(n)){const y=_m(x);if(y)return y}return null}}
{const _c=cfMatch;cfMatch=function(n){for(const x of[mnN(n),...mnSyn(n)]){const y=INV().find(i=>mnN(i.n)===x);if(y)return y}const r=_c(n);if(r)return r;for(const x of mnSyn(n)){const y=_c(x);if(y)return y}return null}}

/* ===== src/menu35.js ===== */
/* V7.35.0: „📋 Meniu nou” (3 zile) cu listă automată + „📦 Ce am · 🛒 Ce iau” */
const MGC=[['','Oricare'],['trad','Tradițională'],['post','De post'],['ital','Italiană'],['rapid','Rapid (≤30 min)'],['birou','Pentru birou']];
const MGS=[['mic','Mic dejun'],['pranz','Prânz'],['cina','Cină']];
const MGDN=['Duminică','Luni','Marți','Miercuri','Joi','Vineri','Sâmbătă'];
let MG=null;
const mgSum=Q=>{const G={},o=[];Q.forEach(q=>{const m=String(q||'').trim().match(/^([\d.,]+|½|¼|¾)\s*(.*)$/);if(!m){if(q&&!o.includes(q))o.push(q);return}const v={'½':.5,'¼':.25,'¾':.75}[m[1]]??parseFloat(m[1].replace(',','.')),u=m[2].replace(/^(bucăți|bucati)$/,'buc');G[u]=(G[u]||0)+v});return[...Object.entries(G).map(([u,v])=>(Math.round(v*100)/100+'').replace('.',',')+(u?' '+u:'')),...o].join(' + ')};
const mgDayL=d=>d===today()?'Azi · '+MGDN[new Date(d+'T12:00').getDay()]:d===addD(today(),1)?'Mâine · '+MGDN[new Date(d+'T12:00').getDay()]:MGDN[new Date(d+'T12:00').getDay()]+' '+(+d.slice(8));
const mgOk=(r,o)=>{if(o.fav&&!(MN().fav||[]).includes(r.id))return false;const tg=r.tg||[];if(!o.cz)return true;if(o.cz==='rapid')return(r.t||60)<=30;if(o.cz==='birou')return r.sl.includes('pranz')&&!tg.some(t=>/ciorba|supa/.test(t))&&!/ciorb|sup[aă]|bor[sș]/i.test(r.n)&&(r.t||60)<=60;return tg.includes(o.cz)};
function mgOpen(){try{iSync()}catch(e){}MG={o:{d:3,s:['pranz','cina'],p:czPers(),cz:'',ex:1,ck:1,fav:0},seed:0,P:null};mgR()}
function mgScore(r,o,soon){const[h,n]=mnCov(r),ms=n-h,ex=o.ex?r.ing.filter(g=>soon.some(s=>s===mnN(g.n)||(s.length>3&&(s.includes(mnN(g.n))||mnN(g.n).includes(s))))).length:0;return{ms,sc:(ms===0?10:ms===1?6:ms===2?3:ms<=4?0:-4)+ex*3+((MN().fav||[]).includes(r.id)?2:0)+mnRand(r.id+'|'+MG.seed)*3}}
function mgGen(){const o=MG.o,m=MN(),t=today(),hr=+nowT().slice(0,2),days=[...Array(o.d)].map((_,i)=>addD(t,i)),soon=INV().filter(i=>{const d=iDays(i);return d!=null&&d<=3}).map(i=>mnN(i.n));
 const pool=o.ck?ckList().filter(c=>c.loc!=='freezer'&&ckExp(c).lvl<3).map(c=>({c,left:ckPor(c)})):[],used={},P=[];
 const cand=s=>mnAll().filter(r=>r.sl.includes(s)&&mgOk(r,o)).map(r=>({r,...mgScore(r,o,soon)})).sort((a,b)=>b.sc-a.sc);
 days.forEach(d=>{o.s.forEach(s=>{if(d===t&&((s==='mic'&&hr>=11)||(s==='pranz'&&hr>=16)||(s==='cina'&&hr>=22)))return;if(data.life.some(x=>x.pid===pid&&x.k==='food'&&x.date===d&&x.mt===s))return;
  const e=(m.plan[d]||{})[s];if(e&&e.fixed&&!e.auto){P.push({d,s,keep:1,e});if(e.rid)used[e.rid]=1;return}
  const pc=s!=='mic'&&pool.find(x=>x.left>=Math.max(1,o.p));if(pc){P.push({d,s,ck:pc.c.id});pc.left-=Math.max(1,o.p);return}
  const c=cand(s).find(x=>!used[x.r.id]);if(c){P.push({d,s,rid:c.r.id,ms:c.ms});used[c.r.id]=1}else P.push({d,s,none:1})})});
 MG.P=P;MG.days=days}
/* ce trebuie pentru meniu: din stoc / de cumpărat */
function mgNeed(rows){const m=MN(),buy={},use={},f0=MG?MG.o.p:czPers();rows.forEach(x=>{if(!x.rid||x.left)return;const r=mnGet(x.rid);if(!r)return;const f=f0/(r.p||1);r.ing.forEach(i=>{const k=mnN(i.n),q=scQ(i.q,f),lbl=mgDayL(x.d).split(' · ')[0];if(mnHas(i.n)){const it=cfMatch(i.n);if(!it)return;const u=use[it.id]=use[it.id]||{it,q:[],src:new Set()};u.q.push(q);u.src.add(r.n.split(' ').slice(0,3).join(' ')+' ('+lbl+')')}else{if(m.shopHide[k])return;const b=buy[k]=buy[k]||{n:i.n,q:[],src:new Set(),r:i.r||'alt'};b.q.push(q);b.src.add(r.n.split(' ').slice(0,3).join(' ')+' ('+lbl+')')}})});return{buy:Object.values(buy),use:Object.values(use)}}
let mgPM=null;
function mgPrice(n){if(!mgPM)mgPM=cfPrices();const A=SHN(n);if(!A.length)return null;let p=null;for(const[k,v]of mgPM){const B=SHN(k);if(B[0]&&(B[0]===A[0]||iLev(B[0],A[0])<=1))p=v}return p?p.s:null}
function mgR(){let el=document.getElementById('mgm');if(!el){el=document.createElement('div');el.id='mgm';el.className='ivpm';document.body.appendChild(el)}const o=MG.o;mgPM=null;
 if(!MG.P){el.innerHTML=`<div class="ivpb cf-b mg-b"><div class="cf-h"><h2>📋 Meniu nou</h2><button type="button" data-mgx>Închide</button></div><small class="mu">Îl fac din ce ai acasă. Ce lipsește intră singur pe listă.</small>
 <div class="cf-c"><div class="m34l">Pe câte zile</div><div class="cf-ch">${[[1,'Azi'],[3,'3 zile'],[5,'5 zile'],[7,'Săptămâna']].map(([v,l])=>`<button type="button" class="${o.d===v?'on':''}" data-mgd="${v}">${l}</button>`).join('')}</div></div>
 <div class="cf-c"><div class="m34l">Ce mese</div><div class="cf-ch">${MGS.map(([k,l])=>`<button type="button" class="${o.s.includes(k)?'on':''}" data-mgs="${k}">${l}</button>`).join('')}</div><div class="m34l" style="margin-top:10px">Câți mănâncă</div><div class="cf-ch">${[[1,'1 persoană'],[2,'2 persoane']].map(([v,l])=>`<button type="button" class="${o.p===v?'on':''}" data-mgp="${v}">${l}</button>`).join('')}</div></div>
 <div class="cf-c"><div class="m34l">Bucătărie</div><div class="cf-ch">${MGC.map(([k,l])=>`<button type="button" class="${o.cz===k?'on':''}" data-mgc="${k}">${l}</button>`).join('')}</div></div>
 <div class="cf-c">${[['ex','🧊 Întâi ce expiră'+(()=>{const S=INV().filter(i=>{const d=iDays(i);return d!=null&&d<=3}).map(i=>i.n.split(' ')[0].toLowerCase()).slice(0,2);return S.length?' ('+S.join(', ')+')':''})()],['ck','🍲 Folosesc și ce am gătit'],['fav','❤️ Doar ce-mi place (preferate)']].map(([k,l])=>`<button type="button" class="mg-tg" data-mgt="${k}"><span>${esc(l)}</span><i class="pinsw${o[k]?' on':''}"></i></button>`).join('')}</div>
 <div class="sba"><button type="button" class="p" data-mggo>✨ Fă-mi meniul</button></div></div>`;return}
 const P=MG.P,N=mgNeed(P.filter(x=>x.rid)),pr=N.buy.map(b=>mgPrice(b.n)).filter(x=>x!=null),tot=pr.reduce((a,b)=>a+b,0),G={};P.forEach(x=>(G[x.d]=G[x.d]||[]).push(x));
 const row=(x,ix)=>{const sl=(MGS.find(s=>s[0]===x.s)||['',''])[1];if(x.keep){const e=x.e,r=e.rid&&mnGet(e.rid);return`<div class="mg-r"><span class="e">${r?r.e:'✏️'}</span><span class="n">${sl} · ${esc(r?r.n:e.txt||'')}<small>pus de tine · rămâne</small></span><span class="mg-lock">🔒</span></div>`}
  if(x.ck){const c=ckList().find(z=>z.id===x.ck);return c?`<div class="mg-r"><span class="e">${(CKK[c.kind]||CKK.mancare)[0]}</span><span class="n">${sl} · ${esc(c.n)}<small>ai gătit-o · ${esc(ckQ(c))}</small></span><b class="mg-ok">din Gătit</b><button type="button" class="mg-rr" data-mgr="${ix}" aria-label="Altceva">↻</button></div>`:''}
  if(x.none)return`<div class="mg-r"><span class="e">🤷</span><span class="n">${sl}<small>nicio rețetă potrivită – schimbă bucătăria</small></span></div>`;
  const r=mnGet(x.rid);if(!r)return'';const miss=r.ing.filter(i=>!mnHas(i.n)).map(i=>i.n.toLowerCase());return`<div class="mg-r"><span class="e">${r.e}</span><span class="n">${sl} · ${esc(r.n)}<small class="${miss.length?'ms':'ok'}">${miss.length?'lipsește: '+esc(miss.slice(0,3).join(', '))+(miss.length>3?' +'+(miss.length-3):''):'ai tot ✓'} · ${r.t} min</small></span><button type="button" class="mg-rr" data-mgr="${ix}" aria-label="Altă rețetă">↻</button></div>`};
 const d0=MG.days[0],d1=MG.days[MG.days.length-1],sd=d=>MGDN[new Date(d+'T12:00').getDay()].slice(0,2)+' '+(+d.slice(8));
 el.innerHTML=`<div class="ivpb cf-b mg-b"><div class="cf-h"><h2>📋 ${MG.days.length===1?'Azi':sd(d0)+' – '+sd(d1)}</h2><button type="button" data-mgbk>‹ Opțiuni</button></div>
 <div class="mg-sum"><div><b>${N.use.length} ✓</b><small>produse din stoc</small></div><div><b class="${N.buy.length?'ms':'ok'}">${N.buy.length}</b><small>de cumpărat${tot?' · ~'+Math.round(tot)+' lei':''}</small></div></div>
 ${Object.entries(G).map(([d,L])=>`<div class="cf-c mg-d"><div class="m34l">${esc(mgDayL(d))}</div>${L.map(x=>row(x,P.indexOf(x))).join('')}</div>`).join('')||'<p class="mu">Nimic de planificat (mesele de azi au trecut).</p>'}
 ${N.buy.length?`<div class="cf-c"><div class="m34l">🛒 Ar intra pe listă</div><div class="mg-bl">${N.buy.map(b=>`<span>${esc(b.n)}</span>`).join('')}</div></div>`:''}
 <div class="sba mg-ac"><button type="button" data-mgre>🔄 Altă variantă</button><button type="button" class="p" data-mgok>✓ Păstrez${N.buy.length?' · '+N.buy.length+' pe listă':''}</button></div></div>`}
function mgSave(){const m=MN(),o=MG.o,t=today();let n=0;MG.days.forEach(d=>{const P=m.plan[d]=m.plan[d]||{};o.s.forEach(s=>{const e=P[s];if(e&&e.fixed&&!e.auto)return;if(data.life.some(x=>x.pid===pid&&x.k==='food'&&x.date===d&&x.mt===s))return;delete P[s]})});
 MG.P.forEach(x=>{const P=m.plan[x.d]=m.plan[x.d]||{};if(x.keep||x.none)return;if(x.ck){const c=ckList().find(z=>z.id===x.ck);if(c){P[x.s]={txt:c.n+' (gătit)',fixed:1,auto:1,ck:c.id};n++}return}if(x.rid){P[x.s]={rid:x.rid,fixed:1,auto:1};n++}});
 if(m.set){m.set.pers=o.p}m.shopX=m.shopX.filter(x=>!mnHas(x.n));save();const I=mnShopItems().filter(i=>!m.shopDone[i.k]);document.getElementById('mgm').remove();MG=null;toast('📋 Meniu salvat: '+n+(n===1?' masă':' mese')+(I.length?' · '+I.length+' pe listă':' · ai tot'));csT='luat';tab='menu';mnV='shop';render();scrollTo(0,0)}
document.addEventListener('click',e=>{const el=document.getElementById('mgm');if(!el||!MG)return;if(e.target===el){el.remove();MG=null;return}if(!el.contains(e.target))return;const b=e.target.closest('button');if(!b)return;e.stopImmediatePropagation();const d=b.dataset,o=MG.o;
 if('mgx'in d){el.remove();MG=null;return}
 if(d.mgd){o.d=+d.mgd;mgR();return}if(d.mgs){const i=o.s.indexOf(d.mgs);if(i<0)o.s.push(d.mgs);else if(o.s.length>1)o.s.splice(i,1);o.s.sort((a,b)=>MGS.findIndex(x=>x[0]===a)-MGS.findIndex(x=>x[0]===b));mgR();return}
 if(d.mgp){o.p=+d.mgp;mgR();return}if(d.mgc!=null){o.cz=d.mgc;mgR();return}if(d.mgt){o[d.mgt]=o[d.mgt]?0:1;mgR();return}
 if('mggo'in d){mgGen();mgR();el.querySelector('.ivpb').scrollTop=0;return}
 if('mgbk'in d){MG.P=null;mgR();return}
 if('mgre'in d){MG.seed++;mgGen();mgR();return}
 if(d.mgr){const x=MG.P[+d.mgr];if(!x)return;const soon=INV().filter(i=>{const dd=iDays(i);return dd!=null&&dd<=3}).map(i=>mnN(i.n)),used=new Set(MG.P.filter(y=>y.rid).map(y=>y.rid));x.alt=(x.alt||0)+1;const C=mnAll().filter(r=>r.sl.includes(x.s)&&mgOk(r,o)&&!used.has(r.id)).map(r=>({r,...mgScore(r,o,soon)})).sort((a,b)=>b.sc-a.sc);const c=C[(x.alt-1)%Math.max(1,C.length)];if(c){delete x.ck;x.rid=c.r.id;x.ms=c.ms}mgR();return}
 if('mgok'in d)mgSave()},true);

/* ---------- C · „📦 Ce am · 🛒 Ce iau” (în 🛒) ---------- */
let csT='luat',csQ='';
function csStocV(){const L=INV(),q=mnN(csQ);const Z=IZ.filter(([z])=>L.some(i=>i.z===z));const F=i=>!q||mnN(i.n).includes(q);
 return`<input class="ivsrch" data-csq type="search" placeholder="🔍 Caut în stoc…" value="${esc(csQ)}" autocomplete="off"><div class="ivroot cs-st">${Z.map(([z,e,n])=>{const A=L.filter(i=>i.z===z&&F(i)).sort((a,b)=>(iDays(a)??999)-(iDays(b)??999));return A.length?`<div class="ivh">${e} ${esc(n)} · ${A.length}</div><div class="ivl">${A.map(iRow).join('')}</div>`:''}).join('')||'<div class="empty">Nimic în stoc'+(q?' cu „'+esc(csQ)+'”':'')+'.</div>'}</div><button class="btn s w" data-fz="frig" style="margin-top:8px">🧊 Deschide Frigiderul (zone, inventar, istoric)</button>`}
function csMenuV(){const t=today(),m=MN(),rows=[];for(let i=0;i<8;i++){const d=addD(t,i);MSL.forEach(([s])=>{const e=(m.plan[d]||{})[s];if(e&&e.rid&&!e.left&&!data.life.some(x=>x.pid===pid&&x.k==='food'&&x.date===d&&x.mt===s))rows.push({d,s,rid:e.rid})})}
 if(!rows.length)return`<div class="empty">Nimic planificat. Apasă „📋 Meniu nou” ca să faci meniul și lista dintr-o dată.</div>`;const N=mgNeed(rows);
 return`<small class="mu">Din meniul planificat (${rows.length} ${rows.length===1?'masă':'mese'}). Se scad când gătești.</small>${N.use.length?`<div class="cs-ul">${N.use.map(u=>{const[ze,zn]=ZN(u.it.z);return`<div class="pa-r"><span class="pa-e">${iGuess(u.it.n).e}</span><span class="pa-n"><b>${esc(u.it.n)}</b><small><i class="pa-z">${ze} ${esc(zn)}</i>ai ${esc(iQd(u.it))} · ${esc([...u.src].slice(0,2).join(', '))}</small></span><span class="cs-q">${esc(mgSum(u.q))}</span></div>`}).join('')}</div>`:'<div class="empty">Nimic din stoc pentru meniu.</div>'}${N.buy.length?`<button class="btn s w" data-cst="luat" style="margin-top:8px">🛒 ${N.buy.length} lipsesc → vezi lista</button>`:''}`}
{const _s=mnShopV;mnShopV=function(){const seg=mnSeg(),h=_s.apply(this,arguments).replace(seg,''),I=mnShopItems().filter(i=>!MN().shopDone[i.k]),nS=INV().length;
 const tabs=`<div class="cs-top"><button class="btn w cs-new" data-mgo>📋 Meniu nou · listă automată</button><div class="cs-tabs"><button class="${csT==='stoc'?'on':''}" data-cst="stoc">📦 În stoc ${nS}</button><button class="${csT==='luat'?'on':''}" data-cst="luat">🛒 De luat ${I.length}</button><button class="${csT==='meniu'?'on':''}" data-cst="meniu">🍽 Pentru meniu</button></div></div>`;
 if(csT==='stoc')return seg+tabs+csStocV();if(csT==='meniu')return seg+tabs+`<div class="card">${csMenuV()}</div>`;
 const X=document.createElement('div');X.innerHTML=h;let tot=0,np=0;X.querySelectorAll('.mnck2').forEach(r=>{const b=r.querySelector('[data-mnsd]');if(!b)return;const it=mnShopItems().find(i=>i.k===b.dataset.mnsd);if(!it)return;const p=mgPrice(it.n);if(p!=null){tot+=p;np++;const sp=b.querySelector('span');if(sp)sp.insertAdjacentHTML('afterend',`<em class="cs-pr">~${Math.round(p)} lei</em>`)}});mgPM=null;
 const h2=X.querySelector('h2');if(h2)h2.insertAdjacentHTML('afterend',`<div class="cs-sh">${np?`<span>Estimat: <b>~${Math.round(tot)} lei</b> <small>(${np} din ${I.length} cu preț de pe bonuri)</small></span>`:'<span></span>'}${I.length?'<button type="button" class="btn s m" data-csh>📤 Trimite</button>':''}</div>`);
 return seg+tabs+X.innerHTML}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cst],[data-mgo],[data-csh]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset;
 if(d.cst){csT=d.cst;if(tab!=='menu'||mnV!=='shop'){tab='menu';mnV='shop'}render();return}
 if('mgo'in d){mgOpen();return}
 if('csh'in d){const m=MN(),I=mnShopItems().filter(i=>!m.shopDone[i.k]),t='🛒 Lista de cumpărături\n'+I.map(i=>'• '+i.n+(i.qs?' – '+i.qs:'')).join('\n');try{if(navigator.share)navigator.share({title:'Lista de cumpărături',text:t});else{navigator.clipboard.writeText(t);toast('Copiat – îl poți lipi unde vrei')}}catch(_){}}},true);
document.addEventListener('input',e=>{if(!e.target.matches||!e.target.matches('[data-csq]'))return;csQ=e.target.value;const p=e.target.selectionStart;render();const i=document.querySelector('[data-csq]');if(i){i.focus();try{i.setSelectionRange(p,p)}catch(_){}}});
/* intrări: Frigider „Refă meniul”, Săptămâna, Mâncare */
iReplanAsk=function(){mgOpen()};
{const _p=mnPlanV;mnPlanV=function(){const h=_p.apply(this,arguments),seg=mnSeg();return h.indexOf(seg)===0?seg+'<button class="btn w cs-new" data-mgo>📋 Meniu nou · din ce am + listă automată</button>'+h.slice(seg.length):h}}

/* ===== src/big36.js ===== */
/* V7.36.0: butoane mari – „Ce ai folosit”, „Am gătit” pe pași, stoc cu meniu de acțiuni, ⋯ la mese */

/* ---------- control mare de cantitate (picker + Am gătit) ---------- */
const b36W=it=>{if(iIsCnt(it)||!it.s||!/^(g|kg)$/.test(it.su))return 0;const w=IPW.find(x=>x[0].test(mnN(it.n)));return w?w[1]:0};
const b36Fm=(v,liq)=>v>=1000?(Math.round(v/100)/10+'').replace('.',',')+(liq?' l':' kg'):Math.round(v)+(liq?' ml':' g');
/* variante „cât ai folosit” pentru ce nu se numără pe bucăți */
function b36Opts(it){const liq=!!(it.s&&/^(ml|l)$/.test(it.su));
 if(it.s&&/^(g|kg|ml|l)$/.test(it.su)){const base=(it.su==='kg'||it.su==='l')?it.s*1000:it.s,R=Math.max(1,Math.round(((it.c??1)-1)*base+(it.lv??1)*base)),nice=v=>v>=200?Math.round(v/50)*50:Math.max(5,Math.round(v/10)*10),u=liq?'ml':'g';
  const c=it.c??1,un=it.u&&it.u!=='buc'?it.u:'buc',O=[];if(c>=2){O.push(['amt',base,'1 '+iPl(1,un)+' ('+b36Fm(base,liq)+')',base/R,u]);if(c>=3)O.push(['amt',2*base,'2 '+iPl(2,un)+' ('+b36Fm(2*base,liq)+')',2*base/R,u])}else{const V=liq?[250,500]:[nice(R/4),nice(R/2)];V.forEach(v=>{if(v<R*.9&&!O.some(o=>o[1]===v))O.push(['amt',v,b36Fm(v,liq),v/R,u])})}O.push(['amt',R,'Tot ('+b36Fm(R,liq)+')',1,u]);return O}
 const lv=it.o?(it.lv??1):1,O=[];if(lv>.3)O.push(['lv',.25,'Puțin',.25/lv,'g']);if(lv>.55)O.push(['lv',.5,'Jumătate',.5/lv,'g']);O.push(['lv',+lv.toFixed(3),lv>=.99?'Tot':'Tot ce a rămas',1,'g']);return O}
const b36Def=it=>{if(iIsCnt(it))return{t:'cnt',v:1};const w=b36W(it);if(w)return{t:'amt',v:w,u:'g'};const o=b36Opts(it)[0];return{t:o[0],v:o[1],...(o[0]==='amt'?{u:o[4]}:{})}};
const b36Eq=(u,t,v)=>u&&u.t===t&&Math.abs(u.v-v)<(t==='amt'?1:.01);
const b36Lbl=(it,u)=>{const w=b36W(it);if(w&&u&&u.t==='amt'&&u.u!=='ml'){const n=Math.round(u.v/w);if(n>=1&&Math.abs(n*w-u.v)<1)return n+' buc · '+aLbl(it,u)}return aLbl(it,u)};
const b36Bar=w=>`<i class="b36bar"><i style="width:${Math.round(Math.min(1,w)*100)}%"></i></i>`;
function bCtl(it,u,A){const cnt=iIsCnt(it),id=it.id,w=b36W(it);
 if(cnt){const v=u&&u.t==='cnt'?u.v:0,max=it.c??1,un=v?aLbl(it,{t:'cnt',v}).replace(/^[\d.,]+\s*/,''):'buc',Q=[];
  if(max>=3)Q.push([Math.ceil(max/2),'½ din tot']);if(max>=2)Q.push([max,'Tot ('+max+')']);
  return`<p class="b36q">Câte ai folosit?</p><div class="b36st"><button type="button" data-${A.st}="${id}|-1" aria-label="Mai puțin">−</button><div class="b36v">${v} ${esc(un)}${u?`<small>${esc(aAfter(it,u))}</small>`:''}</div><button type="button" data-${A.st}="${id}|1" aria-label="Mai mult">＋</button></div>
  <div class="b36qk">${Q.map(([n,l])=>`<button type="button" class="${v===n?'on':''}" data-${A.set}="${id}|cnt|${n}|">${l}</button>`).join('')}<button type="button" data-${A.oth}="${id}">✏️ Altă</button></div>`}
 const O=b36Opts(it),isO=u&&!O.some(o=>b36Eq(u,o[0],o[1]));
 if(w){const R=O[O.length-1][1],n=u&&u.t==='amt'?Math.round(u.v/w):0,nn=Math.max(1,n);
  return`<p class="b36q">Câți ai folosit?</p><div class="b36st"><button type="button" data-${A.set}="${id}|amt|${Math.max(w,(nn-1)*w)}|g" aria-label="Mai puțin"${nn<=1?' disabled':''}>−</button><div class="b36v">${n} buc<small>≈ ${esc(b36Fm(n*w))}${u?' · '+esc(aAfter(it,u)):''}</small></div><button type="button" data-${A.set}="${id}|amt|${Math.min(R,(nn+1)*w)}|g" aria-label="Mai mult">＋</button></div>
  <div class="b36qk">${O.slice(-2).map(o=>`<button type="button" class="${b36Eq(u,o[0],o[1])?'on':''}" data-${A.set}="${id}|${o[0]}|${o[1]}|${o[4]}">${o===O[O.length-1]?'Tot':'½ din tot'}</button>`).join('')}<button type="button" class="${isO&&Math.abs(u.v/w-n)>.01?'on':''}" data-${A.oth}="${id}">✏️ Altă</button></div>`}
 return`<p class="b36q">Cât ai folosit?</p><div class="b36lv4" style="grid-template-columns:repeat(${O.length+1},1fr)">${O.map(([t,v,l,f,un])=>`<button type="button" class="${b36Eq(u,t,v)?'on':''}" data-${A.set}="${id}|${t}|${v}|${un}">${b36Bar(f)}${l}</button>`).join('')}<button type="button" class="${isO?'on':''}" data-${A.oth}="${id}"><b>✏️</b>${isO?esc(aLbl(it,u)):'Altă'}</button></div>${u?`<small class="b36af">${esc(aAfter(it,u))}</small>`:''}`}
function b36Oth(it,cur){const v=prompt('Cât ai folosit din „'+it.n+'”?\nex. 150 g · 2 buc · 300 ml · jumătate',cur?aLbl(it,cur):'');if(v==null||!v.trim())return null;
 const s=v.trim().toLowerCase();if(/^(tot|toat)/.test(s))return{t:'lv',v:1};if(/jum|½|1\/2/.test(s))return{t:'lv',v:.5};if(/^pu[tț]in/.test(s))return{t:'lv',v:.25};
 let u=null;try{u=iUseOf(v.trim(),it)}catch(e){}if(!u||!(u.v>0)){alert('Nu am înțeles cantitatea. Scrie de ex. 150 g sau 2 buc.');return null}if(u.t==='cnt'&&u.v>(it.c??1))u={t:'cnt',v:it.c??1};return u}

/* ---------- C · „📦 Ce ai folosit” – rânduri mari ---------- */
paR=function(){let el=document.getElementById('pam');if(!el){el=document.createElement('div');el.id='pam';el.className='ivpm';document.body.appendChild(el)}
 const pl=el.querySelector('.pa-l'),st=pl?pl.scrollTop:0;
 const L=INV(),U=aUse(),q=mnN(PA.q),Z=[...new Set(L.map(i=>i.z))].sort((a,b)=>IZ.findIndex(x=>x[0]===a)-IZ.findIndex(x=>x[0]===b)),A={st:'pam',set:'paset',oth:'paoth'};
 const row=it=>{const u=PA.sel[it.id],op=u&&PA.op===it.id,[ze,zn]=ZN(it.z),d=iDays(it);
  const sub=u?`<b class="b36ok">${esc(b36Lbl(it,u))}</b> · ${esc(aAfter(it,u))}`:`${ze} ${esc(zn)} · ai ${esc(iQd(it))}${d!=null&&d<=3?` · <em class="${d<=1?'r':''}">${d<0?'expirat':d===0?'azi':d===1?'mâine':'în '+d+' zile'}</em>`:''}`;
  return`<div class="b36r${u?' sel':''}${op?' op':''}" data-pasel="${it.id}" role="button"><span class="b36e">${iGuess(it.n).e}</span><span class="b36n"><b>${esc(it.n)}</b><small>${sub}</small></span><span class="b36k${u?' on':''}" data-pack="${it.id}" role="button" aria-label="${u?'Scoate':'Alege'}">${u?'✓':'＋'}</span></div>${op?`<div class="b36x">${bCtl(it,u,A)}</div>`:''}`};
 let body='';const F=L.filter(it=>(!PA.z||it.z===PA.z)&&(!q||mnN(it.n).includes(q)));
 if(q||PA.z)body=F.sort((a,b)=>a.n.localeCompare(b.n,'ro')).map(row).join('')+(q&&!PA.z?`<button type="button" class="pa-add b36dash" data-paadd="${esc(PA.q.trim())}">＋ Adaug „${esc(PA.q.trim())}” – nu e pe stoc, nu scad nimic${paGone(q)}</button>`:'')||'<p class="mu">Nimic găsit.</p>';
 else{const fav=F.filter(i=>U[i.id]).sort((a,b)=>U[b.id]-U[a.id]).slice(0,6),FV=new Set(fav.map(i=>i.id)),soon=F.filter(i=>{const d=iDays(i);return!FV.has(i.id)&&d!=null&&d<=3}).sort((a,b)=>iDays(a)-iDays(b)),S=new Set(soon.map(i=>i.id)),rest=F.filter(i=>!S.has(i.id)&&!FV.has(i.id)).sort((a,b)=>a.n.localeCompare(b.n,'ro'));
  body=(fav.length?`<div class="pa-g">⭐ Folosești des</div>${fav.map(row).join('')}`:'')+(soon.length?`<div class="pa-g">⏳ Expiră curând</div>${soon.map(row).join('')}`:'')+(rest.length?`<div class="pa-g">${soon.length||fav.length?'Restul (A–Z)':'Toate (A–Z)'}</div>${rest.map(row).join('')}`:'')}
 const S=Object.entries(PA.sel).filter(([,v])=>v);
 el.innerHTML=`<div class="ivpb pa-b b36s"><div class="b36h"><button type="button" class="b36cl" data-pacl aria-label="Închide">✕</button><h2>📦 ${esc(PA.opt.title||'Din ce am acasă')}</h2></div>
 <input class="ivsrch pa-q b36q2" data-paq type="search" placeholder="🔍 Caută… (ex. cartofi)" value="${esc(PA.q)}" autocomplete="off">
 <div class="pa-zf b36zt"><button type="button" class="${PA.z?'':'on'}" data-paz="">Toate <i>${L.length}</i></button>${Z.map(z=>{const[e,n]=ZN(z);return`<button type="button" class="${PA.z===z?'on':''}" data-paz="${z}">${e} ${esc(n)} <i>${L.filter(i=>i.z===z).length}</i></button>`}).join('')}</div>
 <div class="ivpl pa-l">${body||'<p class="mu">Inventarul e gol. Adaugă produse din Frigider.</p>'}</div>
 <div class="b36tr">${S.length?`<div class="b36tc">${S.map(([k,v])=>{const it=L.find(x=>x.id===k);return it?`<button type="button" data-pax="${k}">${iGuess(it.n).e} ${esc(it.n.split(' ').slice(0,2).join(' '))} · ${esc(b36Lbl(it,v))} <b>✕</b></button>`:''}).join('')}</div>`:`<small class="mu b36hi">Atinge un produs ca să-l alegi.</small>`}<button type="button" class="b36go" data-paok>${S.length?'Gata · '+S.length+(S.length===1?' produs':' produse'):'Gata'}</button></div></div>`;
 const nl=el.querySelector('.pa-l');if(nl&&st)nl.scrollTop=st;
 const qi=el.querySelector('[data-paq]');if(PA.focus&&qi){qi.focus();qi.setSelectionRange(qi.value.length,qi.value.length);PA.focus=0}};
window.addEventListener('click',e=>{const el=document.getElementById('pam');if(!el||!PA||!el.contains(e.target))return;const b=e.target.closest('[data-pack],[data-pasel],[data-paset],[data-paoth]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,it=k=>INV().find(x=>x.id===k);
 if(d.pack){const k=d.pack;if(PA.sel[k]){PA.sel[k]=null;if(PA.op===k)PA.op=null}else{const x=it(k);if(!x)return;PA.sel[k]=b36Def(x);PA.op=k}paR();return}
 if(d.pasel){const k=d.pasel;if(PA.sel[k])PA.op=PA.op===k?null:k;else{const x=it(k);if(!x)return;PA.sel[k]=b36Def(x);PA.op=k}paR();return}
 if(d.paset){const[k,t,v,uu]=d.paset.split('|');PA.sel[k]={t,v:+v,...(t==='amt'?{u:uu}:{})};paR();return}
 if(d.paoth){const x=it(d.paoth);if(!x)return;const u=b36Oth(x,PA.sel[x.id]);if(u){PA.sel[x.id]=u;PA.op=x.id;paR()}}},true);

/* ---------- D · „🍲 Am gătit” pe pași 1-2-3 ---------- */
const cfSug=()=>{const m=MN(),S=[];(m.ckRecent||[]).concat(ckList().map(c=>c.n),(m.my||[]).map(r=>r.n)).forEach(n=>{if(n&&!S.some(x=>mnN(x)===mnN(n)))S.push(n)});return S.slice(0,4)};
cfR=function(){let el=document.getElementById('cfm');if(!el){el=document.createElement('div');el.id='cfm';el.className='ivpm';document.body.appendChild(el)}
 const ob=el.querySelector('.cf-b'),st=ob?ob.scrollTop:0;
 const r=CF.rid&&mnGet(CF.rid),k=cfKind(),kd=(CKK[k]||CKK.mancare),DN=['duminică','luni','marți','miercuri','joi','vineri','sâmbătă'],end=addD(today(),kd[2]),cost=cfCost(CF.rows),L=INV(),A={st:'cfm',set:'cfl',oth:'cfoth'};
 const rows=CF.rows.map((x,ix)=>{if(x.free){const g=iGuess(x.n);return`<div class="b36r sel cf36f"><span class="b36e">${g.e}</span><span class="b36n"><b>${esc(x.n)}</b><small class="b36w">nu e pe stoc – doar notat, nu scad nimic</small></span><button type="button" class="b36del" data-cfxf="${ix}" aria-label="Scoate">✕</button></div>
  <div class="b36x cf36fx"><input class="cf-fq b36in" data-cfq="${ix}" value="${esc(x.q||'')}" placeholder="cât (ex. 2 linguri)"><button type="button" class="b36in2${x.inE?' on':''}" data-cfin="${ix}">📦 Îl am acasă</button>${x.inE?`<div class="cf-ine"><b>Îl trec în stoc, apoi scad cât ai pus</b><div class="cf-inr"><input data-cfinq="${ix}" placeholder="cât ai în total (ex. 4 kg)" value="${esc(x.tot||'')}"><select data-cfinz="${ix}">${IZ.map(([z,e,n])=>`<option value="${z}"${z===(x.z||g.z)?' selected':''}>${e} ${esc(n.replace('Frigider · ',''))}</option>`).join('')}</select></div><button type="button" class="b36go" data-cfins="${ix}">＋ Trec în stoc</button></div>`:''}</div>`}
  const it=L.find(i=>i.id===x.sid);if(!it)return'';const[ze,zn]=ZN(it.z),op=CF.op===x.sid;
  return`<div class="b36r sel${op?' op':''}" data-cfo="${x.sid}" role="button"><span class="b36e">${iGuess(it.n).e}</span><span class="b36n"><b>${esc(it.n)} · ${esc(b36Lbl(it,x.u))}</b><small>${esc(aAfter(it,x.u))} · ${ze} ${esc(zn)}${x.added?' · <b class="cf-new">trecut acum în stoc</b>':''}${x.rec&&mnN(x.rec)!==mnN(it.n)&&!mnN(it.n).includes(mnN(x.rec))?' · în loc de '+esc(x.rec.toLowerCase()):''}</small></span><button type="button" class="b36del" data-cfx="${x.sid}" aria-label="Scoate">✕</button></div>${op?`<div class="b36x">${bCtl(it,x.u,A)}</div>`:''}`}).join('');
 const nm=[...new Set([...mnAll().map(r=>r.n),...ckList().map(c=>c.n)])].slice(0,200),SG=CF.n?[]:cfSug(),ns=CF.rows.filter(x=>!x.free).length,miss=CF.miss.filter(m=>!CF.rows.some(x=>x.free&&mnN(x.n)===mnN(m)));
 el.innerHTML=`<div class="ivpb cf-b b36s"><div class="b36h"><button type="button" class="b36cl" data-cfcl aria-label="Închide">✕</button><h2>🍲 Am gătit</h2></div>
 <div class="b36c"><div class="b36l"><span class="b36no">1</span>Ce ai gătit?</div><input class="m34big b36in" id="cfn" list="cfnl" value="${esc(CF.n)}" placeholder="ex. Salată orientală" autocomplete="off"><datalist id="cfnl">${nm.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
 ${SG.length?`<div class="b36sg">${SG.map(n=>`<button type="button" data-cfsug="${esc(n)}">${(mnAll().find(r=>mnN(r.n)===mnN(n))||{}).e||'🍲'} ${esc(n)}</button>`).join('')}</div>`:''}
 ${r?`<div class="cf-rec">📖 ${mnN(r.n)===mnN(CF.n)?'Rețeta':'Seamănă cu rețeta'} „${esc(r.n)}” – am pus ingredientele <button type="button" data-cfnr>✕</button></div>`:''}</div>
 <div class="b36c"><div class="b36l"><span class="b36no">2</span>Ce ai folosit?</div><button type="button" class="b36pk" data-cfpk>📦 ${ns?'Alege / schimbă din ce am acasă':'Alege din ce am acasă'}</button>
 ${rows?`<div class="b36rows">${rows}</div><small class="mu b36hi">Atinge un produs ca să schimbi cât ai folosit.</small>`:''}
 ${miss.length?`<div class="cf-miss b36ms"><span>Din rețetă, dar nu sunt în stoc – atinge dacă le-ai pus:</span>${miss.map(m=>`<button type="button" data-cfadd="${esc(m)}">＋ ${esc(m)}</button>`).join('')}</div>`:''}
 ${CF.addO?`<div class="cf-add b36add"><input id="cfa" class="b36in" placeholder="ex. ouă, sos făcut de mine" autocomplete="off"><button type="button" class="b36go" data-cfa>Adaug</button></div><small class="mu b36hi">Dacă e în stoc, îl iau de acolo. Altfel doar îl notez.</small>`:`<button type="button" class="b36dash" data-cfaddo>＋ Ceva ce nu e pe stoc</button>`}</div>
 <div class="b36c"><div class="b36l"><span class="b36no">3</span>Cât a ieșit?</div><div class="b36seg"><button type="button" class="${CF.mode==='bowl'?'on':''}" data-cfm="bowl">🥣 Un bol / oală</button><button type="button" class="${CF.mode==='por'?'on':''}" data-cfm="por">🍽 Porții</button></div>
 ${CF.mode==='por'?`<div class="b36st b36st2"><button type="button" data-cfp="-1" aria-label="Mai puține">−</button><div class="b36v">${CF.por} ${CF.por===1?'porție':'porții'}</div><button type="button" data-cfp="1" aria-label="Mai multe">＋</button></div>`:'<small class="mu b36hi">Nu numeri porții: când mănânci alegi „puțin / jumătate / tot”.</small>'}</div>
 <div class="b36c"><div class="b36l">📅 Pentru</div><div class="b36g2">${[['1','Doar azi'],['2','Azi + mâine'],['3','2–3 zile'],['fz','❄️ Congelez o parte']].map(([v,l])=>`<button type="button" class="${CF.for===v?'on':''}" data-cff="${v}">${l}</button>`).join('')}</div></div>
 <div class="b36c"><div class="b36l">📍 Unde e acum</div><div class="b36seg"><button type="button" class="${CF.loc==='fridge'?'on':''}" data-cfl="fridge">🧊 Frigider</button><button type="button" class="${CF.loc==='pot'?'on':''}" data-cfl="pot">🔥 Pe aragaz</button></div>
 <div class="b36tine">⏳ ${esc(kd[1])} → ține ${kd[2]} ${kd[2]===1?'zi':'zile'} în frigider · până ${DN[new Date(end+'T12:00').getDay()]}${cost?' · ~'+Math.round(cost)+' lei':''}</div></div>
 <label class="b36c b36tog"><span>🍽 Am mâncat și acum</span><input type="checkbox" data-cfe ${CF.eat?'checked':''}><i class="b36sw"></i></label>
 <div class="sba b36ft"><button type="button" class="p b36go" data-cfsv>💾 ${ns?'Salvează · scad '+ns+(ns===1?' produs':' produse'):'Salvează'}</button></div></div>`;
 const nb=el.querySelector('.cf-b');if(nb&&st)nb.scrollTop=st};
window.addEventListener('click',e=>{const el=document.getElementById('cfm');if(!el||!CF||!el.contains(e.target))return;const b=e.target.closest('[data-cfo],[data-cfsug],[data-cfaddo],[data-cfoth]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,i0=document.getElementById('cfn');if(i0)CF.n=i0.value;
 if(d.cfo){CF.op=CF.op===d.cfo?null:d.cfo;cfR();return}
 if(d.cfsug!=null){CF.n=d.cfsug;CF.auto=1;cfR();cfName(d.cfsug);return}
 if('cfaddo'in d){CF.addO=1;cfR();const i=document.getElementById('cfa');if(i)i.focus();return}
 if(d.cfoth){const x=CF.rows.find(y=>y.sid===d.cfoth),it=INV().find(y=>y.id===d.cfoth);if(!x||!it)return;const u=b36Oth(it,x.u);if(u){x.u=u;cfR()}}},true);
/* nume recente pentru sugestii */
{const _s=cfSave;cfSave=function(){const n=CF&&((CF.n||'').trim()||(CF.rid&&mnGet(CF.rid)||{}).n);if(n){const m=MN();m.ckRecent=[n,...(m.ckRecent||[]).filter(x=>mnN(x)!==mnN(n))].slice(0,6)}return _s.apply(this,arguments)}}

/* ---------- E · stoc: rânduri mari, atingi → meniu cu butoane mari ---------- */
iRow=i=>{const[l,c]=iLbl(i),g=iGuess(i.n),z=IZN(i.z),q=iFmt(i),t=iTot(i),rm=iRem(i),lvb=i.o&&!iIsCnt(i)&&!i.s,lv=i.lv??1,k=Math.max(0,Math.round(lv*4));
 const sub=[q?`<b class="ivq">${esc(q)}</b>`:'',rm?`<b class="ivq">${esc(rm)}</b>`:'',t,!iZ&&(iDays(i)??99)<=3?z[1]+' '+esc(z[2].replace('Frigider · ','')):'',i.o?'🔓 desfăcut '+iDD(i.o):''].filter(Boolean).join(' · ');
 return`<div class="ivr b36ivr" data-ived="${i.id}" data-nm="${esc(mnN(i.n))}" role="button" tabindex="0"><span class="ive">${g.e}</span><span class="ivn"><b>${esc(i.n)}</b><small>${sub}</small>${lvb?`<span class="ivlvb b36lvb" aria-label="cât a rămas">${[1,2,3,4].map(j=>`<i class="${j<=k?'f':''}"></i>`).join('')}<em>${lv>=.99?'plin':'~'+iLvS(lv)}</em></span>`:''}</span><span class="ivb ${c}">${esc(l)}</span><span class="ivar">›</span></div>`};
let IAS=null;
const iasLog=(kind,title,S0)=>{try{const rows=iDiff(S0);if(rows.length)iLogAdd(kind,title,rows)}catch(e){}};
function iasOpen(it){IAS={id:it.id,use:0,mv:0};iasR()}
iMenu=function(it){iasOpen(it)};
function iasR(){const it=INV().find(x=>x.id===(IAS&&IAS.id));let el=document.getElementById('ias');if(!it){if(el)el.remove();IAS=null;return}if(!el){el=document.createElement('div');el.id='ias';el.className='ivpm';document.body.appendChild(el)}
 const[l]=iLbl(it),z=IZN(it.z),cnt=iIsCnt(it),lvb=!cnt&&!it.s,lv=it.lv??1,liq=it.s&&/^(ml|l)$/.test(it.su),inL=MN().shopX.some(x=>mnN(x.n)===mnN(it.n));
 const use=IAS.use?(cnt?`<div class="b36qk ias-u">${[1,2,3].filter(n=>n<=(it.c??1)).map(n=>`<button type="button" data-iasu="cnt|${n}">${n} ${esc(aLbl(it,{t:'cnt',v:n}).replace(/^\d+\s*/,''))}</button>`).join('')}<button type="button" data-iasu="oth">✏️ Altă</button></div>`
  :(()=>{const O=b36Opts(it);return`<div class="b36lv4 ias-u" style="grid-template-columns:repeat(${O.length+1},1fr)">${O.map(([t,v,l,f,un])=>`<button type="button" data-iasu="${t}|${v}|${un}">${b36Bar(f)}${esc(l)}</button>`).join('')}<button type="button" data-iasu="oth"><b>✏️</b>Altă</button></div>`})()):'';
 el.innerHTML=`<div class="ivpb b36s ias-b"><div class="ias-h"><span class="ias-e">${iGuess(it.n).e}</span><span class="ias-t"><b>${esc(it.n)}</b><small>${esc(iQd(it))} · ${z[1]} ${esc(z[2].replace('Frigider · ',''))} · ${it.o?'🔓 desfăcut '+iDD(it.o):'🔒 sigilat'} · <em>${esc(l)}</em></small></span><button type="button" class="b36cl" data-iasx aria-label="Închide">✕</button></div>
 ${lvb?`<div class="b36l">Cât a rămas?</div><div class="b36lv4">${[.25,.5,.75,1].map(v=>`<button type="button" class="${it.o&&Math.abs(lv-v)<.13?'on':''}" data-iaslv="${v}">${b36Bar(v)}${v===1?'Plin':v===.75?'¾':v===.5?'½':'¼'}</button>`).join('')}</div>`:''}
 <div class="b36l">Ce faci cu el?</div>
 <div class="ias-g"><button type="button" class="pri${IAS.use?' on':''}" data-iasa="use"><b>🍴</b>Am folosit din el</button><button type="button" class="red" data-iasa="fin"><b>✅</b>S-a terminat</button></div>${use}
 <div class="ias-g"><button type="button" data-iasa="shop"${inL?' disabled':''}><b>🛒</b>${inL?'E pe listă':'Pune pe listă'}</button><button type="button" data-iasa="op"><b>${it.o?'🔒':'🔓'}</b>${it.o?'Nu e desfăcut':'L-am desfăcut'}</button>
 <button type="button" class="${IAS.mv?'on':''}" data-iasa="mv"><b>📦</b>Mută (${esc(z[2].replace('Frigider · ','').replace('Ușa frigiderului','ușă'))})</button><button type="button" data-iasa="ed"><b>✏️</b>Modifică</button><button type="button" class="ias-cook" data-iasa="cook"><b>🍳</b>Ce gătesc cu ${esc(hvLc(it.n))}?</button></div>
 ${IAS.mv?`<div class="ias-z">${IZ.map(([k,e,n])=>`<button type="button" class="${it.z===k?'on':''}" data-iasz="${k}">${e} ${esc(n.replace('Frigider · ','').replace('Ușa frigiderului','Ușă'))}</button>`).join('')}</div>`:''}</div>`}
const iasClose=()=>{const el=document.getElementById('ias');if(el)el.remove();IAS=null};
window.addEventListener('click',e=>{const el=document.getElementById('ias');if(!el||!IAS)return;if(e.target===el){iasClose();return}if(!el.contains(e.target))return;const b=e.target.closest('button');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
 const d=b.dataset,it=INV().find(x=>x.id===IAS.id);if(!it){iasClose();return}const S0=INV().map(iSnapI);
 if('iasx'in d){iasClose();return}
 if(d.iaslv){const s0=iSnapI(it);it.lv=+d.iaslv;if(!it.o){it.o=today();if(!it.od)it.od=iGuess(it.n).od||3}it.q=iFmt(it);it._qf=it.q;try{iSync()}catch(_){}iLogAdd('lvl','🔓 Cât a rămas',[{id:it.id,n:it.n,txt:iDiffTxt(s0,it),snap:s0,post:iSnapI(it)}]);save();iasClose();render();toast('🔓 '+it.n+' · '+(+d.iaslv===1?'plin':'~'+iLvS(+d.iaslv)));return}
 if(d.iasa==='use'){IAS.use=!IAS.use;IAS.mv=0;iasR();return}
 if(d.iasa==='mv'){IAS.mv=!IAS.mv;IAS.use=0;iasR();return}
 if(d.iasu){let u;if(d.iasu==='oth'){u=b36Oth(it,null);if(!u)return}else{const[t,v,uu]=d.iasu.split('|');u={t,v:+v,...(t==='amt'?{u:uu}:{})}}
  const before=iSnapI(it),lbl=aLbl(before,u),alive=iApply(it,u);if(!alive)iDel(it.id);try{iSync()}catch(_){}iasLog('use','− Folosit',S0);save();iasClose();render();
  toast('− '+it.n+' · '+lbl+(alive?' · '+iQd(it):' · terminat'),()=>{S0.forEach(s=>iRestore(s,s.id));try{iSync()}catch(_){}save();render()});return}
 if(d.iasa==='fin'){const r=iDel(it.id);iasLog('use','✓ Terminat',S0);save();iasClose();render();if(r)toast('✓ '+it.n+' terminat',()=>{INV().splice(r[0],0,r[1]);if(!MN().pantry.some(p=>mnN(p)===mnN(it.n)))MN().pantry.push(it.n);iSync();save();render()});return}
 if(d.iasa==='shop'){const m=MN();if(!m.shopX.some(x=>mnN(x.n)===mnN(it.n))){m.shopX.push({id:id(),n:it.n,q:'',src:'stoc'});delete m.shopHide[mnN(it.n)]}save();iasClose();render();toast('🛒 '+it.n+' pe listă');return}
 if(d.iasa==='op'){iasClose();iOpenT(it);iasLog('open','🔓 Desfăcut / sigilat',S0);save();return}
 if(d.iasa==='ed'){iasClose();setTimeout(()=>iForm(it),60);return}
 if(d.iasa==='cook'){iasClose();hvOpen([hvLc(it.n)],1);return}
 if(d.iasz){it.z=d.iasz;if(d.iasz==='cg'){it.x=addD(today(),90);it.est=1}try{iSync()}catch(_){}iasLog('edit','📦 Mutat',S0);save();iasClose();render();toast('📦 '+it.n+' → '+IZN(d.iasz)[1]+' '+IZN(d.iasz)[2].replace('Frigider · ',''))}},true);

/* ---------- F · ecranul Mâncare: „⋯” la masă, fără card dublu pentru mâncarea gătită ---------- */
{const _p=fzPlanRow;fzPlanRow=function(d,s,e){if(e&&e.ck)return'';return _p.apply(this,arguments)}}
function fzMore(mid){const m=data.life.find(x=>x.id===mid);if(!m)return;const r=m.rid&&mnGet(m.rid);let el=document.getElementById('fzms');if(el)el.remove();el=document.createElement('div');el.id='fzms';el.className='ivpm';
 el.innerHTML=`<div class="ivpb b36s ias-b"><div class="ias-h"><span class="ias-t"><b>${esc(m.txt||fName(m.mt))}</b><small>${esc(m.time||'')} · ${esc(fName(m.mt))}</small></span><button type="button" class="b36cl" data-fzmx aria-label="Închide">✕</button></div>
 <div class="ias-g"><button type="button" data-fzmg="fstar"><b>⭐</b>La mese preferate</button>${r?`<button type="button" data-fzmg="fzrec|${r.id}"><b>📖</b>Vezi rețeta</button>`:''}<button type="button" class="red" data-fzmg="fdx"><b>🗑</b>Șterge masa</button></div></div>`;document.body.appendChild(el);
 el.addEventListener('click',e=>{if(e.target===el){el.remove();return}const b=e.target.closest('button');if(!b)return;const d=b.dataset;el.remove();if('fzmx'in d||!d.fzmg)return;const[k,v]=d.fzmg.split('|'),a=document.createElement('button');a.dataset[k]=v||mid;a.hidden=true;document.body.appendChild(a);a.click();a.remove()})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fzmore]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();fzMore(b.dataset.fzmore)},true);

/* ===== src/rdet.js ===== */
/* V7.37.0: pași detaliați pentru rețetele incluse.
   id:[minute pregătire,'ustensile',[[text, metodă, foc/°C, minute, 'gata când', 'sfat'], …]]
   metode: pr pregătire · fi fiert · ti tigaie · cu cuptor · in înăbușit · ab abur · gr grătar · af air fryer · cr fără gătit · re la rece · mx blender */
const RDET={
r1:[2,'oală mică, lingură de lemn',[
 ['Pune laptele într-o oală mică, pe foc.','fi','mediu',3,'apar bule mici pe margini'],
 ['Adaugă fulgii de ovăz și fierbe, amestecând des.','fi','mic',4,'se îngroașă ca un terci moale','Dacă se îngroașă prea tare, mai pune o lingură de lapte.'],
 ['Pune în bol, apoi fructele și nucile deasupra.','cr','',0,'','Fructele congelate se pot pune direct, răcesc ușor terciul.']]],
r2:[5,'cuțit, bol',[
 ['Spală mărul și taie-l cubulețe (cu coajă, are mai multe fibre).','pr'],
 ['Pune iaurtul în bol și amestecă mărul în el.','cr'],
 ['Presară nucile rupte și un vârf de scorțișoară.','cr','',0,'','Nucile prăjite 2 minute în tigaie uscată au gust mai bun.']]],
r3:[5,'tigaie antiaderentă, bol, furculiță',[
 ['Spală spanacul, scurge-l bine și toacă ceapa verde.','pr'],
 ['Încinge uleiul în tigaie și călește ceapa cu spanacul.','ti','mediu',2,'spanacul s-a înmuiat și și-a lăsat apa'],
 ['Bate ouăle cu furculița, cu piper și foarte puțină sare.','pr'],
 ['Toarnă ouăle peste legume, dă focul mic și acoperă tigaia.','ti','mic',5,'ouăle nu mai sunt lichide deasupra','Capacul o gătește uniform, fără s-o întorci.']]],
r4:[3,'oală mică, bol cu apă rece',[
 ['Pune ouăle în apă rece, cât să le acopere, și dă în clocot.','fi','mare',4,'apa fierbe cu bule mari'],
 ['Dă focul la mediu și fierbe ouăle.','fi','mediu',9,'9 minute = gălbenuș tare; 6 minute = gălbenuș moale'],
 ['Trece ouăle în apă rece, apoi curăță-le.','re','',2,'','Apa rece le face mult mai ușor de curățat.'],
 ['Taie roșia și castravetele, servește cu pâinea.','pr']]],
r5:[8,'cuțit, tocător',[
 ['Prăjește ușor feliile de pâine (opțional).','ti','mediu',2,'pâinea e aurie'],
 ['Unge feliile cu brânza de vaci, cu puțin piper.','cr'],
 ['Pune deasupra felii de roșie și fâșii de ardei.','cr','',0,'','Câteva frunze de busuioc sau mărar dau gust fără sare.']]],
r6:[5,'tigaie antiaderentă, bol, spatulă',[
 ['Pasează banana cu furculița, apoi amestecă-o cu oul și ovăzul.','pr','',0,'un aluat gros, fără cocoloașe mari'],
 ['Unge tigaia subțire cu ulei (cu un șervețel) și încălzește-o.','ti','mediu',1],
 ['Pune câte o lingură de aluat și coace clătite mici.','ti','mediu',2,'apar bule deasupra și marginea se întărește'],
 ['Întoarce-le cu spatula și mai coace pe partea cealaltă.','ti','mediu',1,'sunt aurii pe ambele părți','Clătitele mici se întorc mult mai ușor.']]],
r7:[2,'oală cu fund gros, tel sau lingură de lemn',[
 ['Pune apa la fiert: de 4 ori cât mălaiul (ex. 150 g mălai → 600 ml apă), cu un vârf de sare.','fi','mare',5,'apa fierbe'],
 ['Presară mălaiul în ploaie, amestecând continuu cu telul.','fi','mediu',2,'nu se fac cocoloașe'],
 ['Dă focul mic și fierbe, amestecând din când în când.','fi','mic',15,'mămăliga se desprinde de pe pereții oalei','Acoperă oala: stropește mai puțin.'],
 ['Servește caldă, cu brânza de vaci și iaurtul.','cr']]],
r8:[15,'oală mare (3 l), cuțit, tocător',[
 ['Curăță și taie legumele: morcovul rondele, ceapa și ardeiul cubulețe, cartofii cuburi, fasolea bucăți de 2 cm.','pr'],
 ['Pune legumele în oală cu 2 l apă rece și dă în clocot.','fi','mare',8,'fierbe'],
 ['Dă focul la mic și fierbe legumele.','fi','mic',30,'cartofii se strivesc ușor cu lingura','Ia spuma de deasupra la început, ciorba rămâne limpede.'],
 ['Adaugă bulionul și acrește cu borș sau lămâie, după gust.','fi','mic',5,'a mai dat un clocot'],
 ['Stinge focul și presară leușteanul tocat. Sare foarte puțină.','cr','',0,'','Leușteanul se pune la final, altfel își pierde aroma.']]],
r9:[10,'oală, blender vertical',[
 ['Curăță dovleacul de coajă și semințe, taie-l cuburi; taie ceapa, morcovul și usturoiul.','pr'],
 ['Călește ceapa în ulei, apoi adaugă dovleacul, morcovul și usturoiul.','ti','mediu',4,'ceapa e sticloasă'],
 ['Acoperă legumele cu apă (doar cât să le acopere) și fierbe.','fi','mic',25,'dovleacul se strivește ușor'],
 ['Pasează cu blenderul până e cremă fină. Piper, puțină sare.','mx','',2,'nu mai are bucăți','Dacă e prea groasă, mai pune puțină apă caldă.']]],
r10:[20,'oală mare, bol, cuțit',[
 ['Taie mărunt morcovii, ceapa și ardeiul; pune-le în 2 l apă rece.','pr'],
 ['Fierbe legumele.','fi','mediu',20,'morcovii sunt aproape moi'],
 ['Amestecă în bol carnea cu orezul spălat și oul. Formează perișoare cât o nucă, cu mâinile ude.','pr','',0,'','Mâinile ude = carnea nu se lipește.'],
 ['Pune perișoarele pe rând în ciorba care fierbe încet.','fi','mic',20,'perișoarele urcă la suprafață și sunt tari'],
 ['Adaugă bulionul și borșul, mai dă un clocot.','fi','mic',3],
 ['Stinge focul și presară leușteanul tocat.','cr']]],
r11:[10,'oală mare, spumieră',[
 ['Pune pieptul de pui în 2 l apă rece și dă în clocot.','fi','mare',8,'apare spuma'],
 ['Ia spuma, adaugă morcovii, țelina și ceapa tăiate, fierbe la foc mic.','fi','mic',35,'puiul se desface ușor cu furculița','Fierbe încet: supa rămâne limpede.'],
 ['Scoate puiul, taie-l bucăți și pune-l înapoi.','pr'],
 ['Adaugă tăițeii și fierbe.','fi','mediu',5,'tăițeii sunt moi'],
 ['Presară pătrunjelul tocat.','cr']]],
r12:[10,'tavă mare, hârtie de copt',[
 ['Încinge cuptorul la 200 °C.','cu',200,10],
 ['Taie cartofii, morcovii, ardeiul și ceapa cuburi mari; pune-le în tavă cu uleiul și rozmarinul.','pr'],
 ['Așază pulpele deasupra, cu piper și foarte puțină sare.','pr'],
 ['Coace, apoi întoarce pulpele și amestecă legumele.','cu',200,25,'pulpele sunt aurii deasupra'],
 ['Mai coace până e gata.','cu',200,20,'carnea nu mai e roz la os și sucul iese limpede','Lasă tava 5 minute înainte de servit: carnea rămâne suculentă.']]],
r13:[5,'tigaie grill sau grătar, tocător',[
 ['Taie pieptul în felii de 1,5 cm, condimentează cu piper și cimbru.','pr','',0,'','Felii egale = se gătesc la fel de repede.'],
 ['Încinge bine tigaia grill, unsă subțire cu ulei.','ti','mare',3,'tigaia scoate puțin fum'],
 ['Pune feliile și nu le mișca. Întoarce-le o singură dată.','gr','mediu',8,'4 min pe fiecare parte; la mijloc nu mai e roz'],
 ['Taie salata, roșiile și castravetele, stropește cu lămâie și ulei.','cr','',0,'','Lasă carnea 2 minute pe tocător înainte s-o tai.']]],
r14:[10,'tavă, hârtie de copt',[
 ['Încinge cuptorul la 200 °C. Feliază cartofii subțire (½ cm).','pr','',0],
 ['Pune cartofii în tavă cu puțin ulei și coace-i singuri.','cu',200,15,'marginile încep să se rumenească'],
 ['Așază peștele deasupra, cu felii de lămâie și usturoi feliat.','pr'],
 ['Coace mai departe.','cu',200,18,'peștele se desface în fulgi cu furculița','Nu-l ține mai mult, se usucă.'],
 ['Presară mărarul tocat.','cr']]],
r15:[5,'oală cu sită pentru abur (sau tavă)',[
 ['Taie broccoli în buchețele și morcovii rondele.','pr'],
 ['Pune legumele în sita pentru abur, peste apă care fierbe, cu capac.','ab','mediu',10,'broccoli e verde aprins și se înțeapă ușor'],
 ['Gătește somonul la abur deasupra legumelor (sau în cuptor la 190 °C).','ab','mediu',12,'somonul e opac și se desface în fulgi'],
 ['Servește cu lămâie stoarsă deasupra.','cr','',0,'','Fără sare: lămâia e de ajuns.']]],
r16:[10,'strecurătoare, bol mare',[
 ['Clătește fasolea în strecurătoare și scurge-o bine.','pr','',0,'','Clătitul scoate mult din sarea conservei.'],
 ['Scurge tonul; taie ceapa roșie fideluță și roșiile cubulețe.','pr'],
 ['Amestecă totul cu pătrunjelul, uleiul și piper.','cr'],
 ['Lasă 10 minute să se lege gusturile.','re','',10]]],
r17:[10,'cratiță cu capac',[
 ['Taie vinetele, dovlecelul, ardeii și roșiile cuburi; ceapa mărunt.','pr'],
 ['Călește ceapa în puțin ulei și 2–3 linguri de apă.','ti','mediu',4,'ceapa e moale și sticloasă'],
 ['Adaugă vinetele și ardeii, amestecă.','ti','mediu',5],
 ['Pune dovlecelul, roșiile și cimbrul, acoperă cu capac.','in','mic',30,'legumele sunt moi și sosul s-a îngroșat','Amestecă din când în când; dacă se prinde, pune puțină apă.']]],
r18:[10,'cratiță cu capac',[
 ['Curăță fasolea de capete și rupe-o în bucăți; toacă ceapa, rade morcovul.','pr'],
 ['Călește ceapa și morcovul cu 3–4 linguri de apă și puțin ulei.','ti','mediu',5,'ceapa e moale'],
 ['Adaugă fasolea, bulionul și apă cât să o acopere pe jumătate.','in','mic',25,'fasolea e moale dar nu se desface'],
 ['La final pune usturoiul pisat și mărarul tocat.','cr']]],
r19:[10,'oală mare, cratiță',[
 ['Seara: pune fasolea la înmuiat în apă rece (de 3 ori cât fasolea).','pr','',0,'','Fără înmuiat, fasolea fierbe mult mai greu.'],
 ['Fierbe fasolea în apă nouă, aruncă prima apă după primul clocot.','fi','mic',60,'boabele sunt moi la interior'],
 ['Toacă ceapa și morcovul; călește-le cu puțin ulei și apă.','ti','mediu',6,'ceapa e aurie'],
 ['Adaugă boiaua și bulionul, amestecă 1 minut.','ti','mic',1],
 ['Pune fasolea scursă, dafinul și cimbrul, cu puțin din apa ei.','in','mic',15,'sosul e legat','Scoate foile de dafin înainte de servit.']]],
r20:[10,'oală mare, tigaie',[
 ['Fasolea înmuiată de seara se fierbe în apă nouă.','fi','mic',60,'boabele sunt moi'],
 ['Rumenește cârnații feliați în tigaie, fără ulei.','ti','mediu',5,'sunt rumeniți pe ambele părți'],
 ['În grăsimea rămasă călește ceapa tocată, apoi pune boiaua și bulionul.','ti','mediu',6,'ceapa e moale'],
 ['Amestecă totul cu fasolea scursă și dafinul.','in','mic',15,'sosul e legat'],
 ['Mai sănătos: cârnați mai puțini și o salată alături.','cr']]],
r21:[10,'oală, cratiță',[
 ['Spală lintea în strecurătoare.','pr'],
 ['Fierbe lintea în apă (de 3 ori cât ea).','fi','mic',20,'boabele sunt moi dar întregi'],
 ['Călește ceapa și morcovul tocate cu puțină apă și ulei.','ti','mediu',6,'legumele sunt moi'],
 ['Adaugă bulionul, usturoiul și chimionul, apoi lintea scursă.','in','mic',10,'sosul s-a legat','Lintea nu are nevoie de înmuiat.']]],
r22:[10,'cratiță cu capac',[
 ['Toacă ceapa, morcovul și ardeiul mărunt. Spală orezul până apa iese limpede.','pr'],
 ['Călește legumele în ulei.','ti','mediu',5,'ceapa e sticloasă'],
 ['Adaugă orezul și mazărea, amestecă 1 minut.','ti','mediu',1],
 ['Pune apă de 2 ori cât orezul (ex. 1 cană orez → 2 căni apă), acoperă.','fi','mic',17,'apa s-a absorbit','Nu ridica des capacul.'],
 ['Lasă acoperit 5 minute de pe foc, apoi afânează cu furculița.','re','',5]]],
r23:[5,'oală mare, tigaie',[
 ['Pune apă la fiert pentru paste (cu puțină sare).','fi','mare',8,'fierbe în clocot'],
 ['Fierbe pastele cât scrie pe pachet minus 1 minut.','fi','mare',10,'sunt fierte dar încă puțin tari (al dente)'],
 ['În tigaie călește usturoiul feliat și dovlecelul cuburi în ulei.','ti','mediu',4,'dovlecelul e ușor rumenit'],
 ['Adaugă pasata și fierbe sosul.','ti','mic',10,'sosul s-a îngroșat'],
 ['Amestecă pastele scurse cu sosul și busuiocul rupt.','cr','',0,'','Păstrează o cană din apa pastelor: leagă sosul.']]],
r24:[20,'oală largă cu capac, bol',[
 ['Taie capacele ardeilor și scoate semințele.','pr'],
 ['Amestecă carnea cu orezul spălat, ceapa tocată mărunt, mărarul și piper.','pr'],
 ['Umple ardeii, nu foarte tare (orezul se umflă), și pune capacele.','pr','',0,'','Lasă 1 cm liber sus.'],
 ['Așază-i în oală, toarnă bulionul și apă cât să-i acopere aproape.','fi','mare',5,'începe să fiarbă'],
 ['Fierbe acoperit la foc mic.','fi','mic',50,'orezul din umplutură e moale']]],
r25:[40,'oală mare (5 l), bol',[
 ['Desfă foile de varză; dacă sunt foarte sărate, ține-le 30 min în apă rece.','pr'],
 ['Amestecă carnea cu orezul spălat, ceapa tocată, cimbrul și piper.','pr'],
 ['Pune câte o lingură de umplutură pe foaie și rulează strâns, cu marginile băgate înăuntru.','pr','',0,'rulourile nu se desfac'],
 ['Pune pe fundul oalei varză tocată, apoi sarmalele, strâns una lângă alta.','pr'],
 ['Toarnă bulionul și apă cât să le acopere, pune o farfurie deasupra și capacul.','fi','mic',120,'orezul e moale și varza fragedă','Varza murată e sărată: nu mai pune sare.']]],
r26:[10,'cratiță cu capac',[
 ['Taie curcanul cuburi, ciupercile felii, ceapa și ardeiul mărunt.','pr'],
 ['Călește ceapa în puțin ulei și apă.','ti','mediu',4,'ceapa e moale'],
 ['Adaugă carnea și rumenește-o ușor, amestecând.','ti','mediu',6,'carnea e albă pe toate părțile'],
 ['Pune ciupercile și ardeiul, apoi bulionul și puțină apă.','in','mic',25,'carnea e fragedă'],
 ['Presară pătrunjelul la final.','cr']]],
r27:[15,'răzătoare, tavă, hârtie de copt',[
 ['Încinge cuptorul la 200 °C.','cu',200,10],
 ['Rade dovleceii și morcovii, apoi stoarce-i bine cu mâinile.','pr','',0,'nu mai curge apă','Stoarce bine, altfel chiftelele se desfac.'],
 ['Amestecă cu ovăzul, ceapa tocată mărunt, mărarul și piper.','pr','',0,'compoziția se ține când o strângi'],
 ['Formează chiftele turtite și pune-le pe hârtie de copt.','pr'],
 ['Coace, întoarce-le la jumătate.','cu',200,25,'sunt aurii și tari la atingere']]],
r28:[10,'bol mare, răzătoare',[
 ['Taie varza fideluță cât poți de subțire.','pr'],
 ['Freacă varza cu mâinile 1–2 minute, cu un praf mic de sare.','pr','',2,'varza s-a înmuiat și a lăsat puțin suc'],
 ['Adaugă morcovul ras, mărarul, oțetul sau lămâia și uleiul.','cr'],
 ['Lasă 10 minute să se lege.','re','',10,'','E și mai bună a doua zi.']]],
r29:[10,'bol, cuțit',[
 ['Taie roșiile, castravetele și ardeiul cuburi; ceapa felii subțiri.','pr'],
 ['Pune telemeaua sfărâmată și măslinele.','cr'],
 ['Stropește cu ulei de măsline și oregano. Fără sare în plus.','cr','',0,'','Telemeaua și măslinele sunt deja sărate.']]],
r30:[10,'aragaz/grătar sau cuptor, tocător de lemn',[
 ['Coace vinetele direct pe flacără, întorcându-le des.','gr','mare',20,'coaja e arsă peste tot și vânăta e moale','Sau la cuptor: 220 °C, 40 min.'],
 ['Pune-le pe un tocător înclinat să se scurgă și curăță-le cât sunt calde.','pr','',10,'nu mai curge zeamă amară'],
 ['Toacă-le cu un cuțit de lemn sau inox.','pr'],
 ['Amestecă cu uleiul turnat treptat, ca la maioneză, apoi ceapa și lămâia.','cr','',0,'a devenit cremoasă și deschisă la culoare']]],
r31:[3,'',[
 ['Prăjește ușor pâinea (opțional).','ti','mediu',2],
 ['Unge zacusca pe pâine.','cr'],
 ['Servește cu castravete tăiat bețe.','cr']]],
r32:[5,'2 oale mici',[
 ['Fierbe ouăle 9 minute, apoi pune-le în apă rece.','fi','mediu',9,'gălbenuș tare'],
 ['Fierbe fasolea verde în apă care clocotește.','fi','mare',8,'e verde aprins și moale, dar încă fermă'],
 ['Trece fasolea prin apă rece, ca să-și păstreze culoarea.','re','',1],
 ['Amestecă fasolea cu usturoiul pisat și uleiul, pune ouăle feliate deasupra.','cr']]],
r33:[5,'bol',[
 ['Amestecă brânza cu iaurtul până e cremoasă.','cr'],
 ['Adaugă mărarul tocat și piper.','cr'],
 ['Servește cu ridichile tăiate felii.','cr']]],
r34:[5,'oală, blender (opțional)',[
 ['Toacă ceapa și usturoiul mărunt.','pr'],
 ['Călește-le cu 3–4 linguri de apă.','ti','mediu',4,'ceapa e moale'],
 ['Adaugă pasata și apă (cam jumătate cât pasata), fierbe.','fi','mic',15,'s-a îngroșat puțin'],
 ['Pasează dacă vrei mai fină; presară busuiocul.','mx','',1]]],
r35:[10,'blender sau robot',[
 ['Scurge și clătește năutul (păstrează puțin lichid).','pr'],
 ['Pune năutul, tahini, zeama de lămâie și usturoiul în blender.','mx','',2,'cremă fină','Mai pune 1–2 linguri din lichidul năutului dacă e prea gros.'],
 ['Taie morcovii și castravetele bețe pentru înmuiat.','pr']]],
r36:[2,'',[
 ['Spală fructul și taie-l felii.','pr'],
 ['Servește cu nucile.','cr','',0,'','O gustare care ține de foame până la masa următoare.']]],
r37:[3,'blender',[
 ['Pune iaurtul, banana și fructele în blender.','pr'],
 ['Mixează.','mx','',1,'e omogen, fără bucăți','Fructele congelate îl fac rece și gros.']]],
r38:[10,'tavă, hârtie de copt, bol mic',[
 ['Încinge cuptorul la 200 °C.','cu',200,10],
 ['Taie cartofii felii de 1 cm, amestecă-i cu uleiul și rozmarinul.','pr','',0,'','Usucă-i cu un prosop înainte: ies mai crocanți.'],
 ['Așază-i într-un singur strat și coace, întorcându-i la jumătate.','cu',200,30,'sunt aurii și se înțeapă ușor'],
 ['Amestecă iaurtul cu usturoiul pisat și servește alături.','cr']]],
r39:[10,'tigaie grill sau grătar, bol',[
 ['Curăță peștele, spală-l și șterge-l bine; stropește-l cu lămâie.','pr'],
 ['Încinge tigaia grill unsă subțire.','ti','mare',3,'scoate puțin fum'],
 ['Pune peștele și nu-l mișca; întoarce-l o singură dată.','gr','mediu',12,'6 min pe parte; carnea se desprinde de pe os','Pielea uscată bine nu se lipește.'],
 ['Fă salata de varză cu mărar și lămâie.','cr']]],
r40:[15,'oală mare',[
 ['Fasolea înmuiată de seara se fierbe în apă nouă (aruncă prima apă).','fi','mic',60,'boabele sunt moi'],
 ['Adaugă morcovii, ceapa și ardeiul tăiate mărunt.','fi','mic',20,'legumele sunt moi'],
 ['Pune bulionul și borșul, mai dă un clocot.','fi','mic',5],
 ['Stinge focul și pune tarhonul sau leușteanul.','cr']]],
r41:[10,'cratiță cu capac',[
 ['Taie puiul cuburi, toacă ceapa și rade morcovul. Spală orezul.','pr'],
 ['Călește ceapa și morcovul cu puțin ulei și apă.','ti','mediu',4],
 ['Adaugă puiul și amestecă.','ti','mediu',5,'carnea e albă pe toate părțile'],
 ['Pune orezul și apă de 2,5 ori cât el, acoperă.','fi','mic',20,'apa s-a absorbit și orezul e moale','Nu amesteca pilaful cât fierbe.'],
 ['Lasă 5 minute acoperit, apoi presară pătrunjel.','re','',5]]],
r42:[15,'cratiță mare cu capac',[
 ['Toacă varza fideluță, ceapa mărunt; taie curcanul cuburi.','pr'],
 ['Călește ceapa și curcanul în puțin ulei.','ti','mediu',6,'carnea e albă'],
 ['Adaugă varza, bulionul, cimbrul, dafinul și puțină apă.','in','mic',35,'varza e moale și dulce','Amestecă din când în când.']]],
t1:[45,'oală mare (5 l) sau tavă de cuptor, bol',[
 ['Toacă ceapa și călește-o cu 3–4 linguri de apă; las-o să se răcească.','ti','mediu',5,'ceapa e moale'],
 ['Amestecă ceapa cu carnea, orezul spălat, cimbrul și piper.','pr'],
 ['Desfă foile de varză, taie cotorul gros; pune câte o lingură de umplutură și rulează strâns.','pr','',0,'sarmalele nu se desfac','Mai mici = se fac mai uniform.'],
 ['Pune pe fundul oalei varză tocată și dafin, apoi sarmalele strâns.','pr'],
 ['Toarnă bulionul și apă cât să le acopere, o farfurie deasupra și capacul.','fi','mic',120,'orezul e moale și varza fragedă','Sau la cuptor, la 170 °C, tot 2 ore.'],
 ['Servește cu smântână și mămăligă.','cr']]],
t2:[30,'oală cu capac, tigaie',[
 ['Opărește foile de viță 2 minute în apă fierbinte, apoi scurge-le.','fi','mare',2],
 ['Călește ceapa tocată și morcovul ras în ulei.','ti','mediu',5,'sunt moi'],
 ['Adaugă orezul spălat și mărarul, amestecă 1 minut; lasă la răcit.','ti','mediu',1],
 ['Rulează sarmale mici, cât un deget, strâns.','pr'],
 ['Așază-le în oală, toarnă bulionul și apă, o farfurie deasupra.','fi','mic',60,'orezul e moale']]],
t3:[20,'oală mare, bol mare, cuțit',[
 ['Pune puiul, cartofii (în coajă), morcovii și țelina în apă rece cu puțină sare.','fi','mediu',25,'cartofii se străpung ușor cu furculița','În coajă, cartofii nu se sfărâmă la tăiat.'],
 ['Scoate legumele și lasă-le să se răcească.','re','',15,'se pot ține în mână'],
 ['Curăță și taie totul cubulețe mici, la fel și castraveții.','pr','',0,'','Cubulețe cât mazărea arată cel mai bine.'],
 ['Amestecă cu mazărea scursă.','cr'],
 ['Adaugă maioneza cu muștarul și amestecă ușor.','cr','',0,'','Pentru tensiune: jumătate maioneză, jumătate iaurt.'],
 ['Ține la rece înainte de servit.','re','',60,'s-a legat și e rece']]],
t4:[20,'oală, bol mare',[
 ['Fierbe cartofii, morcovii și țelina în coajă.','fi','mediu',25,'se străpung ușor'],
 ['Lasă-le să se răcească, apoi curăță-le.','re','',15],
 ['Taie cubulețe mici, adaugă castraveții și mazărea.','pr'],
 ['Leagă cu maioneza de post și muștarul.','cr'],
 ['Ține la rece.','re','',30]]],
t5:[30,'oală mare, bol',[
 ['Spală burta foarte bine, apoi fierbe-o cu morcovul, spumuind.','fi','mic',150,'burta se taie ușor cu cuțitul','Se poate fierbe cu o zi înainte.'],
 ['Scoate burta și taie-o fâșii subțiri; pune-o înapoi în supă.','pr'],
 ['Amestecă smântâna cu gălbenușurile și un polonic de supă caldă.','pr','',0,'','Supa caldă pusă treptat nu lasă oul să se taie.'],
 ['Toarnă amestecul în oală, pe foc foarte mic, fără să mai fiarbă.','fi','mic',3,'s-a îngroșat ușor'],
 ['Servește cu usturoiul pisat și oțet după gust.','cr']]],
t6:[15,'oală mare, spumieră',[
 ['Pune carnea tăiată cuburi și ceapa în apă rece și dă în clocot.','fi','mare',10,'apare spuma'],
 ['Ia spuma și fierbe încet.','fi','mic',60,'carnea e fragedă'],
 ['Adaugă cartofii, morcovul și ardeiul tăiate cuburi.','fi','mic',25,'cartofii sunt moi'],
 ['Pune bulionul și borșul, mai dă un clocot.','fi','mic',5],
 ['Presară leușteanul tocat.','cr']]],
t7:[10,'cratiță cu capac, oală pentru mămăligă',[
 ['Taie carnea cuburi; toacă ceapa și usturoiul.','pr'],
 ['Călește ceapa în puțin ulei, apoi pune carnea și rumenește-o.','ti','mediu',8,'carnea e rumenită pe toate părțile'],
 ['Adaugă boiaua, bulionul, usturoiul și apă cât să acopere carnea.','in','mic',50,'carnea se desface ușor','Completează cu apă dacă scade prea tare.'],
 ['Fă mămăliga: apă de 4 ori cât mălaiul, mălai în ploaie, fierbe amestecând.','fi','mic',15,'se desprinde de pe pereți']]],
t8:[10,'cratiță cu capac',[
 ['Rumenește pulpele de pui în puțin ulei.','ti','mediu',8,'sunt aurii'],
 ['Adaugă ceapa tocată și morcovul ras, călește.','ti','mediu',4],
 ['Pune mazărea, bulionul și apă cât să acopere.','in','mic',30,'mazărea e moale și puiul fraged'],
 ['Presară mărarul.','cr']]],
t9:[10,'cratiță cu capac',[
 ['Taie cartofii cuburi, ceapa și ardeiul mărunt.','pr'],
 ['Călește ceapa și ardeiul în puțin ulei.','ti','mediu',5,'ceapa e moale'],
 ['Adaugă cartofii, bulionul, dafinul și apă cât să-i acopere.','in','mic',30,'cartofii sunt moi și sosul legat'],
 ['Presară pătrunjelul.','cr']]],
t10:[5,'oală, tigaie',[
 ['Fă mămăliga: apă de 4 ori cât mălaiul, mălaiul în ploaie, amestecând.','fi','mic',15,'se desprinde de pe pereți'],
 ['Fă ochiurile în tigaie unsă subțire.','ti','mediu',3,'albușul e alb, gălbenușul încă moale'],
 ['Servește mămăliga cu telemea sfărâmată, smântână și ouă.','cr']]],
t11:[10,'oală, tigaie, tel',[
 ['Fierbe puiul cu ceapa în apă cât să-l acopere.','fi','mic',25,'puiul nu mai e roz la mijloc'],
 ['Scoate puiul și taie-l bucăți; păstrează supa.','pr'],
 ['Călește ciupercile feliate în tigaie.','ti','mediu',6,'și-au lăsat apa și s-au rumenit'],
 ['Amestecă făina cu smântâna și puțină supă, toarnă în supă și fierbe amestecând.','fi','mic',5,'sosul s-a îngroșat'],
 ['Pune puiul și ciupercile, apoi mărarul.','cr']]],
t12:[20,'oală, tavă de chec',[
 ['Încinge cuptorul la 180 °C.','cu',180,10],
 ['Fierbe ficățeii și 1 ou (pentru mijloc).','fi','mediu',10,'ficățeii nu mai sunt roz'],
 ['Toacă ficățeii, amestecă cu verdețurile, 2 ouă crude și pâinea înmuiată și stoarsă.','pr'],
 ['Pune jumătate în tavă, oul fiert la mijloc, apoi restul.','pr'],
 ['Coace.','cu',180,35,'e tare deasupra și o scobitoare iese curată'],
 ['Lasă să se răcească înainte să-l tai.','re','',15]]],
t13:[20,'tigaie, tavă de cuptor',[
 ['Încinge cuptorul la 180 °C. Feliază cartofii subțire.','pr'],
 ['Călește ceapa tocată, apoi carnea, cu bulionul.','ti','mediu',10,'carnea nu mai e roz'],
 ['Așază straturi: cartofi, carne, cartofi (deasupra cartofi).','pr'],
 ['Bate ouăle cu laptele și toarnă peste.','pr'],
 ['Coace.','cu',180,50,'deasupra e aurie și cartofii se înțeapă ușor','Acoperă cu folie primele 30 min dacă se rumenește prea repede.']]],
t14:[10,'blender sau furculiță, tigaie',[
 ['Scurge fasolea, păstrează puțin lichid.','pr'],
 ['Pasează fasolea cu usturoiul și 2–3 linguri de lichid.','mx','',2,'e o cremă fină'],
 ['Taie ceapa julien și călește-o în ulei.','ti','mic',12,'ceapa e aurie și dulce','Foc mic: se caramelizează, nu se arde.'],
 ['Adaugă boiaua la final, 30 de secunde, și pune ceapa peste fasole.','ti','mic',1]]],
t15:[15,'bol, oală (sau tigaie adâncă)',[
 ['Amestecă brânza cu oul, zahărul și făina.','pr','',0,'aluat moale care nu se lipește de mâini'],
 ['Formează gogoși cu gaură la mijloc și biluțe mici.','pr'],
 ['Fierbe-le în apă care clocotește ușor.','fi','mediu',8,'urcă la suprafață și mai stau 2 minute','Varianta clasică: prăjiți în ulei, 3 min pe parte.'],
 ['Servește cu smântână și dulceață.','cr']]],
t16:[15,'tavă, bol',[
 ['Încinge cuptorul la 180 °C.','cu',180,10],
 ['Amestecă brânza cu ouăle, zahărul și stafidele.','pr'],
 ['Unge foile subțire cu ulei, pune umplutura pe margine și rulează.','pr'],
 ['Așază ruloul în tavă și coace.','cu',180,30,'foile sunt aurii și crocante'],
 ['Lasă 10 minute înainte de tăiat.','re','',10]]],
t17:[10,'oală mare, bol',[
 ['Fierbe puiul cu morcovul în apă rece adusă la clocot, spumuind.','fi','mic',40,'puiul se desface ușor'],
 ['Scoate puiul, dezosează-l și taie-l fâșii; pune-l înapoi.','pr'],
 ['Amestecă smântâna cu gălbenușurile și un polonic de supă caldă.','pr'],
 ['Toarnă în oală pe foc foarte mic, fără să fiarbă, cu usturoiul pisat.','fi','mic',3,'s-a îngroșat ușor'],
 ['Acrește cu oțet după gust.','cr']]],
t18:[30,'oală largă cu capac',[
 ['Opărește foile de varză dulce 3 minute, ca să se înmoaie.','fi','mare',3,'se rulează fără să se rupă'],
 ['Amestecă carnea cu orezul spălat, ceapa tocată, cimbrul și piper.','pr'],
 ['Rulează sarmalele strâns.','pr'],
 ['Așază-le în oală, toarnă bulionul și apă, acoperă.','fi','mic',90,'orezul e moale','Varza dulce cere puțină sare.']]],
p1:[10,'oală',[
 ['Taie legumele mărunt și pune-le în 1,5 l apă rece.','pr'],
 ['Fierbe.','fi','mic',30,'cartofii sunt moi'],
 ['Pune borșul, mai dă un clocot.','fi','mic',3],
 ['Leușteanul la final.','cr']]],
p2:[10,'cratiță cu capac, oală',[
 ['Spală varza de saramură și toac-o; toacă ceapa.','pr','',0,'','Gust-o: dacă e prea acră, mai clătește o dată.'],
 ['Călește ceapa în puțin ulei.','ti','mediu',4],
 ['Adaugă varza, bulionul, cimbrul și puțină apă.','in','mic',40,'varza e moale și aurie'],
 ['Fă mămăliga: apă de 4 ori cât mălaiul, fierbe amestecând.','fi','mic',15,'se desprinde de pe pereți']]],
p3:[15,'oală, tavă, hârtie de copt',[
 ['Fierbe cartofii curățați.','fi','mediu',20,'se strivesc ușor'],
 ['Încinge cuptorul la 200 °C; pasează cartofii și lasă-i să se răcească puțin.','cu',200,10],
 ['Amestecă cu ceapa rasă, mărarul și făina.','pr','',0,'se ține când o modelezi'],
 ['Formează chiftele și dă-le prin pesmet.','pr'],
 ['Coace pe hârtie de copt, întoarce-le la jumătate.','cu',200,25,'sunt aurii']]],
p4:[10,'cratiță cu capac',[
 ['Taie ciupercile felii, ceapa mărunt, morcovul ras. Spală orezul.','pr'],
 ['Călește ceapa, morcovul și ciupercile în ulei.','ti','mediu',8,'ciupercile și-au lăsat apa'],
 ['Adaugă orezul și apă de 2,5 ori cât el, acoperă.','fi','mic',20,'apa s-a absorbit'],
 ['Lasă 5 minute acoperit, apoi pătrunjel.','re','',5]]],
p5:[10,'cratiță cu capac',[
 ['Taie cartofii cuburi, ciupercile felii, ceapa mărunt.','pr'],
 ['Călește ceapa și ciupercile.','ti','mediu',6,'ciupercile sunt rumenite'],
 ['Adaugă cartofii, bulionul și apă cât să-i acopere.','in','mic',25,'cartofii sunt moi'],
 ['Usturoiul pisat la final.','cr']]],
p6:[15,'cratiță mare cu capac',[
 ['Taie toate legumele cuburi.','pr'],
 ['Călește ceapa în puțin ulei, apoi pune vinetele și ardeii.','ti','mediu',6],
 ['Adaugă dovlecelul, fasolea și roșiile, acoperă.','in','mic',45,'legumele sunt moi și sosul gros'],
 ['Verdeață la final.','cr']]],
p7:[5,'oală mare, tigaie',[
 ['Fierbe pastele al dente (pachetul minus 1 minut).','fi','mare',10,'sunt puțin tari la mijloc'],
 ['Călește usturoiul și dovlecelul în ulei.','ti','mediu',4],
 ['Adaugă roșiile și fierbe sosul.','ti','mic',8,'s-a îngroșat'],
 ['Amestecă pastele cu sosul și busuiocul.','cr']]],
p8:[10,'cratiță',[
 ['Toacă ceapa, rade morcovul; spală lintea.','pr'],
 ['Călește ceapa și morcovul.','ti','mediu',4],
 ['Adaugă lintea și apă de 3 ori cât ea.','fi','mic',20,'lintea s-a desfăcut, e cremoasă'],
 ['Usturoiul și chimionul la final.','cr']]],
p9:[10,'oală, blender',[
 ['Taie ciupercile, ceapa și cartoful.','pr'],
 ['Fierbe-le cu usturoiul în apă cât să le acopere.','fi','mic',20,'cartoful e moale'],
 ['Pasează și potrivește de gust; pătrunjel deasupra.','mx','',2,'cremă fină']]],
p10:[10,'oală, bol',[
 ['Fierbe cartofii în coajă.','fi','mediu',25,'se străpung ușor'],
 ['Lasă-i să se răcească, curăță-i și taie-i cuburi.','re','',15],
 ['Amestecă cu ceapa roșie, măslinele, uleiul și pătrunjelul.','cr','',0,'','E mai bună după 30 de minute la rece.']]],
i1:[5,'oală mare, tigaie, bol',[
 ['Pune apă la fiert pentru paste.','fi','mare',8],
 ['Fierbe spaghetele al dente; păstrează o cană din apa lor.','fi','mare',9,'sunt puțin tari la mijloc'],
 ['Rumenește pancetta tăiată fâșii în tigaie, fără ulei.','ti','mediu',5,'e crocantă'],
 ['Bate ouăle cu parmezanul ras și mult piper.','pr'],
 ['Ia tigaia de pe foc, pune pastele, apoi oul și puțină apă de la paste; amestecă repede.','cr','',1,'sos cremos, nu ou închegat','Tigaia trebuie să fie caldă, nu pe foc.']]],
i2:[10,'tigaie mare, oală pentru paste',[
 ['Toacă mărunt ceapa, morcovul și usturoiul.','pr'],
 ['Călește ceapa și morcovul în puțin ulei.','ti','mediu',6,'ceapa e moale și sticloasă'],
 ['Adaugă carnea și sfărâm-o cu lingura.','ti','mare',6,'nu mai e roz deloc'],
 ['Pune roșiile și usturoiul, fierbe sosul încet.','in','mic',35,'sosul e gros și uleiul iese la suprafață','Amestecă din când în când.'],
 ['Fierbe spaghetele al dente.','fi','mare',10],
 ['Servește sosul peste paste, cu parmezan.','cr']]],
i3:[5,'oală mare, tigaie',[
 ['Fierbe pastele; păstrează o cană din apa lor.','fi','mare',10,'al dente'],
 ['Încălzește uleiul cu usturoiul feliat și chili.','ti','mic',3,'usturoiul e auriu deschis','Dacă se înnegrește, devine amar.'],
 ['Pune pastele și puțină apă de la ele, amestecă.','ti','mic',1],
 ['Presară pătrunjelul.','cr']]],
i4:[5,'oală mare, tigaie',[
 ['Pune apă la fiert pentru penne.','fi','mare',8],
 ['Călește usturoiul și chili în ulei.','ti','mic',2],
 ['Adaugă roșiile și fierbe sosul.','ti','mic',15,'s-a îngroșat'],
 ['Fierbe penne al dente și amestecă-le cu sosul; pătrunjel.','fi','mare',11]]],
i5:[3,'oală mare',[
 ['Fierbe pastele; păstrează puțină apă.','fi','mare',10,'al dente'],
 ['Amestecă pastele cu pesto și 2–3 linguri de apă de la paste.','cr','',0,'pesto îmbracă pastele','Nu pune pesto pe foc: se închide la culoare.'],
 ['Pune roșiile cherry tăiate și parmezan deasupra.','cr']]],
i6:[3,'oală mare, tigaie',[
 ['Fierbe pastele; păstrează 2 căni din apa lor.','fi','mare',9,'al dente'],
 ['Prăjește piperul în tigaie uscată, apoi pune o cană de apă de la paste.','ti','mediu',2],
 ['Adaugă pastele, ia tigaia de pe foc, pune brânza rasă fin și amestecă repede.','cr','',1,'o cremă lucioasă','Dacă se face cocoloașe, mai pune apă caldă.']]],
i7:[5,'tigaie, oală mare',[
 ['Rumenește guanciale tăiat fâșii.','ti','mediu',6,'e auriu și și-a lăsat grăsimea'],
 ['Adaugă roșiile și chili, fierbe.','ti','mic',15,'sosul s-a îngroșat'],
 ['Fierbe pastele al dente.','fi','mare',10],
 ['Amestecă pastele cu sosul și pecorino.','cr']]],
i8:[25,'tigaie, cratiță, tel, tavă',[
 ['Fă sosul: carne rumenită, apoi roșiile.','in','mic',25,'sosul e gros'],
 ['Fă bechamel: topește untul, adaugă făina, apoi laptele treptat, amestecând cu telul.','fi','mic',8,'sosul îmbracă lingura'],
 ['Încinge cuptorul la 180 °C.','cu',180,10],
 ['Straturi în tavă: sos, foi, bechamel; repetă. Deasupra bechamel și mozzarella.','pr'],
 ['Coace.','cu',180,40,'e aurie deasupra și foile se înțeapă ușor'],
 ['Lasă 10 minute înainte de tăiat.','re','',10,'','Așa se taie felii frumoase.']]],
i9:[5,'tigaie, oală mare',[
 ['Fierbe penne al dente.','fi','mare',11],
 ['Călește usturoiul, adaugă roșiile.','ti','mic',10,'sosul s-a îngroșat'],
 ['Pune tonul scurs și caperele, doar să se încălzească.','ti','mic',2],
 ['Amestecă cu pastele.','cr']]],
i10:[5,'tigaie, oală mare',[
 ['Fierbe pastele al dente.','fi','mare',8],
 ['Călește ciupercile feliate cu usturoiul.','ti','mare',6,'ciupercile sunt rumenite','Nu le amesteca prea des: se rumenesc mai bine.'],
 ['Adaugă smântâna și fierbe.','ti','mic',3,'s-a îngroșat ușor'],
 ['Amestecă cu pastele și parmezanul.','cr']]],
i11:[10,'oală mare, tigaie',[
 ['Fierbe pastele; în ultimele 4 minute pune și broccoli.','fi','mare',11,'broccoli e verde aprins'],
 ['Rumenește puiul cuburi cu usturoiul în ulei.','ti','mediu',8,'puiul nu mai e roz la mijloc'],
 ['Amestecă pastele și broccoli cu puiul și parmezanul.','cr']]],
i12:[10,'oală mare, tigaie',[
 ['Fierbe pastele al dente.','fi','mare',10],
 ['Sotează dovlecelul și ardeiul cuburi, apoi mazărea și roșiile.','ti','mare',7,'legumele sunt ușor rumenite dar crocante'],
 ['Amestecă cu pastele; busuioc dacă ai.','cr']]],
i13:[5,'tigaie, oală mare',[
 ['Fierbe spaghetele al dente.','fi','mare',10],
 ['Topește ansoa și usturoiul în puțin ulei.','ti','mic',2,'ansoa s-a dizolvat'],
 ['Adaugă roșiile, măslinele și caperele.','ti','mic',10,'sosul s-a îngroșat','Nu pune sare: ansoa și caperele sunt sărate.'],
 ['Amestecă cu pastele.','cr']]],
i14:[3,'oală mare, tigaie',[
 ['Fierbe pastele; păstrează o cană din apa lor.','fi','mare',8],
 ['Topește untul cu puțină apă de la paste.','ti','mic',1],
 ['Pune pastele și parmezanul ras, amestecă până devine cremos.','ti','mic',2,'sos lucios și cremos']]],
i15:[10,'tigaie mare, oală',[
 ['Fierbe pastele al dente.','fi','mare',9],
 ['Sotează creveții cu usturoiul.','ti','mare',3,'creveții sunt roz și opaci','Peste 4 minute devin tari.'],
 ['Adaugă roșiile cherry, apoi pastele.','ti','mediu',2],
 ['Stropește cu lămâie și presară pătrunjel.','cr']]],
i16:[10,'cratiță largă, oală cu supă caldă',[
 ['Ține supa caldă pe un foc mic alături.','fi','mic',0],
 ['Călește ceapa tocată în jumătate din unt.','ti','mediu',4,'ceapa e sticloasă'],
 ['Adaugă orezul și amestecă 1 minut.','ti','mediu',1,'boabele sunt translucide pe margini'],
 ['Pune supa câte un polonic, amestecând, de fiecare dată când s-a absorbit.','fi','mic',18,'orezul e cremos dar puțin tare la mijloc'],
 ['Sotează ciupercile separat.','ti','mare',6],
 ['La final: ciupercile, restul de unt și parmezanul; lasă 2 minute acoperit.','re','',2,'','Risotto bun curge ușor pe farfurie.']]],
i17:[10,'oală mare',[
 ['Taie mărunt morcovul, țelina și dovlecelul.','pr'],
 ['Călește legumele în puțin ulei.','ti','mediu',5],
 ['Adaugă roșiile și 1 l apă, fierbe.','fi','mic',20,'legumele sunt moi'],
 ['Pune fasolea scursă și pastele mici.','fi','mic',10,'pastele sunt fierte']]],
i18:[10,'tavă, hârtie de copt',[
 ['Încinge cuptorul la 220 °C.','cu',220,15],
 ['Întinde sosul pe blat, lasă 1 cm la margine.','pr'],
 ['Pune mozzarella ruptă bucăți.','pr'],
 ['Coace.','cu',220,13,'marginea e aurie și brânza face bule'],
 ['Busuiocul la final.','cr']]],
i19:[5,'cratiță, oală',[
 ['Fă sosul: usturoi călit, apoi roșiile.','ti','mic',10,'s-a îngroșat'],
 ['Fierbe gnocchi în apă care clocotește.','fi','mare',3,'urcă la suprafață'],
 ['Scoate-i cu spumiera direct în sos, pune mozzarella și busuiocul.','cr']]],
i20:[25,'2 boluri, mixer, vas',[
 ['Bate gălbenușurile cu zahărul, apoi adaugă mascarpone.','mx','',4,'cremă deschisă la culoare'],
 ['Bate albușurile spumă tare și încorporează-le ușor.','mx','',3,'spuma ține vârfuri'],
 ['Trece pișcoturile scurt prin cafeaua rece.','pr','',0,'','O secundă pe fiecare parte, altfel se înmoaie prea tare.'],
 ['Fă straturi: pișcoturi, cremă; repetă.','pr'],
 ['Cacao deasupra și la frigider.','re','',240,'s-a întărit și se taie']]],
g1:[25,'tavă, tigaie, cratiță',[
 ['Încinge cuptorul la 200 °C; feliază vinetele.','cu',200,10],
 ['Coace feliile de vinete unse subțire cu ulei.','cu',200,15,'sunt moi și aurii'],
 ['Fă sosul: ceapa călită, carnea, apoi roșiile.','in','mic',15,'sosul e gros'],
 ['Fă bechamel din unt, făină și lapte.','fi','mic',6,'îmbracă lingura'],
 ['Straturi: vinete, carne, vinete; bechamel deasupra.','pr'],
 ['Coace la 180 °C.','cu',180,40,'deasupra e aurie']]],
g2:[15,'frigărui, grătar sau tigaie grill, bol',[
 ['Taie puiul cuburi și marinează-l cu lămâie, oregano, puțin ulei.','pr','',30,'','Minim 30 min, ideal 2 ore la frigider.'],
 ['Fă tzatziki: castravete ras și stors, iaurt, usturoi.','pr'],
 ['Pune carnea pe frigărui.','pr'],
 ['Gătește pe grătar, întorcând des.','gr','mediu',12,'carnea e rumenită și nu mai e roz'],
 ['Încălzește lipiile și servește cu tzatziki.','ti','mediu',2]]],
g3:[10,'bol mare',[
 ['Taie roșiile și castravetele bucăți mari, ceapa felii.','pr'],
 ['Pune măslinele și feta într-o felie mare deasupra.','cr'],
 ['Ulei de măsline și oregano. Fără sare.','cr']]],
g4:[10,'cratiță cu capac',[
 ['Taie fasolea, cartofii cuburi, ceapa mărunt.','pr'],
 ['Călește ceapa în ulei.','ti','mediu',4],
 ['Adaugă fasolea, cartofii, roșiile și puțină apă.','in','mic',35,'fasolea e moale și sosul gros']]],
g5:[20,'tavă, tigaie',[
 ['Încinge cuptorul la 180 °C.','cu',180,10],
 ['Călește spanacul, apoi stoarce-l bine.','ti','mediu',4,'nu mai lasă apă'],
 ['Amestecă cu feta sfărâmată, ouăle și ceapa verde.','pr'],
 ['Straturi de foi unse cu ulei și umplutură.','pr'],
 ['Coace.','cu',180,35,'foile sunt aurii și crocante']]],
g6:[10,'tavă',[
 ['Încinge cuptorul la 200 °C; feliază cartofii.','pr'],
 ['Coace cartofii cu puțin ulei.','cu',200,15,'încep să se rumenească'],
 ['Pune peștele deasupra cu lămâie și oregano.','pr'],
 ['Coace mai departe.','cu',200,18,'peștele se desface în fulgi']]],
g7:[15,'tigaie mare, tavă',[
 ['Taie carnea fâșii subțiri, condimentează cu oregano, boia, usturoi.','pr'],
 ['Cartofii bețe la cuptor la 200 °C.','cu',200,30,'sunt aurii'],
 ['Rumenește carnea la foc mare, în 2 tranșe.','ti','mare',8,'e rumenită pe margini','Prea multă carne odată fierbe în loc să se rumenească.'],
 ['Pune în lipie carne, roșii, ceapă, cartofi și iaurt.','cr']]],
g8:[10,'tavă, tigaie',[
 ['Încinge cuptorul la 180 °C.','cu',180,10],
 ['Călește ceapa și usturoiul, adaugă roșiile.','ti','mediu',6],
 ['Pune fasolea scursă în tavă cu sosul.','pr'],
 ['Coace.','cu',180,35,'sosul s-a îngroșat și e rumenit pe margini'],
 ['Mărarul la final.','cr']]],
a1:[10,'oală pentru orez, tigaie mare',[
 ['Fierbe orezul: apă de 2 ori cât el, acoperit.','fi','mic',15,'apa s-a absorbit'],
 ['Rumenește puiul cuburi în puțin ulei.','ti','mare',7,'puiul e auriu și nu mai e roz'],
 ['Adaugă soia, mierea și ghimbirul ras, scade sosul.','ti','mediu',3,'sosul e lipicios și lucios'],
 ['Servește pe orez, cu susan deasupra.','cr']]],
a2:[5,'tigaie mare sau wok',[
 ['Fă o omletă subțire din ouă, apoi taie-o fâșii.','ti','mediu',3],
 ['Sotează legumele la foc mare.','ti','mare',3],
 ['Adaugă orezul rece și prăjește, amestecând.','ti','mare',5,'orezul e fierbinte și ușor crocant','Orezul de ieri, rece, nu se lipește.'],
 ['Pune soia, omleta și ceapa verde.','ti','mare',1]]],
a3:[10,'wok sau tigaie mare',[
 ['Taie vita fâșii foarte subțiri, peste fibră.','pr','',0,'','Ține carnea 15 min la congelator: se taie mai ușor.'],
 ['Sotează carnea la foc mare, în 2 tranșe.','ti','mare',3,'e rumenită'],
 ['Adaugă ardeiul și broccoli.','ti','mare',4,'legumele sunt crocante'],
 ['Soia și usturoiul, apoi servește cu tăiței sau orez.','ti','mare',1]]],
a4:[10,'cratiță, oală pentru orez',[
 ['Pune orezul la fiert.','fi','mic',15],
 ['Călește ceapa cu pasta de curry.','ti','mediu',3,'miroase puternic'],
 ['Adaugă puiul cuburi și amestecă.','ti','mediu',4],
 ['Toarnă laptele de cocos și pune ardeiul.','fi','mic',15,'puiul e fraged și sosul s-a îngroșat'],
 ['Servește cu orezul.','cr']]],
a5:[10,'bol, wok sau tigaie',[
 ['Înmoaie tăițeii în apă fierbinte cât scrie pe pachet.','pr','',8,'sunt moi'],
 ['Sotează legumele fâșii cu ghimbirul.','ti','mare',4,'sunt crocante'],
 ['Adaugă tăițeii scurși și soia, amestecă.','ti','mare',2]]],
a6:[5,'oală',[
 ['Fierbe ciupercile feliate în 700 ml apă.','fi','mic',5],
 ['Pune tofu cuburi.','fi','mic',2],
 ['Ia de pe foc și dizolvă miso într-un polonic de supă, apoi toarnă-l înapoi.','cr','',0,'','Miso fiert își pierde gustul.'],
 ['Ceapa verde deasupra.','cr']]],
x1:[10,'cratiță mare',[
 ['Călește ceapa și ardeiul tocate.','ti','mediu',5],
 ['Adaugă carnea și sfărâm-o.','ti','mare',6,'nu mai e roz'],
 ['Pune roșiile, chili și chimionul.','in','mic',25,'sosul e gros'],
 ['Adaugă fasolea scursă.','in','mic',10]]],
x2:[10,'oală, tigaie',[
 ['Fierbe orezul.','fi','mic',15],
 ['Rumenește puiul fâșii cu condimente.','ti','mare',7,'nu mai e roz'],
 ['Încălzește fasolea.','ti','mic',3],
 ['Umple tortilla cu orez, fasole, pui, cașcaval și salsa; rulează strâns.','pr'],
 ['Rumenește burrito în tigaie uscată.','ti','mediu',3,'e auriu și brânza s-a topit']]],
x3:[5,'tigaie mare',[
 ['Taie ardeiul și ceapa mărunt; scurge porumbul.','pr'],
 ['Pune cașcaval și legume pe jumătate de tortilla, împăturește.','pr'],
 ['Rumenește în tigaie uscată, întoarce o dată.','ti','mediu',5,'e aurie și cașcavalul s-a topit']]],
x4:[10,'tigaie, bol',[
 ['Taie varza fideluță și amestec-o cu lime.','pr'],
 ['Condimentează peștele și gătește-l în tigaie.','ti','mediu',6,'se desface în fulgi'],
 ['Încălzește tortilla.','ti','mediu',1],
 ['Pune peștele, varza, avocado și iaurtul în tortilla.','cr']]],
x5:[5,'oală, cratiță',[
 ['Fierbe orezul.','fi','mic',15],
 ['Călește ceapa, adaugă roșiile.','ti','mediu',5],
 ['Pune fasolea, porumbul și chimionul.','in','mic',8,'sosul s-a legat'],
 ['Servește cu orezul.','cr']]],
f1:[15,'formă de tartă, tigaie, bol',[
 ['Încinge cuptorul la 180 °C.','cu',180,10],
 ['Pune aluatul în formă și înțeapă-l cu furculița.','pr'],
 ['Rumenește baconul.','ti','mediu',5,'e crocant'],
 ['Bate ouăle cu smântâna și cașcavalul, adaugă baconul și toarnă în formă.','pr'],
 ['Coace.','cu',180,35,'e umflat și ferm la mijloc']]],
f2:[15,'cratiță mare',[
 ['Taie legumele cuburi sau felii.','pr'],
 ['Călește ceapa, apoi vinetele și ardeii.','ti','mediu',8],
 ['Adaugă dovlecelul, roșiile și cimbrul.','in','mic',30,'legumele sunt moi dar își păstrează forma']]],
f3:[10,'oală cu fund gros, boluri de cuptor',[
 ['Taie ceapa julien.','pr'],
 ['Caramelizează ceapa în unt, la foc mic, amestecând des.','ti','mic',30,'ceapa e maro-aurie și dulce','Răbdare: focul mare o arde.'],
 ['Adaugă supa și fierbe.','fi','mic',15],
 ['Pune supa în boluri, pâine și cașcaval deasupra, gratinează.','cu',220,5,'brânza face bule']]],
f4:[10,'tigaie cu capac, oală',[
 ['Fierbe cartofii.','fi','mediu',20,'se străpung ușor'],
 ['Rumenește puiul pe ambele părți.','ti','mediu',8,'e auriu'],
 ['Adaugă ceapa, apoi smântâna cu muștarul.','in','mic',15,'puiul nu mai e roz și sosul s-a îngroșat'],
 ['Servește cu cartofii.','cr']]],
f5:[10,'tigaie de clătite, bol, tel',[
 ['Amestecă ouăle cu făina, apoi laptele treptat.','mx','',2,'aluat subțire fără cocoloașe','Lasă aluatul 15 minute: clătitele nu se rup.'],
 ['Încinge tigaia unsă subțire.','ti','mediu',2],
 ['Toarnă puțin aluat și rotește tigaia.','ti','mediu',1,'marginile se desprind'],
 ['Întoarce clătita.','ti','mediu',1],
 ['Umple cu dulceață sau fructe.','cr']]],
f6:[3,'tigaie mică antiaderentă',[
 ['Bate ouăle cu un vârf de sare.','pr'],
 ['Topește untul la foc mic, toarnă ouăle și amestecă ușor.','ti','mic',2,'încep să se lege, dar sunt încă moi'],
 ['Pune ierburile și brânza, pliază omleta.','ti','mic',1,'e galbenă, fără să se rumenească']]]
};
/* variante: aceeași rețetă, alt fel de gătit */
const RVAR={
r12:['cu',[
 ['af',35,'190 °C · fără să încingi cuptorul',[['Taie legumele cuburi mai mici, amestecă-le cu uleiul și rozmarinul.','pr'],['Pune pulpele și legumele în coș, într-un singur strat.','pr'],['Gătește, scutură coșul și întoarce pulpele la jumătate.','af',190,25,'pulpele sunt aurii și sucul iese limpede']]],
 ['ti',35,'foc mediu · cu capac',[['Rumenește pulpele în puțin ulei.','ti','mediu',8,'sunt aurii'],['Adaugă legumele tăiate mici și puțină apă, acoperă.','in','mic',25,'carnea nu mai e roz la os']]]]],
r13:['gr',[
 ['cu',25,'200 °C · tavă',[['Încinge cuptorul la 200 °C; taie pieptul felii groase.','cu',200,10],['Pune feliile în tavă, condimentate, cu puțin ulei.','pr'],['Coace.','cu',200,18,'nu mai e roz la mijloc'],['Servește cu salata.','cr']]],
 ['af',20,'190 °C · rapid',[['Condimentează feliile cu piper și cimbru, unge-le subțire cu ulei.','pr'],['Pune-le în coș, fără să se suprapună.','pr'],['Gătește, întoarce-le la jumătate.','af',190,14,'nu mai e roz la mijloc'],['Servește cu salata.','cr']]]]],
r14:['cu',[
 ['af',25,'180 °C · pește și cartofi în coș',[['Taie cartofii bețe și gătește-i cu puțin ulei.','af',200,12,'încep să se rumenească'],['Pune peștele cu lămâie deasupra.','pr'],['Mai gătește.','af',180,10,'peștele se desface în fulgi']]]]],
r15:['ab',[
 ['cu',25,'190 °C · plic de hârtie',[['Încinge cuptorul la 190 °C.','cu',190,10],['Pune somonul și legumele pe hârtie de copt, cu lămâie, și închide plicul.','pr'],['Coace.','cu',190,18,'somonul e opac']]],
 ['ti',20,'foc mediu · somon crocant',[['Gătește legumele la abur.','ab','mediu',10],['Pune somonul cu pielea în jos în tigaia încinsă.','ti','mediu',5,'pielea e crocantă'],['Întoarce-l și mai lasă puțin.','ti','mic',3,'e opac la mijloc']]]]],
r27:['cu',[
 ['af',25,'190 °C',[['Pregătește compoziția și formează chiftelele.','pr'],['Unge-le subțire cu ulei și pune-le în coș.','pr'],['Gătește, întoarce-le la jumătate.','af',190,15,'sunt aurii']]],
 ['ti',25,'foc mediu · puțin ulei',[['Pregătește compoziția și formează chiftelele turtite.','pr'],['Rumenește-le în tigaie unsă subțire.','ti','mediu',8,'4 min pe parte, aurii']]]]],
r38:['cu',[
 ['af',30,'200 °C · mai crocanți',[['Taie cartofii felii sau bețe, amestecă-i cu uleiul și rozmarinul.','pr'],['Gătește, scutură coșul de 2 ori.','af',200,22,'sunt aurii și crocanți'],['Servește cu iaurtul cu usturoi.','cr']]]]],
r39:['gr',[
 ['cu',30,'200 °C · tavă',[['Încinge cuptorul la 200 °C.','cu',200,10],['Pune peștele în tavă, cu lămâie.','pr'],['Coace.','cu',200,20,'se desprinde de pe os']]],
 ['af',25,'190 °C',[['Unge peștele subțire cu ulei, stropește cu lămâie.','pr'],['Gătește, întoarce-l la jumătate.','af',190,14,'se desprinde de pe os']]]]],
p3:['cu',[
 ['af',35,'190 °C',[['Fierbe și pasează cartofii, amestecă cu ceapa, mărarul și făina.','fi','mediu',20],['Formează chiftele, dă-le prin pesmet, unge-le subțire cu ulei.','pr'],['Gătește în coș, întoarce-le la jumătate.','af',190,14,'sunt aurii']]],
 ['ti',35,'foc mediu',[['Fierbe și pasează cartofii, amestecă cu ceapa, mărarul și făina.','fi','mediu',20],['Formează chiftele și dă-le prin pesmet.','pr'],['Rumenește-le în tigaie cu puțin ulei.','ti','mediu',8,'4 min pe parte']]]]],
g2:['gr',[
 ['cu',35,'220 °C · tavă',[['Marinează puiul și pune-l pe frigărui.','pr','',30],['Coace pe grătarul cuptorului, întorcând o dată.','cu',220,18,'e rumenit și nu mai e roz'],['Servește cu tzatziki și lipii.','cr']]],
 ['af',30,'200 °C',[['Marinează puiul și pune-l pe frigărui scurte.','pr','',30],['Gătește, întoarce la jumătate.','af',200,14,'nu mai e roz'],['Servește cu tzatziki și lipii.','cr']]]]],
g6:['cu',[
 ['af',25,'180 °C',[['Cartofii felii în coș, cu puțin ulei.','af',200,12],['Pune peștele cu lămâie și oregano deasupra.','pr'],['Mai gătește.','af',180,10,'se desface în fulgi']]]]],
g7:['ti',[
 ['cu',40,'200 °C · totul în tavă',[['Carnea fâșii și cartofii bețe în tavă, cu condimente.','pr'],['Coace, amestecă la jumătate.','cu',200,30,'carnea e rumenită'],['Pune în lipie cu legume și iaurt.','cr']]],
 ['af',30,'200 °C',[['Cartofii bețe în coș.','af',200,18],['Apoi carnea fâșii, condimentată.','af',200,10,'e rumenită'],['Pune în lipie cu legume și iaurt.','cr']]]]],
x4:['ti',[
 ['cu',25,'200 °C',[['Peștele condimentat în tavă.','cu',200,12,'se desface în fulgi'],['Varza cu lime; pune totul în tortilla.','cr']]],
 ['af',20,'190 °C',[['Peștele condimentat în coș.','af',190,9,'se desface în fulgi'],['Varza cu lime; pune totul în tortilla.','cr']]]]],
f4:['ti',[
 ['cu',45,'190 °C · tavă',[['Pune puiul în tavă, cu ceapa, smântâna și muștarul.','pr'],['Coace.','cu',190,35,'puiul nu mai e roz și sosul e aurit'],['Servește cu cartofi fierți.','cr']]]]],
t15:['fi',[
 ['ti',35,'prăjiți · clasic',[['Pregătește aluatul și formează gogoșile.','pr'],['Încinge uleiul (2 cm) în tigaie.','ti','mediu',4,'o bucățică de aluat sfârâie imediat'],['Prăjește-i pe ambele părți.','ti','mediu',6,'sunt aurii; scoate-i pe șervețel'],['Servește cu smântână și dulceață.','cr']]]]],
a1:['ti',[
 ['af',30,'200 °C',[['Pune orezul la fiert.','fi','mic',15],['Puiul cuburi, uns cu puțin ulei, în coș.','af',200,12,'e auriu'],['Amestecă puiul cu soia, mierea și ghimbirul fierte 2 minute.','ti','mediu',2]]]]],
r30:['gr',[
 ['cu',50,'220 °C · fără flacără',[['Înțeapă vinetele și coace-le întregi.','cu',220,40,'coaja e încrețită și sunt moi'],['Lasă-le la scurs și curăță-le.','pr','',10],['Toacă și amestecă cu uleiul, ceapa și lămâia.','cr']]],
 ['af',40,'200 °C',[['Taie vinetele în jumătăți, înțeapă miezul.','pr'],['Gătește cu coaja în jos.','af',200,25,'miezul e moale'],['Scoate miezul cu lingura și toacă-l, apoi amestecă.','cr']]]]]
};

/* ===== src/rec37.js ===== */
/* V7.37.0: rețete mai ușor de folosit – Ingrediente / Preparare, pași detaliați, variante (tigaie / cuptor / air fryer…), mod gătit pas cu pas, filtre după metodă, editor de pași */
const RM={pr:['🔪','Pregătire'],fi:['🍲','Fiert'],ti:['🍳','Tigaie'],cu:['🔥','Cuptor'],in:['🥘','Înăbușit'],ab:['♨️','La abur'],gr:['🥩','Grătar'],af:['💨','Air fryer'],cr:['🥗','Fără gătit'],re:['🧊','La rece'],mx:['🌀','Blender']};
const RMF=['ti','cu','fi','in','gr','af','ab','cr'],RMC=new Set(['fi','ti','cu','in','ab','gr','af']);
let RC={rid:null,tab:'ing',v:{},mf:'',mfc:'',copy:null};
const rdS=a=>({t:a[0],m:a[1]||'pr',h:a[2]??'',d:a[3]||0,ok:a[4]||'',tip:a[5]||''});
function rdParse(t){const s=String(t||'').toLowerCase();let m='pr';
 if(/cuptor|coace|°/.test(s))m='cu';else if(/abur/.test(s))m='ab';else if(/grătar|gratar|grill|frigăru/.test(s))m='gr';else if(/air ?fryer/.test(s))m='af';else if(/înăbuș|inabus/.test(s))m='in';
 else if(/căle|cale[sș]|rumene|sote|prăje|praje|tigai|wok|caramel/.test(s))m='ti';else if(/fierb|fiert/.test(s))m='fi';else if(/blender|paseaz|mixeaz/.test(s))m='mx';else if(/la rece|frigider/.test(s))m='re';else if(/amestec|servește|serveste|presar|pune/.test(s))m='cr';
 let d=0;const mm=s.match(/(\d+)\s*(?:[–-]\s*(\d+))?\s*(?:de\s*)?(min|or)/);if(mm){d=+(mm[2]||mm[1]);if(mm[3]==='or')d*=60}else if(/o oră|o ora/.test(s))d=60;
 let h='';const tt=s.match(/(\d{3})\s*°/);if(tt)h=+tt[1];else{const f=s.match(/foc (mic|mediu|mare)/);if(f)h=f[1]}
 return{t:String(t||''),m,h,d,ok:'',tip:''}}
const rdMs=st=>[...new Set(st.map(s=>s.m).filter(m=>RMC.has(m)))];
function rdOf(r,vk){const D=RDET[r.id];let b;
 if(r.sd&&r.sd.length)b={prep:r.prep||0,tools:r.tools||'',st:r.sd.filter(s=>s&&String(s.t||'').trim()).map(s=>({...rdS([]),...s}))};
 else if(D)b={prep:D[0],tools:D[1],st:D[2].map(rdS)};else b={prep:0,tools:'',st:(r.st||[]).map(rdParse)};
 const V=!r.sd&&RVAR[r.id],m0=rdMs(b.st),def=V?V[0]:(m0[0]||'cr'),hd=st=>{const c=st.find(s=>RMC.has(s.m)&&s.h!=='');return c?(typeof c.h==='number'?c.h+' °C':'foc '+c.h):''};
 const vars=[{k:def,t:r.t,sub:hd(b.st),st:b.st}];if(V)V[1].forEach(([k,t,sub,st])=>vars.push({k,t,sub,st:st.map(rdS)}));
 const cur=vars.find(v=>v.k===vk)||vars[0],ms=rdMs(cur.st);
 return{prep:b.prep,tools:(cur===vars[0]?String(b.tools||''):(VT[cur.k]||'')+', cuțit, tocător').split(',').map(x=>x.trim()).filter(Boolean),vars,cur,st:cur.st,t:cur.t,ms:ms.length?ms:['cr'],all:[...new Set(vars.flatMap(v=>{const x=rdMs(v.st);return x.length?x:['cr']}))]}}
const rdDiff=(r,D)=>{const n=D.st.length,t=D.t||r.t;return t<=25&&n<=4?['🙂','Ușor']:t>=90||n>=7?['💪','Mai complex']:['👌','Mediu']};
const VL={cu:'La cuptor',ti:'La tigaie',af:'Air fryer',fi:'Fiert',ab:'La abur',gr:'La grătar',in:'Înăbușit',cr:'Fără gătit'},VT={cu:'tavă, hârtie de copt',ti:'tigaie mare',af:'air fryer',gr:'grătar sau tigaie grill',ab:'oală cu sită pentru abur',fi:'oală',in:'cratiță cu capac'};
const rsL=m=>m==='cr'?['🥣','Asamblare']:RM[m]||RM.pr;
const rdHeat=s=>s.h===''||s.h==null?'':typeof s.h==='number'||/^\d+$/.test(s.h)?'🌡 '+s.h+' °C':'🔥 foc '+s.h;
const rdFmt=m=>m>=60?Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''):m+' min';
/* ingrediente folosite la un pas (după nume) */
const RSTOP=new Set(['de','cu','la','sau','din','fara','dupa','gust','buc','mici','mari','mare','proaspat','conserva','congelat','congelata','integral','integrala','simplu','fiert','boabe','dulce','rosie','alba','alb','verde','negru','negre']);
function rdIng(r,s){const T=' '+mnN(s.t)+' ',f=czF(r);return r.ing.filter(i=>mnN(i.n).split(' ').filter(w=>w.length>=3&&!RSTOP.has(w)).some(w=>{const st=w.length>5?w.slice(0,w.length-2):w.length>3?w.slice(0,w.length-1):w;return T.includes(' '+st)})).map(i=>[i.n,scQ(i.q,f)])}
function rdHave(i){let it=null;try{it=iMatch(i.n)}catch(e){}if(it)return['ok','✓ ai '+iQd(it)];return mnHas(i.n)?['ok','✓ ai acasă']:['ms','lipsește · 🛒']}

/* ---------- pagina rețetei ---------- */
mnRecV=function(){const r=mnGet(mnR);if(!r){mnV='ret';return mnRetV()}try{iSync()}catch(e){}
 if(RC.rid!==r.id){RC.rid=r.id;RC.tab='ing'}
 const D=rdOf(r,RC.v[r.id]),f=czF(r),p=czPers(),fav=czFav().includes(r.id),[h,n]=mnCov(r),miss=n-h,[de,dl]=rdDiff(r,D),kd=CKK[ckKind(r.n,r.ing)]||CKK.mancare,note=(MN().rnote||{})[r.id];
 const chips=`<span class="rc-c">⏱ ${rdFmt(D.t)}</span>${D.prep?`<span class="rc-c">🔪 ${D.prep} min pregătire</span>`:''}${D.ms.map(m=>`<span class="rc-c m">${RM[m][0]} ${RM[m][1]}</span>`).join('')}<span class="rc-c">${de} ${dl}</span>${r.tg.includes('desert')?'':`<span class="rc-c o">🧊 ține ${kd[2]} ${kd[2]===1?'zi':'zile'}</span>`}${r.tg.includes('post')?'<span class="rc-c g">🌿 de post</span>':''}`;
 const ing=r.ing.map(i=>{const[c,t]=rdHave(i);return`<button class="rc-i ${c}" data-mnpan="${esc(i.n)}"><span class="rc-e">${iGuess(i.n).e}</span><span class="rc-in"><b>${esc(i.n)}</b><small>${esc(t)}</small></span><span class="rc-q">${esc(scQ(i.q,f))}</span></button>`}).join('');
 const vars=D.vars.length>1?`<div class="rc-l">Cum vrei s-o faci?</div><div class="rc-vg">${D.vars.map(v=>`<button class="${v===D.cur?'on':''}" data-rcv="${v.k}"><span>${RM[v.k][0]}</span><b>${VL[v.k]||RM[v.k][1]}</b><small>${rdFmt(v.t)}${v.sub?' · '+esc(v.sub):''}</small></button>`).join('')}</div>`:'';
 const steps=D.st.map((s,i)=>{const hh=rdHeat(s);return`<div class="rc-s"><span class="rc-no">${i+1}</span><div class="rc-sx"><p>${esc(s.t)}</p><div class="rc-tg">${s.m!=='pr'?`<span class="t-m">${rsL(s.m).join(' ')}</span>`:''}${hh?`<span class="t-f">${hh}</span>`:''}${s.d?`<span class="t-t">⏱ ${rdFmt(s.d)}</span>`:''}</div>${s.ok?`<div class="rc-ok">✓ Gata când: ${esc(s.ok)}</div>`:''}${s.tip?`<div class="rc-tip">💡 ${esc(s.tip)}</div>`:''}</div></div>`}).join('');
 return`${mnSeg()}<div class="rc"><div class="rc-top"><button class="rc-x" data-mnback aria-label="Înapoi">‹</button><span></span><button class="rc-x" data-rcmore aria-label="Mai mult">⋯</button></div>
 <div class="rc-hero"><span>${r.e}</span><button class="rc-fav" data-czfav="${r.id}" aria-label="Preferată">${fav?'❤️':'🤍'}</button></div>
 <h2 class="rc-n">${esc(r.n)}</h2><div class="rc-cs">${chips}</div>
 <div class="rc-p"><span>Pentru câți?<small>cantitățile se schimbă singure</small></span><button data-rcp="-1" aria-label="Mai puțini"${p<=1?' disabled':''}>−</button><b>${p}</b><button data-rcp="1" aria-label="Mai mulți"${p>=8?' disabled':''}>＋</button></div>
 ${note?`<div class="rc-note"><b>📝 Data trecută${note.s?' · '+'★'.repeat(note.s)+'☆'.repeat(5-note.s):''}</b>${note.n?`<span>${esc(note.n)}</span>`:''}</div>`:''}
 <div class="rc-tabs"><button class="${RC.tab==='ing'?'on':''}" data-rctab="ing">🥕 Ingrediente · ${h}/${n}</button><button class="${RC.tab==='prep'?'on':''}" data-rctab="prep">👩‍🍳 Preparare · ${D.st.length}</button></div>
 ${RC.tab==='ing'?`<div class="rc-card">${ing}</div>${miss?`<button class="rc-ls" data-czls="${r.id}">🛒 Pune pe listă ce lipsește (${miss})</button>`:'<div class="rc-all">✅ Ai tot ce-ți trebuie</div>'}<small class="mu rc-hint">Văd singur ce ai în stoc. Atinge un produs dacă îl ai, dar nu e trecut în stoc.</small>`
 :`${vars}${D.tools.length?`<div class="rc-card rc-tools"><div class="rc-l">🧰 Îți trebuie</div><div>${D.tools.map(t=>`<span>${esc(t)}</span>`).join('')}</div></div>`:''}<div class="rc-card">${steps||'<p class="mu">Nu sunt pași scriși.</p>'}</div>`}
 <div class="rc-ft"><button class="rc-go" data-rcgo>👩‍🍳 Începe${D.vars.length>1?' · '+(VL[D.cur.k]||'').toLowerCase():' să gătești'}</button><button class="rc-sq" data-rcpl aria-label="Pune în plan">📅</button></div></div>`};

/* foi mici (⋯ și 📅) */
function rcSheet(idn,html,onClick){let el=document.getElementById(idn);if(el)el.remove();el=document.createElement('div');el.id=idn;el.className='ivpm';el.innerHTML=`<div class="ivpb b36s ias-b">${html}</div>`;document.body.appendChild(el);
 el.addEventListener('click',e=>{if(e.target===el){el.remove();return}const b=e.target.closest('button');if(!b)return;if('rcshx'in b.dataset){el.remove();return}onClick(b,el)});return el}
function rcFire(attr,val){const a=document.createElement('button');a.dataset[attr]=val==null?'':val;a.hidden=true;document.body.appendChild(a);a.click();a.remove()}
function rcMore(){const r=mnGet(mnR);if(!r)return;const fav=czFav().includes(r.id),[h,n]=mnCov(r);
 rcSheet('rcms',`<div class="ias-h"><span class="ias-e">${r.e}</span><span class="ias-t"><b>${esc(r.n)}</b><small>${n-h?'lipsesc '+(n-h):'ai tot'} · ${r.t} min</small></span><button type="button" class="b36cl" data-rcshx aria-label="Închide">✕</button></div>
 <div class="ias-g"><button type="button" class="pri" data-f="ckrec|${r.id}"><b>🍲</b>Am gătit-o deja<br><small>scad din stoc</small></button><button type="button" data-f="mncook|"><b>🍽</b>Am mâncat-o<br><small>doar trece ca masă</small></button>
 <button type="button" data-f="czls|${r.id}"${n-h?'':' disabled'}><b>🛒</b>Pune pe listă ce lipsește</button><button type="button" data-f="czfav|${r.id}"><b>${fav?'💔':'❤️'}</b>${fav?'Scoate de la preferate':'La preferate'}</button>
 ${r.lib?`<button type="button" data-f="mncopy|"><b>📝</b>Copiază și modifică</button>`:`<button type="button" data-f="mnedit|"><b>✏️</b>Modifică</button><button type="button" class="red" data-f="mndel|"><b>🗑</b>Șterge rețeta</button>`}</div>`,(b,el)=>{const[a,v]=(b.dataset.f||'').split('|');if(!a)return;el.remove();rcFire(a,v)})}
function rcPlan(){const r=mnGet(mnR);if(!r)return;const t=today(),DN=['dum.','lun.','mar.','mie.','joi','vin.','sâm.'],hr=+nowT().slice(0,2),S={d:t,s:r.sl.includes('cina')&&hr>=15?'cina':r.sl.includes('pranz')?'pranz':(r.sl[0]==='gust'?'pranz':r.sl[0]),ls:1};
 const R=()=>{const[h,n]=mnCov(r),el=rcSheet('rcpl',`<div class="b36h"><button type="button" class="b36cl" data-rcshx aria-label="Închide">✕</button><h2>📅 Pune în plan</h2></div><div class="mu" style="margin:-2px 0 4px">${r.e} ${esc(r.n)}</div>
 <div class="b36l">Când</div><div class="rc-dg">${[0,1,2,3,4,5,6].map(i=>{const x=addD(t,i);return`<button type="button" class="${S.d===x?'on':''}" data-pd="${x}">${i===0?'Azi':i===1?'Mâine':DN[new Date(x+'T12:00').getDay()]}<small>${x.slice(8)}.${x.slice(5,7)}</small></button>`}).join('')}</div>
 <div class="b36l">La ce masă</div><div class="b36seg">${MSL.map(([k,l])=>`<button type="button" class="${S.s===k?'on':''}" data-ps="${k}">${l}</button>`).join('')}</div>
 ${n-h?`<div class="rc-all o">🛒 Ce lipsește (${n-h}) apare singur pe lista de cumpărături</div>`:'<div class="rc-all">✅ Ai tot ce-ți trebuie</div>'}
 <button type="button" class="b36go" data-psv>📅 Pune în plan</button>`,(b,el)=>{const d=b.dataset;if(d.pd){S.d=d.pd;R();return}if(d.ps){S.s=d.ps;R();return}
  if('psv'in d){const m=MN(),P=m.plan[S.d]=m.plan[S.d]||{};P[S.s]={rid:r.id,fixed:1};const k=n-h;
   save();el.remove();render();toast('📅 '+(S.d===t?'Azi':fmtD(S.d))+' · '+(MSL.find(x=>x[0]===S.s)||[,''])[1]+(k?' · '+k+' pe listă':''))}})};R()}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rcp],[data-rctab],[data-rcv],[data-rcmore],[data-rcpl],[data-rcgo]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,r=mnGet(mnR);if(!r)return;
 if(d.rcp){const m=MN();m.set.pers=Math.max(1,Math.min(8,czPers()+(+d.rcp)));save();render();return}
 if(d.rctab){RC.tab=d.rctab;render();return}
 if(d.rcv){RC.v[r.id]=d.rcv;render();return}
 if('rcmore'in d){rcMore();return}if('rcpl'in d){rcPlan();return}if('rcgo'in d)ckmOpen(r)},true);
/* copiază și modifică → păstrează pașii detaliați */
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mncopy]');if(!b)return;const r=mnGet(mnR);if(r){const D=rdOf(r,RC.v[r.id]);RC.copy={st:D.st.map(s=>({...s})),prep:D.prep,tools:D.tools.join(', '),t:D.t}}},true);

/* ---------- mod gătit pas cu pas ---------- */
let CKM=null;
function ckmOpen(r){const D=rdOf(r,RC.v[r.id]);CKM={rid:r.id,D,i:0,T:[],fin:0,s:((MN().rnote||{})[r.id]||{}).s||0,n:'',alarm:null};ckmWake(1);ckmR();ckmTick()}
function ckmWake(on){try{if(on&&navigator.wakeLock){navigator.wakeLock.request('screen').then(l=>{if(CKM)CKM.wl=l;else l.release()}).catch(()=>{})}else if(!on&&CKM&&CKM.wl){CKM.wl.release();CKM.wl=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(CKM&&document.visibilityState==='visible')ckmWake(1)});
const ckmLeft=t=>Math.max(0,Math.round(((t.pause!=null?t.pause:t.end-Date.now()))/1000));
const ckmMS=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function ckmBeep(){try{const a=CKM&&CKM.ac;if(!a)return;[0,.35,.7].forEach(o=>{const g=a.createGain(),os=a.createOscillator();os.type='sine';os.frequency.value=880;g.gain.setValueAtTime(.0001,a.currentTime+o);g.gain.exponentialRampToValueAtTime(.4,a.currentTime+o+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+o+.28);os.connect(g);g.connect(a.destination);os.start(a.currentTime+o);os.stop(a.currentTime+o+.3)})}catch(e){}try{navigator.vibrate&&navigator.vibrate([400,150,400])}catch(e){}}
function ckmTick(){if(!CKM)return;let ch=0;CKM.T.forEach(t=>{const l=ckmLeft(t);document.querySelectorAll(`[data-ckv="${t.id}"]`).forEach(x=>x.textContent=ckmMS(l));document.querySelectorAll(`[data-ckr="${t.id}"]`).forEach(x=>x.style.setProperty('--p',Math.round((1-l/t.dur)*100)));
  if(l<=0&&!t.done){t.done=1;ch=1;CKM.alarm=t.id;t.ring=Date.now()}if(t.done&&CKM.alarm===t.id&&Date.now()-t.ring<60000&&(!t.lb||Date.now()-t.lb>2200)){t.lb=Date.now();ckmBeep()}});
 if(ch)ckmR();clearTimeout(CKM.to);CKM.to=setTimeout(ckmTick,500)}
function ckmClose(){if(!CKM)return;if(CKM.T.some(t=>!t.done)&&!confirm('Închizi modul gătit? Minutarele se opresc.'))return;ckmSaveNote();ckmWake(0);clearTimeout(CKM.to);try{CKM.ac&&CKM.ac.close()}catch(e){}CKM=null;const el=document.getElementById('ckmode');if(el)el.remove();render()}
function ckmSaveNote(){if(!CKM||!CKM.fin)return;const ta=document.getElementById('cknote');if(ta)CKM.n=ta.value.trim();if(CKM.s||CKM.n){const m=MN();m.rnote=m.rnote||{};const o=m.rnote[CKM.rid]||{};m.rnote[CKM.rid]={s:CKM.s||o.s||0,n:CKM.n||o.n||'',at:today()};save()}}
function ckmR(){if(!CKM)return;const r=mnGet(CKM.rid);if(!r){ckmClose();return}let el=document.getElementById('ckmode');if(!el){el=document.createElement('div');el.id='ckmode';document.body.appendChild(el)}
 const D=CKM.D,N=D.st.length,i=CKM.i,s=D.st[i],p=czPers(),al=CKM.alarm&&CKM.T.find(t=>t.id===CKM.alarm);
 const bar=CKM.T.filter(t=>!t.done||t.id===CKM.alarm).map(t=>`<button class="ck-tb${t.done?' al':''}" data-ckgo="${t.step}"><b>⏱</b> Pasul ${t.step+1} · <span data-ckv="${t.id}">${ckmMS(ckmLeft(t))}</span></button>`).join('');
 const head=`<div class="ck-h"><button class="ck-x" data-ckx aria-label="Închide">✕</button><b>${esc(r.n)} · pentru ${p}</b></div><div class="ck-pr">${D.st.map((_,k)=>`<i class="${k<i||CKM.fin?'f':k===i?'c':''}"></i>`).join('')}</div>${bar?`<div class="ck-bar">${bar}</div>`:''}${al?`<div class="ck-al"><b>⏰ Gata: pasul ${al.step+1}</b><span>${esc(D.st[al.step]?D.st[al.step].ok||'verifică mâncarea':'')}</span><button data-ckok="${al.id}">OK</button></div>`:''}`;
 if(CKM.fin){const fav=czFav().includes(r.id);el.innerHTML=`${head}<div class="ck-b"><div class="ck-fin"><div>${r.e}</div><h2>Gata! Poftă bună</h2><p>${rdFmt(D.t)} · pentru ${p} · ${N} pași</p></div>
  <button class="ck-big" data-ckdone>🍲 Am gătit-o · scad din stoc</button><small class="ck-mu">Se deschide „Am gătit” cu ingredientele deja puse.</small>
  <div class="ck-l">Cum a ieșit?</div><div class="ck-st">${[1,2,3,4,5].map(k=>`<button data-ckst="${k}" aria-label="${k} stele">${k<=CKM.s?'★':'☆'}</button>`).join('')}</div>
  <textarea id="cknote" class="ck-note" rows="3" placeholder="📝 Data viitoare: mai puțină sare, mai mult usturoi…">${esc(CKM.n||((MN().rnote||{})[r.id]||{}).n||'')}</textarea>
  <div class="ck-row"><button class="ck-sec" data-ckfav>${fav?'❤️ E la preferate':'🤍 La preferate'}</button><button class="ck-sec" data-ckx>Închide</button></div></div>`;return}
 const T=CKM.T.find(t=>t.step===i&&!t.done),Td=CKM.T.find(t=>t.step===i&&t.done),ing=rdIng(r,s),hh=rdHeat(s);
 el.innerHTML=`${head}<div class="ck-b"><div class="ck-n">Pasul ${i+1} din ${N} · ${rsL(s.m).join(' ')}</div><div class="ck-t">${esc(s.t)}</div>
 ${hh||s.ok?`<div class="ck-bd">${hh?`<span>${hh}</span>`:''}${s.d&&!T?`<span>⏱ ${rdFmt(s.d)}</span>`:''}</div>`:''}
 ${ing.length?`<div class="ck-g"><div class="ck-l">Folosești acum</div>${ing.map(([n2,q])=>`<div><span>${iGuess(n2).e} ${esc(n2)}</span><b>${esc(q)}</b></div>`).join('')}</div>`:''}
 ${s.ok?`<div class="ck-ok">✓ Gata când: ${esc(s.ok)}</div>`:''}${s.tip?`<div class="ck-tip">💡 ${esc(s.tip)}</div>`:''}
 ${T?`<div class="ck-ring" data-ckr="${T.id}" style="--p:${Math.round((1-ckmLeft(T)/T.dur)*100)}"><div><b data-ckv="${T.id}">${ckmMS(ckmLeft(T))}</b><small>din ${ckmMS(T.dur)}</small></div></div><div class="ck-tc"><button data-ckpz="${T.id}">${T.pause!=null?'▶ Reia':'⏸ Pauză'}</button><button data-ckpl="${T.id}">＋1 min</button><button data-ckstop="${T.id}">⏹ Oprește</button></div>`
  :s.d?`<button class="ck-tm" data-ckts="${i}">⏱ ${Td?'Pornește din nou':'Pornește'} ${ckmMS(s.d*60)}</button>`:`<button class="ck-tm2" data-ckts="${i}" data-ckask>⏱ Minutar pentru pasul ăsta</button>`}
 ${i===0?`<div class="ck-mu">☀️ Ecranul rămâne aprins cât gătești${navigator.wakeLock?'':' (dacă telefonul permite)'}</div>`:''}</div>
 <div class="ck-nav"><button class="ck-pv" data-ckp${i===0?' disabled':''} aria-label="Pasul anterior">◀</button><button class="ck-nx" data-ckn>${i===N-1?'✓ Gata':'Următorul ▶'}</button></div>`}
document.addEventListener('click',e=>{const el=document.getElementById('ckmode');if(!el||!CKM||!el.contains(e.target))return;const b=e.target.closest('button');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,D=CKM.D;
 if(!CKM.ac){try{const A=window.AudioContext||window.webkitAudioContext;if(A)CKM.ac=new A()}catch(_){}}else if(CKM.ac.state==='suspended')try{CKM.ac.resume()}catch(_){}
 if('ckx'in d){ckmClose();return}
 if('ckn'in d){if(CKM.i<D.st.length-1){CKM.i++;ckmR();el.querySelector('.ck-b').scrollTop=0}else{CKM.fin=1;ckmR()}return}
 if('ckp'in d){if(CKM.fin){CKM.fin=0}else if(CKM.i>0)CKM.i--;ckmR();return}
 if(d.ckgo!=null){CKM.fin=0;CKM.i=+d.ckgo;ckmR();return}
 if(d.ckts!=null){const k=+d.ckts,s=D.st[k];let m=s.d;if('ckask'in d){const v=prompt('Câte minute?','5');if(v==null)return;m=Math.max(1,Math.min(600,parseInt(v,10)||0));if(!m)return}CKM.T=CKM.T.filter(t=>!(t.step===k&&t.done));const dur=m*60;CKM.T.push({id:'t'+Date.now(),step:k,dur,end:Date.now()+dur*1000});ckmR();return}
 const t=CKM.T.find(x=>x.id===(d.ckpz||d.ckpl||d.ckstop||d.ckok));
 if(d.ckpz&&t){if(t.pause!=null){t.end=Date.now()+t.pause;t.pause=null}else t.pause=t.end-Date.now();ckmR();return}
 if(d.ckpl&&t){if(t.pause!=null)t.pause+=60000;else t.end+=60000;t.dur+=60;ckmR();return}
 if(d.ckstop&&t){CKM.T=CKM.T.filter(x=>x!==t);if(CKM.alarm===t.id)CKM.alarm=null;ckmR();return}
 if(d.ckok&&t){CKM.alarm=null;CKM.T=CKM.T.filter(x=>x!==t);ckmR();return}
 if(d.ckst){CKM.s=+d.ckst;const ta=document.getElementById('cknote');if(ta)CKM.n=ta.value;ckmR();return}
 if('ckfav'in d){const F=czFav(),k=F.indexOf(CKM.rid);k<0?F.push(CKM.rid):F.splice(k,1);save();const ta=document.getElementById('cknote');if(ta)CKM.n=ta.value;ckmR();return}
 if('ckdone'in d){const rid=CKM.rid;ckmSaveNote();ckmWake(0);clearTimeout(CKM.to);CKM=null;el.remove();render();setTimeout(()=>ck34Open({rid}),60)}},true);

/* ---------- liste: filtre după cum gătești ---------- */
const rcMsOf=r=>{try{return rdOf(r).all}catch(e){return['cr']}};
const rcChips=(cur,attr)=>`<div class="rc-mf"><button class="${cur?'':'on'}" data-${attr}="">Toate</button>${RMF.map(k=>`<button class="${cur===k?'on':''}" data-${attr}="${k}">${RM[k][0]} ${k==='cr'?'Fără gătit':RM[k][1]}</button>`).join('')}</div>`;
const rcIco=r=>{const D=rdOf(r);return D.all.map(m=>RM[m][0]).join('')};
{const _r=mnRetV;mnRetV=function(){if(mnQ||mnF)return _r.apply(this,arguments);
 if(!mnCz&&RC.mf){const k=RC.mf,L=mnAll().filter(r=>rcMsOf(r).includes(k)).sort((a,b)=>{const ca=mnCov(a),cb=mnCov(b);return(ca[1]-ca[0])-(cb[1]-cb[0])||a.t-b.t});
  return`${mnSeg()}<div class="card czt"><button class="btn s m" data-rcmf="">‹ Bucătării</button><h2>${RM[k][0]} ${k==='cr'?'Fără gătit':RM[k][1]}</h2><small class="mu">${L.length} rețete · ordonate după ce ai în frigider · pentru ${czPers()} ${czPers()===1?'persoană':'persoane'}</small>${rcChips(k,'rcmf')}</div>
  <div class="card mnrl">${L.map(r=>{const[h,n]=mnCov(r),ms=n-h,fav=(MN().fav||[]).includes(r.id),D=rdOf(r),v=D.vars.find(x=>x.k===k);return`<button class="mnrc" data-mnrec="${r.id}" data-rcvk="${v&&v!==D.vars[0]?k:''}"><span class="mne">${r.e}</span><span><b>${fav?'❤️ ':''}${esc(r.n)}</b><small>${rdFmt(v?v.t:r.t)} · ${rcIco(r)}${D.vars.length>1?' · '+D.vars.length+' feluri':''}</small></span><span class="czcv ${ms===0?'ok':ms<=2?'o':'r'}">${ms===0?'ai tot':ms===1?'lipsește 1':'lipsesc '+ms}<i style="width:${Math.round(h/n*100)}%"></i></span></button>`}).join('')||'<div class="empty">Nicio rețetă aici încă.</div>'}</div>`}
 const h=_r.apply(this,arguments);const X=document.createElement('div');X.innerHTML=h;
 if(!mnCz){const g=X.querySelector('.czg');if(g)g.insertAdjacentHTML('beforebegin',`<div class="czh">🍳 Cum gătești?</div><div class="card rc-mfc">${rcChips('','rcmf').replace(' class="on" data-rcmf=""',' data-rcmf="" hidden')}</div>`)}
 else{const c=X.querySelector('.czt');if(c)c.insertAdjacentHTML('beforeend',rcChips(RC.mfc,'rcmfc'));
  X.querySelectorAll('.mnrc[data-mnrec]').forEach(b=>{const r=mnGet(b.dataset.mnrec);if(!r)return;if(RC.mfc&&!rcMsOf(r).includes(RC.mfc)){b.remove();return}const D=rdOf(r),v=RC.mfc&&D.vars.find(x=>x.k===RC.mfc);if(v&&v!==D.vars[0])b.dataset.rcvk=RC.mfc;const sm=b.querySelector('small');if(sm)sm.insertAdjacentText('beforeend',' · '+rcIco(r)+(D.vars.length>1?' · '+D.vars.length+' feluri':''))});
  const l=X.querySelector('.mnrl');if(l&&!l.querySelector('.mnrc'))l.innerHTML='<div class="empty">Nicio rețetă cu metoda asta aici. Alege „Toate”.</div>'}
 return X.innerHTML}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rcmf],[data-rcmfc],[data-cz],[data-mnrec]');if(!b)return;const d=b.dataset;
 if(d.mnrec&&d.rcvk){RC.v[d.mnrec]=d.rcvk;return}if(d.mnrec)return;
 if(d.cz!=null){RC.mf='';RC.mfc='';return}
 e.stopImmediatePropagation();e.preventDefault();if(d.rcmf!=null){RC.mf=d.rcmf;mnCz='';mnV='ret';render();scrollTo(0,0);return}if(d.rcmfc!=null){RC.mfc=d.rcmfc;render()}},true);

/* ---------- editor: fiecare pas cu metodă, foc, timp, gata când, sfat ---------- */
const RSE=['pr','fi','ti','cu','in','af','ab','gr','cr','re'];
{const _e=mnEditV;mnEditV=function(){const r=mnEd;if(r&&!r.sd){if(RC.copy){r.sd=RC.copy.st;r.prep=RC.copy.prep;r.tools=RC.copy.tools;r.t=RC.copy.t||r.t;RC.copy=null}else r.sd=(r.st||[]).map(rdParse)}if(r&&!r.sd.length)r.sd=[rdS([''])];
 const h=_e.apply(this,arguments),S=r?r.sd:[];
 const ed=`<div class="w rse-w"><small class="mu">Pașii (fiecare cu cum, foc, timp)</small><textarea name="st" hidden></textarea><div id="rse">${S.map((s,i)=>`<div class="rse"><div class="rse-h"><b>${i+1}</b><textarea class="rse-t" rows="2" placeholder="Ce faci (ex. Călește ceapa până e moale)">${esc(s.t||'')}</textarea><button type="button" class="b36del" data-rsx="${i}" aria-label="Șterge pasul">✕</button></div>
  <div class="rse-c">${RSE.map(m=>`<button type="button" class="${s.m===m?'on':''}" data-rsm="${i}|${m}">${rsL(m).join(' ')}</button>`).join('')}</div>
  ${['cu','af'].includes(s.m)?`<label class="rse-l">🌡 Temperatura (°C)<input class="rse-h2" type="number" inputmode="numeric" value="${typeof s.h==='number'||/^\d+$/.test(s.h)?s.h:''}" placeholder="ex. 200"></label>`:['fi','ti','in','ab','gr'].includes(s.m)?`<div class="rse-c rse-f">${['mic','mediu','mare'].map(x=>`<button type="button" class="${s.h===x?'on':''}" data-rsh="${i}|${x}">🔥 Foc ${x}</button>`).join('')}</div>`:''}
  <div class="rse-r"><label>⏱ Minute<input class="rse-d" type="number" inputmode="numeric" value="${s.d||''}" placeholder="0"></label><label>✓ Gata când<input class="rse-ok" value="${esc(s.ok||'')}" placeholder="ex. e aurie"></label></div>
  <label class="rse-l">💡 Sfat<input class="rse-tip" value="${esc(s.tip||'')}" placeholder="opțional"></label></div>`).join('')}</div><button type="button" class="btn s m" data-rsa>＋ Pas</button></div>
  <label>🔪 Minute pregătire<input name="prep" type="number" inputmode="numeric" value="${r&&r.prep||''}"></label><label class="w">🧰 Ustensile<input name="tools" value="${esc(r&&r.tools||'')}" placeholder="ex. tigaie, tavă, oală mare"></label>`;
 return h.replace(/<label class="w">Pași \(câte unul pe rând\)<textarea name="st"[^>]*>[\s\S]*?<\/textarea><\/label>/,ed)}}
{const _re=mnReadEd;mnReadEd=function(){_re.apply(this,arguments);const f=document.getElementById('mnef');if(!f||!mnEd||!f.querySelector('#rse'))return;const O=mnEd.sd||[];
 mnEd.sd=[...f.querySelectorAll('.rse')].map((x,i)=>{const o=O[i]||rdS(['']),h2=x.querySelector('.rse-h2');return{t:x.querySelector('.rse-t').value.trim(),m:o.m||'pr',h:h2?(+h2.value||''):(typeof o.h==='string'?o.h:''),d:Math.max(0,+(x.querySelector('.rse-d').value)||0),ok:x.querySelector('.rse-ok').value.trim(),tip:x.querySelector('.rse-tip').value.trim()}});
 mnEd.st=mnEd.sd.map(s=>s.t).filter(Boolean);const pp=f.querySelector('[name=prep]'),tt=f.querySelector('[name=tools]');if(pp)mnEd.prep=Math.max(0,+pp.value||0);if(tt)mnEd.tools=tt.value.trim()}}
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rsm],[data-rsh],[data-rsx],[data-rsa]');if(!b||!mnEd)return;e.stopImmediatePropagation();e.preventDefault();mnReadEd();const d=b.dataset,S=mnEd.sd;
 if(d.rsm){const[i,m]=d.rsm.split('|');const s=S[+i];if(s){if(s.m!==m){s.m=m;s.h=m==='cu'?200:m==='af'?190:['fi','ti','in','ab','gr'].includes(m)?'mediu':''}}}
 else if(d.rsh){const[i,h]=d.rsh.split('|');if(S[+i])S[+i].h=h}
 else if(d.rsx!=null){S.splice(+d.rsx,1);if(!S.length)S.push(rdS(['']))}
 else if('rsa'in d)S.push(rdS(['']));
 const y=scrollY;render();scrollTo(0,y);if('rsa'in d){const L=document.querySelectorAll('.rse-t');if(L.length)L[L.length-1].focus()}},true);

/* ===== src/have39.js ===== */
/* V7.39.0: „Ce am?” → rețete. Scrii ce ai (sau ce vrei să găsești): paste, dovlecel, ceapă, usturoi, sos roșii
   → întâi rețetele pe care le poți face acum, apoi cele unde lipsește puțin; dacă nimic nu le folosește pe toate,
   îți compun o rețetă exact din ce ai scris (cu pași, foc și timp). */
let HV={res:0,from:null};
const hvS=()=>{const m=MN();m.hv=m.hv||{ch:[],buy:1,post:0};if(!Array.isArray(m.hv.ch))m.hv.ch=[];return m.hv};
const hvN=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const hvLc=s=>{s=String(s||'').replace(/\s*\(([^)]*)\)/g,' $1').replace(/\s+/g,' ').trim();return s?s.charAt(0).toLowerCase()+s.slice(1):s};
const hvUc=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const HVSTOP=new Set(['de','cu','si','din','la','in','sau','fara','pentru','niste','am','un','o','mai','putin','putina','proaspat','proaspata','proaspete','congelat','congelata','conserva','integrale','integral','buc','g','kg','ml','l']);
const HVAL={rosie:'rosii',ou:'oua',oul:'oua',ouale:'oua',vanata:'vinete',cepe:'ceapa',ciuperca:'ciuperci',cartof:'cartofi',morcov:'morcovi',dovlecei:'dovlecel',castravete:'castraveti',ardeii:'ardei',lamai:'lamaie',masina:'masline',ceapa:'ceapa'};
const hvA=w=>HVAL[w]||w;
function hvTE(a,b){a=hvA(a);b=hvA(b);if(a===b)return true;if(a.length<6||b.length<6)return false;let k=0;while(k<a.length&&a[k]===b[k])k++;return k>=Math.min(a.length,b.length)-1}
/* grupuri: un cuvânt „larg” acoperă mai multe produse */
const HVG=[
 {k:'paste',s:1,m:['paste','spaghete','penne','fusilli','tagliatelle','macaroane','farfalle','linguine','taitei','rigatoni','tortellini','spaghetti']},
 {k:'sos rosii',s:1,m:['sos rosii','sos de rosii','rosii pasata','pasata','passata','sos tomat','sos de tomate','rosii conserva','rosii din conserva','rosii in suc','rosii in suc propriu','rosii decojite','pulpa de rosii','rosii tocate','bulion','rosii bulion','pasta de tomate','concentrat de tomate']},
 {k:'pui',s:1,m:['pui','piept de pui','pulpe de pui','pulpa de pui','aripi de pui','carne de pui']},
 {k:'branza',s:0,m:['telemea','feta','cascaval','mozzarella','parmezan','branza de vaci','ricotta','emmental','gouda','cheddar','halloumi','branza']},
 {k:'carne',s:0,m:['carne tocata','carne de porc','carne de vita','porc','vita','pui','piept de pui','pulpe de pui','curcan','ceafa','cotlet','muschi']},
 {k:'peste',s:0,m:['somon','cod','pastrav','merluciu','macrou','file de peste','peste','dorada','biban','salau']},
 {k:'ulei',s:1,m:['ulei','ulei de masline','ulei vegetal','ulei de floarea soarelui']}];
function hvGrp(c){for(const g of HVG){if(g.k===c)return g.m;if(g.s&&g.m.includes(c))return g.m}return null}
const hvHasP=(t,p)=>(' '+t+' ').includes(' '+p+' ');
function hvCM(c,iK){/* c = ingredient scris (normalizat), iK = ingredientul rețetei (normalizat, cu paranteze) */
 if(!c||!iK)return false;if(hvHasP(iK,c))return true;const G=hvGrp(c);if(G&&G.some(p=>hvHasP(iK,p)))return true;
 try{if(mnSyn(c).some(p=>hvHasP(iK,hvN(p))))return true}catch(e){}
 const A=c.split(' ').filter(w=>w.length>=2&&!HVSTOP.has(w)),B=iK.split(' ');return A.length>0&&A.every(a=>B.some(b=>hvTE(a,b)))}
const hvArom=c=>/^(ceapa|cepe|usturoi|ulei|sare|piper)( |$)/.test(c);
const hvBasic=n=>(MN().set||{}).basic!==0&&/^(sare|piper|ulei|apa|zahar|otet)( |$)/.test(hvN(n));
const hvOpt=i=>i.r==='cond'||/busuioc|patrunjel|marar|oregano|cimbru|rozmarin|leustean|coriandru|menta|dafin|chimen|nucsoara|scortisoara|boia|chili|tarhon|curry|turmeric/.test(hvN(i.n));
/* ---------- potrivire și ordonare ---------- */
function hvRes(){const S=hvS(),C=S.ch.map(t=>{const n=hvN(t);return{t,n,w:hvArom(n)?1:3}}).filter(c=>c.n);if(!C.length)return[];const big=C.some(c=>c.w>1),fav=(MN().fav||[]),O=[];
 mnAll().forEach(r=>{if(S.post&&!r.tg.includes('post'))return;const nm=hvN(r.n),IK=r.ing.map(i=>hvN(i.n));
  const hit=C.filter(c=>IK.some(k=>hvCM(c.n,k))||c.n.split(' ').filter(w=>w.length>=3&&!HVSTOP.has(w)).every(w=>nm.split(' ').some(b=>hvTE(w,b)))&&c.n.length>=3);
  if(!hit.length)return;if(big&&!hit.some(c=>c.w>1))return;if(C.length>=4&&hit.length<2)return;
  const own=(i,k)=>C.some(c=>hvCM(c.n,IK[k])),miss=[],opt=[];r.ing.forEach((i,k)=>{if(own(i,k)||hvBasic(i.n)||mnHas(i.n))return;(hvOpt(i)?opt:miss).push(i)});
  if(miss.length>(S.buy?2:0))return;const all=hit.length===C.length,sc=hit.reduce((a,c)=>a+c.w,0)-2.5*miss.length+(all?2:0)-r.t/200+(fav.includes(r.id)?.3:0);if(miss.length&&C.length>=3&&sc<2)return;
  O.push({r,hit,miss,opt,all,sc})});
 return O.sort((a,b)=>b.sc-a.sc).slice(0,40)}
const hvOwn=r=>{const S=hvS(),C=S.ch.map(hvN).filter(Boolean);return i=>hvBasic(i.n)||C.some(c=>hvCM(c,hvN(i.n)))};

/* ---------- vocabular (pentru sugestii și pentru „paste dovlecel ceapă” fără virgule) ---------- */
const HVX=['paste','sos roșii','sos de roșii','carne tocată','piept de pui','pui','ouă','brânză','smântână','ciuperci','cartofi','orez','ton','somon','pește','fasole','linte','năut','spanac','mazăre','porumb','vinete','ardei','dovlecel','morcov','varză','conopidă','broccoli','telemea','cașcaval','parmezan','mozzarella','roșii','castraveți','ceapă','usturoi','cușcuș','bulgur','quinoa','tofu','iaurt','lapte','măsline','lămâie','busuioc','pătrunjel','mărar','spaghete','penne','fusilli','pasată','bulion','curcan','porc','vită','praz','țelină','dovleac','fasole verde','salată verde','ridichi','ardei gras','roșii cherry'];
function hvVoc(){const M=new Map(),add=s=>{const d=hvLc(s),k=hvN(d);if(k&&k.length>=2&&!M.has(k))M.set(k,d)};HVX.forEach(add);mnAll().forEach(r=>r.ing.forEach(i=>add(i.n)));try{INV().forEach(i=>add(i.n))}catch(e){}return M}
function hvSeg(part){const W=part.trim().split(/\s+/).filter(Boolean);if(W.length<2)return[part.trim()];const V=hvVoc(),known=p=>V.has(p)||(!p.includes(' ')&&!!hvKind(p)),N=W.map(hvN);if(known(N.join(' ')))return[part.trim()];
 const out=[];let i=0,unk=0;while(i<W.length){if(!N[i]||HVSTOP.has(N[i])){i++;continue}let j=Math.min(W.length,i+4),ok=0;for(;j>i;j--){const p=N.slice(i,j).join(' ');if(known(p)){ok=1;break}}
  if(ok){const p=N.slice(i,j).join(' ');out.push(V.get(p)||W.slice(i,j).join(' '));i=j}else{unk++;i++}}
 return!unk&&out.length>=2?out:[part.trim()]}
function hvAdd(t){t=String(t||'').replace(/^\s*(am|niste|și|si)\s+/i,'').trim();if(!t)return;if(t.length>40)t=t.slice(0,40);const S=hvS(),k=hvN(t);if(!k||S.ch.some(c=>hvN(c)===k))return;if(S.ch.length>=12)return;S.ch.push(hvLc(t))}
function hvAddText(s){String(s||'').split(/[,;\n]+|\s+(?:și|si|plus)\s+/i).forEach(p=>{p=p.trim();if(p)hvSeg(p).forEach(hvAdd)});save0()}

/* ---------- rețeta făcută din ce ai scris ---------- */
const HVK=[
 [/^(paste|spaghet|penne|fusilli|tagliatel|macaroan|farfalle|linguine|taitei|rigatoni|tortellini)/,'pasta','200 g','cam'],[/^orez/,'rice','150 g','cam'],[/^cartof/,'pot','600 g','leg'],[/^(cuscus|bulgur|quinoa)/,'grain','150 g','cam'],
 [/^(ou|oua|oul|ouale)$/,'egg','4 buc','lact'],[/carne tocat|tocatur/,'mince','400 g','carne'],[/^(piept|pulp|aripi)|(^| )pui( |$)|curcan/,'meat','400 g','carne'],
 [/porc|vita|vitel|ceafa|cotlet|muschi|carnati|carnat|bacon|sunca|costita/,'meat','400 g','carne'],[/^ton( |$)/,'tuna','1 cutie','cam'],
 [/(^| )(peste|somon|cod|pastrav|merluciu|macrou|dorada|biban|salau|creveti)( |$)/,'fish','400 g','carne'],[/linte/,'leg','200 g','cam'],[/^fasole( boabe| alba| rosie)?$|^naut/,'leg','1 cutie','cam'],[/^tofu/,'tofu','200 g','alt'],
 [/^(ceapa|cepe|praz|salota)/,'onion','1 buc','leg'],[/usturoi/,'garlic','2 căței','leg'],
 [/sos( de)? (rosii|tomat)|pasata|passata|bulion|rosii (din |la )?conserva|rosii in suc|pulpa de rosii|rosii decojite|pasta de tomate/,'tom','300 ml','cam'],
 [/smantana|frisca|crema de gatit/,'cream','150 ml','lact'],[/^lapte/,'cream','200 ml','lact'],[/^iaurt/,'yog','150 g','lact'],
 [/parmezan|cascaval|mozzarella|telemea|feta|branza|emmental|gouda|cheddar|ricotta|halloumi/,'cheese','60 g','lact'],
 [/^(rosii|rosie)( cherry)?$/,'tomato','3 buc','leg'],[/^(castrave|ridich|salata verde)/,'raw','1 buc','leg'],
 [/^(morcov|telina|pastarnac|sfecla|dovleac( |$))/,'vegH','2 buc','leg'],
 [/^(dovlece|ardei|vinete|vanata|ciuperc|broccoli|conopid|fasole verde|varza|gulie|pastai|sparanghel)/,'veg','1 buc','leg'],
 [/^(spanac|mazare|porumb|rucola|kale|loboda|stevie|urzici)/,'vegF','150 g','leg'],
 [/^(busuioc|patrunjel|marar|oregano|cimbru|rozmarin|leustean|coriandru|menta)/,'herb','o legătură','cond'],[/masline/,'olive','50 g','cam'],[/^(lamaie|lamai|lime)/,'lemon','1 buc','leg']];
const HVQ=[[/ciuperc/,'250 g'],[/broccoli|conopid/,'300 g'],[/varza/,'400 g'],[/spanac/,'200 g'],[/porumb/,'1 cutie'],[/morcov/,'2 buc'],[/dovleac/,'400 g'],[/fasole verde|pastai/,'300 g'],[/cherry/,'200 g'],[/telina|pastarnac|sfecla/,'1 buc'],[/praz/,'1 fir']];
function hvKind(n){n=hvN(n);for(const[re,k,q,r]of HVK)if(re.test(n)){const x=HVQ.find(([e])=>e.test(n));return{k,q:x?x[1]:q,r}}return null}
const HVART={ceapa:'ceapa','ceapa rosie':'ceapa roșie',usturoi:'usturoiul',dovlecel:'dovlecelul',dovlecei:'dovleceii',ardei:'ardeiul','ardei gras':'ardeiul',vinete:'vinetele',vanata:'vânăta',ciuperci:'ciupercile',morcov:'morcovul',morcovi:'morcovii',broccoli:'broccoli',conopida:'conopida',spanac:'spanacul',mazare:'mazărea',porumb:'porumbul',varza:'varza',rosii:'roșiile','rosii cherry':'roșiile cherry',cartofi:'cartofii',cartof:'cartoful','fasole verde':'fasolea verde',praz:'prazul',telina:'țelina',dovleac:'dovleacul',castraveti:'castraveții',castravete:'castravetele',pui:'puiul','piept de pui':'pieptul de pui','pulpe de pui':'pulpele de pui','carne tocata':'carnea tocată',somon:'somonul',peste:'peștele',ton:'tonul',linte:'lintea',fasole:'fasolea',naut:'năutul',tofu:'tofu',oua:'ouăle',orez:'orezul',telemea:'telemeaua',cascaval:'cașcavalul',parmezan:'parmezanul',mozzarella:'mozzarella',feta:'feta',branza:'brânza',smantana:'smântâna',ridichi:'ridichile',busuioc:'busuiocul',patrunjel:'pătrunjelul',marar:'mărarul',masline:'măslinele',lamaie:'lămâia',cuscus:'cușcușul',quinoa:'quinoa',bulgur:'bulgurul',sunca:'șunca',bacon:'baconul',carnati:'cârnații',curcan:'curcanul',porc:'carnea de porc',vita:'carnea de vită',cod:'codul',penne:'penne',fusilli:'fusilli',farfalle:'farfalle',tagliatelle:'tagliatelle',spaghete:'spaghetele',linguine:'linguine',pastrav:'păstrăvul',macrou:'macroul',praz2:'prazul'};
function hvArt(l){const k=hvN(l);if(HVART[k])return HVART[k];if(/ă$/.test(l))return l.slice(0,-1)+'a';if(/e$/.test(l))return l+'le';if(/i$/.test(l))return l+'i';if(/a$/.test(l))return l;return l+'ul'}
const HVCUT=[[/^ceapa|^cepe|^salota/,'mărunt'],[/usturoi/,'felii subțiri'],[/dovlece|vinete|vanata|dovleac|telina/,'cuburi'],[/ardei/,'fâșii'],[/ciuperc|castrave|ridich/,'felii'],[/morcov|praz|pastarnac/,'rondele subțiri'],[/cartof/,'cuburi de 2 cm'],[/broccoli|conopid/,'buchețele'],[/^rosii|^rosie/,'cuburi'],[/varza/,'fâșii subțiri'],[/fasole verde|pastai/,'bucăți de 3 cm'],[/pui|curcan|porc|vita|tofu|sunca|bacon|carnat|ceafa|muschi/,'cuburi']];
const HVDUR=[[/vinete|vanata|varza|dovleac/,10],[/morcov|telina|conopid|fasole verde|pastai|gulie/,8],[/ciuperc/,7],[/praz/,5],[/^rosii/,4]];
const hvCut=l=>{const k=hvN(l),x=HVCUT.find(([e])=>e.test(k));return x?x[1]:''};
const hvDur=l=>{const k=hvN(l),x=HVDUR.find(([e])=>e.test(k));return x?x[1]:6};
const hvL=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' și '+a[a.length-1];
function hvGen(chips){const K=[],unk=[];chips.forEach(c=>{const x=hvKind(c);if(!x){if(!hvBasic(c))unk.push(c);return}let l=hvLc(c);if(x.k==='tom')l='sos de roșii';if(x.k==='egg')l='ouă';K.push({...x,c,l})});
 const g=k=>K.filter(x=>x.k===k),one=k=>g(k)[0];const pasta=one('pasta'),rice=one('rice'),pot=one('pot'),grain=one('grain'),egg=one('egg'),fish=one('fish'),tuna=one('tuna'),leg=one('leg'),tofu=one('tofu'),mince=one('mince');
 const meat=g('meat')[0]||tofu,on=one('onion'),ga=one('garlic'),tom=one('tom'),cream=one('cream'),cheese=one('cheese'),herb=g('herb'),lemon=one('lemon'),olive=one('olive');
 const vH=g('vegH'),vM=g('veg'),vF=g('vegF'),fresh=[...g('tomato'),...g('raw')],vC=[...vH,...vM,...(fresh.length&&(tom||pasta||rice||pot||egg||meat||mince||leg)?g('tomato'):[])],vAll=[...vH,...vM,...vF];
 const main=K.filter(x=>!['onion','garlic','herb','lemon'].includes(x.k));if(main.length<1||K.length<2)return null;
 let T;if(pasta)T='pasta';else if(rice)T='rice';else if(grain)T='grain';else if(pot)T=tom||cream||leg?'potstew':'potoven';else if(egg&&!meat&&!fish&&!mince)T=tom?'shak':'omlet';else if(fish)T='fish';else if(tuna)T='tuna';else if(leg)T='leg';else if(meat||mince)T='meat';else if(vH.length||vM.length||vF.length)T=tom?'vegstew':'vegpan';else if(fresh.length)T='salad';else return null;
 const S=[],st=(t,m,h,d,ok,tip)=>S.push({t,m:m||'pr',h:h??'',d:d||0,ok:ok||'',tip:tip||''});
 const cutItems=[...(T==='fish'||T==='tuna'?[]:[meat].filter(Boolean)),...(pot?[pot]:[]),...(on?[on]:[]),...vH,...vM,...(T==='salad'||T==='tuna'?fresh:g('tomato')),...(ga?[ga]:[])].filter((x,i,a)=>x&&hvCut(x.l)&&a.indexOf(x)===i);
 const cutT=cutItems.length?'Taie '+hvL(cutItems.map(x=>hvArt(x.l)+' '+hvCut(x.l)))+'.':'';
 const cook=!['salad','tuna'].includes(T),oil=cook?'2 linguri de ulei':'';
 const prep=()=>{if(cutT)st(cutT+(meat&&cutItems.includes(meat)?' Pune sare și piper pe '+meat.l+'.':''),'pr','',Math.min(10,2+cutItems.length*2),'','Pregătește tot înainte să pornești focul — merge mult mai ușor.')};
 const sear=()=>{if(meat&&T!=='potoven')st('Rumenește '+hvArt(meat.l)+' în 1 lingură de ulei, la foc mare, apoi scoate '+(meat===tofu?'tofu':'carnea')+' pe o farfurie.','ti','mare',7,'s-a rumenit pe toate părțile')};
 const LV=[...vH,...vM,...g('tomato')];let gaD=0;const gaT=()=>{gaD=1;return' La final pune și '+hvArt(ga.l)+' și mai lasă un minut, să nu se ardă.'};
 const onion=()=>{if(on){const m=ga&&!LV.length&&!mince;st('Călește '+hvArt(on.l)+' în '+oil+', la foc mediu.'+(m?gaT():''),'ti','mediu',m?5:4,/ceap|cepe/.test(hvN(on.l))?'e moale și sticloasă':'s-a înmuiat')}};
 const minceS=()=>{if(mince)st('Adaugă '+hvArt(mince.l)+' și desfă-o cu lingura cât se rumenește.','ti','mare',7,'nu mai e roz')};
 const veg=()=>{const L=LV;if(!L.length)return;const d=Math.max(...L.map(x=>hvDur(x.l))),pl=L.length>1||/(i|e)$/.test(hvN(L[0].l)),gm=ga&&!gaD;st((on||mince?'Adaugă ':'Încinge '+oil+' și pune ')+hvL(L.map(x=>hvArt(x.l)))+'. Amestecă din când în când.'+(gm?gaT():''),'ti','mediu',d+(gm?1:0),pl?'legumele s-au înmuiat și s-au rumenit ușor':hvArt(L[0].l)+' s-a înmuiat și s-a rumenit ușor')};
 const garlic=()=>{if(ga&&!gaD)st((on||LV.length||mince||meat?'Adaugă '+hvArt(ga.l)+' și amestecă':'Încinge 3 linguri de ulei într-o tigaie, pune '+hvArt(ga.l)+' și ține-l')+' un minut, fără să-l lași să se ardă.','ti',on||LV.length||mince||meat?'mediu':'mic',1,'miroase frumos')};
 const fast=t=>{if(vF.length)st((t||'Adaugă ')+hvL(vF.map(x=>hvArt(x.l)))+' și mai lasă 2–3 minute.','ti','mic',3,'')};
 const back=meat&&T!=='potoven'?'Pune înapoi '+hvArt(meat.l)+'. ':'';
 const serve=(extra,nc,lead,dd,mm)=>{const a=[];if(cheese&&!nc)a.push((hvArt(cheese.l)+(/parmezan|cascaval|emmental|gouda|cheddar/.test(hvN(cheese.l))?' rasă':' sfărâmată')).replace(/ul rasă$/,'ul ras').replace(/ul sfărâmată$/,'ul sfărâmat'));if(herb.length)a.push(hvL(herb.map(x=>hvArt(x.l)))+' tocat');if(olive)a.push(hvArt(olive.l));st((lead?lead+' ':'')+'Servește'+(extra||'')+(a.length?', cu '+hvL(a)+' deasupra':'')+'. Gustă și potrivește de sare.',mm||'cr','',dd||0,'')};
 let name='',e='🍽',tools='',sl=['pranz','cina'];const nm=(L,max)=>hvL(L.slice(0,max||3).map(x=>x.l));
 const nItems=(xs)=>{const L=xs.filter(Boolean);if(L.length<2&&on&&!L.includes(on))L.push(on);if(!L.length&&ga)L.push(ga);if(L.length<2&&cheese)L.push(cheese);return L};
 if(T==='pasta'){const L=nItems([meat,mince,...vC,...vF]);name=hvUc(pasta.l)+(L.length||tom?' cu '+hvL([...L.slice(0,3).map(x=>x.l),...(tom?['sos de roșii']:[])]):'')+(cream&&!tom?' în sos de smântână':'');e='🍝';tools='oală mare, tigaie mare, strecurătoare';
  st('Pune la fiert o oală mare cu apă pentru '+hvArt(pasta.l)+' și sare-o bine (o lingură de sare la 2 litri).'+(cutT?' Între timp, '+cutT.charAt(0).toLowerCase()+cutT.slice(1):''),'fi','mare',cutT?Math.min(10,2+cutItems.length*2):0,'apa clocotește');sear();onion();minceS();veg();garlic();
  if(tom)st(back+'Toarnă sosul de roșii, pune sare și piper și lasă-l să scadă la foc mic.','ti','mic',10,'sosul s-a îngroșat','Dacă e prea acru, un vârf de zahăr îl îndulcește.');else if(cream)st(back+'Toarnă '+hvArt(cream.l)+' și lasă 3 minute la foc mic, amestecând.','ti','mic',3,'sosul s-a legat');else if(back)st(back+'Amestecă 1 minut.','ti','mediu',1,'');
  fast();st('Fierbe '+hvArt(pasta.l)+' cât scrie pe pachet. Păstrează o cană din apa în care au fiert.','fi','mare',10,'sunt al dente: moi, dar încă puțin fermi','Pune-le în apă cât sosul scade — ies gata deodată.');
  serve(' imediat',0,'Scurge-le și pune-le direct în tigaie. Amestecă un minut; dacă e prea gros, mai pune puțină apă de la paste.',1,'ti')}
 else if(T==='rice'){const L=nItems([meat,mince,...vC,...vF]);name='Orez cu '+hvL([...(L.length?L:[]).slice(0,3).map(x=>x.l),...(tom?['sos de roșii']:[])])||'Orez cu legume';if(name==='Orez cu ')name='Orez cu legume';e='🍚';tools='cratiță cu capac';prep();sear();onion();minceS();veg();garlic();
  st('Adaugă '+hvArt(rice.l)+' și amestecă 2 minute, să se lucească.','ti','mediu',2,'boabele sunt lucioase');st(back+'Toarnă 350 ml apă fierbinte'+(tom?' și sosul de roșii':'')+', pune sare și acoperă cu capac.','in','mic',18,'orezul a tras toată apa și e moale','Nu amesteca cât fierbe — se lipește.');
  fast('În ultimele minute pune deasupra ');if(cream)st('Amestecă '+hvArt(cream.l)+' la final.','cr','',0,'');serve('',0,'Ia de pe foc, lasă 5 minute acoperit și afânează cu furculița.',5)}
 else if(T==='grain'){const L=nItems([meat,leg,...vC,...vF]);const cu=/cuscus/.test(hvN(grain.l));name=hvUc(grain.l)+' cu '+nm(L.length?L:[grain]);e='🥣';tools='tigaie, bol';
  if(cu)st('Pune '+hvArt(grain.l)+' într-un bol, toarnă peste 200 ml apă clocotită cu puțină sare și acoperă.','fi','',5,'a tras toată apa','Afânează-l cu furculița.');else st('Fierbe '+hvArt(grain.l)+' în dublu de apă, cu puțină sare, acoperit.','fi','mic',15,'a tras apa și e moale');
  prep();sear();onion();veg();garlic();if(leg)st('Adaugă '+hvArt(leg.l)+(/naut/.test(hvN(leg.l))?' scurs':' scursă')+' și încălzește 3 minute.','ti','mediu',3,'');if(tom)st(back+'Toarnă sosul de roșii și lasă 5 minute.','ti','mic',5,'');fast();serve('',0,'Amestecă '+hvArt(grain.l)+' cu legumele'+(meat?' și carnea':'')+'.',1)}
 else if(T==='potoven'){const L=nItems([meat,...vC]);name='Cartofi la cuptor'+(L.length?' cu '+nm(L):'');e='🥔';tools='tavă mare';
  st('Încinge cuptorul la 200 °C.','cu',200,0,'cuptorul e încins');prep();st('Pune totul într-o tavă cu 3 linguri de ulei, sare și piper'+(ga?' (și usturoiul)':'')+'. Amestecă bine.','pr','',3,'');
  st('Coace, într-un singur strat.','cu',200,meat?40:35,'cartofii sunt aurii și se taie ușor'+(meat?'; carnea e făcută':''),'Întoarce-le o dată, la jumătatea timpului.');if(cheese)st('Presară '+hvArt(cheese.l)+' și mai lasă 5 minute.','cu',200,5,'s-a topit');fast('Pune la final ');serve()}
 else if(T==='potstew'){const L=nItems([meat,mince,leg,...vC]);name='Tocăniță de cartofi'+(L.length||cream?' cu '+hvL([...L.slice(0,3).map(x=>x.l),...(cream&&!tom?['smântână']:[])]):'');e='🥘';tools='cratiță cu capac';prep();sear();onion();minceS();veg();garlic();
  st(back+'Adaugă '+hvArt(pot.l)+(leg?' și '+hvArt(leg.l):'')+(tom?', sosul de roșii':'')+' și apă cât să-i acopere pe jumătate. Sare, piper, capac.','in','mic',25,'cartofii se taie ușor cu furculița');if(cream)st('Amestecă '+hvArt(cream.l)+' și mai lasă 2 minute.','in','mic',2,'');fast();serve()}
 else if(T==='shak'){const L=[...vC,...vF];name='Ouă în sos de roșii'+(L.length?' cu '+nm(L):'');e='🍳';tools='tigaie cu capac';sl=['mic','pranz','cina'];prep();onion();veg();garlic();fast();
  st('Toarnă sosul de roșii, pune sare și piper și lasă 8 minute.','ti','mic',8,'sosul s-a îngroșat puțin');st('Fă 4 gropițe în sos și sparge câte un ou în fiecare. Pune capac.','in','mic',7,'albușul e închegat, gălbenușul încă moale');serve(' cu pâine')}
 else if(T==='omlet'){const L=[...vC,...vF,...(cheese?[cheese]:[])];name='Omletă'+(L.length?' cu '+nm(L):'');e='🍳';tools='tigaie cu capac, bol';sl=['mic','pranz','cina'];prep();onion();veg();garlic();fast();
  st('Bate ouăle cu sare și piper'+(cream?' și 2 linguri de '+cream.l:'')+(cheese?'; amestecă și '+hvArt(cheese.l)+' (ras sau sfărâmat)':'')+'.','pr','',2,'');st('Toarnă ouăle peste legume, dă focul mic și pune capac.','ti','mic',6,'ouăle s-au închegat și deasupra');serve('',1)}
 else if(T==='fish'){const L=[...vC,...vF];name=hvUc(fish.l)+' la cuptor'+(L.length?' cu '+nm(L):'');e='🐟';tools='tavă, hârtie de copt';st('Încinge cuptorul la 200 °C.','cu',200,0,'cuptorul e încins');prep();
  if(L.length)st('Pune '+hvL([...L,...(on?[on]:[])].map(x=>hvArt(x.l)))+' în tavă cu 2 linguri de ulei'+(ga?', usturoiul':'')+', sare și piper.','cu',200,15,'legumele încep să se înmoaie');
  st('Pune '+hvArt(fish.l)+' '+(L.length?'deasupra legumelor':'în tavă')+(lemon?', cu felii de lămâie':'')+', sare, piper și un fir de ulei.','cu',200,15,'carnea se desface ușor în fulgi','Nu-l ține mai mult — se usucă.');serve()}
 else if(T==='tuna'){const L=[...fresh,...vM.filter(x=>/ardei/.test(hvN(x.l))),...vF.filter(x=>/porumb|rucola|spanac/.test(hvN(x.l)))];name='Salată de ton'+(L.length?' cu '+nm(L):'');e='🥗';tools='bol';sl=['pranz','cina'];
  st('Scurge '+hvArt(tuna.l)+'.'+(cutT?' '+cutT:''),'pr','',5,'');st('Amestecă totul într-un bol cu 2 linguri de ulei, sare, piper și '+(lemon?'zeamă de lămâie':'puțin oțet')+'.','cr','',2,'');serve()}
 else if(T==='leg'){const L=nItems([...vC,...vF]);const ln=/linte/.test(hvN(leg.l)),nn=/naut/.test(hvN(leg.l));name=(ln?'Tocăniță de linte':nn?'Tocăniță de năut':'Mâncare de fasole')+(L.length?' cu '+nm(L):'');e='🍲';tools='cratiță cu capac';prep();onion();veg();garlic();
  if(ln)st('Adaugă '+hvArt(leg.l)+' spălată'+(tom?', sosul de roșii':'')+' și 600 ml apă. Fierbe acoperit, la foc mic.','in','mic',25,'lintea e moale');else st('Adaugă '+hvArt(leg.l)+(nn?' scurs':' scursă')+(tom?' și sosul de roșii':' și 200 ml apă')+'. Sare, piper, capac.','in','mic',12,tom?'sosul s-a îngroșat':'a fiert și s-a legat');fast();serve()}
 else if(T==='meat'){const L=[...vC,...vF];const mm=meat||mince,sauce=tom?'sos de roșii':cream?'sos de smântână':'';name=hvUc(mm.l)+(sauce?' cu '+(L.length?nm(L)+' în '+sauce:sauce):(L.length?' la tigaie cu '+nm(L):' la tigaie'));e=/pui|curcan/.test(hvN(mm.l))?'🍗':mm===tofu?'🥢':'🥩';tools='tigaie mare cu capac';
  prep();sear();onion();minceS();veg();garlic();if(tom)st(back+'Toarnă sosul de roșii, sare, piper și lasă la foc mic.','in','mic',mince?15:12,mince?'sosul s-a îngroșat':'carnea e făcută (fără roz în interior)');else if(cream)st(back+'Toarnă '+hvArt(cream.l)+' și lasă 5 minute la foc mic.','in','mic',5,'carnea e făcută (fără roz în interior)');else if(back)st(back+'Mai lasă totul 4 minute, amestecând.','ti','mediu',4,'carnea e făcută (fără roz în interior)');fast();serve()}
 else if(T==='vegstew'){const L=[...vH,...vM,...vF];name='Tocăniță de '+nm(L);e='🍲';tools='cratiță cu capac';prep();onion();veg();garlic();st('Toarnă sosul de roșii și 100 ml apă, pune sare și piper și acoperă.','in','mic',20,'legumele sunt moi');fast();serve()}
 else if(T==='vegpan'){const L=[...vH,...vM,...vF];name=hvUc(nm(L))+' la tigaie'+(ga?' cu usturoi':'')+(cream?' și smântână':'');e='🥘';tools='tigaie mare';prep();onion();veg();garlic();if(cream)st('Toarnă '+hvArt(cream.l)+' și lasă 3 minute.','ti','mic',3,'');fast();serve()}
 else if(T==='salad'){const L=[...fresh,...(on?[on]:[]),...(cheese?[cheese]:[])];name='Salată de '+nm(L);e='🥗';tools='bol';sl=['pranz','cina'];if(cutT)st(cutT,'pr','',5,'');st('Amestecă într-un bol cu 2 linguri de ulei, sare'+(lemon?' și zeamă de lămâie':' și puțin oțet')+'.','cr','',2,'');serve()}
 /* ingrediente */
 const ing=[];K.forEach(x=>{const n=x.k==='tom'&&/^sos/.test(hvN(x.c))?'Sos de roșii':x.k==='egg'?'Ouă':hvUc(hvLc(x.c));if(!ing.some(i=>hvN(i.n)===hvN(n)))ing.push({n,q:x.q,r:x.r})});
 if(cook)ing.push({n:'Ulei',q:'2 linguri',r:'cam'});ing.push({n:'Sare',q:'după gust',r:'cond'},{n:'Piper',q:'după gust',r:'cond'});
 const prepM=T==='pasta'&&cutT?Math.min(10,2+cutItems.length*2):S.filter(s=>s.m==='pr').reduce((a,s)=>a+s.d,0),sum=S.reduce((a,s)=>a+s.d,0)-(T==='pasta'?Math.min(10,sum0(S)):0)+(S.some(s=>s.m==='cu'&&!s.d)?10:0);
 const t=Math.max(10,Math.ceil(sum/5)*5),veg0=!meat&&!mince&&!fish&&!tuna&&!egg&&!cheese&&!cream&&!g('yog').length;
 const tg=[...(veg0?['post']:[]),...(t<=20?['rapid']:[]),...(!meat&&!mince&&!cream?['usor']:[]),...(pasta?['ital','paste']:[]),'principal'];
 return{id:'u'+id(),n:name,e,sl,t,p:2,tg,ing,st:S.map(s=>s.t),sd:S,prep:prepM,tools,lib:0,gen:1,tmp:1,hv:chips.slice(),unk}}
function sum0(S){const s=S.find(x=>x.m==='ti'&&x.h==='mic'&&x.d>=8);return s?s.d:0}

/* ---------- ecranul Rețete: câmpul „Ce ai?” ---------- */
const HVE={pasta:'🍝',rice:'🍚',pot:'🥔',grain:'🥣',egg:'🥚',mince:'🥩',fish:'🐟',tuna:'🐟',leg:'🫘',tofu:'🥢',onion:'🧅',garlic:'🧄',tom:'🥫',cream:'🥛',yog:'🥛',cheese:'🧀',tomato:'🍅',raw:'🥒',herb:'🌿',olive:'🫒',lemon:'🍋'};
const HVE2=[[/dovlece/,'🥒'],[/ardei/,'🫑'],[/vinete|vanata/,'🍆'],[/ciuperc/,'🍄'],[/broccoli/,'🥦'],[/morcov/,'🥕'],[/spanac|kale|rucola|varza/,'🥬'],[/porumb/,'🌽'],[/pui|curcan/,'🍗'],[/porc|vita|carnat|sunca|bacon/,'🥩'],[/dovleac/,'🎃'],[/conopid/,'🥦']];
function hvEmo(c){const n=hvN(c),x=HVE2.find(([e])=>e.test(n));if(x)return x[1];const k=hvKind(n);if(k&&HVE[k.k])return HVE[k.k];const e=iGuess(c).e;return e&&e!=='📦'?e:''}
const hvMicOk=()=>!!(window.SpeechRecognition||window.webkitSpeechRecognition);
function hvChipsH(x){const S=hvS();return S.ch.map((c,i)=>{const e=hvEmo(c);return`<button type="button" class="hv-ch" data-hvx="${i}" aria-label="Scoate ${esc(c)}"><span>${e?e+' ':''}${esc(c)}</span>${x===0?'':'<i>✕</i>'}</button>`}).join('')}
function hvStock(){const S=hvS(),have=new Set(S.ch.map(hvN));let L=[];try{L=INV().slice().sort((a,b)=>String(a.x||'9').localeCompare(String(b.x||'9'))).map(i=>[i.n,i.x&&i.x<=addD(today(),3)])}catch(e){}if(!L.length)L=(MN().pantry||[]).map(n=>[n,0]);
 const seen=new Set();return L.filter(([n])=>{const k=hvN(hvLc(n));if(!k||seen.has(k)||have.has(k)||hvBasic(n))return false;seen.add(k);return true}).slice(0,8)}
function hvPanel(){const S=hvS(),St=hvStock(),N=S.ch.length?hvRes().length:0;
 const st=St.length?`<div class="hv-sl">＋ Adaugă din ce ai în stoc</div><div class="hv-sg">${St.map(([n,x])=>`<button type="button" data-hvadd="${esc(hvLc(n))}">${(e=>e?e+' ':'')(hvEmo(n))}${esc(hvLc(n))}${x?' <em>⏳</em>':''}</button>`).join('')}</div>`:'';
 if(!S.ch.length)return`${st}<small class="mu hv-hint">Scrii cu virgulă — de ex. <b>paste, dovlecel, ceapă, usturoi, sos roșii</b> — sau dictezi. Îți arăt întâi ce poți găti acum.</small>`;
 return`${st}<div class="hv-tgs"><button type="button" class="hv-tg${S.buy?' on':''}" data-hvt="buy"><span>🛒 Arată și unde lipsesc 1–2</span><i></i></button><button type="button" class="hv-tg${S.post?' on':''}" data-hvt="post"><span>🌿 Doar de post</span><i></i></button></div>
 <button type="button" class="hv-go" data-hvgo>🔍 Arată rețetele${N?' ('+N+')':''}</button><button type="button" class="hv-clr" data-hvclr>Șterge tot ce am scris</button>`}
function hvBox(){const S=hvS();return`<div class="card hv-box" id="hvbox"><div class="hv-l">🥕 Ce ai sau ce vrei să găsești?</div><div class="hv-tok" data-hvtok><span id="hvchips" class="hv-chs">${hvChipsH()}</span><input id="hvq" class="hv-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="${S.ch.length?'mai adaugă…':'ex. paste, dovlecel, ceapă'}" aria-label="Ce ai sau ce vrei să găsești">${hvMicOk()?'<button type="button" class="hv-mic" data-hvmic aria-label="Dictează">🎤</button>':''}</div><div id="hvac" class="hv-ac"></div></div><div id="hvpanel">${hvPanel()}</div>`}
function hvAc(v){const q=hvN(v);if(q.length<2)return'';const S=hvS(),have=new Set(S.ch.map(hvN)),V=hvVoc(),I=[];V.forEach((d,k)=>{if(have.has(k))return;const a=k.startsWith(q)?0:k.includes(' '+q)?1:-1;if(a>=0)I.push([a,k.length,d])});I.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const R=mnAll().filter(r=>hvN(r.n).split(' ').some(w=>w.startsWith(q))).slice(0,3),ex=I.some(x=>hvN(x[2])===q);
 return`<div class="hv-acl">${ex?'':`<button type="button" data-hvadd="${esc(v.trim())}">＋ „${esc(v.trim())}”</button>`}${I.slice(0,5).map(x=>`<button type="button" data-hvadd="${esc(x[2])}">${(e=>e?e+' ':'')(hvEmo(x[2]))}${esc(x[2])}</button>`).join('')}${R.map(r=>`<button type="button" class="r" data-mnrec="${r.id}">📖 ${esc(r.n)}</button>`).join('')}</div>`}
function hvRefresh(keep){const c=document.getElementById('hvchips'),p=document.getElementById('hvpanel'),q=document.getElementById('hvq'),a=document.getElementById('hvac');if(!c||!p){render();return}
 c.innerHTML=hvChipsH();p.innerHTML=hvPanel();if(q){q.placeholder=hvS().ch.length?'mai adaugă…':'ex. paste, dovlecel, ceapă';if(!keep)q.value=''}if(a)a.innerHTML=q?hvAc(q.value):''}
function hvFlush(){const q=document.getElementById('hvq');if(q&&q.value.trim()){hvAddText(q.value);q.value=''}}
function hvShow(){const S=hvS();if(!S.ch.length){toast('Scrie întâi ce ai');return}HV.res=1;tab='menu';mnV='ret';mnQ='';mnF='';mnCz='';RC.mf='';render();scrollTo(0,0)}
function hvOpen(list,res){if(list){const S=hvS();S.ch=[];list.forEach(hvAdd);save0()}HV.res=res?1:0;tab='menu';mnV='ret';mnQ='';mnF='';mnCz='';RC.mf='';render();scrollTo(0,0);if(!res)setTimeout(()=>{const q=document.getElementById('hvq');if(q)try{q.focus({preventScroll:true})}catch(e){}},120)}
/* ---------- rezultatele ---------- */
function hvCard(x){const{r,hit,miss,opt}=x,ms=miss.length;let ic='';try{ic=rcIco(r)}catch(e){}
 return`<button class="hv-r" data-mnrec="${r.id}" data-hvr="1"><span class="mne">${r.e}</span><span class="hv-rt"><b>${(MN().fav||[]).includes(r.id)?'❤️ ':''}${esc(r.n)}</b><span class="hv-hv">${hit.map(c=>`<span>✓ ${esc(c.t)}</span>`).join('')}${miss.map(i=>`<span class="m">lipsește ${esc(hvLc(i.n))}</span>`).join('')}${opt[0]?`<span class="o">${esc(hvLc(opt[0].n))} · opțional</span>`:''}</span></span><span class="hv-sc ${ms?'o':'ok'}">${ms?'−'+ms:'ai tot'}<small>${rdFmt(r.t)}</small>${ic?`<small>${ic}</small>`:''}</span></button>`}
function hvResV(){const S=hvS(),R=hvRes(),A=R.filter(x=>!x.miss.length),B=R.filter(x=>x.miss.length),G=hvGen(S.ch),rec=S.ch.filter(c=>hvKind(c)).length;
 const showG=G&&rec>=2&&!R.some(x=>x.all&&!x.miss.length);
 const gen=showG?`<div class="hv-gen"><b>✨ Rețeta ta din ${rec===S.ch.length?(rec===2?'amândouă':'toate '+rec):rec+' din ce ai scris'}</b><small>${esc(G.n)} — o fac din ce ai scris${G.unk.length?' (fără '+esc(hvL(G.unk))+')':''}</small><button type="button" data-hvgen>Arată-mi rețeta</button></div>`:'';
 const N=R.length;
 return`${mnSeg()}<div class="hv-rh"><button class="rc-x" data-hvback aria-label="Înapoi">‹</button><b>${N?N+(N===1?' rețetă':' rețete')+' cu ce ai':'Nicio rețetă potrivită'}</b><button type="button" class="hv-ed" data-hvback>✏️ Schimbă</button></div>
 <div class="hv-cl">${hvChipsH()}</div>
 <div class="hv-tr"><button type="button" class="${S.buy?'on':''}" data-hvt="buy">🛒 și unde lipsesc 1–2</button><button type="button" class="${S.post?'on':''}" data-hvt="post">🌿 De post</button></div>
 ${A.length?`<div class="czh">✅ Poți face acum · ${A.length}</div><div class="card hv-rl">${A.map(hvCard).join('')}</div>`:''}
 ${gen}
 ${B.length?`<div class="czh">🛒 Îți lipsește puțin · ${B.length}</div><div class="card hv-rl">${B.map(hvCard).join('')}</div>`:''}
 ${!N&&!showG?`<div class="card empty">Nu am găsit nimic cu ${esc(hvL(S.ch))}.${S.buy?'':' Pornește „și unde lipsesc 1–2”.'} Încearcă să scrii mai puține lucruri sau altfel (ex. „paste” în loc de „penne”).</div>`:''}
 <small class="mu hv-foot">Bife verzi = ai scris că ai. Restul îl verific în stocul tău. Condimentele (busuioc, chili…) sunt opționale.</small>`}
{const _r=mnRetV;mnRetV=function(){if(mnQ||mnF||mnCz||RC.mf)return _r.apply(this,arguments);let S;try{S=hvS()}catch(e){return _r.apply(this,arguments)}
 if(HV.res&&S.ch.length)return hvResV();HV.res=0;const h=_r.apply(this,arguments),X=document.createElement('div');X.innerHTML=h;const q=X.querySelector('#mnq'),c=q&&q.closest('.card');
 if(c)c.outerHTML=hvBox();else{const sg=X.querySelector('.fzseg');if(sg)sg.insertAdjacentHTML('afterend',hvBox());else X.insertAdjacentHTML('afterbegin',hvBox())}return X.innerHTML}}

/* ---------- pagina rețetei deschise din „Ce am?” ---------- */
{const _v=mnRecV;mnRecV=function(){const h=_v.apply(this,arguments),r=mnGet(mnR);if(!r||(HV.from!==r.id&&!r.tmp&&!r.gen))return h;const X=document.createElement('div');X.innerHTML=h;
 if(HV.from===r.id&&hvS().ch.length){const own=hvOwn(r),I=X.querySelectorAll('.rc-i');r.ing.forEach((i,k)=>{const b=I[k];if(!b||!b.classList.contains('ms')||!own(i))return;b.classList.remove('ms');b.classList.add('ok');const s=b.querySelector('small');if(s)s.textContent='✓ ai scris că ai'});
  const hv=r.ing.filter(i=>mnHas(i.n)||own(i)).length,n=r.ing.length,miss=n-hv,t=X.querySelector('[data-rctab="ing"]');if(t)t.textContent='🥕 Ingrediente · '+hv+'/'+n;
  const ls=X.querySelector('.rc-ls'),al=X.querySelector('.rc-all:not(.o)');if(ls)ls.outerHTML=miss?`<button class="rc-ls" data-hvls="${r.id}">🛒 Pune pe listă ce lipsește (${miss})</button>`:'<div class="rc-all">✅ Ai tot ce-ți trebuie</div>';else if(al&&miss)al.outerHTML=`<button class="rc-ls" data-hvls="${r.id}">🛒 Pune pe listă ce lipsește (${miss})</button>`}
 if(r.gen){const cs=X.querySelector('.rc-cs');if(cs)cs.insertAdjacentHTML('afterend',r.tmp?`<div class="hv-gb"><span>✨ Am făcut-o din ce ai scris. <b>Nu e salvată încă.</b></span><button type="button" data-hvkeep>⭐ Păstreaz-o la Rețetele mele</button></div>`:`<div class="hv-gb s"><span>✨ Făcută din ce ai scris · e la <b>Rețetele mele</b></span></div>`);
  const ft=X.querySelector('.rc-ft');if(ft&&r.tmp)ft.insertAdjacentHTML('beforeend','<button class="rc-sq" data-hvkeep aria-label="Păstrează rețeta">⭐</button>')}
 return X.innerHTML}}
/* rețetele „de probă” nesalvate dispar singure când nu mai sunt deschise */
function hvGc(){if(typeof data==='undefined'||!data||!pid)return;const m=MN();if(!m.my||!m.my.some(r=>r.tmp))return;const used=new Set();Object.values(m.plan||{}).forEach(P=>Object.values(P||{}).forEach(e=>{if(e&&e.rid)used.add(e.rid)}));
 let ch=0;for(let k=m.my.length-1;k>=0;k--){const r=m.my[k];if(!r.tmp)continue;if(used.has(r.id)||(CKM&&CKM.rid===r.id)||(mnEd&&mnEd.id===r.id)||(tab==='menu'&&(mnV==='rec'||mnV==='redit')&&mnR===r.id)){if(used.has(r.id)){delete r.tmp;ch=1}continue}m.my.splice(k,1);ch=1}if(ch)save0()}
{const _r=render;render=function(){try{hvGc()}catch(e){}return _r.apply(this,arguments)}}
const hvKeep=(r,q)=>{if(r&&r.tmp){delete r.tmp;save0();if(!q)toast('⭐ Păstrată la Rețetele mele')}};
{const _o=ckmOpen;ckmOpen=function(r){hvKeep(r&&mnGet(r.id),1);return _o.apply(this,arguments)}}
{const _p=rcPlan;rcPlan=function(){hvKeep(mnGet(mnR),1);return _p.apply(this,arguments)}}

/* ---------- clicuri ---------- */
function hvLs(r){const m=MN(),own=hvOwn(r),f=czF(r);let k=0;r.ing.filter(i=>!mnHas(i.n)&&!own(i)).forEach(i=>{const kk=mnN(i.n);delete m.shopHide[kk];if(!m.shopX.some(x=>mnN(x.n)===kk)){m.shopX.push({id:id(),n:i.n,q:scQ(i.q,f),r:i.r,src:r.n});k++}});hvKeep(r,1);save();toast('🛒 '+k+(k===1?' produs':' produse')+' pe listă')}
window.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#hvac button,.hv-sg button');if(b&&document.activeElement&&document.activeElement.id==='hvq')e.preventDefault()},true);
window.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
 const mr=t.closest('[data-mnrec]');if(mr){HV.from=mr.dataset.hvr?mr.dataset.mnrec:null;return}
 if(t.closest('[data-fz="ret"]')){HV.res=0;return}
 const k=t.closest('[data-ckrec],[data-mncook],[data-czgo]');if(k){try{hvKeep(mnGet(mnR),1)}catch(_){}return}
 const cz=t.closest('[data-czls]');if(cz){const r=mnGet(cz.dataset.czls);if(r&&r.tmp)hvKeep(r,1);if(r&&HV.from===r.id&&hvS().ch.length){e.stopImmediatePropagation();e.preventDefault();hvLs(r)}return}
 const ms=t.closest('[data-mesave]');if(ms){if(mnEd&&mnEd.tmp)delete mnEd.tmp;return}
 const tk=t.closest('[data-hvtok]');if(tk&&!t.closest('button')){const q=document.getElementById('hvq');if(q)q.focus();return}
 const b=t.closest('[data-hvx],[data-hvadd],[data-hvt],[data-hvgo],[data-hvclr],[data-hvback],[data-hvgen],[data-hvkeep],[data-hvls],[data-hvmic],[data-hvopen]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();const d=b.dataset,S=hvS(),inBox=!!document.getElementById('hvbox');
 if(d.hvx!=null){S.ch.splice(+d.hvx,1);save0();if(inBox)hvRefresh(1);else{if(!S.ch.length)HV.res=0;render()}return}
 if(d.hvadd!=null){hvAdd(d.hvadd);save0();if(inBox){hvRefresh();const q=document.getElementById('hvq');if(q&&document.activeElement!==q&&b.closest('#hvac'))q.focus()}else render();return}
 if(d.hvt){S[d.hvt]=S[d.hvt]?0:1;save0();if(inBox)hvRefresh(1);else render();return}
 if('hvgo'in d){hvFlush();hvShow();return}
 if('hvclr'in d){S.ch=[];save0();hvRefresh();return}
 if('hvback'in d){HV.res=0;render();scrollTo(0,0);return}
 if('hvopen'in d){hvOpen(null,0);return}
 if('hvgen'in d){const G=hvGen(S.ch);if(!G)return;const m=MN();let r=m.my.find(x=>x.gen&&mnN(x.n)===mnN(G.n));if(!r){m.my.push(G);r=G}save0();mnR=r.id;mnBack='ret';HV.from=r.id;mnV='rec';render();scrollTo(0,0);return}
 if('hvkeep'in d){hvKeep(mnGet(mnR));render();return}
 if(d.hvls){const r=mnGet(d.hvls);if(r)hvLs(r);return}
 if('hvmic'in d){hvMic(b);return}},true);
document.addEventListener('input',e=>{if(e.target.id!=='hvq')return;const q=e.target,v=q.value;
 if(/[,;\n]/.test(v)){const P=v.split(/[,;\n]/),last=P.pop();P.forEach(p=>{if(p.trim())hvSeg(p).forEach(hvAdd)});save0();q.value=last.replace(/^\s+/,'');hvRefresh(1);return}
 if(e.data&&e.data.length>3&&/\s/.test(e.data.trim())){const s=hvSeg(v);if(s.length>=2){s.forEach(hvAdd);save0();q.value='';hvRefresh(1);return}}
 const a=document.getElementById('hvac');if(a)a.innerHTML=hvAc(v)});
document.addEventListener('keydown',e=>{if(e.target.id!=='hvq')return;const q=e.target;
 if(e.key==='Enter'){e.preventDefault();if(q.value.trim()){hvAddText(q.value);q.value='';hvRefresh()}else if(hvS().ch.length){q.blur();hvShow()}return}
 if(e.key==='Backspace'&&!q.value){const S=hvS();if(S.ch.length){S.ch.pop();save0();hvRefresh(1)}}});
function hvMic(b){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast('Folosește 🎤 de pe tastatură');return}if(b.classList.contains('on'))return;
 let rec;try{rec=new SR()}catch(e){toast('Folosește 🎤 de pe tastatură');return}rec.lang='ro-RO';rec.interimResults=false;rec.maxAlternatives=1;b.classList.add('on');
 rec.onresult=e=>{const t=e.results&&e.results[0]&&e.results[0][0]?e.results[0][0].transcript:'';if(t){hvAddText(t);hvRefresh()}};
 rec.onerror=e=>{toast(e&&e.error==='not-allowed'?'Microfonul nu e permis aici — folosește 🎤 de pe tastatură':'Nu te-am auzit. Mai încearcă sau scrie.')};
 rec.onend=()=>{const x=document.querySelector('[data-hvmic]');if(x)x.classList.remove('on')};try{rec.start()}catch(e){b.classList.remove('on');toast('Folosește 🎤 de pe tastatură')}}

/* ---------- intrări: Azi, Toate, stoc ---------- */
fzIdeasV=(_f=>function(d){if(fzIdea)return _f.apply(this,arguments);return`<div class="hv-azi"><button class="btn s w fzidb" data-fzidea="1">💡 Propune-mi ce să gătesc</button><button class="btn s w hv-azb" data-hvopen>🥕 Am niște ingrediente — ce gătesc?</button></div>`})(fzIdeasV);
{const _g=window.AGENDA_GO;window.AGENDA_GO=k=>{if(k==='cook'){_g('recipes');setTimeout(()=>{HV.res=0;render();scrollTo(0,0)},200);return}if(typeof k==='string'&&k.startsWith('cook:')){_g('recipes');setTimeout(()=>hvOpen(k.slice(5).split(','),1),200);return}return _g(k)}}

/* ===== src/look40.js ===== */
/* V7.40.0: Sănătate în design nou — scor cu inel, carduri albe cu iconiță colorată, tensiunea pe 7 zile cu linie netedă, iconițe după alegerea din Aspect */
const lkIc=e=>window.AMLook?AMLook.ic(e):e;
function lkLine(v,w,h,col){if(v.length<2)return'';const mx=Math.max(...v)+6,mn=Math.min(...v)-6,X=i=>(i*w/(v.length-1)),Y=x=>h-3-(x-mn)/((mx-mn)||1)*(h-6);let d=`M${X(0).toFixed(1)},${Y(v[0]).toFixed(1)}`;for(let i=1;i<v.length;i++){const cx=((X(i-1)+X(i))/2).toFixed(1);d+=` C${cx},${Y(v[i-1]).toFixed(1)} ${cx},${Y(v[i]).toFixed(1)} ${X(i).toFixed(1)},${Y(v[i]).toFixed(1)}`}
 return`<svg class="lkspk" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L${w},${h} L0,${h} Z" fill="${col}" opacity=".12"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`}
function lkRing(p,tx,col){const r=30,c=2*Math.PI*r,q=Math.max(0,Math.min(100,p));return`<svg class="lkring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="7"/><circle cx="36" cy="36" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c*q/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 36 36)"/><text x="36" y="38" text-anchor="middle" dominant-baseline="middle" font-size="19" font-weight="800" fill="currentColor">${tx}</text></svg>`}
{const f=V.home;V.home=function(){const h=f.apply(this,arguments);if(!P())return h;try{const D=document.createElement('div');D.innerHTML=h;
 const sh=D.querySelector('.shh');if(sh){let S=null;try{S=healthScore(pid)}catch(e){}if(S&&S.score!=null){const k=S.score>=70?'ok':S.score>=50?'mid':'bad',col={ok:'#16a34a',mid:'#d97706',bad:'#e11d48'}[k];sh.classList.add('s40','s40-'+k);const h2=sh.querySelector('h2');if(h2){const lb=h2.textContent.split('·').slice(1).join('·').trim();h2.innerHTML=`<em>Scorul de azi</em>${esc(lb||'')}`}sh.insertAdjacentHTML('afterbegin',`<span class="lkrw" style="color:${col}">${lkRing(S.score,S.score,col)}</span>`)}}
 const t1=D.querySelector('.shw .s1');if(t1){let a=[];try{a=pbp(pid).slice(-7)}catch(e){}const sp=t1.querySelector('.shs');if(sp&&a.length>1)sp.outerHTML=lkLine(a.map(x=>x.sys),220,54,'#e11d48')}
 D.querySelectorAll('.shw .tile>small').forEach(s=>{const m=/^(\S+)\s+(.*)$/.exec(s.textContent);if(m)s.innerHTML=`<i>${lkIc(m[1])}</i>${esc(m[2])}`});
 D.querySelectorAll('.shq i').forEach(i=>{i.innerHTML=lkIc(i.textContent.trim())});
 return D.innerHTML}catch(e){console.error(e);return h}}}

/* ===== src/main.js ===== */
/* Tensiunea Mea · evenimente, formulare, export, pornire */
let _rd=false,_rq=false;
function render(){if(_rd){_rq=true;return}_rd=true;try{renderNow()}finally{_rd=false}if(_rq){_rq=false;render()}}
function renderNow(){const g=tab==='hist'?'add':tab;$('nav').innerHTML=NAV.map(([k,n])=>`<button class="nb ${g===k?'on':''}" data-go="${k}"><span class="nic">${ICON[k]}</span>${n}</button>`).join('');
 $('back').hidden=g==='home';$('burger').hidden=g!=='home';document.querySelectorAll('.hb').forEach(h=>{h.innerHTML=ICON[h.dataset.go];h.classList.toggle('on',g===h.dataset.go)});
 $('title').textContent=(NAV.find(n=>n[0]===g)||[0,g==='menu'?'Mâncare și meniu':''])[1];if(window.parent!==window&&g==='home')$('title').textContent='Sănătate';const ps=$('psel');ps.innerHTML=data.patients.map(p=>`<option value="${p.id}"${p.id===pid?' selected':''}>${esc(pname(p))}</option>`).join('');ps.hidden=data.patients.length<1;
 document.querySelector('header .btn').hidden=document.querySelector('.fab').hidden=!P();$('hsub').textContent=subT(g);$('view').innerHTML=P()&&hubs[hubK(tab)]&&HUB[hubK(tab)]?HUB[hubK(tab)]():V[tab]();document.body.classList.remove('open');hydrate()}
const num=v=>v===''||v==null?null:Number(v),
bpFields=x=>[{n:'sys',l:'Sistolică',t:'number',v:x.sys,req:1,im:'numeric'},{n:'dia',l:'Diastolică',t:'number',v:x.dia,req:1,im:'numeric'},{n:'pulse',l:'Puls',t:'number',v:x.pulse||'',im:'numeric'},{n:'date',l:'Data',t:'date',v:x.date,req:1},{n:'time',l:'Ora',t:'time',v:x.time,req:1},{n:'arm',l:'Braț',t:'select',v:x.arm,o:[['st','Stâng'],['dr','Drept']]},{n:'pos',l:'Poziție',t:'select',v:x.pos,o:[['sed','Șezând'],['cul','Culcat'],['pic','În picioare']]},{n:'tags',l:'Context',t:'tags',v:x.tags||[]},{n:'note',l:'Notă',v:x.note||'',w:1}];
function bpOk(v){const s=+v.sys,d=+v.dia,p=v.pulse===''||v.pulse==null?null:+v.pulse;if(!(s>=50&&s<=300&&d>=30&&d<=200)){alert('Valori nerealiste. Sistolica trebuie să fie 50–300 și diastolica 30–200.');return false}if(s<=d){alert('Sistolica (mare) trebuie să fie mai mare decât diastolica (mică).');return false}if(p!=null&&!(p>=20&&p<=250)){alert('Pulsul trebuie să fie între 20 și 250.');return false}return true}
const bpObj=v=>({sys:+v.sys,dia:+v.dia,pulse:v.pulse?+v.pulse:null,date:v.date,time:v.time,arm:v.arm,pos:v.pos,note:(v.note||'').trim()});
function medForm(m){const o=m||{};ask(m?'Editează medicamentul':'Medicament nou',[{n:'name',l:'Denumire',v:o.name||'',req:1,w:1,ph:'ex. Amlodipină'},{n:'dose',l:'Doză',v:o.dose||'',ph:'ex. 5 mg'},{n:'prn',l:'Doză la nevoie (fără ore fixe)',t:'check',v:o.prn},{n:'times',l:'Ore (până la 6)',t:'times',v:o.times||['08:00']},{n:'days',l:'Zile',t:'days',v:o.days&&o.days.length?o.days:null},{n:'start',l:'Începe la',t:'date',v:o.start||today()},{n:'end',l:'Se oprește la (opțional)',t:'date',v:o.end||''},{n:'stock',l:'Pastile rămase (opțional, scade singură la bifare)',t:'number',v:o.stock??'',im:'numeric',min:0},{n:'note',l:'Notă',v:o.note||'',w:1}],v=>{
 if(!v.name.trim())return false;if(!v.prn&&!v.times.length){alert('Alege cel puțin o oră sau bifează „la nevoie”.');return false}if(v.end&&v.end<v.start){alert('Data de oprire este înaintea datei de început.');return false}
 const t=today(),days=v.days.length===7||!v.days.length?[]:v.days,times=v.prn?[]:v.times,x=m||{id:id(),pid};const ch=!m||JSON.stringify(x.times)!==JSON.stringify(times)||x.start!==v.start;
 Object.assign(x,{name:v.name.trim(),dose:v.dose.trim(),prn:!!v.prn,times,days,start:v.start,end:v.end||'',note:v.note.trim(),stock:v.stock===''||v.stock==null?null:Math.max(0,+v.stock)});if(ch)x.from=v.start<t?v.start+'T00:00':t+'T'+nowT();if(!m)data.meds.push(x);save()})}
function icsText(){const p=P(),t=today(),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sanatate//RO','CALSCALE:GREGORIAN'],z=s=>s.replace(/-/g,''),dt=(d,h)=>z(d)+'T'+h.replace(':','')+'00',BD=['SU','MO','TU','WE','TH','FR','SA'];
 const ev=(sum,h,days,start,end,desc)=>{let d=start>t?start:t;for(let i=0;i<7&&days.length&&!days.includes(dow(d));i++)d=addD(d,1);
  L.push('BEGIN:VEVENT','UID:'+id()+'@tensiunea-mea','DTSTAMP:'+z(t)+'T000000','DTSTART:'+dt(d,h),'DTEND:'+dt(d,hm(mins(h)+10)),'RRULE:FREQ='+(days.length?'WEEKLY;BYDAY='+days.map(i=>BD[i]).join(','):'DAILY')+(end?';UNTIL='+z(end)+'T235959':''),'SUMMARY:'+sum,'DESCRIPTION:'+desc,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+sum,'END:VALARM','END:VEVENT')};
 data.meds.filter(m=>m.pid===pid&&!m.prn&&(!m.end||m.end>=t)).forEach(m=>(m.times||[]).forEach(h=>ev('💊 '+m.name+' '+(m.dose||'')+' ('+p.name+')',h,m.days||[],m.start||t,m.end,'Pastilă programată')));
 const one=(sum,d,h,desc)=>{if(!d||d<t)return;h=h||'09:00';L.push('BEGIN:VEVENT','UID:'+id()+'@tensiunea-mea','DTSTAMP:'+z(t)+'T000000','DTSTART:'+dt(d,h),'DTEND:'+dt(d,hm(mins(h)+60)),'SUMMARY:'+sum,'DESCRIPTION:'+desc,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:'+sum,'END:VALARM','BEGIN:VALARM','TRIGGER:-PT1H','ACTION:DISPLAY','DESCRIPTION:'+sum,'END:VALARM','END:VEVENT')};
 data.docs.filter(x=>x.pid===pid&&x.appt).forEach(x=>one('🏥 Programare '+(x.spec||x.title)+' ('+pname(p)+')',x.appt,x.apptT,x.title));
 data.visits.filter(x=>x.pid===pid&&x.next).forEach(x=>one('🩺 Control '+(x.spec||x.doctor||'')+' ('+pname(p)+')',x.next,'09:00','Control recomandat'));
 data.prev.filter(x=>x.pid===pid).forEach(x=>{const n=pnext(x);if(n)one((PK[x.kind]||'🛡️')+' '+x.name+' ('+pname(p)+')',n,'09:00',x.note||'Memento prevenție')});
 data.appts.filter(x=>x.pid===pid&&!x.done).forEach(x=>one((AK[x.kind]||AK.alta)[0]+' '+x.title+' ('+pname(p)+')',x.date,x.time,[x.place,x.doctor,x.note].filter(Boolean).join(' · ')||'Programare'));
 data.visits.filter(x=>x.pid===pid&&x.planned).forEach(x=>one('👨‍⚕️ Vizită '+(x.spec||x.doctor||'medic')+' ('+pname(p)+')',x.date,x.time||'09:00',x.qs||'Vizită la medic'));
 (p.remind||[]).forEach(h=>ev('❤️ Măsoară tensiunea ('+p.name+')',h,[],t,'','Măsurare tensiune'));L.push('END:VCALENDAR');return L.join('\r\n')}
function validate(j){if(!j||typeof j!=='object'||Array.isArray(j))return{err:'Fișierul nu este un backup Sănătate.'};if(!Array.isArray(j.patients))return{err:'Lipsește lista de pacienți. Nu este un backup Sănătate.'};
 const ids=new Set(j.patients.filter(p=>p&&p.id).map(p=>p.id));let bad=0;const g=(k,f)=>(Array.isArray(j[k])?j[k]:[]).filter(x=>{const ok=x&&typeof x==='object'&&x.id&&ids.has(x.pid)&&f(x);if(!ok)bad++;return ok});
 const out={...j,patients:j.patients.filter(p=>p&&p.id&&typeof p.name==='string'),bp:g('bp',x=>Number.isFinite(+x.sys)&&Number.isFinite(+x.dia)&&/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')),meds:g('meds',x=>typeof x.name==='string'),intakes:g('intakes',x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')),vit:g('vit',x=>Number.isFinite(+x.v)),life:g('life',x=>typeof x.k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')),dx:g('dx',x=>typeof x.name==='string'),labs:g('labs',x=>Number.isFinite(+x.v)&&typeof x.t==='string'),docs:g('docs',x=>Array.isArray(x.files)),visits:g('visits',x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date||'')),prev:g('prev',x=>typeof x.name==='string'),appts:g('appts',x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date||''))};return{out,bad}}
function mergeFile(j){if(!P())return alert('Creează mai întâi un profil.');const K=['labs','dx','visits','prev','appts'],cnt=K.map(k=>[k,(Array.isArray(j[k])?j[k]:[]).filter(x=>x&&x.id&&!data[k].some(y=>y.id===x.id)).length]),tot=cnt.reduce((a,b)=>a+b[1],0);
 if(!tot)return alert('Datele din acest fișier sunt deja în aplicație.');
 if(!confirm(`Adaug în profilul „${pname(P())}”:\n${cnt.filter(c=>c[1]).map(c=>'• '+({labs:'analize',dx:'diagnostice',visits:'consultații',prev:'prevenție',appts:'programări'})[c[0]]+': '+c[1]).join('\n')}\n\nNu se șterge și nu se înlocuiește nimic din ce ai deja.`))return;
 K.forEach(k=>(Array.isArray(j[k])?j[k]:[]).forEach(x=>{if(x&&x.id&&!data[k].some(y=>y.id===x.id))data[k].push({...x,pid})}));save();toast(`${tot} înregistrări adăugate`);render()}
function importFile(f){if(!f)return;const r=new FileReader();r.onload=()=>{let j;try{j=JSON.parse(r.result)}catch{return alert('Fișierul nu este JSON valid.')}if(j&&j.__merge)return mergeFile(j);const v=validate(j);if(v.err)return alert(v.err);const o=v.out,files=Array.isArray(j.__files)?j.__files:[];delete o.__files;
 if(confirm(`Backup: ${o.patients.length} pacienți, ${o.bp.length} măsurători, ${o.meds.length} medicamente.\nÎn aplicație acum: ${data.patients.length} pacienți, ${data.bp.length} măsurători.${files.length?`\n${files.length} fișiere (poze/documente) vor fi restaurate.`:''}${v.bad?`\n⚠ ${v.bad} înregistrări invalide vor fi ignorate.`:''}\n\nÎnlocuiești datele curente? Se creează automat un instantaneu de siguranță.`))(async()=>{if(files.length)await Files.importAll(files);await Store.replace(o)})().then(()=>location.reload()).catch(e=>alert('Importul a eșuat: '+e.message))};r.readAsText(f)}
const slotOf=k=>{const[mid,t,d]=k.split('|'),m=data.meds.find(x=>x.id===mid);return m?{m,d,t}:null};
function preview(){const f=$('bf');if(!f)return;const s=+f.sys.value,d=+f.dia.value,pv=$('pv');if(!s||!d){pv.className='w pv';pv.textContent='Introdu valorile ca să vezi încadrarea.';return}if(s<=d||s<50||d<30){pv.className='w pv';pv.textContent='Verifică valorile introduse.';return}const c=catOf(s,d);pv.className='w pv on';pv.style.setProperty('--pc',c.c);pv.innerHTML=`<b>${c.n}</b><span>${c.d}</span>${s>=180||d>=120?`<em>${CRISIS}</em>`:''}`}
document.addEventListener('click',e=>{if(e.target.id==='scrim'){document.body.classList.remove('open');return}const t=e.target.closest('button,[data-go]');if(!t)return;if(t.id==='back'){tab='home';render();scrollTo(0,0);return}if(t.id==='burger'){document.body.classList.toggle('open');return}const d=t.dataset,fail=e=>alert('Nu a mers: '+(e.message||e)),sn=snapData();
 if(d.quick){quickSheet()}else if(t.id==='theme'||t.id==='theme2'){document.body.classList.toggle('dark');try{localStorage.setItem('tm-theme',document.body.classList.contains('dark')?'d':'l')}catch{}}
 else if(d.go){tab=d.go;if(d.dt)dosTab=d.dt;if(d.rt)R.tab=d.rt;if(d.lt)lifeTab=d.lt;render();scrollTo(0,0)}
 else if(d.take){const s=slotOf(d.take);if(s){setIntake(s,'taken');save()}}else if(d.skip){const s=slotOf(d.skip);if(s){setIntake(s,'skipped');save()}}else if(d.unset){const s=slotOf(d.unset);if(s){setIntake(s,null);save()}}
 else if(d.prn){const m=data.meds.find(x=>x.id===d.prn);if(!m)return;ask('La nevoie: '+m.name,[{n:'c',l:`Cantitate luată (număr de unități${m.dose?', doza ta: '+m.dose:''})`,t:'number',step:'any',v:1,req:1,im:'decimal',min:.25,max:20,w:1},{n:'d',l:'Data',t:'date',v:today(),req:1},{n:'tm',l:'Ora',t:'time',v:nowT()},{n:'note',l:'Motiv / notă',v:'',w:1}],v=>{const c=+v.c;if(!(c>0))return false;if(v.d>today()){alert('Data nu poate fi în viitor.');return false}data.intakes.push({id:id(),pid,medId:m.id,date:v.d,slot:null,at:v.tm||nowT(),status:'taken',prn:true,qty:c,note:(v.note||'').trim()});if(m.stock!=null)m.stock=Math.max(0,+(m.stock-c).toFixed(2));save();toast(m.name+' · '+c+' notat la '+(v.tm||nowT()))},'Notează')}
 else if(d.hm){histMode=d.hm;render()}else if(d.hd!==undefined){histDays=+d.hd;render()}
 else if(d.pd!==undefined){planDate=d.pd==='0'?today():addD(planDate,+d.pd);render()}
 else if(d.rt){R.tab=d.rt;render()}else if(d.rd!==undefined){R.days=+d.rd;render()}
 else if(d.ebp){const x=data.bp.find(y=>y.id===d.ebp);ask('Editează măsurătoarea',bpFields(x),v=>{if(!bpOk(v))return false;Object.assign(x,bpObj(v));x.tags=TAGS.map(t=>t[0]).filter(k=>v['tg_'+k]!==undefined);save()})}
 else if(d.dbp){const x=data.bp.find(y=>y.id===d.dbp);if(!confirm(`Ștergi măsurătoarea ${x.sys}/${x.dia} din ${fmtD(x.date)} ${x.time}?`))return;data.bp=data.bp.filter(y=>y!==x);save();toast('Măsurătoare ștearsă',()=>restoreData(sn))}
 else if(d.din){data.intakes=data.intakes.filter(i=>i.id!==d.din);save();toast('Înregistrare ștearsă',()=>restoreData(sn))}
 else if(d.med)medForm(d.med==='new'?null:data.meds.find(m=>m.id===d.med));
 else if(d.dmed){const m=data.meds.find(x=>x.id===d.dmed);if(!confirm(`Ștergi „${m.name}” și toate bifările lui? Pentru a-l opri doar, editează-l și setează data de oprire.`))return;data.meds=data.meds.filter(x=>x!==m);data.intakes=data.intakes.filter(i=>i.medId!==m.id);save();toast('Medicament șters',()=>restoreData(sn))}

 else if(d.dpat){const p=P(d.dpat);if(!confirm(`Ștergi pacientul „${p.name}” cu toate măsurătorile, pastilele, analizele, documentele și pozele lui? Pozele se șterg definitiv; restul se poate anula imediat după.`))return;Files.remove(data.docs.filter(x=>x.pid===p.id).flatMap(x=>(x.files||[]).map(f=>f.id)));data.patients=data.patients.filter(x=>x!==p);['bp','meds','intakes','vit','life','dx','labs','docs','visits','prev','appts'].forEach(k=>data[k]=(data[k]||[]).filter(x=>x.pid!==p.id));if(pid===p.id)setPid(data.patients[0]?.id||null);save();toast('Pacient șters',()=>restoreData(sn))}
 else if(d.ics){if(!data.meds.some(m=>m.pid===pid&&!m.prn)&&!(P().remind||[]).length)return alert('Nu ai medicamente cu ore sau ore de memento pentru măsurare.');dl('memento-'+P().name.replace(/\W+/g,'-')+'.ics',icsText(),'text/calendar')}
 else if(d.pdf){const em=d.pdf==='emerg',b0=t.textContent;t.disabled=true;t.textContent='Se creează…';(async()=>{try{const[f,to]=rng(),blob=em?await buildEmergency():await buildReport(repSel(),f,to),nm=(em?'fisa-urgenta-':'raport-')+pname(P()).replace(/\W+/g,'-')+'-'+today()+'.pdf';lastPdf={blob,name:nm,pid};if(em)dl(nm,blob,'application/pdf');else{render();toast('Raport creat')}}catch(e){alert('PDF nereușit: '+(e.message||e))}finally{t.disabled=false;t.textContent=b0}})()}
 else if(d.pdfs&&lastPdf){if(d.pdfs==='dl')dl(lastPdf.name,lastPdf.blob,'application/pdf');else{const file=new File([lastPdf.blob],lastPdf.name,{type:'application/pdf'});(async()=>{try{if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:lastPdf.name});else dl(lastPdf.name,lastPdf.blob,'application/pdf')}catch(e){if(e&&e.name!=='AbortError')dl(lastPdf.name,lastPdf.blob,'application/pdf')}})()}}
 else if(d.rsall!==undefined){const on=d.rsall==='1';data.settings.rep=Object.fromEntries(REPS.map(([k])=>[k,on?true:['pat','bp','meds','adh'].includes(k)]));save()}
 else if(d.act==='print')print();else if(d.act==='backupfull')saveBackup(true);else if(d.act==='backup')saveBackup(false)
 else if(d.act==='csvbp'){const[f,to]=rng();dl('tensiune-'+P().name+'-'+today()+'.csv','﻿'+['Data;Ora;Sistolica;Diastolica;Puls;Incadrare;Brat;Pozitie;Nota',...pbp(pid,f,to).map(x=>[x.date,x.time,x.sys,x.dia,x.pulse||'',catOf(x.sys,x.dia).n,ARM[x.arm]||'',POS[x.pos]||'',x.note||''].map(csvq).join(';'))].join('\r\n'),'text/csv')}
 else if(d.act==='csvin'){const[f,to]=rng();dl('pastile-'+P().name+'-'+today()+'.csv','﻿'+['Data;Medicament;Doza;Ora programata;Ora luarii;Stare',...data.intakes.filter(i=>i.pid===pid&&i.date>=f&&i.date<=to).sort((a,b)=>a.date.localeCompare(b.date)).map(i=>{const m=data.meds.find(x=>x.id===i.medId)||{};return[i.date,m.name||'',m.dose||'',i.slot||'la nevoie',i.at||'',i.status==='taken'?'luata':'sarita'].map(csvq).join(';')})].join('\r\n'),'text/csv')}
 else if(d.snap){if(confirm('Restaurezi acest instantaneu? Datele curente se salvează întâi într-un instantaneu nou.'))Store.restore(d.snap).then(()=>location.reload()).catch(fail)}
 else if(d.sec==='pass')ask('Activează parola',[{n:'p1',l:'Parolă (minim 6 caractere)',t:'password'},{n:'p2',l:'Repetă parola',t:'password'}],v=>{if(v.p1.length<6){alert('Parola are minim 6 caractere.');return false}if(v.p1!==v.p2){alert('Parolele nu coincid.');return false}if(!confirm('Datele vor fi criptate. Dacă uiți parola, le poți recupera doar din backup JSON. Ai făcut backup?'))return false;stor=null;Store.enablePass(v.p1).then(()=>{toast('Parola a fost activată');render()}).catch(fail)})
 else if(d.sec==='face')ask('Activează Face ID',[{n:'p1',l:'Parolă de rezervă (minim 6 caractere)',t:'password'},{n:'p2',l:'Repetă parola',t:'password'}],v=>{if(v.p1.length<6){alert('Parola are minim 6 caractere.');return false}if(v.p1!==v.p2){alert('Parolele nu coincid.');return false}Store.enableFace(v.p1).then(()=>{toast('Face ID activat');render()}).catch(fail)})
 else if(d.sec==='chg')ask('Schimbă parola',[{n:'o',l:'Parola actuală',t:'password'},{n:'p1',l:'Parola nouă (minim 6)',t:'password'},{n:'p2',l:'Repetă parola nouă',t:'password'}],v=>{if(v.p1.length<6||v.p1!==v.p2){alert('Parola nouă trebuie să aibă minim 6 caractere și să coincidă.');return false}Store.changePass(v.o,v.p1).then(()=>toast('Parola a fost schimbată')).catch(fail)})
 else if(d.sec==='off'){if(confirm('Dezactivezi blocarea? Datele vor fi stocate necriptat.'))Store.disable().then(()=>{toast('Blocare dezactivată');render()}).catch(fail)}
 else if(d.sec==='lock')void Store.lock();
 else if(d.sec==='health')Store.health().then(r=>{healthRes=r;render()}).catch(fail);
 else if(d.sec==='persist')Store.persist().then(ok=>{stor=null;toast(ok?'Stocare persistentă activată':'Browserul nu a acordat stocare persistentă');render()})});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.rs){data.settings.rep={...repSel(),[e.target.dataset.rs]:e.target.checked};Store.save(data).catch(()=>{});return}const i=e.target.id;if(i==='psel'){setPid(e.target.value);render()}else if(i==='lockafter')Store.setLockAfter(+e.target.value).then(()=>toast('Salvat'));else if(i==='imp'){importFile(e.target.files[0]);e.target.value=''}else if(i==='rf'){R.from=e.target.value||R.from;render()}else if(i==='rt'){R.to=e.target.value||R.to;render()}});
document.addEventListener('input',e=>{if(e.target.closest('#bf'))preview();if(e.target.id==='dq'){docQ=e.target.value;const p=e.target.selectionStart;render();const i=$('dq');if(i){i.focus();i.setSelectionRange(p,p)}}});
document.addEventListener('submit',e=>{const f=e.target.id;if(f!=='pf'&&f!=='bf')return;e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
 if(f==='pf'){if(!(v.first||'').trim())return;const p={id:id()};savePat(p,{...v,times:[]});data.patients.push(p);setPid(p.id);save()}
 else{if(!bpOk(v))return;const x={id:id(),pid,...bpObj(v),tags:TAGS.map(t=>t[0]).filter(k=>('tg_'+k) in v)};
  if(v.sys2||v.dia2){const w={sys:v.sys2,dia:v.dia2,pulse:v.pulse2};if(!w.sys||!w.dia)return alert('Completează ambele valori ale celei de-a doua măsurători sau lasă-le goale.');if(!bpOk(w))return;const p2=+w.pulse||null;x.note=(x.note?x.note+' · ':'')+`medie din ${v.sys}/${v.dia} și ${w.sys}/${w.dia}`;x.sys=r0((x.sys+ +w.sys)/2);x.dia=r0((x.dia+ +w.dia)/2);x.pulse=x.pulse&&p2?r0((x.pulse+p2)/2):x.pulse||p2}
  data.bp.push(x);tab='home';save();toast(`Salvat: ${x.sys}/${x.dia} · ${catOf(x.sys,x.dia).n}`);if(isCrisis(x))setTimeout(()=>alert(CRISIS),200)}});
try{if(!window.AMTheme&&localStorage.getItem('tm-theme')==='d')document.body.classList.add('dark')}catch{}
if(Store.notes().length)setTimeout(()=>toast('⚠ '+Store.notes()[0]),600);
render();window.__booted=true;try{parent!==window&&parent.postMessage({agenda:'ready'},'*')}catch(e){}document.getElementById('splash')?.remove();window.__bmDown&&window.__bmDown();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
