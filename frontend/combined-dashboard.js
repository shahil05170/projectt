// Combined Dashboard JavaScript - Integrating user-dashboard and dashboard functionality

// Session and Storage Management
function getSession() {
    try {
        return JSON.parse(localStorage.getItem('civic_session') || 'null');
    } catch (e) {
        return null;
    }
}

function getReports() {
    try {
        return JSON.parse(localStorage.getItem('civic_reports') || '[]');
    } catch (e) {
        return [];
    }
}

function setReports(reports) {
    try {
        localStorage.setItem('civic_reports', JSON.stringify(reports));
    } catch (e) {
        console.error('Failed to save reports:', e);
    }
}

function getPublic() {
    try {
        return JSON.parse(localStorage.getItem('civic_public') || '[]');
    } catch (e) {
        return [];
    }
}

function setPublic(public) {
    try {
        localStorage.setItem('civic_public', JSON.stringify(public));
    } catch (e) {
        console.error('Failed to save public feed:', e);
    }
}

function getVotes() {
    try {
        return JSON.parse(localStorage.getItem('civic_votes') || '{}');
    } catch (e) {
        return {};
    }
}

function setVotes(votes) {
    try {
        localStorage.setItem('civic_votes', JSON.stringify(votes));
    } catch (e) {
        console.error('Failed to save votes:', e);
    }
}

// Utility Functions
function categoryWeight(cat) {
    const map = {
        'Public Safety': 30,
        'Garbage': 25,
        'Drainage': 20,
        'Electricity': 22,
        'Fire': 18,
        'Road Damage': 15,
        'Traffic': 15,
        'Other': 5
    };
    return map[cat] || 10;
}

function recencyScore(ts) {
    const hours = Math.max(0, (Date.now() - ts) / 3600000);
    return Math.round(30 * Math.exp(-hours / 72));
}

function priorityScore(r) {
    const sev = Number(r.severity || 3);
    const cw = categoryWeight(r.category);
    const rc = recencyScore(r.ts || Date.now());
    const media = r.hasMedia ? 5 : 0;
    const unresolved = (r.status === 'pending' || r.status === 'in_progress') ? 5 : 0;
    let score = sev * 12 + cw + rc + media + unresolved;
    if (score > 100) score = Math.min(100, Math.round(80 + (score - 80) * 0.5));
    return Math.max(0, Math.min(100, Math.round(score)));
}

function computeStats() {
    const reports = getReports();
    let total = reports.length,
        pending = 0,
        resolved = 0,
        inProgress = 0,
        withMedia = 0;
    for (const r of reports) {
        if (r.status === 'resolved') resolved++;
        else if (r.status === 'in_progress') inProgress++;
        else pending++;
        if (r.hasMedia) withMedia++;
    }
    return { total, pending, inProgress, resolved, withMedia };
}

function now() {
    return Date.now();
}

function randomAlias() {
    const adjs = ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Brown', 'Black', 'White', 'Gray'];
    const nouns = ['Fox', 'Bear', 'Eagle', 'Wolf', 'Lion', 'Tiger', 'Hawk', 'Owl', 'Deer', 'Rabbit'];
    const adj = adjs[Math.floor(Math.random() * adjs.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const num = Math.floor(Math.random() * 999) + 1;
    return `${adj}${noun}${num}`;
}

// Helper function to get elements
function el(id) {
    return document.getElementById(id);
}

// Overview Section Functions
function renderOverview() {
    const stats = computeStats();
    const elTotal = el('statTotal');
    if (!elTotal) return;
    
    const elPending = el('statPending');
    const elResolved = el('statResolved');
    const elWithMedia = el('statWithMedia');
    
    elTotal.textContent = String(stats.total);
    if (elPending) elPending.textContent = String(stats.pending + stats.inProgress);
    if (elResolved) elResolved.textContent = String(stats.resolved);
    if (elWithMedia) elWithMedia.textContent = String(stats.withMedia);
    
    renderLivePanels(stats);
    
    const root = el('recentActivity');
    if (!root) return;
    
    root.innerHTML = '';
    const reports = getReports().slice().sort((a, b) => b.ts - a.ts).slice(0, 5);
    if (!reports.length) {
        const li = document.createElement('li');
        li.className = 'recent-empty';
        li.textContent = 'No recent activity';
        root.appendChild(li);
        return;
    }
    
    for (const r of reports) {
        const li = document.createElement('li');
        li.className = 'recent-item';
        const title = (!r.encrypted && r.details && r.details.title) ? r.details.title : (r.category || 'Issue');
        const dt = new Date(r.ts || Date.now()).toLocaleString();
        const main = document.createElement('div');
        main.className = 'recent-main';
        const t = document.createElement('div');
        t.className = 'recent-title';
        t.textContent = title;
        const meta = document.createElement('div');
        meta.className = 'recent-meta';
        meta.textContent = (r.category || '') + ' • ' + dt;
        main.appendChild(t);
        main.appendChild(meta);
        const status = document.createElement('div');
        status.className = 'recent-status-pill';
        const st = r.status === 'resolved' ? 'Resolved' : (r.status === 'in_progress' ? 'In progress' : 'Pending');
        status.textContent = st;
        li.appendChild(main);
        li.appendChild(status);
        root.appendChild(li);
    }
}

function renderLivePanels(stats) {
    const reports = getReports();
    const publicItems = getPublic();
    
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayTs = todayStart.getTime();
    let todayCount = 0;
    
    for (const r of reports) {
        if (r.ts && r.ts >= todayTs) {
            todayCount++;
        }
    }
    
    const elToday = el('liveMyToday');
    if (elToday) {
        elToday.textContent = String(todayCount);
    }
    
    const elMyCount = el('liveMyCount');
    const elMyOpen = el('liveMyOpen');
    if (elMyCount) {
        elMyCount.textContent = String(stats.total);
    }
    if (elMyOpen) {
        elMyOpen.textContent = String(stats.pending + stats.inProgress);
    }
    
    const myLast = el('liveMyLast');
    if (myLast) {
        if (!reports.length) {
            myLast.textContent = 'No issues created yet.';
        } else {
            const last = reports.slice().sort((a, b) => b.ts - a.ts)[0];
            const title = (!last.encrypted && last.details && last.details.title) ? last.details.title : (last.category || 'Issue');
            myLast.textContent = 'Last: ' + title;
        }
    }

    const feedTotal = el('liveFeedTotal');
    if (feedTotal) {
        feedTotal.textContent = String(publicItems.length);
    }
    
    const feedTop = el('liveFeedTop');
    if (feedTop) {
        if (!publicItems.length) {
            feedTop.textContent = 'No public reports yet.';
        } else {
            const sorted = publicItems.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
            const top = sorted[0];
            const t = top.title && top.title.trim() ? top.title : (top.category || 'Issue');
            feedTop.textContent = 'Latest: ' + t;
        }
    }
}

// Navigation and Section Management
function showSection(sectionId) {
    // Hide all sections
    const sections = ['overviewSection', 'reportSection', 'listSection', 'publicSection'];
    sections.forEach(id => {
        const section = el(id);
        if (section) {
            section.classList.add('hidden');
        }
    });
    
    // Show selected section
    const selectedSection = el(sectionId);
    if (selectedSection) {
        selectedSection.classList.remove('hidden');
    }
    
    // Update navigation active state
    const navButtons = ['navOverview', 'navReport', 'navMyIssues', 'navPublicFeed'];
    navButtons.forEach(id => {
        const btn = el(id);
        if (btn) {
            btn.classList.remove('active');
        }
    });
    
    // Set active navigation button
    const activeNavMap = {
        'overviewSection': 'navOverview',
        'reportSection': 'navReport',
        'listSection': 'navMyIssues',
        'publicSection': 'navPublicFeed'
    };
    
    const activeNavId = activeNavMap[sectionId];
    if (activeNavId) {
        const activeBtn = el(activeNavId);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
    }
    
    // Render section-specific content
    if (sectionId === 'listSection') {
        renderList();
    } else if (sectionId === 'publicSection') {
        renderFeed();
    }
}

// Report Form Functions
function updateScorePreview() {
    const category = el('category')?.value || '';
    const severity = Number(el('severity')?.value || 3);
    const weight = categoryWeight(category);
    const base = severity * 12 + weight;
    const preview = el('scorePreview');
    if (preview) {
        preview.textContent = Math.round(base);
    }
}

function startCamera() {
    const video = el('cameraPreview');
    const openBtn = el('openCameraBtn');
    const captureBtn = el('captureBtn');
    const closeBtn = el('closeCameraBtn');
    
    if (!video || !openBtn || !captureBtn || !closeBtn) return;
    
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
            video.srcObject = stream;
            video.classList.remove('hidden');
            openBtn.classList.add('hidden');
            captureBtn.classList.remove('hidden');
            closeBtn.classList.remove('hidden');
            window._cameraStream = stream;
        })
        .catch(err => {
            alert('Camera access denied or unavailable');
        });
}

function stopCamera() {
    const video = el('cameraPreview');
    const openBtn = el('openCameraBtn');
    const captureBtn = el('captureBtn');
    const closeBtn = el('closeCameraBtn');
    
    if (window._cameraStream) {
        window._cameraStream.getTracks().forEach(track => track.stop());
        window._cameraStream = null;
    }
    
    if (video) video.classList.add('hidden');
    if (openBtn) openBtn.classList.remove('hidden');
    if (captureBtn) captureBtn.classList.add('hidden');
    if (closeBtn) closeBtn.classList.add('hidden');
}

function updateFormCompletion() {
    const title = (el('title')?.value || '').trim();
    const category = el('category')?.value || '';
    const description = (el('description')?.value || '').trim();
    const hasLocation = !!(el('lat')?.value && el('lng')?.value);
    const hasPhoto = !!(window._reportPhotos && window._reportPhotos.length > 0);
    const hasContact = !!(el('contactEmail')?.value || el('contactPhone')?.value) && !el('anonymous')?.checked;

    let completed = 0;
    let total = 4; // title, category, description, location

    if (title.length >= 3) completed++;
    if (category) completed++;
    if (description.length >= 10) completed++;
    if (hasLocation) completed++;

    const percent = Math.round((completed / total) * 100);
    const formStatus = el('formStatus');
    if (formStatus) {
        formStatus.textContent = percent + '%';
        formStatus.style.color = percent < 50 ? '#ef4444' : percent < 100 ? '#f59e0b' : '#10b981';
    }

    // Update estimated category display
    const catDisplay = el('estimatedCategory');
    if (catDisplay) {
        catDisplay.textContent = category || '—';
    }
}

function updateCharCount() {
    const desc = el('description');
    const counter = el('charCount');
    if (desc && counter) {
        const count = desc.value.length;
        counter.textContent = count + '/500 characters';
        if (count > 500) {
            counter.style.color = '#ef4444';
        } else if (count > 400) {
            counter.style.color = '#f59e0b';
        } else {
            counter.style.color = '#cbd5e1';
        }
    }
}

function updatePhotoCount() {
    const count = (window._reportPhotos || []).length;
    const counter = el('photoCount');
    if (counter) {
        counter.textContent = count;
        counter.style.color = count >= 4 ? '#10b981' : '#cbd5e1';
    }
}

function renderPhotoPreview(){
    const root = el('photoPreview'); 
    if (!root) return;
    root.innerHTML='';
    
    (window._reportPhotos || []).forEach((d, i)=>{
        const wrap = document.createElement('div'); 
        wrap.className='thumb-wrap';
        
        const im = new Image(); 
        im.src=d; 
        im.className='thumb';
        im.style.cursor = 'pointer';
        im.addEventListener('click', () => {
            // Preview in modal or new tab
            window.open(d, '_blank');
        });
        
        const rm = document.createElement('button'); 
        rm.type='button'; 
        rm.className='thumb-remove'; 
        rm.textContent='×';
        rm.title = 'Remove photo';
        rm.addEventListener('click', ()=>{ 
            window._reportPhotos.splice(i,1); 
            renderPhotoPreview(); 
            updateScorePreview();
            updateFormCompletion();
            updatePhotoCount();
        });
        
        wrap.appendChild(im); 
        wrap.appendChild(rm); 
        root.appendChild(wrap);
    });
    updatePhotoCount();
}

function captureFromCamera(){
    if ((window._reportPhotos?.length || 0) >= 4){
        alert('You can attach up to 4 photos maximum.');
        return;
    }
    
    const video = el('cameraPreview');
    if(!video || !window._cameraStream){ return; }
    
    const canvas = document.createElement('canvas');
    let w = video.videoWidth || 1280;
    let h = video.videoHeight || 720;
    const max = 1280;
    
    if(w>h && w>max){ h = Math.round(h*(max/w)); w = max; }
    else if(h>max){ w = Math.round(w*(max/h)); h = max; }
    
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video,0,0,w,h);
    
    // Add timestamp
    const now = new Date();
    const timestamp = now.toLocaleTimeString();
    ctx.font = 'bold 12px system-ui';
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.fillText(timestamp, 8, h - 8);
    
    const url = canvas.toDataURL('image/jpeg', 0.7);
    
    if (!window._reportPhotos) window._reportPhotos = [];
    window._reportPhotos.push(url);
    
    renderPhotoPreview();
    updateScorePreview();
    updateFormCompletion();
}

function saveReport() {
    const category = el('category')?.value || '';
    const severity = Number(el('severity')?.value || 3);
    const description = el('description')?.value || '';
    const lat = el('lat')?.value || '';
    const lng = el('lng')?.value || '';
    const locationNote = el('locationNote')?.value || '';
    const anonymous = el('anonymous')?.checked || false;
    const email = el('contactEmail')?.value || '';
    const phone = el('contactPhone')?.value || '';
    
    if (!category || !description) {
        alert('Please fill in category and description');
        return;
    }
    
    const report = {
        id: 'rpt_' + Date.now(),
        ts: Date.now(),
        category,
        severity,
        status: 'pending',
        hasMedia: !!(window._reportPhotos && window._reportPhotos.length > 0),
        encrypted: false,
        details: {
            title: category + ' Issue',
            description,
            locationNote,
            photos: window._reportPhotos || []
        },
        location: (lat && lng) ? { lat: Number(lat), lng: Number(lng) } : null,
        reporter: anonymous ? 'Anonymous' : (email || phone || 'Anonymous')
    };
    
    const reports = getReports();
    reports.unshift(report);
    setReports(reports);
    
    // Sync with public feed
    syncFeedWithReports();
    
    // Reset form
    resetReportForm();
    
    // Show success message
    const msg = el('submitMsg');
    if (msg) {
        msg.classList.remove('hidden');
        setTimeout(() => msg.classList.add('hidden'), 3000);
    }
    
    // Update overview
    renderOverview();
    
    // Switch to my issues
    showSection('listSection');
}

function resetReportForm(){
    const form = el('reportForm');
    if (form) form.reset();
    
    // Clear photos
    const preview = el('photoPreview');
    if (preview) preview.innerHTML = '';
    window._reportPhotos = [];
    
    // Stop camera if active
    stopCamera();
    
    // Hide map
    const map = el('map');
    if (map) map.classList.add('hidden');
    
    // Clear location
    const lat = el('lat');
    const lng = el('lng');
    if (lat) lat.value = '';
    if (lng) lng.value = '';
    
    // Reset encryption
    const encrypt = el('encryptReport');
    if (encrypt) encrypt.checked = false;
    const encryptFields = el('encryptFields');
    if (encryptFields) encryptFields.classList.add('hidden');
    
    updateScorePreview();
    updateFormCompletion();
    updatePhotoCount();
    updateCharCount();
}

// Map Functions
function ensureMap() {
    const mapDiv = el('map');
    if (!mapDiv) return;
    
    mapDiv.classList.remove('hidden');
    
    if (!window._map) {
        // Simple map placeholder - in production, integrate with real map service
        mapDiv.innerHTML = '<div style="padding:20px;text-align:center;color:#6b7280;">Map integration placeholder<br><small>Click on map to set location</small></div>';
        
        mapDiv.addEventListener('click', (e) => {
            const rect = mapDiv.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Simple mock coordinates
            const lat = 40.7128 + (x / rect.width) * 0.1;
            const lng = -74.0060 + (y / rect.height) * 0.1;
            
            setMarker(lat, lng);
        });
    }
}

function setMarker(lat, lng) {
    const latInput = el('lat');
    const lngInput = el('lng');
    
    if (latInput) latInput.value = lat.toFixed(6);
    if (lngInput) lngInput.value = lng.toFixed(6);
    
    const mapDiv = el('map');
    if (mapDiv && !window._map) {
        // Update placeholder to show marker
        mapDiv.innerHTML = `<div style="padding:20px;text-align:center;color:#4f46e5;">📍 Location set<br><small>${lat.toFixed(4)}, ${lng.toFixed(4)}</small></div>`;
    }
}

// List Section Functions
function renderList() {
    const reports = getReports();
    const filterCat = el('filterCategory')?.value || '';
    const filterStatus = el('filterStatus')?.value || '';
    const sortBy = el('sortBy')?.value || 'score';
    const searchText = el('searchText')?.value.toLowerCase() || '';
    
    let filtered = reports.filter(r => {
        if (filterCat && r.category !== filterCat) return false;
        if (filterStatus && r.status !== filterStatus) return false;
        if (searchText) {
            const title = (r.details?.title || r.category || '').toLowerCase();
            const desc = (r.details?.description || '').toLowerCase();
            if (!title.includes(searchText) && !desc.includes(searchText)) return false;
        }
        return true;
    });
    
    // Sort
    filtered.sort((a, b) => {
        if (sortBy === 'score') return priorityScore(b) - priorityScore(a);
        if (sortBy === 'new') return (b.ts || 0) - (a.ts || 0);
        if (sortBy === 'severity') return (b.severity || 3) - (a.severity || 3);
        return 0;
    });
    
    const root = el('list');
    if (!root) return;
    
    root.innerHTML = '';
    
    if (!filtered.length) {
        root.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#9ca3af;">No reports match filters</div>';
        return;
    }
    
    filtered.forEach(r => {
        const wrap = document.createElement('div');
        wrap.className = 'item';
        
        const h = document.createElement('h4');
        h.textContent = r.details?.title || r.category || 'Issue';
        
        const statusPill = (status) => {
            const colors = {
                pending: 'pill-pending',
                in_progress: 'pill-inprogress',
                resolved: 'pill-resolved'
            };
            const labels = {
                pending: 'Pending',
                in_progress: 'In Progress',
                resolved: 'Resolved'
            };
            return `<span class="pill ${colors[status] || 'pill-pending'}">${labels[status] || status}</span>`;
        };
        
        const severityPill = (sev) => {
            const colors = ['', 'text-red-600', 'text-orange-600', 'text-yellow-600', 'text-blue-600', 'text-purple-600'];
            return `<span class="muted">Severity ${sev}/5</span>`;
        };
        
        const m = document.createElement('div');
        m.className = 'meta';
        m.innerHTML = `<span>${r.category}</span>${severityPill(r.severity)}<span>${new Date(r.ts).toLocaleString()}</span>${statusPill(r.status)}<span>By ${r.reporter}</span><span class="score">Score ${priorityScore(r)}</span>`;
        
        const body = document.createElement('div');
        body.style.marginTop = '6px';
        
        if (r.description) {
            const p = document.createElement('p');
            p.style.fontSize = '13px';
            p.style.color = '#cbd5e1';
            p.textContent = r.description;
            body.appendChild(p);
        }
        
        if (r.locationNote) {
            const loc = document.createElement('p');
            loc.style.fontSize = '12px';
            loc.style.color = '#9ca3af';
            loc.textContent = 'Location: ' + r.locationNote;
            body.appendChild(loc);
        }
        
        if (r.photos && r.photos.length) {
            const pv = document.createElement('div');
            pv.className = 'preview';
            for (const s of r.photos) {
                const im = new Image();
                im.src = s;
                im.className = 'thumb';
                pv.appendChild(im);
            }
            body.appendChild(pv);
        }
        
        const actions = document.createElement('div');
        actions.className = 'inline';
        actions.style.marginTop = '8px';
        
        if (r.location) {
            const btnMap = document.createElement('button');
            btnMap.className = 'ghost';
            btnMap.textContent = 'View map';
            btnMap.addEventListener('click', () => {
                const lat = r.location.lat,
                    lng = r.location.lng;
                const url = 'https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=16/' + lat + '/' + lng;
                window.open(url, '_blank');
            });
            actions.appendChild(btnMap);
        }
        
        wrap.appendChild(h);
        wrap.appendChild(m);
        wrap.appendChild(body);
        wrap.appendChild(actions);
        root.appendChild(wrap);
    });
}

// Public Feed Functions
function renderFeed() {
    const publicItems = getPublic();
    const filterCat = el('feedFilterCategory')?.value || '';
    const sortBy = el('feedSortBy')?.value || 'votes';
    const searchText = el('feedSearchText')?.value.toLowerCase() || '';
    const votes = getVotes();
    const votedMap = votes;
    
    let filtered = publicItems.filter(r => {
        if (filterCat && r.category !== filterCat) return false;
        if (searchText) {
            const title = (r.title || '').toLowerCase();
            const desc = (r.description || '').toLowerCase();
            if (!title.includes(searchText) && !desc.includes(searchText)) return false;
        }
        return true;
    });
    
    // Sort
    filtered.sort((a, b) => {
        if (sortBy === 'votes') return (b.votes || 0) - (a.votes || 0);
        if (sortBy === 'score') return priorityScore(b) - priorityScore(a);
        if (sortBy === 'new') return (b.ts || 0) - (a.ts || 0);
        return 0;
    });
    
    const root = el('feedList');
    if (!root) return;
    
    root.innerHTML = '';
    
    if (!filtered.length) {
        root.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#9ca3af;">No public reports match filters</div>';
        return;
    }
    
    filtered.forEach(r => {
        const wrap = document.createElement('div');
        wrap.className = 'item';
        
        const h = document.createElement('h4');
        h.textContent = r.title || r.category || 'Issue';
        
        const statusPill = (status) => {
            const colors = {
                pending: 'pill-pending',
                in_progress: 'pill-inprogress',
                resolved: 'pill-resolved'
            };
            const labels = {
                pending: 'Pending',
                in_progress: 'In Progress',
                resolved: 'Resolved'
            };
            return `<span class="pill ${colors[status] || 'pill-pending'}">${labels[status] || status}</span>`;
        };
        
        const severityPill = (sev) => {
            return `<span class="muted">Severity ${sev}/5</span>`;
        };
        
        const reporter = r.reporter || randomAlias();
        
        const m = document.createElement('div');
        m.className = 'meta';
        m.innerHTML = `<span>${r.category}</span>${severityPill(r.severity)}<span>${new Date(r.ts).toLocaleString()}</span>${statusPill(r.status)}<span>By ${reporter}</span><span class="score">Score ${priorityScore(r)}</span><span>Votes ${(r.votes || 0)}</span>`;
        
        const body = document.createElement('div');
        body.style.marginTop = '6px';
        
        if (r.description) {
            const p = document.createElement('p');
            p.style.fontSize = '13px';
            p.style.color = '#cbd5e1';
            p.textContent = r.description;
            body.appendChild(p);
        }
        
        if (r.locationNote) {
            const loc = document.createElement('p');
            loc.style.fontSize = '12px';
            loc.style.color = '#9ca3af';
            loc.textContent = 'Location: ' + r.locationNote;
            body.appendChild(loc);
        }
        
        if (r.photos && r.photos.length) {
            const pv = document.createElement('div');
            pv.className = 'preview';
            for (const s of r.photos) {
                const im = new Image();
                im.src = s;
                im.className = 'thumb';
                pv.appendChild(im);
            }
            body.appendChild(pv);
        }
        
        if (r.lastUpdateText) {
            const up = document.createElement('p');
            up.style.fontSize = '12px';
            up.style.color = '#93c5fd';
            up.textContent = 'Update: ' + r.lastUpdateText;
            body.appendChild(up);
        }
        
        const actions = document.createElement('div');
        actions.className = 'inline';
        actions.style.marginTop = '8px';
        
        if (r.location) {
            const btnMap = document.createElement('button');
            btnMap.className = 'ghost';
            btnMap.textContent = 'View map';
            btnMap.addEventListener('click', () => {
                const lat = r.location.lat,
                    lng = r.location.lng;
                const url = 'https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=16/' + lat + '/' + lng;
                window.open(url, '_blank');
            });
            actions.appendChild(btnMap);
        }
        
        const btnVote = document.createElement('button');
        btnVote.textContent = votedMap[r.id] ? 'Voted' : 'Vote';
        if (votedMap[r.id]) btnVote.disabled = true;
        
        btnVote.addEventListener('click', () => {
            const votes = getVotes();
            if (votes[r.id]) {
                alert('You already voted for this');
                return;
            }
            votes[r.id] = now();
            setVotes(votes);
            const pub = getPublic();
            const idx = pub.findIndex(p => p.id === r.id);
            if (idx > -1) {
                pub[idx].votes = (pub[idx].votes || 0) + 1;
                setPublic(pub);
            }
            renderFeed();
        });
        actions.appendChild(btnVote);
        
        wrap.appendChild(h);
        wrap.appendChild(m);
        wrap.appendChild(body);
        wrap.appendChild(actions);
        root.appendChild(wrap);
    });
}

function syncFeedWithReports() {
    const reports = getReports();
    let feed = getPublic();
    const ids = new Set(feed.map(r => r.sourceId || r.id));
    let changed = false;
    
    for (const r of reports) {
        if (!ids.has(r.id)) {
            const d = (r.details || {});
            const item = {
                id: r.id,
                sourceId: r.id,
                ts: r.ts,
                category: r.category,
                severity: r.severity,
                status: r.status,
                location: r.location || null,
                hasMedia: r.hasMedia,
                title: d.title || '',
                description: d.description || '',
                locationNote: d.locationNote || '',
                photos: d.photos || [],
                votes: 0,
                reporter: randomAlias()
            };
            feed.unshift(item);
            ids.add(r.id);
            changed = true;
        }
    }
    
    if (changed) {
        setPublic(feed);
        updateCounts();
        if (el('publicSection') && !el('publicSection').classList.contains('hidden')) renderFeed();
    }
}

function updateCounts() {
    // Update tab counts if needed
    const reports = getReports();
    const publicItems = getPublic();
    
    // Update any count badges
    const reportCount = el('reportCount');
    if (reportCount) reportCount.textContent = reports.length;
    
    const publicCount = el('publicCount');
    if (publicCount) publicCount.textContent = publicItems.length;
}

// Initialize Dashboard
function initCombinedDashboard() {
    const session = getSession();
    if (!session) {
        window.location.href = 'Index.html';
        return;
    }
    
    const nameEl = el('welcomeName');
    if (nameEl) {
        const name = (session.name && session.name.trim()) || (session.identifier || 'Citizen');
        nameEl.textContent = name;
    }
    
    // Logout functionality
    const logoutBtn = el('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            try {
                localStorage.removeItem('civic_session');
            } catch (e) {}
            window.location.href = 'Index.html';
        });
    }
    
    // Navigation event listeners
    const navOverview = el('navOverview');
    if (navOverview) {
        navOverview.addEventListener('click', () => showSection('overviewSection'));
    }
    
    const navReport = el('navReport');
    if (navReport) {
        navReport.addEventListener('click', () => showSection('reportSection'));
    }
    
    const navMyIssues = el('navMyIssues');
    if (navMyIssues) {
        navMyIssues.addEventListener('click', () => showSection('listSection'));
    }
    
    const navPublicFeed = el('navPublicFeed');
    if (navPublicFeed) {
        navPublicFeed.addEventListener('click', () => showSection('publicSection'));
    }
    
    // Quick action buttons
    const qaReport = el('qaReport');
    if (qaReport) {
        qaReport.addEventListener('click', () => showSection('reportSection'));
    }
    
    const qaMyIssues = el('qaMyIssues');
    if (qaMyIssues) {
        qaMyIssues.addEventListener('click', () => showSection('listSection'));
    }
    
    const qaPublicFeed = el('qaPublicFeed');
    if (qaPublicFeed) {
        qaPublicFeed.addEventListener('click', () => showSection('publicSection'));
    }
    
    // FAB button
    const fab = el('fabNewIssue');
    if (fab) {
        fab.addEventListener('click', () => showSection('reportSection'));
    }
    
    // Live card click handlers
    const liveReportCard = el('liveReportCard');
    if (liveReportCard) {
        liveReportCard.addEventListener('click', () => showSection('reportSection'));
    }
    
    const liveReportCta = el('liveReportCta');
    if (liveReportCta) {
        liveReportCta.addEventListener('click', (e) => {
            e.stopPropagation();
            showSection('reportSection');
        });
    }
    
    const liveMyCard = el('liveMyCard');
    if (liveMyCard) {
        liveMyCard.addEventListener('click', () => showSection('listSection'));
    }
    
    const liveFeedCard = el('liveFeedCard');
    if (liveFeedCard) {
        liveFeedCard.addEventListener('click', () => showSection('publicSection'));
    }
    
    // Report form event listeners
    const severity = el('severity');
    if (severity) {
        severity.addEventListener('input', () => {
            const sevVal = el('sevVal');
            if (sevVal) sevVal.textContent = severity.value;
            updateScorePreview();
        });
    }
    
    const category = el('category');
    if (category) {
        category.addEventListener('change', updateScorePreview);
    }
    
    const anonymous = el('anonymous');
    if (anonymous) {
        anonymous.addEventListener('change', () => {
            const contactFields = el('contactFields');
            if (contactFields) {
                contactFields.classList.toggle('hidden', anonymous.checked);
            }
        });
    }
    
    const submitBtn = el('submitBtn');
    if (submitBtn) {
        submitBtn.addEventListener('click', saveReport);
    }
    
    const resetFormBtn = el('resetFormBtn');
    if (resetFormBtn) {
        resetFormBtn.addEventListener('click', resetReportForm);
    }
    
    // Camera controls
    const openCameraBtn = el('openCameraBtn');
    if (openCameraBtn) {
        openCameraBtn.addEventListener('click', startCamera);
    }
    
    const captureBtn = el('captureBtn');
    if (captureBtn) {
        captureBtn.addEventListener('click', captureFromCamera);
    }
    
    const closeCameraBtn = el('closeCameraBtn');
    if (closeCameraBtn) {
        closeCameraBtn.addEventListener('click', stopCamera);
    }
    
    // Location controls
    const locateBtn = el('locateBtn');
    if (locateBtn) {
        locateBtn.addEventListener('click', () => {
            navigator.geolocation.getCurrentPosition(
                pos => {
                    const { latitude, longitude } = pos.coords;
                    setMarker(latitude, longitude);
                },
                err => {
                    ensureMap();
                    alert('Location unavailable');
                },
                { enableHighAccuracy: true, timeout: 8000 }
            );
        });
    }
    
    const initMapBtn = el('initMapBtn');
    if (initMapBtn) {
        initMapBtn.addEventListener('click', ensureMap);
    }
    
    // Quick action buttons in report form
    const quickStartCamera = el('quickStartCamera');
    if (quickStartCamera) {
        quickStartCamera.addEventListener('click', () => {
            showSection('reportSection');
            startCamera();
        });
    }
    
    const quickUseLocation = el('quickUseLocation');
    if (quickUseLocation) {
        quickUseLocation.addEventListener('click', () => {
            showSection('reportSection');
            const btn = el('locateBtn');
            if (btn) btn.click();
        });
    }
    
    const quickMyReports = el('quickMyReports');
    if (quickMyReports) {
        quickMyReports.addEventListener('click', () => showSection('listSection'));
    }
    
    // List filters
    const filterCategory = el('filterCategory');
    if (filterCategory) {
        filterCategory.addEventListener('change', renderList);
    }
    
    const filterStatus = el('filterStatus');
    if (filterStatus) {
        filterStatus.addEventListener('change', renderList);
    }
    
    const sortBy = el('sortBy');
    if (sortBy) {
        sortBy.addEventListener('change', renderList);
    }
    
    const searchText = el('searchText');
    if (searchText) {
        searchText.addEventListener('input', () => {
            clearTimeout(window._searchTimeout);
            window._searchTimeout = setTimeout(renderList, 200);
        });
    }
    
    // Public feed filters
    const feedFilterCategory = el('feedFilterCategory');
    if (feedFilterCategory) {
        feedFilterCategory.addEventListener('change', renderFeed);
    }
    
    const feedSortBy = el('feedSortBy');
    if (feedSortBy) {
        feedSortBy.addEventListener('change', renderFeed);
    }
    
    const feedSearchText = el('feedSearchText');
    if (feedSearchText) {
        feedSearchText.addEventListener('input', () => {
            clearTimeout(window._feedSearchTimeout);
            window._feedSearchTimeout = setTimeout(renderFeed, 200);
        });
    }
    
    // Import/Export functionality
    const feedExportBtn = el('feedExportBtn');
    if (feedExportBtn) {
        feedExportBtn.addEventListener('click', () => {
            const data = JSON.stringify(getPublic());
            const blob = new Blob([data], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'civic_public_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json';
            a.click();
            URL.revokeObjectURL(a.href);
        });
    }
    
    const feedImportBtn = el('feedImportBtn');
    if (feedImportBtn) {
        feedImportBtn.addEventListener('click', () => {
            const feedImportFile = el('feedImportFile');
            if (feedImportFile) feedImportFile.click();
        });
    }
    
    const feedImportFile = el('feedImportFile');
    if (feedImportFile) {
        feedImportFile.addEventListener('change', async (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            try {
                const txt = await f.text();
                const arr = JSON.parse(txt);
                if (!Array.isArray(arr)) throw new Error('invalid');
                const existing = getPublic();
                const ids = new Set(existing.map(r => r.id));
                const merged = [...arr.filter(r => !ids.has(r.id)), ...existing];
                setPublic(merged);
                renderFeed();
                updateCounts();
                alert('Imported');
            } catch (err) {
                alert('Import failed');
            }
            e.target.value = '';
        });
    }
    
    // Add encryption toggle
    const encryptCheckbox = el('encryptReport');
    if (encryptCheckbox) {
        encryptCheckbox.addEventListener('change', () => {
            const encryptFields = el('encryptFields');
            if (encryptFields) {
                encryptFields.classList.toggle('hidden', !encryptCheckbox.checked);
            }
        });
    }
    
    // Add character counter
    const description = el('description');
    if (description) {
        description.addEventListener('input', updateCharCount);
    }
    
    // Add form completion tracker
    const formInputs = ['title', 'category', 'description', 'lat', 'lng', 'severity', 'anonymous', 'contactEmail', 'contactPhone'];
    formInputs.forEach(id => {
        const input = el(id);
        if (input) {
            input.addEventListener('change', updateFormCompletion);
            input.addEventListener('input', updateFormCompletion);
        }
    });
    
    // Save as draft functionality
    const saveDraftBtn = el('saveDraftBtn');
    if (saveDraftBtn) {
        saveDraftBtn.addEventListener('click', () => {
            const draft = {
                title: el('title')?.value || '',
                category: el('category')?.value || '',
                severity: el('severity')?.value || '3',
                description: el('description')?.value || '',
                lat: el('lat')?.value || '',
                lng: el('lng')?.value || '',
                locationNote: el('locationNote')?.value || '',
                contactEmail: el('contactEmail')?.value || '',
                contactPhone: el('contactPhone')?.value || '',
                anonymous: el('anonymous')?.checked || false,
                photos: window._reportPhotos || [],
                savedAt: Date.now()
            };
            
            try {
                localStorage.setItem('civic_report_draft', JSON.stringify(draft));
                const msg = el('submitMsg');
                if (msg) {
                    msg.textContent = '💾 Draft saved';
                    msg.classList.remove('hidden');
                    setTimeout(() => msg.classList.add('hidden'), 2000);
                }
            } catch (e) {
                alert('Could not save draft');
            }
        });
    }
    
    // Load draft if exists
    (function loadDraft() {
        try {
            const draft = JSON.parse(localStorage.getItem('civic_report_draft'));
            if (!draft) return;
            
            if (el('title')) el('title').value = draft.title || '';
            if (el('category')) el('category').value = draft.category || '';
            if (el('severity')) el('severity').value = draft.severity || '3';
            if (el('description')) el('description').value = draft.description || '';
            if (el('lat')) el('lat').value = draft.lat || '';
            if (el('lng')) el('lng').value = draft.lng || '';
            if (el('locationNote')) el('locationNote').value = draft.locationNote || '';
            if (el('contactEmail')) el('contactEmail').value = draft.contactEmail || '';
            if (el('contactPhone')) el('contactPhone').value = draft.contactPhone || '';
            if (el('anonymous')) el('anonymous').checked = draft.anonymous || false;
            
            window._reportPhotos = draft.photos || [];
            renderPhotoPreview();
            
            updateScorePreview();
            updateFormCompletion();
            updateCharCount();
            
            // Toggle contact fields
            const contactFields = el('contactFields');
            if
