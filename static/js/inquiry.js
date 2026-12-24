/**
 * VALKYR GT-01 — Studio Inquiry & Live 3D Configuration Form Controller (POST /api/inquiries)
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const studioConfigState = {
  paintHex: '#2e333c',
  paintName: 'Grafit tamno siva',
  finish: 'Metalik',
  mode: 'Sport'
};

export function updateConfigSummaryUI() {
  const chip = document.getElementById('cfgPaintChip');
  const paintTxt = document.getElementById('cfgPaintText');
  const finishTxt = document.getElementById('cfgFinishText');
  const modeTxt = document.getElementById('cfgModeText');

  const fullPaint = `${studioConfigState.paintName} (${studioConfigState.paintHex})`;
  if (chip) chip.style.backgroundColor = studioConfigState.paintHex;
  if (paintTxt) paintTxt.textContent = fullPaint;
  if (finishTxt) finishTxt.textContent = studioConfigState.finish;
  if (modeTxt) modeTxt.textContent = studioConfigState.mode;
}

export function initStudioInquiryForm() {
  updateConfigSummaryUI();

  const form = document.getElementById('studio-inquiry-form');
  if (!form) return;

  const nameInput = document.getElementById('inq-name');
  const emailInput = document.getElementById('inq-email');
  const orgInput = document.getElementById('inq-org');
  const typeSelect = document.getElementById('inq-type');
  const msgInput = document.getElementById('inq-msg');
  const consentInput = document.getElementById('inq-consent');
  const hpInput = document.getElementById('inq-website');
  const submitBtn = document.getElementById('inq-submit');
  const statusBox = document.getElementById('inq-status');

  const fieldMap = {
    full_name: { el: nameInput, errId: 'err-inq-name' },
    email: { el: emailInput, errId: 'err-inq-email' },
    organization: { el: orgInput, errId: 'err-inq-org' },
    inquiry_type: { el: typeSelect, errId: 'err-inq-type' },
    message: { el: msgInput, errId: 'err-inq-msg' },
    consent: { el: consentInput, errId: 'err-inq-consent' }
  };

  function clearErrors() {
    Object.values(fieldMap).forEach(({ el, errId }) => {
      if (el) {
        el.classList.remove('is-invalid');
        el.removeAttribute('aria-invalid');
      }
      const errEl = document.getElementById(errId);
      if (errEl) errEl.textContent = '';
    });
    if (statusBox) {
      statusBox.hidden = true;
      statusBox.className = 'form-status';
      statusBox.textContent = '';
    }
  }

  function setFieldError(key, msg) {
    const target = fieldMap[key];
    if (!target) return;
    if (target.el) {
      target.el.classList.add('is-invalid');
      target.el.setAttribute('aria-invalid', 'true');
    }
    const errEl = document.getElementById(target.errId);
    if (errEl) errEl.textContent = msg;
  }

  function showStatus(kind, msg) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.className = `form-status ${kind === 'success' ? 'is-success' : 'is-error'}`;
    statusBox.textContent = msg;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const payload = {
      full_name: (nameInput.value || '').trim(),
      email: (emailInput.value || '').trim(),
      organization: (orgInput.value || '').trim() || null,
      inquiry_type: typeSelect.value || 'private_presentation',
      selected_paint: `${studioConfigState.paintName} (${studioConfigState.paintHex})`,
      selected_finish: studioConfigState.finish,
      selected_mode: studioConfigState.mode,
      message: (msgInput.value || '').trim(),
      consent: Boolean(consentInput.checked),
      website: hpInput ? hpInput.value : ''
    };

    let hasErr = false;
    if (payload.full_name.length < 2) {
      setFieldError('full_name', 'Unesite ime i prezime (najmanje 2 znaka).');
      hasErr = true;
    }
    if (!EMAIL_RE.test(payload.email)) {
      setFieldError('email', 'Unesite ispravnu email adresu.');
      hasErr = true;
    }
    if (payload.message.length < 10) {
      setFieldError('message', 'Unesite kratku poruku (najmanje 10 znakova).');
      hasErr = true;
    }
    if (!payload.consent) {
      setFieldError('consent', 'Potvrdite saglasnost sa politikom privatnosti.');
      hasErr = true;
    }

    if (hasErr) {
      showStatus('error', 'Proverite označena polja u formi.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Slanje konfiguracije...';

    if (window.location.hostname.endsWith('github.io')) {
      form.reset();
      showStatus('success', `Demo prikaz (GitHub Pages): Konfiguracija [${payload.selected_paint}, ${payload.selected_finish}, ${payload.selected_mode}] je validirana. Za SQLite upis pokrenite FastAPI server.`);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Pošalji studijski upit';
      return;
    }
    try {
      const resp = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));

      if (!resp.ok || !data.ok) {
        if (data.errors && typeof data.errors === 'object') {
          Object.entries(data.errors).forEach(([k, v]) => setFieldError(k, String(v)));
        }
        showStatus('error', data.message || 'Slanje upita nije uspelo.');
        return;
      }

      form.reset();
      const ref = data.inquiry_id ? ` (Ref: ${data.inquiry_id})` : '';
      showStatus('success', `${data.message}${ref}`);
    } catch (_) {
      showStatus('error', 'Mrežna greška pri slanju zahteva. Pokušajte ponovo.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Pošalji studijski upit';
    }
  });
}
