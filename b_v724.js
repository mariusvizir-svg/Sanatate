/* V7.24.0: Împrumut lângă Cheltuială/Venit + închidere rapidă */
(()=>{
const lrem=l=>Math.max(0,val(l.amount-sum(data.transactions.filter(t=>t.loanId===l.id&&(t.type==='loan_repay'||t.type==='loan_collect')),t=>t.amount))),
 dd=d=>d?d.slice(8)+'.'+d.slice(5,7):'',pers=()=>{const m={};(data.loans||[]).forEach(l=>{const p=(l.person||l.name||'').trim();if(p)m[p]=(m[p]||0)+1});return Object.keys(m).sort((a,b)=>m[b]-m[a])};
let lnDir='lent';
const tabs=()=>`<div class="seg" id="seg">${['expense','income','loan','debt','transfer'].map(t=>`<button class="${entry===t?'on':''}" data-type="${t}">${t==='loan'?'🤝 Împrumut':TYPES[t]}</button>`).join('')}</div>`;
function loanV(){const P=pers(),O=(data.loans||[]).map(l=>({l,r:lrem(l)})).filter(x=>x.r>0.004).sort((a,b)=>(b.l.date||'').localeCompare(a.l.date||''));
 return`<div class="card lnc">${tabs()}<form id="lnf" autocomplete="off">
 <span class="lnl">Ce s-a întâmplat</span><div class="lntg"><button type="button" data-lnd="lent" class="${lnDir==='lent'?'on':''}">📤 Am dat bani<small>cineva îmi datorează</small></button><button type="button" data-lnd="borrowed" class="${lnDir==='borrowed'?'on':''}">📥 Am primit bani<small>datorez eu</small></button></div>
 <label>Persoana<input name="person" list="lnpl" maxlength="60" placeholder="ex. Razvan" required><datalist id="lnpl">${P.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
 ${P.length?`<div class="shpk w">${P.slice(0,8).map(x=>`<button type="button" class="shpc" data-lnp="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}
 <label>Sumă<input name="amount" inputmode="decimal" placeholder="0,00" required></label>
 <span class="lnl">${lnDir==='lent'?'Din contul':'În contul'}</span><div class="lntg"><button type="button" data-lna="Numerar" class="on">💵 Numerar</button><button type="button" data-lna="Card">💳 Card</button></div><input type="hidden" name="account" value="Numerar">
 <label>Data<input type="date" name="date" value="${today()}"></label>
 <label>${lnDir==='lent'?'Când ți-i dă înapoi':'Când trebuie să-i dai înapoi'} (opțional)<input type="date" name="due"></label>
 <label>Notă<input name="note" maxlength="80" placeholder="opțional"></label>
 <div class="lninf">Nu intră la cheltuieli sau venituri — doar ${lnDir==='lent'?'scade din':'adaugă în'} cont și apare la Împrumuturi.</div>
 <button class="btn w" type="submit">Salvează</button></form></div>
 ${O.length?`<div class="card"><h2>Împrumuturi deschise</h2>${O.map(({l,r})=>{const b=l.direction==='borrowed';return`<div class="row"><div>👤 ${esc(l.person||l.name)}<small>${b?'datorezi tu':'îți datorează'} · din ${dd(l.date)}${l.due?' · până pe '+dd(l.due):''}</small></div><div style="text-align:right"><b class="${b?'er':'ok'}">${money(r)}</b> <button class="btn s m" data-lp="${esc(l.id)}">${b?'I-am dat':'Mi-a dat'}</button></div></div>`}).join('')}<small class="mu">„Mi-a dat” / „I-am dat” — poți pune și o sumă parțială.</small></div>`:''}`}
const _a=V.add;V.add=function(){if(entry==='loan')return loanV();const h=_a.apply(this,arguments);const i=h.indexOf('<div class="seg" id="seg">');if(i<0)return h;const j=h.indexOf('</div>',i);return h.slice(0,i)+tabs()+h.slice(j+6)};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lnd],[data-lna],[data-lnp]');if(!b)return;e.preventDefault();const f=document.getElementById('lnf');
 if(b.dataset.lnd){const keep=f?Object.fromEntries(new FormData(f)):{};lnDir=b.dataset.lnd;render();const g=document.getElementById('lnf');if(g)['person','amount','note','date','due'].forEach(k=>{if(keep[k])g.elements[k].value=keep[k]});return}
 if(b.dataset.lna&&f){f.elements.account.value=b.dataset.lna;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));return}
 if(b.dataset.lnp&&f){f.elements.person.value=b.dataset.lnp;b.parentNode.querySelectorAll('.shpc').forEach(x=>x.classList.toggle('on',x===b))}});
document.addEventListener('submit',e=>{if(e.target.id!=='lnf')return;e.preventDefault();e.stopImmediatePropagation();const v=Object.fromEntries(new FormData(e.target)),n=val(v.amount),p=(v.person||'').trim();if(!(n>0)||!p){toast('Completează persoana și suma');return}
 const lid=id(),dt=v.date||today();data.loans.push({id:lid,direction:lnDir,person:p,amount:n,date:dt,due:v.due||'',note:(v.note||'').trim()});
 data.transactions.push({id:id(),created:Date.now(),date:dt,type:lnDir==='borrowed'?'loan_received':'loan_lent',amount:n,account:v.account||'Numerar',loanId:lid,category:'',debtId:'',to:'',note:(lnDir==='borrowed'?'Împrumut de la ':'Împrumut dat lui ')+p});
 save();toast(lnDir==='borrowed'?'📥 Datorezi '+money(n)+' lui '+p:'📤 '+p+' îți datorează '+money(n));render()},true);
const _g=window.AGENDA_GO;window.AGENDA_GO=k=>{if(k==='loan'){tab='add';entry='loan';render();scrollTo(0,0);return}return _g(k)};
})();
