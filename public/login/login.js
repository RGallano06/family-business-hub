// public/login/login.js
// Wires the login/register tabs and forms to /api/auth/*.

const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((b) => b.classList.remove('active'));
    tabPanels.forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`${btn.dataset.tab}-form`).classList.add('active');
  });
});

async function postJSON(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(data)
  });
  const body = await res.json();
  return { ok: res.ok, body };
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const messageEl = document.getElementById('login-message');
  messageEl.textContent = '';

  const { ok, body } = await postJSON('/api/auth/login', {
    username: form.username.value,
    password: form.password.value
  });

  if (!ok) {
    messageEl.textContent = body.error || 'Login failed.';
    return;
  }

  window.location.href = '/shell';
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const messageEl = document.getElementById('register-message');
  messageEl.textContent = '';

  const { ok, body } = await postJSON('/api/auth/register', {
    username: form.username.value,
    password: form.password.value,
    confirmPassword: form.confirmPassword.value
  });

  if (!ok) {
    messageEl.textContent = body.error || 'Registration failed.';
    return;
  }

  messageEl.style.color = '#a5d6a7';
  messageEl.textContent = 'Account created — you can log in now.';
  form.reset();
});
