// public/app.js
const API = '';

function setToken(t) { localStorage.setItem('jwt', t); }
function getToken() { return localStorage.getItem('jwt'); }
function authHeaders() {
  const t = getToken();
  return t ? { 'Authorization': 'Bearer ' + t } : {};
}

async function requestLogin(email) {
  const r = await fetch(`${API}/api/auth/request-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  const data = await r.json();
  if (!r.ok) throw data;

  // Appelle directement l’URL de login pour récupérer le JWT
  const r2 = await fetch(data.loginUrl, { method: 'POST' });
  const data2 = await r2.json();
  if (!r2.ok) throw data2;
  setToken(data2.token);
  return data2.user;
}

// ---- API appels ----
async function getTodaySessions(promotion) {
  const url = promotion ? `/api/sessions/today?promotion=${encodeURIComponent(promotion)}` : `/api/sessions/today`;
  const r = await fetch(url);
  return r.json();
}
async function getSession(id) {
  const r = await fetch(`/api/sessions/${id}`);
  return r.json();
}
async function getTracks(sessionId) {
  const r = await fetch(`/api/tracks/session/${sessionId}`);
  return r.json();
}
async function submitTrack(sessionId, artist, title) {
  const r = await fetch(`/api/tracks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ sessionId, artist, title })
  });
  return r.json();
}
async function canVote(sessionId) {
  const r = await fetch(`/api/votes/can-vote/${sessionId}`, { headers: authHeaders() });
  return r.json();
}
async function vote(trackId) {
  const r = await fetch(`/api/votes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ trackId })
  });
  return r.json();
}

// ---- Page index ----
if (location.pathname === '/' || location.pathname === '/index.html') {
  const sessionsDiv = document.getElementById('sessions');
  const promoSel = document.getElementById('promo');
  const refreshBtn = document.getElementById('refresh');

  const btnLogin = document.getElementById('btnLogin');
  const emailInput = document.getElementById('email');
  const loginInfo = document.getElementById('loginInfo');

  btnLogin.onclick = async () => {
    loginInfo.textContent = 'Connexion...';
    try {
      const user = await requestLogin(emailInput.value);
      loginInfo.textContent = `Connecté: ${user.firstname} ${user.lastname} (${user.promotion})`;
    } catch (e) {
      loginInfo.textContent = e.error || 'Erreur de connexion';
    }
  };

  async function render() {
    const list = await getTodaySessions(promoSel.value);
    sessionsDiv.innerHTML = '';
    if (list.length === 0) {
      sessionsDiv.textContent = 'Aucune session aujourd’hui.';
      return;
    }
    for (const s of list) {
      const div = document.createElement('div');
      div.className = 'card';
      div.innerHTML = `
        <b>${s.subject}</b> – ${s.teacher} – ${s.promotion}<br/>
        Salle ${s.classroom} – ${s.startTime} → ${s.endTime}<br/>
        <a href="/session.html?id=${s.id}"><button>Ouvrir</button></a>
      `;
      sessionsDiv.appendChild(div);
    }
  }
  refreshBtn.onclick = render;
  render();
}

// ---- Page session ----
if (location.pathname.endsWith('/session.html')) {
  const url = new URL(location.href);
  const sessionId = Number(url.searchParams.get('id'));
  const titleH = document.getElementById('title');
  const metaP = document.getElementById('meta');
  const tracksDiv = document.getElementById('tracks');
  const artistI = document.getElementById('artist');
  const titleI = document.getElementById('titleInput');
  const submitBtn = document.getElementById('submitTrack');
  const submitInfo = document.getElementById('submitInfo');

  async function renderSession() {
    const s = await getSession(sessionId);
    titleH.textContent = `Session ${s.subject}`;
    metaP.textContent = `${s.teacher} – ${s.promotion} – ${s.classroom} – ${s.startTime} → ${s.endTime}`;
  }

  async function renderTracks() {
    const list = await getTracks(sessionId);
    tracksDiv.innerHTML = '';
    const cv = getToken() ? await canVote(sessionId) : { canVote: false };

    if (list.length === 0) {
      tracksDiv.innerHTML = '<p>Aucun morceau proposé.</p>';
      return;
    }

    for (const t of list) {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <b>${t.artist} – ${t.title}</b><br/>
        <small>Proposé par ${t.submittedBy?.firstname || 'Inconnu'}</small><br/>
      `;

      const btn = document.createElement('button');
      btn.textContent = `👍 ${t.votesCount}`;
      btn.disabled = !cv.canVote;
      btn.onclick = async () => {
        const res = await vote(t.id);
        if (res.error) {
          alert(res.error === 'already_voted_this_session'
            ? 'Tu as déjà voté pour cette session.'
            : res.error);
        }
        await renderTracks();
      };

      card.appendChild(btn);
      tracksDiv.appendChild(card);
    }
  }

  submitBtn.onclick = async () => {
    submitInfo.textContent = 'Envoi...';
    const res = await submitTrack(sessionId, artistI.value, titleI.value);
    if (res.error) {
      submitInfo.textContent = res.error;
    } else {
      submitInfo.textContent = 'OK ✅';
      artistI.value = '';
      titleI.value = '';
      await renderTracks();
    }
  };

  renderSession();
  renderTracks();
  // “Temps réel” simple: refresh toutes les 5s
  setInterval(renderTracks, 5000);
}
