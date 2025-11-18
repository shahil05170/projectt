// Role toggle logic
const roleToggle = document.getElementById("roleToggle");
const roleInput = document.getElementById("roleInput");
const credentialFields = document.getElementById("credentialFields");
const anonymousBtn = document.getElementById("anonymousBtn");
const signupBtn = document.getElementById("signupBtn");
const loginForm = document.getElementById("loginForm");

// Simple user store helpers (localStorage)
function getUsers(){ try { return JSON.parse(localStorage.getItem('civic_users')||'[]'); } catch(e){ return [] } }
function setUsers(arr){ localStorage.setItem('civic_users', JSON.stringify(arr)); }
async function sha256Hex(str){ const enc=new TextEncoder().encode(str); const buf=await crypto.subtle.digest('SHA-256',enc); return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join(''); }
async function ensureSeedData(){
  const users = getUsers();
  if(!users.some(u=>u.role==='admin')){
    const id = 'admin-1';
    const identifier = 'admin@city.gov';
    const name = 'Main Admin';
    const passwordHash = await sha256Hex('Admin@123');
    users.push({ id, role:'admin', identifier, name, passwordHash, createdAt: Date.now() });
    setUsers(users);
  }
}
function recordCitizen(identifier){
  if(!identifier) return;
  const users = getUsers();
  if(users.some(u=>u.identifier===identifier)) return;
  users.push({ id: 'cit-'+Math.random().toString(36).slice(2), role:'citizen', identifier, createdAt: Date.now() });
  setUsers(users);
}

roleToggle.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-role]");
  if (!btn) return;

  const role = btn.getAttribute("data-role");
  roleInput.value = role;

  // Set active state visually
  [...roleToggle.querySelectorAll("button")].forEach((b) => {
    b.classList.toggle("active", b === btn);
  });

  // If official, force credentials required & hide anonymous
  if (role === "official") {
    credentialFields.classList.remove("hidden");
    anonymousBtn.classList.add("hidden");
  } else {
    anonymousBtn.classList.remove("hidden");
  }
});

// "Continue as anonymous citizen" – hide credentials visually.
anonymousBtn.addEventListener("click", () => {
  credentialFields.classList.add("hidden");
  const city = document.getElementById("city").value || "";
  try { localStorage.setItem("civic_session", JSON.stringify({ role: "citizen", anonymous: true, city })); } catch(e) {}
  window.location.href = "user-dashboard.html";
});

// Demo submit handler
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  await ensureSeedData();
  const formData = new FormData(loginForm);
  const payload = Object.fromEntries(formData.entries());
  console.log("Login payload:", payload);
  const chosenRole = roleInput.value || 'citizen';
  if(chosenRole === 'official'){
    const users = getUsers();
    const user = users.find(u=>u.identifier === (payload.identifier||''));
    if(!user){ alert('Invalid credentials'); return; }
    const hash = await sha256Hex(payload.password||'');
    if(user.passwordHash !== hash){ alert('Invalid credentials'); return; }
    const session = { role: user.role, userId: user.id, identifier: user.identifier, name: user.name||'', city: payload.city||'' };
    try { localStorage.setItem('civic_session', JSON.stringify(session)); } catch(e) {}
    if(user.role==='admin'){ window.location.href = 'admin.html'; return; }
    if(user.role==='subadmin'){ window.location.href = 'subadmin.html'; return; }
    window.location.href = 'dashboard.html';
  } else {
    const users = getUsers();
    const identifier = (payload.identifier || '').trim();
    const password = payload.password || '';
    const user = users.find(u => u.role === 'citizen' && u.identifier === identifier);
    if (!user || !user.passwordHash) {
      alert('No account found. Please sign up first.');
      return;
    }
    const hash = await sha256Hex(password);
    if (user.passwordHash !== hash) {
      alert('Invalid credentials');
      return;
    }
    const session = { role: 'citizen', anonymous: false, city: payload.city || '', identifier: user.identifier, userId: user.id, name: user.name || '' };
    try { localStorage.setItem('civic_session', JSON.stringify(session)); } catch(e) {}
    window.location.href = 'user-dashboard.html';
  }
});

if (signupBtn) {
  signupBtn.addEventListener("click", () => {
    window.location.href = "signup.html";
  });
}
