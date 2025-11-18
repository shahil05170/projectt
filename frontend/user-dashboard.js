function getSession(){ try { return JSON.parse(localStorage.getItem('civic_session')||'null'); } catch(e){ return null; } }
function getReports(){ try { return JSON.parse(localStorage.getItem('civic_reports')||'[]'); } catch(e){ return []; } }
function getPublic(){ try { return JSON.parse(localStorage.getItem('civic_public')||'[]'); } catch(e){ return []; } }
function categoryWeight(cat){ const map={ 'Public Safety':30,'Garbage':25,'Drainage':20,'Electricity':22,'Fire':18,'Road Damage':15,'Traffic':15,'Other':5 }; return map[cat]||10; }
function recencyScore(ts){ const hours=Math.max(0,(Date.now()-ts)/36e5); return Math.round(30*Math.exp(-hours/72)); }
function priorityScore(r){ const sev=Number(r.severity||3); const cw=categoryWeight(r.category); const rc=recencyScore(r.ts||Date.now()); const media=r.hasMedia?5:0; const unresolved=(r.status==='pending'||r.status==='in_progress')?5:0; let score=sev*12+cw+rc+media+unresolved; if(score>100) score=Math.min(100,Math.round(80+(score-80)*0.5)); return Math.max(0,Math.min(100,Math.round(score))); }
function computeStats(){ const reports=getReports(); let total=reports.length,pending=0,resolved=0,inProgress=0,withMedia=0; for(const r of reports){ if(r.status==='resolved') resolved++; else if(r.status==='in_progress') inProgress++; else pending++; if(r.hasMedia) withMedia++; } return{total,pending,inProgress,resolved,withMedia}; }
function renderOverview(){ const stats=computeStats(); const elTotal=document.getElementById('statTotal'); if(!elTotal) return; const elPending=document.getElementById('statPending'); const elResolved=document.getElementById('statResolved'); const elWithMedia=document.getElementById('statWithMedia'); elTotal.textContent=String(stats.total); if(elPending) elPending.textContent=String(stats.pending+stats.inProgress); if(elResolved) elResolved.textContent=String(stats.resolved); if(elWithMedia) elWithMedia.textContent=String(stats.withMedia); renderLivePanels(stats); const root=document.getElementById('recentActivity'); if(!root) return; root.innerHTML=''; const reports=getReports().slice().sort((a,b)=>b.ts-a.ts).slice(0,5); if(!reports.length){ const li=document.createElement('li'); li.className='recent-empty'; li.textContent='No recent activity'; root.appendChild(li); return; } for(const r of reports){ const li=document.createElement('li'); li.className='recent-item'; const title=(!r.encrypted&&r.details&&r.details.title)?r.details.title:(r.category||'Issue'); const dt=new Date(r.ts||Date.now()).toLocaleString(); const main=document.createElement('div'); main.className='recent-main'; const t=document.createElement('div'); t.className='recent-title'; t.textContent=title; const meta=document.createElement('div'); meta.className='recent-meta'; meta.textContent=(r.category||'')+' • '+dt; main.appendChild(t); main.appendChild(meta); const status=document.createElement('div'); status.className='recent-status-pill'; const st=r.status==='resolved'?'Resolved':(r.status==='in_progress'?'In progress':'Pending'); status.textContent=st; li.appendChild(main); li.appendChild(status); root.appendChild(li); } }
function renderLivePanels(stats){
  const reports = getReports();
  const publicItems = getPublic();
  const todayStart = new Date();
  todayStart.setHours(0,0,0,0);
  const todayTs = todayStart.getTime();
  let todayCount = 0;
  for(const r of reports){ if(r.ts && r.ts>=todayTs){ todayCount++; } }

  const elToday = document.getElementById('liveMyToday');
  if(elToday){ elToday.textContent = String(todayCount); }

  const elMyCount = document.getElementById('liveMyCount');
  const elMyOpen = document.getElementById('liveMyOpen');
  if(elMyCount){ elMyCount.textContent = String(stats.total); }
  if(elMyOpen){ elMyOpen.textContent = String(stats.pending+stats.inProgress); }

  const myLast = document.getElementById('liveMyLast');
  if(myLast){
    if(!reports.length){
      myLast.textContent = 'No issues created yet.';
    } else {
      const last = reports.slice().sort((a,b)=>b.ts-a.ts)[0];
      const title = (!last.encrypted && last.details && last.details.title)?last.details.title:(last.category||'Issue');
      myLast.textContent = 'Last: '+title;
    }
  }

  const feedTotal = document.getElementById('liveFeedTotal');
  if(feedTotal){ feedTotal.textContent = String(publicItems.length); }

  const feedTop = document.getElementById('liveFeedTop');
  if(feedTop){
    if(!publicItems.length){
      feedTop.textContent = 'No public reports yet.';
    } else {
      const sorted = publicItems.slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
      const top = sorted[0];
      const t = top.title && top.title.trim()?top.title:(top.category||'Issue');
      feedTop.textContent = 'Latest: '+t;
    }
  }
}
function initUserDashboard(){ const session=getSession(); if(!session){ window.location.href='Index.html'; return; } const nameEl=document.getElementById('welcomeName'); if(nameEl){ const name=(session.name&&session.name.trim())||(session.identifier||'Citizen'); nameEl.textContent=name; }
  const logoutBtn=document.getElementById('logoutBtn');
  if(logoutBtn){ logoutBtn.addEventListener('click',()=>{ try{ localStorage.removeItem('civic_session'); }catch(e){} window.location.href='Index.html'; }); }
  const goToMain=(view)=>{
    try{ localStorage.setItem('civic_dashboard_view', view); }catch(e){}
    const url='dashboard.html';
    window.location.href=url;
  };
  const id=(x)=>document.getElementById(x);
  const navOverview=id('navOverview'); if(navOverview){ navOverview.addEventListener('click',()=>{ document.getElementById('overviewSection').scrollIntoView({behavior:'smooth',block:'start'}); }); }
  const navReport=id('navReport'); if(navReport){ navReport.addEventListener('click',()=>goToMain('report')); }
  const navMyIssues=id('navMyIssues'); if(navMyIssues){ navMyIssues.addEventListener('click',()=>goToMain('list')); }
  const navPublicFeed=id('navPublicFeed'); if(navPublicFeed){ navPublicFeed.addEventListener('click',()=>goToMain('public')); }
  const qaReport=id('qaReport'); if(qaReport){ qaReport.addEventListener('click',()=>goToMain('report')); }
  const qaMyIssues=id('qaMyIssues'); if(qaMyIssues){ qaMyIssues.addEventListener('click',()=>goToMain('list')); }
  const qaPublicFeed=id('qaPublicFeed'); if(qaPublicFeed){ qaPublicFeed.addEventListener('click',()=>goToMain('public')); }
  const fab=document.getElementById('fabNewIssue'); if(fab){ fab.addEventListener('click',()=>goToMain('report')); }

  const liveReportCard = id('liveReportCard');
  if(liveReportCard){ liveReportCard.addEventListener('click',()=>goToMain('report')); }

  const liveReportCta = id('liveReportCta');
  if(liveReportCta){ liveReportCta.addEventListener('click',(e)=>{ e.stopPropagation(); goToMain('report'); }); }

  const liveMyCard = id('liveMyCard');
  if(liveMyCard){ liveMyCard.addEventListener('click',()=>goToMain('list')); }

  const liveFeedCard = id('liveFeedCard');
  if(liveFeedCard){ liveFeedCard.addEventListener('click',()=>goToMain('public')); }

  renderOverview(); }
window.addEventListener('load',initUserDashboard);
window.addEventListener('storage',(e)=>{ if(e.key==='civic_reports'){ renderOverview(); }});
