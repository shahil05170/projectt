const el = (id) => document.getElementById(id);
const CATS = ['Drainage','Public Safety','Garbage','Road Damage','Traffic','Fire','Electricity','Other'];

function getSession(){ try { return JSON.parse(localStorage.getItem('civic_session')||'null'); } catch(e){ return null; } }
function getUsers(){ try { return JSON.parse(localStorage.getItem('civic_users')||'[]'); } catch(e){ return [] } }
function setUsers(arr){ localStorage.setItem('civic_users', JSON.stringify(arr)); }
function getAssignments(){ try { return JSON.parse(localStorage.getItem('civic_assignment')||'{}'); } catch(e){ return {} } }
function setAssignments(map){ localStorage.setItem('civic_assignment', JSON.stringify(map)); }
function getReports(){ try { return JSON.parse(localStorage.getItem('civic_reports')||'[]'); } catch(e){ return [] } }
function setReports(arr){ localStorage.setItem('civic_reports', JSON.stringify(arr)); }
function getPublic(){ try { return JSON.parse(localStorage.getItem('civic_public')||'[]'); } catch(e){ return [] } }
function setPublic(arr){ localStorage.setItem('civic_public', JSON.stringify(arr)); }

function uid(){ return (crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)); }

function ensureAdminSession(){ const s = getSession(); if(!s || s.role!=='admin'){ window.location.href = 'Index.html'; } }
ensureAdminSession();

function sha256Hex(str){ const enc=new TextEncoder().encode(str); return crypto.subtle.digest('SHA-256',enc).then(b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')); }

function computeStatusCounts(reports){
  const res = { total: reports.length, pending: 0, in_progress: 0, resolved: 0 };
  for(const r of reports){
    const st = (r.status||'pending');
    if(st==='pending') res.pending++;
    else if(st==='in_progress') res.in_progress++;
    else if(st==='resolved') res.resolved++;
  }
  return res;
}

function updateOverviewMetrics(){
  const reports = getReports();
  const users = getUsers();
  const feed = getPublic();
  const counts = computeStatusCounts(reports);
  const subadmins = users.filter(u=>u.role==='subadmin').length;
  const setVal = (id,val)=>{ const node=document.getElementById(id); if(node) node.textContent=String(val); };
  setVal('metricTotalIssues', counts.total);
  setVal('metricPendingIssues', counts.pending);
  setVal('metricInProgressIssues', counts.in_progress);
  setVal('metricResolvedIssues', counts.resolved);
  setVal('metricTotalUsers', users.length);
  setVal('metricTotalSubadmins', subadmins);
  setVal('metricFeedItems', feed.length);
}

function renderReports(){
  const list = el('reportsList'); list.innerHTML='';
  const users = getUsers(); const subadmins = users.filter(u=>u.role==='subadmin');
  const nameById = (id)=> (users.find(u=>u.id===id)?.name || users.find(u=>u.id===id)?.identifier || '—');
  const fc = el('filterCategory').value; const fs = el('filterStatus').value; const fa = el('filterAssignee').value;
  let items = getReports();
  if(fc) items = items.filter(r=>r.category===fc);
  if(fs) items = items.filter(r=>r.status===fs);
  if(fa==='unassigned') items = items.filter(r=>!r.assignedTo);
  for(const r of items){
    const wrap = document.createElement('div'); wrap.className='item';
    const h = document.createElement('h4'); h.textContent = (r.details?.title || r.title || r.category+" • "+new Date(r.ts).toLocaleString()); wrap.appendChild(h);
    const meta = document.createElement('div'); meta.className='meta'; meta.innerHTML = `<span>${r.category}</span><span>Severity ${r.severity}</span><span>${new Date(r.ts).toLocaleString()}</span><span>Status ${r.status}</span><span>Assignee ${r.assignedTo?nameById(r.assignedTo):'—'}</span>`; wrap.appendChild(meta);
    const row = document.createElement('div'); row.style.marginTop='8px'; row.style.display='flex'; row.style.gap='8px';
    const sel = document.createElement('select');
    const opt0 = document.createElement('option'); opt0.value=''; opt0.textContent='Select sub-admin'; sel.appendChild(opt0);
    for(const s of subadmins){ const o=document.createElement('option'); o.value=s.id; o.textContent=`${s.name||s.identifier} (${(s.categories||[]).join(', ')})`; if(r.assignedTo===s.id) o.selected=true; sel.appendChild(o); }
    const btn = document.createElement('button'); btn.textContent='Assign'; btn.addEventListener('click',()=>{ const v=sel.value||''; const all=getReports(); const idx=all.findIndex(x=>x.id===r.id); if(idx>-1){ all[idx].assignedTo=v||undefined; all[idx].assignedAt=Date.now(); setReports(all); renderReports(); } });
    const btnStatus = document.createElement('button'); btnStatus.textContent = r.status==='pending'?'Mark resolved':'Mark pending'; btnStatus.addEventListener('click',()=>{ const all=getReports(); const idx=all.findIndex(x=>x.id===r.id); if(idx>-1){ all[idx].status = (all[idx].status==='pending'?'resolved':'pending'); setReports(all); renderReports(); } });
    const btnDel = document.createElement('button'); btnDel.className='ghost'; btnDel.textContent='Delete'; btnDel.addEventListener('click',()=>{ if(!confirm('Delete report?')) return; const all=getReports().filter(x=>x.id!==r.id); setReports(all); const feed=getPublic().filter(p=>(p.sourceId||p.id)!==r.id); setPublic(feed); renderReports(); if(document.getElementById('feedListAdmin')) renderFeedAdmin(); });
    row.appendChild(sel); row.appendChild(btn); row.appendChild(btnStatus); row.appendChild(btnDel); wrap.appendChild(row);
    list.appendChild(wrap);
  }
  updateOverviewMetrics();
}

function renderUsers(){
  const list = el('usersList'); list.innerHTML=''; const users = getUsers();
  for(const u of users){
    const wrap = document.createElement('div'); wrap.className='item';
    const h = document.createElement('h4'); h.textContent = `${u.name||u.identifier||'User'} – ${u.role}`; wrap.appendChild(h);
    const meta = document.createElement('div'); meta.className='meta'; meta.innerHTML = `<span>${u.identifier||''}</span><span>Created ${u.createdAt?new Date(u.createdAt).toLocaleString():''}</span>${u.categories?`<span>Categories: ${(u.categories||[]).join(', ')}</span>`:''}`; wrap.appendChild(meta);
    list.appendChild(wrap);
  }
  updateOverviewMetrics();
}

function renderSubadminForm(){
  const root = el('catChecks'); root.innerHTML='';
  for(const c of CATS){
    const w = document.createElement('label'); w.style.display='flex'; w.style.alignItems='center'; w.style.gap='6px';
    const cb = document.createElement('input'); cb.type='checkbox'; cb.value=c; w.appendChild(cb); w.appendChild(document.createTextNode(c)); root.appendChild(w);
  }
}

function renderSubadmins(){
  const list = el('subsList'); list.innerHTML=''; const users = getUsers().filter(u=>u.role==='subadmin');
  for(const u of users){
    const wrap = document.createElement('div'); wrap.className='item';
    const h = document.createElement('h4'); h.textContent = `${u.name||u.identifier}`; wrap.appendChild(h);
    const meta = document.createElement('div'); meta.className='meta'; meta.innerHTML = `<span>${u.identifier}</span><span>Categories: ${(u.categories||[]).join(', ')||'—'}</span>`; wrap.appendChild(meta);
    const del = document.createElement('button'); del.className='ghost'; del.textContent='Delete'; del.addEventListener('click',()=>{ if(!confirm('Delete sub-admin?')) return; const all=getUsers().filter(x=>x.id!==u.id); setUsers(all); const as=getAssignments(); for(const k of Object.keys(as)){ if(as[k]===u.id) delete as[k]; } setAssignments(as); renderSubadmins(); renderReports(); });
    wrap.appendChild(del);
    list.appendChild(wrap);
  }
  updateOverviewMetrics();
}

function renderAssignForm(){
  const root = document.getElementById('assignForm'); if(!root) return; root.innerHTML='';
  const subs = getUsers().filter(u=>u.role==='subadmin');
  const as = getAssignments();
  for(const c of CATS){
    const row = document.createElement('div'); row.className='item';
    const h = document.createElement('h4'); h.textContent = c; row.appendChild(h);
    const sel = document.createElement('select'); sel.setAttribute('data-category', c);
    const opt0 = document.createElement('option'); opt0.value=''; opt0.textContent='— Unassigned —'; sel.appendChild(opt0);
    for(const s of subs){ const o=document.createElement('option'); o.value=s.id; o.textContent=s.name||s.identifier; if(as[c]===s.id) o.selected=true; sel.appendChild(o); }
    row.appendChild(sel);
    root.appendChild(row);
  }
}

function renderFeedAdmin(){
  const list = document.getElementById('feedListAdmin'); if(!list) return; list.innerHTML='';
  const fc = (document.getElementById('feedFilterCategoryA')||{}).value||'';
  const q = ((document.getElementById('feedSearchA')||{}).value||'').toLowerCase();
  let items = getPublic();
  if(fc) items = items.filter(r=>r.category===fc);
  if(q) items = items.filter(r=>(((r.title||'')+' '+(r.description||'')+' '+(r.locationNote||'')+' '+(r.reporter||'')).toLowerCase().includes(q)));
  for(const r of items){
    const wrap = document.createElement('div'); wrap.className='item';
    const h = document.createElement('h4'); h.textContent = (r.title && r.title.trim()) ? r.title : (r.category+" • "+new Date(r.ts).toLocaleString()); wrap.appendChild(h);
    const reporter = (r.reporter && String(r.reporter).trim()) || 'Anonymous Citizen';
    const meta = document.createElement('div'); meta.className='meta'; meta.innerHTML = `<span>${r.category}</span><span>${new Date(r.ts).toLocaleString()}</span><span>By ${reporter}</span>${r.hidden?'<span>Hidden</span>':''}`; wrap.appendChild(meta);
    const row = document.createElement('div'); row.style.marginTop='8px'; row.style.display='flex'; row.style.gap='8px';
    const btnHide = document.createElement('button'); btnHide.textContent = r.hidden? 'Unhide' : 'Hide'; btnHide.addEventListener('click',()=>{ const pub=getPublic(); const idx=pub.findIndex(x=>x.id===r.id); if(idx>-1){ pub[idx].hidden = !pub[idx].hidden; setPublic(pub); renderFeedAdmin(); } });
    const btnDel = document.createElement('button'); btnDel.className='ghost'; btnDel.textContent='Delete'; btnDel.addEventListener('click',()=>{ if(!confirm('Delete feed item?')) return; const pub=getPublic().filter(x=>x.id!==r.id); setPublic(pub); renderFeedAdmin(); });
    row.appendChild(btnHide); row.appendChild(btnDel); wrap.appendChild(row);
    list.appendChild(wrap);
  }
  updateOverviewMetrics();
}

el('createSub').addEventListener('click', async ()=>{
  const name = el('subName').value.trim(); const email = el('subEmail').value.trim(); const pass = el('subPass').value;
  if(!name || !email || !pass){ alert('Fill all fields'); return; }
  const cats = Array.from(el('catChecks').querySelectorAll('input[type="checkbox"]:checked')).map(x=>x.value);
  const users = getUsers(); if(users.some(u=>u.identifier===email)){ alert('Email already exists'); return; }
  const id = 'sub-'+uid(); const hash = await sha256Hex(pass);
  users.push({ id, role:'subadmin', name, identifier: email, passwordHash: hash, categories: cats, createdAt: Date.now() }); setUsers(users);
  const as = getAssignments(); for(const c of cats){ as[c]=id; } setAssignments(as);
  el('createMsg').classList.remove('hidden'); setTimeout(()=>el('createMsg').classList.add('hidden'),1200);
  el('subName').value=''; el('subEmail').value=''; el('subPass').value=''; renderSubadmins(); renderReports();
});

// Filters
el('filterCategory').addEventListener('change', renderReports);
el('filterStatus').addEventListener('change', renderReports);
el('filterAssignee').addEventListener('change', renderReports);

// Navigation
function showSection(section){
  const secOverview = document.getElementById('overviewSec');
  const secReports = document.getElementById('reportsSec');
  const secUsers = document.getElementById('usersSec');
  const secSubs = document.getElementById('subsSec');
  const secFeed = document.getElementById('feedSec');
  if(secOverview) secOverview.classList.toggle('hidden', section!=='overview');
  if(secReports) secReports.classList.toggle('hidden', section!=='reports');
  if(secUsers) secUsers.classList.toggle('hidden', section!=='users');
  if(secSubs) secSubs.classList.toggle('hidden', section!=='subs');
  if(secFeed) secFeed.classList.toggle('hidden', section!=='feed');
  const navIds = ['navOverview','tabReports','tabUsers','tabSubadmins','tabFeed'];
  const activeMap = { overview:'navOverview', reports:'tabReports', users:'tabUsers', subs:'tabSubadmins', feed:'tabFeed' };
  navIds.forEach(id=>{ const b=document.getElementById(id); if(b) b.classList.remove('active'); });
  const activeId = activeMap[section];
  if(activeId){ const b=document.getElementById(activeId); if(b) b.classList.add('active'); }
}

const navOverview = document.getElementById('navOverview');
if(navOverview) navOverview.addEventListener('click', ()=> showSection('overview'));
el('tabReports').addEventListener('click', ()=> showSection('reports'));
el('tabUsers').addEventListener('click', ()=> showSection('users'));
el('tabSubadmins').addEventListener('click', ()=> showSection('subs'));
el('tabFeed').addEventListener('click', ()=>{ showSection('feed'); renderFeedAdmin(); });

const ovIssues = document.getElementById('ovGoIssues');
if(ovIssues) ovIssues.addEventListener('click', ()=> showSection('reports'));
const ovSubs = document.getElementById('ovGoSubadmins');
if(ovSubs) ovSubs.addEventListener('click', ()=> showSection('subs'));
const ovFeed = document.getElementById('ovGoFeed');
if(ovFeed) ovFeed.addEventListener('click', ()=>{ showSection('feed'); renderFeedAdmin(); });

// Export utilities
el('exportUsers').addEventListener('click', ()=>{ const data=JSON.stringify(getUsers()); const blob=new Blob([data],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='users.json'; a.click(); URL.revokeObjectURL(a.href); });
el('exportAssignments').addEventListener('click', ()=>{ const data=JSON.stringify(getAssignments()); const blob=new Blob([data],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='assignments.json'; a.click(); URL.revokeObjectURL(a.href); });
el('exportFeedA').addEventListener('click', ()=>{ const data=JSON.stringify(getPublic()); const blob=new Blob([data],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='civic_public_admin.json'; a.click(); URL.revokeObjectURL(a.href); });
document.getElementById('importFeedA').addEventListener('click', ()=>{ const f=document.getElementById('importFeedFileA'); if(f) f.click(); });
document.getElementById('importFeedFileA').addEventListener('change', async (e)=>{ const f=e.target.files&&e.target.files[0]; if(!f) return; try{ const txt=await f.text(); const arr=JSON.parse(txt); if(!Array.isArray(arr)) throw new Error('invalid'); const existing=getPublic(); const ids=new Set(existing.map(r=>r.id)); const merged=[...arr.filter(r=>!ids.has(r.id)), ...existing]; setPublic(merged); renderFeedAdmin(); alert('Imported'); } catch(err){ alert('Import failed'); } e.target.value=''; });

// Logout
el('logoutBtn').addEventListener('click', ()=>{ try{ localStorage.removeItem('civic_session'); }catch(e){} window.location.href='Index.html'; });

// Init UI
(function init(){
  renderSubadminForm();
  const users = getUsers();
  const subadmins = users.filter(u=>u.role==='subadmin');
  const sel = el('filterAssignee');
  for(const sa of subadmins){ const o=document.createElement('option'); o.value=sa.id; o.textContent=sa.name||sa.identifier; sel.appendChild(o); }
  renderSubadmins(); renderUsers(); renderReports(); renderFeedAdmin(); renderAssignForm();
})();

el('feedFilterCategoryA').addEventListener('change', renderFeedAdmin);
el('feedSearchA').addEventListener('input', ()=>{ clearTimeout(window._tfa); window._tfa=setTimeout(renderFeedAdmin, 200); });
document.getElementById('saveAssignments').addEventListener('click', ()=>{
  const root = document.getElementById('assignForm'); if(!root) return;
  const sels = Array.from(root.querySelectorAll('select[data-category]'));
  const map = getAssignments();
  for(const s of sels){ const cat = s.getAttribute('data-category'); const val = s.value||''; if(val) map[cat]=val; else delete map[cat]; }
  setAssignments(map);
  renderReports();
  const msg = document.getElementById('assignMsg'); if(msg){ msg.classList.remove('hidden'); setTimeout(()=>msg.classList.add('hidden'), 1200); }
});

// Live updates when data changes from other tabs (citizen or subadmin views)
window.addEventListener('storage', (e)=>{
  if(e.key==='civic_reports'){
    renderReports();
    updateOverviewMetrics();
  }
  if(e.key==='civic_users'){
    renderUsers();
    renderSubadmins();
    renderAssignForm();
    updateOverviewMetrics();
  }
  if(e.key==='civic_public'){
    renderFeedAdmin();
    updateOverviewMetrics();
  }
});
