// public/shell/shell.js

async function loadSession() {
  const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
  const data = await res.json();

  if (!data.loggedIn) {
    window.location.href = '/login';
    return;
  }

  document.getElementById('username-display').textContent =
    `${data.username} (${data.role})`;
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  window.location.href = '/login';
});

loadSession();

// PWA: register the service worker (see /service-worker.js at the site root)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').catch((err) => {
    console.warn('Service worker registration failed:', err);
  });
}
