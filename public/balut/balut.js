// public/balut/balut.js
// Daily Tally page logic. Dashboard/History/Reports are stubbed for now.

const state = {
  tallyDate: new Date().toISOString().slice(0, 10), // YYYY-MM-DD
  rowsByProduct: new Map() // productId -> { data, rowEl }
};

// --- Nav switching ---

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`page-${btn.dataset.page}`).classList.add('active');
    document.getElementById('page-title').textContent = btn.textContent;
  });
});

// --- Date/time display (12-hour, AM/PM, per earlier feedback) ---

function updateDateTime() {
  const now = new Date();
  const options = {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  };
  document.getElementById('current-datetime').textContent = now.toLocaleString('en-US', options);
}
updateDateTime();
setInterval(updateDateTime, 1000 * 30);

// --- Confirmation modal ---

function confirmAction(message) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-message').textContent = message;
    modal.classList.add('active');

    const cleanup = (result) => {
      modal.classList.remove('active');
      yesBtn.removeEventListener('click', onYes);
      noBtn.removeEventListener('click', onNo);
      resolve(result);
    };
    const onYes = () => cleanup(true);
    const onNo = () => cleanup(false);

    const yesBtn = document.getElementById('confirm-yes');
    const noBtn = document.getElementById('confirm-no');
    yesBtn.addEventListener('click', onYes);
    noBtn.addEventListener('click', onNo);
  });
}

// --- Daily Tally: load + render ---

const categoryToContainer = {
  egg: document.getElementById('egg-rows'),
  pastil: document.getElementById('pastil-rows'),
  drink: document.getElementById('drink-rows')
};

const rowTemplate = document.getElementById('product-row-template');

function computeSold(yesterday, added, remaining) {
  if (yesterday == null || added == null || remaining == null) return null;
  return yesterday + added - remaining;
}

function renderRow(product) {
  const rowEl = rowTemplate.content.firstElementChild.cloneNode(true);
  rowEl.dataset.productId = product.productId;
  rowEl.querySelector('.product-name').textContent = product.name;

  const yesterdayInput = rowEl.querySelector('.qty-yesterday');
  const addedInput = rowEl.querySelector('.qty-added');
  const remainingInput = rowEl.querySelector('.qty-remaining');
  const soldDisplay = rowEl.querySelector('.qty-sold-display');

  yesterdayInput.value = product.yesterdayQty ?? '';
  addedInput.value = product.addedQty ?? 0;
  remainingInput.value = product.remainingQty ?? '';

  const refreshSold = () => {
    const sold = computeSold(
      yesterdayInput.value === '' ? null : Number(yesterdayInput.value),
      addedInput.value === '' ? null : Number(addedInput.value),
      remainingInput.value === '' ? null : Number(remainingInput.value)
    );
    soldDisplay.textContent = sold == null ? 'Sold: —' : `Sold: ${sold}`;
  };
  [yesterdayInput, addedInput, remainingInput].forEach((el) =>
    el.addEventListener('input', refreshSold)
  );
  refreshSold();

  categoryToContainer[product.category].appendChild(rowEl);
  state.rowsByProduct.set(product.productId, {
    rowEl, yesterdayInput, addedInput, remainingInput, soldDisplay, category: product.category
  });
}

async function loadDailyTally(date) {
  Object.values(categoryToContainer).forEach((el) => (el.innerHTML = ''));
  state.rowsByProduct.clear();

  const res = await fetch(`/api/balut/daily-tally/${date}`, { credentials: 'same-origin' });
  if (!res.ok) {
    console.error('Failed to load daily tally');
    return;
  }
  const products = await res.json();
  products.forEach(renderRow);
  refreshQuickSummary(products);
}

function refreshQuickSummary(products) {
  const summaryEl = document.getElementById('quick-summary');
  const savedCount = products.filter((p) => p.saved).length;
  summaryEl.innerHTML = `<p>${savedCount} / ${products.length} products tallied today</p>`;
}

// --- Saving a column ---

async function saveCategory(category) {
  const rowsInCategory = [...state.rowsByProduct.entries()]
    .filter(([, row]) => row.category === category);

  const confirmed = await confirmAction(`Save ${category} tally for ${state.tallyDate}?`);
  if (!confirmed) return;

  for (const [productId, row] of rowsInCategory) {
    const yesterdayQty = Number(row.yesterdayInput.value || 0);
    const addedQty = Number(row.addedInput.value || 0);
    const remainingQty = Number(row.remainingInput.value || 0);

    try {
      const res = await fetch('/api/balut/daily-tally', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          productId, tallyDate: state.tallyDate, yesterdayQty, addedQty, remainingQty
        })
      });
      if (!res.ok) {
        const body = await res.json();
        console.error('Save failed for product', productId, body.error);
        continue;
      }

      // Reset fields to empty, but carry the just-saved Remaining
      // forward as the new Yesterday suggestion — per earlier feedback.
      row.addedInput.value = 0;
      row.yesterdayInput.value = remainingQty;
      row.remainingInput.value = '';
      row.soldDisplay.textContent = 'Sold: —';
    } catch (err) {
      console.error('Save request failed:', err);
    }
  }
}

document.querySelectorAll('.save-btn').forEach((btn) => {
  btn.addEventListener('click', () => saveCategory(btn.dataset.category));
});

// --- Date picker ---

const dateInput = document.getElementById('tally-date');
dateInput.value = state.tallyDate;
dateInput.addEventListener('change', () => {
  state.tallyDate = dateInput.value;
  loadDailyTally(state.tallyDate);
});

// --- Init ---

loadDailyTally(state.tallyDate);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').catch((err) => {
    console.warn('Service worker registration failed:', err);
  });
}
