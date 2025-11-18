const el = (id)=>document.getElementById(id);
function getSession(){ try { return JSON.parse(localStorage.getItem('civic_session')||'null'); } catch(e){ return null; } }
function ensureSubSession(){ const s = getSession(); if(!s || s.role!=='subadmin'){ window.location.href='Index.html'; } return s; }
const session = ensureSubSession();

function getReports(){ try { return JSON.parse(localStorage.getItem('civic_reports')||'[]'); } catch(e){ return [] } }
function setReports(arr){ localStorage.setItem('civic_reports', JSON.stringify(arr)); }
function getPublic(){ try { return JSON.parse(localStorage.getItem('civic_public')||'[]'); } catch(e){ return [] } }
function setPublic(arr){ localStorage.setItem('civic_public', JSON.stringify(arr)); }

function render(){
  const s = el('searchText').value.toLowerCase();
  const fc = el('filterCategory').value; const fs = el('filterStatus').value;
  let items = getReports().filter(r=>r.assignedTo===session.userId);
  if(fc) items = items.filter(r=>r.category===fc);
  if(fs) items = items.filter(r=>r.status===fs);
  if(s) items = items.filter(r=>{ if(!r.encrypted && r.details){ const t=(r.details.title||'')+' '+(r.details.description||''); return t.toLowerCase().includes(s);} return false; });
  items.sort((a,b)=>b.ts-a.ts);
  const root = el('list'); root.innerHTML='';
  for(const r of items){
    const w = document.createElement('div'); w.className='item';
    const h = document.createElement('h4'); h.textContent = (!r.encrypted && r.details && r.details.title) ? r.details.title : (r.category+" • "+new Date(r.ts).toLocaleString()); w.appendChild(h);
    const m = document.createElement('div'); m.className='meta'; m.innerHTML = `<span>${r.category}</span><span>Severity ${r.severity}</span><span>${new Date(r.ts).toLocaleString()}</span><span>Status ${r.status}</span>`; w.appendChild(m);
    const body = document.createElement('div'); body.style.marginTop='6px';
    if(!r.encrypted && r.details){
      const p=document.createElement('p'); p.style.fontSize='13px'; p.style.color='#cbd5e1'; p.textContent=r.details.description||''; body.appendChild(p);
      if(r.details.locationNote){ const loc=document.createElement('p'); loc.style.fontSize='12px'; loc.style.color='#9ca3af'; loc.textContent='Location: '+r.details.locationNote; body.appendChild(loc); }
      if(r.details.photos && r.details.photos.length){ const pv=document.createElement('div'); pv.className='preview'; for(const s of r.details.photos){ const im=new Image(); im.src=s; im.className='thumb'; pv.appendChild(im);} body.appendChild(pv); }
      if(!r.anonymous && r.details.contact && (r.details.contact.email||r.details.contact.phone)){
        const c=document.createElement('p'); c.style.fontSize='12px'; c.style.color='#9ca3af'; c.textContent='Contact: '+[r.details.contact.email||'', r.details.contact.phone||''].filter(Boolean).join(' · '); body.appendChild(c);
      }
    }
    const row = document.createElement('div'); row.style.marginTop='8px'; row.style.display='flex'; row.style.gap='8px';
    // Status control
    const statusSel = document.createElement('select');
    const st = ['pending','in_progress','resolved'];
    for(const s of st){ const o=document.createElement('option'); o.value=s; o.textContent = s.replace('_',' '); if(r.status===s) o.selected=true; statusSel.appendChild(o); }
    const btnSave = document.createElement('button'); btnSave.textContent='Update status';
    btnSave.addEventListener('click',()=>{
      const newStatus = statusSel.value;
      const all = getReports(); const idx = all.findIndex(x=>x.id===r.id);
      if(idx>-1){ all[idx].status = newStatus; all[idx].statusUpdatedAt = Date.now(); setReports(all);
        // reflect in public feed
        const pub = getPublic(); const pidx = pub.findIndex(x=>x.id===r.id);
        if(pidx>-1){ pub[pidx].status = newStatus; setPublic(pub); }
        render();
      }
    });
    const view = document.createElement('button'); view.className='ghost'; view.textContent='Open in OSM'; if(r.location){ view.addEventListener('click',()=>{ const lat=r.location.lat, lng=r.location.lng; const url='https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lng+'#map=16/'+lat+'/'+lng; window.open(url,'_blank'); }); } else { view.disabled=true; }
    row.appendChild(statusSel); row.appendChild(btnSave); row.appendChild(view); body.appendChild(row);

    // Progress updates
    const updWrap = document.createElement('div'); updWrap.style.marginTop='8px';
    const ta = document.createElement('textarea'); ta.rows=2; ta.placeholder='Add progress update (optional)'; ta.style.width='100%';
    const addBtn = document.createElement('button'); addBtn.className='ghost'; addBtn.textContent='Add update'; addBtn.style.marginTop='6px';
    addBtn.addEventListener('click',()=>{
      const txt = (ta.value||'').trim(); if(!txt) return;
      const all = getReports(); const idx = all.findIndex(x=>x.id===r.id);
      if(idx>-1){ if(!Array.isArray(all[idx].updates)) all[idx].updates=[]; all[idx].updates.unshift({ ts: Date.now(), status: all[idx].status, text: txt }); setReports(all);
        const pub = getPublic(); const pidx = pub.findIndex(x=>x.id===r.id); if(pidx>-1){ pub[pidx].lastUpdateAt = Date.now(); pub[pidx].lastUpdateText = txt; setPublic(pub); }
        ta.value=''; render();
      }
    });
    updWrap.appendChild(ta); updWrap.appendChild(addBtn);
    if(Array.isArray(r.updates) && r.updates.length){
      const ul = document.createElement('ul'); ul.style.marginTop='6px'; ul.style.fontSize='12px'; ul.style.color='#9ca3af'; ul.style.display='flex'; ul.style.flexDirection='column'; ul.style.gap='4px';
      for(const u of r.updates.slice(0,3)){ const li=document.createElement('li'); li.textContent = new Date(u.ts).toLocaleString()+': '+(u.status||'')+' – '+u.text; ul.appendChild(li); }
      updWrap.appendChild(ul);
    }
    body.appendChild(updWrap);

    w.appendChild(body);
    root.appendChild(w);
  }
}

el('filterCategory').addEventListener('change', render);
el('filterStatus').addEventListener('change', render);
el('searchText').addEventListener('input', ()=>{ clearTimeout(window._t); window._t=setTimeout(render,200); });

el('exportAssigned').addEventListener('click',()=>{ const items=getReports().filter(r=>r.assignedTo===session.userId); const blob=new Blob([JSON.stringify(items)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='assigned_reports.json'; a.click(); URL.revokeObjectURL(a.href); });
el('logoutBtn').addEventListener('click',()=>{ try{ localStorage.removeItem('civic_session'); }catch(e){} window.location.href='Index.html'; });

render();

// Live refresh when data changes elsewhere
window.addEventListener('storage', (e)=>{
  if(e.key==='civic_reports' || e.key==='civic_public'){ render(); }
});
