function getUsers(){ try { return JSON.parse(localStorage.getItem('civic_users')||'[]'); } catch(e){ return []; } }
function setUsers(arr){ localStorage.setItem('civic_users', JSON.stringify(arr)); }
async function sha256Hex(str){ const enc=new TextEncoder().encode(str); const buf=await crypto.subtle.digest('SHA-256',enc); return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join(''); }

const signupForm = document.getElementById('signupForm');
if(signupForm){
  signupForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const formData = new FormData(signupForm);
    const payload = Object.fromEntries(formData.entries());
    const identifier = (payload.identifier||'').trim();
    const name = (payload.name||'').trim();
    const city = payload.city||'';
    const password = payload.password||'';
    if(!identifier || !password){ alert('Please fill all required fields.'); return; }
    const users = getUsers();
    if(users.some(u=>u.identifier === identifier && u.role==='citizen')){
      alert('An account with this email/number already exists. Please sign in.');
      return;
    }
    const passwordHash = await sha256Hex(password);
    const user = {
      id: 'cit-'+Math.random().toString(36).slice(2),
      role: 'citizen',
      identifier,
      name,
      city,
      passwordHash,
      createdAt: Date.now()
    };
    users.push(user);
    setUsers(users);

    const session = { role:'citizen', anonymous:false, userId:user.id, identifier:user.identifier, name:user.name||'', city:user.city||'' };
    try { localStorage.setItem('civic_session', JSON.stringify(session)); } catch(e) {}
    window.location.href = 'user-dashboard.html';
  });
}
