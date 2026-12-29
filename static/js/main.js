/**
 * VALKYR GT-01 — Main Frontend Entry Point
 */
import { cinemaAudio, initCinemaAudio, updateCinemaAudioLevels, cycleAmbientTrack, playStudioRev } from './audio-v8.js';
import { initStudio3D, studio3DContext } from './studio-3d.js';
import { initCinemaDrive } from './cinema-3d.js';
import { initStudioInquiryForm, studioConfigState, updateConfigSummaryUI } from './inquiry.js';

const LIGHTBOX_ITEMS = [
  {
    src: './static/media/detail-01-wheel-brakes.webp',
    alt: 'Kovana felna, guma i karbon-keramička kočnica',
    title: 'Kovane felne, gume i karbon-keramičke kočnice',
    text: 'Tamno siva višestruko kraka kovana felna smanjuje neovešanu masu za 14,2 kg. Šestoklipna bronzana čeljust hvata perforirani karbon-keramički disk od 420 mm.'
  },
  {
    src: './static/media/detail-02-v8-engine.webp',
    alt: '4.0L Twin-Turbo V8 motorni prostor',
    title: '4.0L Twin-Turbo V8 motorni prostor',
    text: 'Karbonski usis, ručno vareni titanijumski vodovi i aluminijumske glave cilindara čine srce pogonskog sklopa od ukupno 920 KS.'
  },
  {
    src: './static/media/detail-03-matrix-laser.webp',
    alt: 'Prednji Matrix LED laserski far',
    title: 'Matrix LED laserska prednja svetla',
    text: 'Dnevni LED potpis u obliku sečiva i 84 adaptivna Matrix piksela obezbeđuju precizno osvetljenje krivina bez zaslepljivanja drugih vozača.'
  },
  {
    src: './static/media/detail-04-rear-oled-diffuser.webp',
    alt: 'Zadnja LED svetlosna traka i karbonski difuzor',
    title: 'Zadnja LED traka i karbonski difuzor',
    text: 'Neprekidna crvena LED traka širine 1,72 m dominira zadnjim krajem iznad dubokog difuzora i dva visoko postavljena titanijumska završetka izduva.'
  }
];

const DRIVE_MODES = {
  comfort: {
    label: 'Comfort',
    power: '680 KS', pBar: 74, pNote: 'Efikasni hibridni balans',
    ride: '122 mm', rBar: 90, rNote: 'Udobno za grad i putovanja',
    wing: '4°', wBar: 22, wNote: 'Minimalni otpor vazduha',
    shift: '110 ms', sBar: 52, sNote: 'Glatke promene stepena',
    rideOffset: 0.045, wingLift: 0.0, wingAngle: -0.02
  },
  sport: {
    label: 'Sport',
    power: '840 KS', pBar: 91, pNote: 'V8 + progresivna e-pomoć',
    ride: '102 mm', rBar: 68, rNote: 'Balans između puta i krivina',
    wing: '11°', wBar: 55, wNote: 'Aktivno prilagođavanje otpora',
    shift: '68 ms', sBar: 78, sNote: '8-stepeni sa duplim kvačilom',
    rideOffset: 0.0, wingLift: 0.06, wingAngle: -0.14
  },
  track: {
    label: 'Track',
    power: '920 KS', pBar: 100, pNote: 'Puni hibridni boost za stazu',
    ride: '78 mm', rBar: 35, rNote: 'Maksimalno nisko težište',
    wing: '22°', wBar: 100, wNote: 'Pun aerodinamički potisak',
    shift: '39 ms', sBar: 100, sNote: 'Trkačka kalibracija kvačila',
    rideOffset: -0.048, wingLift: 0.14, wingAngle: -0.32
  }
};

function initDynamicYear() {
  const yr = String(new Date().getFullYear());
  document.querySelectorAll('[data-current-year]').forEach((el) => {
    el.textContent = yr;
  });
}

function initScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    bar.style.width = `${pct}%`;
  }, { passive: true });
}

function initMobileDrawer() {
  const btn = document.getElementById('hamburgerBtn');
  const drawer = document.getElementById('mobileDrawer');
  if (!btn || !drawer) return;

  function setOpen(open) {
    drawer.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  btn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));

  document.addEventListener('click', (e) => {
    if (drawer.classList.contains('open') && !drawer.contains(e.target) && !btn.contains(e.target)) {
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      setOpen(false);
      btn.focus();
    }
  });
}

function initLightbox() {
  const lightbox = document.getElementById('lightbox');
  const closeBtn = document.getElementById('lightboxClose');
  const imgEl = document.getElementById('lightboxImg');
  const titleEl = document.getElementById('lightboxTitle');
  const textEl = document.getElementById('lightboxText');
  if (!lightbox || !imgEl) return;

  let currentIdx = 0;
  let lastTrigger = null;

  function showIndex(idx) {
    currentIdx = (idx + LIGHTBOX_ITEMS.length) % LIGHTBOX_ITEMS.length;
    const item = LIGHTBOX_ITEMS[currentIdx];
    imgEl.src = item.src;
    imgEl.alt = item.alt;
    titleEl.textContent = item.title;
    textEl.textContent = item.text;
  }

  function openLb(idx, trigger) {
    lastTrigger = trigger || document.activeElement;
    showIndex(idx);
    lightbox.classList.add('open');
    document.body.classList.add('modal-open');
    if (closeBtn) closeBtn.focus();
  }

  function closeLb() {
    lightbox.classList.remove('open');
    document.body.classList.remove('modal-open');
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  document.querySelectorAll('[data-lightbox]').forEach((card) => {
    card.addEventListener('click', () => openLb(Number(card.dataset.lightbox), card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLb(Number(card.dataset.lightbox), card);
      }
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeLb);
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowRight') showIndex(currentIdx + 1);
    if (e.key === 'ArrowLeft') showIndex(currentIdx - 1);
  });
}

function initDriveModes() {
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = DRIVE_MODES[btn.dataset.mode];
      if (!m) return;
      document.querySelectorAll('.mode-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.getElementById('telPower').textContent = m.power;
      document.getElementById('telPowerBar').style.width = `${m.pBar}%`;
      document.getElementById('telPowerNote').textContent = m.pNote;
      document.getElementById('telRide').textContent = m.ride;
      document.getElementById('telRideBar').style.width = `${m.rBar}%`;
      document.getElementById('telRideNote').textContent = m.rNote;
      document.getElementById('telWing').textContent = m.wing;
      document.getElementById('telWingBar').style.width = `${m.wBar}%`;
      document.getElementById('telWingNote').textContent = m.wNote;
      document.getElementById('telShift').textContent = m.shift;
      document.getElementById('telShiftBar').style.width = `${m.sBar}%`;
      document.getElementById('telShiftNote').textContent = m.sNote;

      if (studio3DContext.state) {
        studio3DContext.state.rideHeightTarget = m.rideOffset;
        studio3DContext.state.wingLiftTarget = m.wingLift;
        studio3DContext.state.wingAngleTarget = m.wingAngle;
      }
      studioConfigState.mode = m.label;
      updateConfigSummaryUI();
    });
  });
}

function initSimulatorAndReviews() {
  const simSlider = document.getElementById('simSpeedSlider');
  if (simSlider) {
    function updateSim() {
      const v = Number(simSlider.value);
      const downforce = Math.round(840 * Math.pow(v / 250, 2));
      const braking = Math.round(28.6 * Math.pow(v / 100, 2));
      const timeTo = (2.4 * Math.pow(v / 100, 1.52)).toFixed(1);
      document.getElementById('simSpeedVal').textContent = `${v} km/h`;
      document.getElementById('simDownforce').textContent = `${downforce} kg`;
      document.getElementById('simBraking').textContent = `${braking} m`;
      document.getElementById('simTime').textContent = `${timeTo} s`;
    }
    simSlider.addEventListener('input', updateSim);
    updateSim();
  }

  ['studioRevBtn', 'chRevBtn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', () => {
        playStudioRev();
        if (studio3DContext.triggerRevFX) studio3DContext.triggerRevFX();
        if (id === 'chRevBtn' && window.innerWidth <= 960) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  });

  const studioTrackNextBtn = document.getElementById('studioTrackNextBtn');
  if (studioTrackNextBtn) studioTrackNextBtn.addEventListener('click', cycleAmbientTrack);

  const studioMusicToggleBtn = document.getElementById('studioMusicToggleBtn');
  if (studioMusicToggleBtn) {
    studioMusicToggleBtn.addEventListener('click', () => {
      initCinemaAudio();
      if (cinemaAudio.ctx && cinemaAudio.ctx.state === 'suspended') {
        cinemaAudio.ctx.resume().catch(() => {});
      }
      cinemaAudio.studioMusicOn = !cinemaAudio.studioMusicOn;
      studioMusicToggleBtn.textContent = `Ambijent: ${cinemaAudio.studioMusicOn ? 'ON' : 'OFF'}`;
      updateCinemaAudioLevels();
      if (cinemaAudio.studioMusicOn && cinemaAudio.triggerStep) cinemaAudio.triggerStep();
    });
  }

  const chAeroWingBtn = document.getElementById('chAeroWingBtn');
  if (chAeroWingBtn) {
    chAeroWingBtn.addEventListener('click', () => {
      const wBtn = document.getElementById('toggleWingBtn');
      if (wBtn) wBtn.click();
      if (window.innerWidth <= 960) window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  const chLightsBtn = document.getElementById('chLightsBtn');
  if (chLightsBtn) {
    chLightsBtn.addEventListener('click', () => {
      const lBtn = document.getElementById('toggleLightsBtn');
      if (lBtn) lBtn.click();
      if (window.innerWidth <= 960) window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  document.querySelectorAll('.rev-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.revFilter;
      document.querySelectorAll('.rev-filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.press-card').forEach((card) => {
        const match = filter === 'all' || card.dataset.revCat === filter;
        card.classList.toggle('hidden', !match);
      });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initDynamicYear();
  initScrollProgress();
  initMobileDrawer();
  initStudio3D();
  initCinemaDrive();
  initLightbox();
  initDriveModes();
  initSimulatorAndReviews();
  initStudioInquiryForm();
});
