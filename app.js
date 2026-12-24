/* Sreejith & Nilla — static 3D wedding invitation.
   No build step, no backend. Three.js is loaded dynamically from a CDN;
   if it fails, the page still works on the flat page background. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WEDDING = new Date('2032-01-14T07:30:00+05:30');

  /* ---------- Sound: off by default, only after a user gesture ---------- */
  var soundOn = false;
  var audioCtx = null;
  function chime(freq) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = freq || 660;
      g.gain.setValueAtTime(0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.2);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 1.2);
    } catch (e) { /* sound is optional */ }
  }
  var soundBtn = $('#sound-toggle');
  if (soundBtn) soundBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.textContent = soundOn ? 'Sound: on' : 'Sound: off';
    if (soundOn) chime(660);
  });

  /* ---------- Chapter nav: highlight the section in view ---------- */
  var navLinks = $$('.chapter-nav a');
  var navMap = {};
  navLinks.forEach(function (a) { navMap[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.remove('active'); });
          var link = navMap[en.target.id];
          if (link) link.classList.add('active');
        }
      });
    }, { rootMargin: '-40% 0px -50% 0px' });
    $$('.chapter').forEach(function (s) { io.observe(s); });
  }

  /* ---------- Threshold: kolam reveal on scroll + tap ---------- */
  var kolamPaths = $$('.kolam-path');
  var kolamLabel = $('#kolam-progress');
  var kolamTapProgress = 0;
  kolamPaths.forEach(function (p) {
    var len = 600;
    p.style.strokeDasharray = String(len);
    p.style.strokeDashoffset = String(len);
  });
  function setKolam(progress) {
    progress = Math.max(0, Math.min(1, progress));
    kolamPaths.forEach(function (p, i) {
      var local = Math.max(0, Math.min(1, progress * kolamPaths.length - i));
      p.style.strokeDashoffset = String(600 * (1 - local));
    });
    if (kolamLabel) kolamLabel.textContent = 'Kolam revealed: ' + Math.round(progress * 100) + '%';
  }
  var kolamTap = $('#kolam-tap');
  if (kolamTap) kolamTap.addEventListener('click', function () {
    kolamTapProgress = Math.min(1, kolamTapProgress + 0.2);
    updateKolamFromScroll();
    chime(523);
  });
  function updateKolamFromScroll() {
    var sec = $('#threshold');
    if (!sec) return;
    var r = sec.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    var scrollP = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
    setKolam(Math.max(scrollP, kolamTapProgress));
  }
  $$('.bell-btn').forEach(function (b) {
    b.addEventListener('click', function () { chime(Number(b.dataset.note) || 523); });
  });

  /* ---------- Pillar Hall: family scrolls ---------- */
  $$('.scroll-card').forEach(function (card) {
    var btn = $('.unfurl-btn', card), text = $('.scroll-text', card);
    if (!btn || !text) return;
    btn.addEventListener('click', function () {
      var open = text.hidden;
      text.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Roll this scroll back up' : 'Unfurl this scroll';
    });
  });

  /* ---------- Our Story: moments + gallery dialog ---------- */
  var storyPhotos = [
    { src: 'screenshots/our-story.png', alt: 'Brass-framed wedding photographs hanging across the courtyard.', cap: 'First meeting — a chance meeting, a shared smile.' },
    { src: 'screenshots/gopuram.png', alt: 'The couple\u2019s names above a painted gopuram framed by palms.', cap: 'Growing together — walks, filter coffee, and long talks.' },
    { src: 'screenshots/lantern-opening.png', alt: 'Paper lanterns lift through clouds above the invitation title.', cap: 'The promise — two families, one blessing, one day.' }
  ];
  var storyIndex = 0;
  var storyImg = $('#story-img'), storyCap = $('#story-caption');
  function showMoment(i) {
    storyIndex = ((i % storyPhotos.length) + storyPhotos.length) % storyPhotos.length;
    var p = storyPhotos[storyIndex];
    if (storyImg) { storyImg.src = p.src; storyImg.alt = p.alt; }
    if (storyCap) storyCap.textContent = p.cap;
    $$('.moment-btn').forEach(function (b, j) { b.classList.toggle('active', j === storyIndex); });
    var gi = $('#gallery-img'), gc = $('#gallery-caption');
    if (gi) { gi.src = p.src; gi.alt = p.alt; }
    if (gc) gc.textContent = p.cap;
  }
  $$('.moment-btn').forEach(function (b) {
    b.addEventListener('click', function () { showMoment(Number(b.dataset.index) || 0); });
  });
  var gallery = $('#gallery'), lastFocus = null;
  function openGallery() {
    if (!gallery) return;
    lastFocus = document.activeElement;
    showMoment(storyIndex);
    if (typeof gallery.showModal === 'function') gallery.showModal();
    var close = $('#gallery-close'); if (close) close.focus();
  }
  function closeGallery() {
    if (gallery && gallery.open) gallery.close();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  var openGalleryBtn = $('#open-gallery');
  if (openGalleryBtn) openGalleryBtn.addEventListener('click', openGallery);
  var gp = $('#gallery-prev'), gn = $('#gallery-next'), gcBtn = $('#gallery-close');
  if (gp) gp.addEventListener('click', function () { showMoment(storyIndex - 1); });
  if (gn) gn.addEventListener('click', function () { showMoment(storyIndex + 1); });
  if (gcBtn) gcBtn.addEventListener('click', closeGallery);
  if (gallery) gallery.addEventListener('close', function () {
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  });

  /* ---------- Muhurtham: 5 wicks, countdown, calendar ---------- */
  var litWicks = [];
  var medallions = $$('.medallion');
  var calendarBox = $('#calendar-box');
  var countdownEl = $('#countdown');
  function tickCountdown() {
    if (!countdownEl) return;
    var ms = Math.max(0, WEDDING.getTime() - Date.now());
    var d = Math.floor(ms / 86400000);
    var h = Math.floor(ms / 3600000) % 24;
    var m = Math.floor(ms / 60000) % 60;
    var s = Math.floor(ms / 1000) % 60;
    countdownEl.textContent = ms === 0 ? 'The muhurtham has arrived!' :
      d + ' days, ' + h + ' hours, ' + m + ' minutes, ' + s + ' seconds to go';
    var setBox = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = String(v); };
    setBox('cd-days', d); setBox('cd-hours', h); setBox('cd-mins', m); setBox('cd-secs', s);
  }
  function lightWick(i, btn) {
    if (litWicks.indexOf(i) !== -1) return; // repeated taps cannot over-count
    litWicks.push(i);
    if (btn) btn.setAttribute('aria-pressed', 'true');
    var med = medallions[i];
    if (med) med.hidden = false;
    chime(440 + i * 80);
    if (window.__lightWick3D) window.__lightWick3D(i);
    if (litWicks.length === 5 && calendarBox) {
      calendarBox.hidden = false;
      tickCountdown();
      setInterval(tickCountdown, 1000);
    }
  }
  tickCountdown(); setInterval(tickCountdown, 1000);
  $$('.wick-btn').forEach(function (b) {
    b.addEventListener('click', function () { lightWick(Number(b.dataset.wick), b); });
  });
  var icsBtn = $('#ics-btn');
  function downloadIcs() {
    var det = window.__weddingDetails || {groom:'Sreejith',bride:'Nilla',place:'Chennai, Tamil Nadu',venue:''};
    function icsStamp(addMin){var t=new Date(WEDDING.getTime()+addMin*60000);return t.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');}
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sreejith & Nilla//Wedding//EN',
      'BEGIN:VEVENT', 'UID:sreejith-nilla-2032@example', 'DTSTAMP:20261201T000000Z',
      'DTSTART:'+icsStamp(0), 'DTEND:'+icsStamp(90),
      'SUMMARY:'+det.groom+' & '+det.bride+' Wedding', 'LOCATION:'+(det.venue||det.place).replace(/,/g,'\\\\,'),
      'DESCRIPTION:'+det.groom+' and '+det.bride+' wedding muhurtham, '+det.place+'.',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var blob = new Blob([ics], { type: 'text/calendar' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sreejith-nilla-wedding.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  if (icsBtn) icsBtn.addEventListener('click', downloadIcs);
  $$('.js-ics').forEach(function (b) { b.addEventListener('click', downloadIcs); });

  /* ---------- Celebrations: flip cards ---------- */
  $$('.flip-card').forEach(function (card) {
    $$('.flip-btn', card).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var flipped = card.classList.toggle('flipped');
        $$('.flip-btn', card).forEach(function (b) { b.setAttribute('aria-expanded', String(flipped)); });
      });
    });
  });

  /* ---------- Feast: serve dishes one by one ---------- */
  var MENU = [
    ['Sadham', 'Steamed rice, the heart of the leaf.'],
    ['Sambar', 'Lentils and vegetables, gently spiced.'],
    ['Rasam', 'Peppery, tangy and warming.'],
    ['Poriyal', 'Seasonal vegetables with coconut.'],
    ['Kootu', 'Lentils and vegetables, comfortingly mild.'],
    ['Appalam', 'Crisp papad, served on the side.'],
    ['Payasam', 'Sweet milk payasam to finish.'],
    ['Banana', 'A ripe banana — the traditional close.']
  ];
  var served = 0;
  var leaf = $('#leaf'), feastStatus = $('#feast-status');
  var serveBtn = $('#serve-btn'), clearBtn = $('#clear-leaf');
  function renderFeast() {
    if (!leaf) return;
    leaf.innerHTML = '';
    if (served === 0) {
      var p = document.createElement('p');
      p.className = 'leaf-empty'; p.textContent = 'The leaf is empty. Serve the first dish.';
      leaf.appendChild(p);
    }
    for (var i = 0; i < served; i++) {
      var chip = document.createElement('span');
      chip.className = 'dish'; chip.textContent = MENU[i][0];
      leaf.appendChild(chip);
    }
    if (feastStatus) feastStatus.textContent = served === MENU.length
      ? 'All ' + MENU.length + ' dishes served. ' + MENU[MENU.length - 1][1]
      : served + ' of ' + MENU.length + ' dishes served.' + (served ? ' Last served: ' + MENU[served - 1][0] + ' — ' + MENU[served - 1][1] : '');
    if (serveBtn) serveBtn.disabled = served >= MENU.length;
    if (clearBtn) clearBtn.hidden = served < MENU.length;
  }
  if (serveBtn) serveBtn.addEventListener('click', function () {
    if (served < MENU.length) { served += 1; renderFeast(); chime(392); }
  });
  if (clearBtn) clearBtn.addEventListener('click', function () { served = 0; renderFeast(); });
  renderFeast();

  /* ---------- RSVP: localStorage only, no server ---------- */
  var rsvpForm = $('#rsvp-form'), rsvpConfirm = $('#rsvp-confirm');
  var nameInput = $('#guest-name');
  try {
    var params = new URLSearchParams(window.location.search);
    var guest = params.get('guest');
    if (guest && nameInput && !nameInput.value) nameInput.value = guest;
    var saved = JSON.parse(window.localStorage.getItem('sreejith-nilla-rsvp') || 'null');
    if (saved && saved.name && nameInput) nameInput.value = saved.name;
  } catch (e) { /* storage is optional */ }
  if (rsvpForm) rsvpForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var data = new FormData(rsvpForm);
    var attending = data.get('attending') || 'yes';
    var reply = {
      name: String(data.get('name') || '').trim(),
      attending: attending,
      guests: attending === 'no' ? 0 : Number(data.get('guests') || 1),
      meal: String(data.get('meal') || ''),
      events: attending === 'no' ? [] : data.getAll('events'),
      message: String(data.get('message') || '').trim(),
      savedAt: new Date().toISOString()
    };
    if (!reply.name) { nameInput.focus(); return; }
    try { window.localStorage.setItem('sreejith-nilla-rsvp', JSON.stringify(reply)); } catch (e) { /* ignore */ }
    if (rsvpConfirm) {
      rsvpConfirm.hidden = false;
      rsvpConfirm.innerHTML = '';
      var h3 = document.createElement('h3');
      h3.textContent = attending === 'no' ? 'Reply saved — we will miss you' : 'Reply saved — see you there!';
      var p = document.createElement('p');
      p.textContent = reply.name + ' · ' + (attending === 'no' ? 'Not attending' : reply.guests + ' guest(s)') +
        (reply.events.length ? ' · ' + reply.events.join(', ') : '') +
        (reply.message ? ' · \u201c' + reply.message + '\u201d' : '') +
        ' — saved in this browser only, no server was contacted.';
      rsvpConfirm.appendChild(h3); rsvpConfirm.appendChild(p);
    }
    var wa = $('#rsvp-wa');
    if (wa) {
      var txt = 'RSVP: ' + reply.name + ' — ' + (attending === 'no' ? 'cannot attend' : 'attending, ' + reply.guests + ' guest(s)') +
        (reply.message ? '. ' + reply.message : '') + ' (Sreejith & Nilla wedding showcase, 14 January 2032)';
      wa.href = 'https://wa.me/?text=' + encodeURIComponent(txt);
      wa.hidden = false;
    }
    chime(784);
  });

  /* ---------- Blessings: scatter + floating lamps, localStorage only ---------- */
  var BLESS_KEY = 'sreejith-nilla-blessings';
  var BLESS_COUNT_KEY = 'sreejith-nilla-blessing-count';
  var blessingArea = $('#blessing-area'), blessingCountEl = $('#blessing-count');
  var blessingLamps = $('#blessing-lamps');
  var blessingCount = 0, blessings = [];
  try {
    blessingCount = Number(window.localStorage.getItem(BLESS_COUNT_KEY) || 0) || 0;
    blessings = JSON.parse(window.localStorage.getItem(BLESS_KEY) || '[]')
      .map(function (b) { return typeof b === 'string' ? { name: '', text: b } : b; });
    if (!blessings.length) blessings = [
      { name: '', text: 'Vazhga valamudan!' },
      { name: '', text: 'வாழ்க வளமுடன் — live in abundance!' }
    ];
  } catch (e) { blessingCount = 0; blessings = []; }
  function renderBlessings() {
    if (blessingCountEl) blessingCountEl.textContent = String(blessingCount);
    if (!blessingLamps) return;
    blessingLamps.innerHTML = '';
    blessings.forEach(function (b) {
      var s = document.createElement('span');
      s.className = 'blessing-lamp'; s.textContent = b.text;
      blessingLamps.appendChild(s);
    });
    var wall = $('#blessing-wall');
    if (wall) {
      wall.innerHTML = '';
      blessings.slice().reverse().forEach(function (b) {
        var card = document.createElement('article');
        card.className = 'blessing-card';
        var msg = document.createElement('p'); msg.textContent = b.text;
        var who = document.createElement('p'); who.className = 'blessing-who';
        who.textContent = b.name ? '— ' + b.name : '— A well-wisher';
        card.appendChild(msg); card.appendChild(who); wall.appendChild(card);
      });
    }
  }
  function scatter(x, y) {
    if (!blessingArea) return;
    for (var i = 0; i < 6; i++) {
      var s = document.createElement('span');
      s.className = 'scatter';
      s.setAttribute('aria-hidden', 'true');
      s.style.left = Math.max(0, Math.min(92, x + (Math.random() * 16 - 8))) + '%';
      s.style.top = Math.max(0, Math.min(80, y + (Math.random() * 10 - 5))) + '%';
      blessingArea.appendChild(s);
      setTimeout(function (el) { el.remove(); }.bind(null, s), 1200);
    }
    blessingCount += 1;
    try { window.localStorage.setItem(BLESS_COUNT_KEY, String(blessingCount)); } catch (e) { /* ignore */ }
    renderBlessings();
  }
  if (blessingArea) {
    blessingArea.addEventListener('click', function (ev) {
      var r = blessingArea.getBoundingClientRect();
      scatter(((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100);
      chime(587);
    });
    blessingArea.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); scatter(50, 50); }
    });
  }
  var blessingForm = $('#blessing-form');
  if (blessingForm) blessingForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = $('#blessing-text');
    var text = input ? input.value.trim() : '';
    if (!text) return;
    var nameEl = $('#blessing-name');
    blessings.push({ name: nameEl ? nameEl.value.trim() : '', text: text });
    try { window.localStorage.setItem(BLESS_KEY, JSON.stringify(blessings)); } catch (e) { /* ignore */ }
    if (input) input.value = '';
    renderBlessings();
    chime(880);
  });
  renderBlessings();

  /* ---------- Finale: a thousand lamps ---------- */
  var lampGrid = $('#lamp-grid');
  var lampDots = [];
  if (lampGrid) {
    for (var li = 0; li < 60; li++) {
      var dot = document.createElement('span');
      dot.className = 'lamp-dot';
      lampGrid.appendChild(dot); lampDots.push(dot);
    }
  }
  var finaleMsg = $('#finale-message');
  var lightFirst = $('#light-first');
  var waveStarted = false;
  if (lightFirst) lightFirst.addEventListener('click', function () {
    if (waveStarted) return;
    waveStarted = true;
    lightFirst.disabled = true;
    if (window.__startLampWave) window.__startLampWave();
    lampDots.forEach(function (dot, i) {
      setTimeout(function () { dot.classList.add('lit'); }, reducedMotion ? 0 : i * 45);
    });
    setTimeout(function () {
      if (finaleMsg) finaleMsg.textContent = 'All the lamps are lit. Vazhga valamudan — may you live in abundance!';
      chime(1046);
    }, reducedMotion ? 100 : 60 * 45 + 300);
  });
  var backTop = $('#back-top');
  if (backTop) backTop.addEventListener('click', function (ev) {
    ev.preventDefault();
    var top = $('#opening');
    if (top) top.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  });


  /* ---------- Tamil / English toggle + share invite ---------- */
  var LIVE_URL = 'https://sreejithsureshkumar7-sketch.github.io/sreejith-nilla-wedding-showcase/';
  var lang = 'en';
  try { lang = window.localStorage.getItem('sreejith-nilla-lang') || 'en'; } catch (e) { /* ignore */ }
  var langBtn = $('#lang-toggle');
  function applyLang() {
    $$('[data-en]').forEach(function (el) {
      el.textContent = lang === 'ta' ? el.getAttribute('data-ta') : el.getAttribute('data-en');
    });
    document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
    if (langBtn) {
      langBtn.textContent = lang === 'ta' ? 'English' : 'தமிழ்';
      langBtn.setAttribute('aria-pressed', String(lang === 'ta'));
    }
    try { window.localStorage.setItem('sreejith-nilla-lang', lang); } catch (e) { /* ignore */ }
  }
  if (langBtn) langBtn.addEventListener('click', function () {
    lang = lang === 'ta' ? 'en' : 'ta'; applyLang(); chime(659);
  });
  applyLang();
  function shareStatus(msg) {
    var el = $('#share-status');
    if (el) { el.hidden = false; el.textContent = msg; }
  }
  function copyInvite() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(LIVE_URL).then(function () {
        shareStatus('Invite link copied: ' + LIVE_URL);
      }, function () { shareStatus(LIVE_URL); });
    } else { shareStatus(LIVE_URL); }
  }
  var copyBtn = $('#copy-link');
  if (copyBtn) copyBtn.addEventListener('click', copyInvite);
  var shareBtn = $('#share-invite');
  if (shareBtn) shareBtn.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: (window.__weddingDetails ? window.__weddingDetails.groom+' & '+window.__weddingDetails.bride+' — Wedding Showcase' : 'Sreejith & Nilla — Wedding Showcase'), text: (window.__shareText || 'Sreejith & Nilla wedding showcase — 14 January 2032, Chennai'), url: LIVE_URL })
        .catch(function () { /* user cancelled */ });
    } else { copyInvite(); var hero = $('#opening'); if (hero) hero.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }); }
  });

  /* ---------- Scroll: kolam + camera progress ---------- */
  var scrollProgress = 0;
  function onScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / max));
    updateKolamFromScroll();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- REAL 3D temple world (Three.js, no image backdrop) ---------- */
  var canvas = $('#scene');
  function loadThree() { return import('three').then(function (m) { return m; }); }
  loadThree().then(function (THREE) {
    if (!canvas) return;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true }); }
    catch (e) { canvas.style.display = 'none'; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, reducedMotion ? 1 : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = !reducedMotion;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6c177);
    scene.fog = new THREE.Fog(0xf2b880, 45, 190);
    var camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 400);

    var sun = new THREE.DirectionalLight(0xffc98a, 2.4);
    sun.position.set(28, 38, 18); sun.castShadow = !reducedMotion;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -45; sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
    scene.add(sun); scene.add(sun.target);
    scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x7a5a38, 0.95));
    scene.add(new THREE.AmbientLight(0xffe0b3, 0.45));
    var lampLight = new THREE.PointLight(0xffb300, 0, 70); lampLight.position.set(0, 5, -62); scene.add(lampLight);

    function mat(c, e, ei, rough) { return new THREE.MeshStandardMaterial({ color: c, emissive: e || 0, emissiveIntensity: ei || 0, roughness: rough == null ? 0.85 : rough, metalness: 0.04 }); }
    function add(parent, mesh, x, y, z) { mesh.position.set(x || 0, y || 0, z || 0); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; }
    function box(p, w, h, d, c, x, y, z, e, ei) { return add(p, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, e, ei)), x, y, z); }
    function cyl(p, rt, rb, h, c, x, y, z, seg) { return add(p, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat(c)), x, y, z); }
    function sph(p, r, c, x, y, z, e, ei) { return add(p, new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(c, e, ei)), x, y, z); }
    function cone(p, r, h, c, x, y, z, e, ei) { return add(p, new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat(c, e, ei)), x, y, z); }
    var world = new THREE.Group(); scene.add(world);
    var anim = { flames: [], lanterns: [], petals: null, garlands: [] };
    function roundTex(color){var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');var g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,color);g.addColorStop(0.55,color.replace('1)','0.45)'));g.addColorStop(1,color.replace('1)','0)'));x.fillStyle=g;x.beginPath();x.arc(32,32,30,0,6.29);x.fill();return new THREE.CanvasTexture(c);}

    /* Sky dome: warm gradient */
    var skyGeo = new THREE.SphereGeometry(260, 24, 14);
    var skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(0x7fb2e8) }, mid: { value: new THREE.Color(0xf6c177) }, bot: { value: new THREE.Color(0xff9e64) } },
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h=normalize(vP).y; vec3 c=h>0.18?mix(mid,top,smoothstep(0.18,0.75,h)):mix(bot,mid,smoothstep(-0.25,0.18,h)); gl_FragColor=vec4(c,1.0); }' });
    scene.add(new THREE.Mesh(skyGeo, skyMat));
    var sunBall = sph(scene, 7, 0xffdf9e, 55, 34, -150, 0xffb347, 1.6); sunBall.castShadow = false;
    /* Clouds */
    for (var ci = 0; ci < 14; ci++) {
      var cloud = new THREE.Group();
      for (var cj = 0; cj < 4; cj++) { var cs = sph(cloud, 2.2 + Math.random() * 2.4, 0xfff1dd, cj * 2.6 - 4, Math.random(), Math.random() * 2, 0xffc9a0, 0.25); cs.castShadow = false; cs.scale.y = 0.55; }
      cloud.position.set((Math.random() - 0.5) * 150, 26 + Math.random() * 16, -30 - Math.random() * 110);
      scene.add(cloud);
    }
    /* Distant hills */
    [[-70, -150, 42], [65, -160, 50], [0, -185, 60]].forEach(function (h) {
      var hill = cone(scene, h[2], h[2] * 0.55, 0x5d7a52, h[0], h[2] * 0.2, h[1]); hill.castShadow = false;
    });

    /* Ground, lawns, stone flower path */
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 260), mat(0x6f9a4e));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -62); ground.receiveShadow = true; world.add(ground);
    box(world, 13, 0.22, 240, 0xcbb489, 0, 0.08, -62);
    for (var si = 0; si < 58; si++) {
      var slab = box(world, 5.6, 0.16, 3.1, si % 2 ? 0xd8c49c : 0xc4ab7d, (si % 2 ? 0.35 : -0.35), 0.24, 18 - si * 4.05);
      slab.rotation.y = (si % 3 - 1) * 0.03;
    }
    /* Petals scattered on path (instanced) */
    var petalGeo = new THREE.CircleGeometry(0.22, 7);
    var petalMats = [0xff7fa5, 0xffb347, 0xffffff, 0xe63950];
    petalMats.forEach(function (pc) {
      var inst = new THREE.InstancedMesh(petalGeo, new THREE.MeshStandardMaterial({ color: pc, roughness: 1 }), 130);
      var dummy = new THREE.Object3D();
      for (var pi = 0; pi < 130; pi++) {
        dummy.position.set((Math.random() - 0.5) * 10, 0.36, 16 - Math.random() * 225);
        dummy.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
        dummy.scale.setScalar(0.7 + Math.random());
        dummy.updateMatrix(); inst.setMatrixAt(pi, dummy.matrix);
      }
      world.add(inst);
    });
    /* Flower beds + bushes along path */
    for (var bi = 0; bi < 30; bi++) {
      var side = bi % 2 ? 1 : -1, bz = 14 - bi * 7.6;
      sph(world, 1.15, 0x3e7d3a, side * 8.6, 0.85, bz);
      for (var bf = 0; bf < 7; bf++) sph(world, 0.22, petalMats[bf % 4], side * 8.6 + (Math.random() - 0.5) * 1.8, 1.35 + Math.random() * 0.5, bz + (Math.random() - 0.5) * 1.8, petalMats[bf % 4], 0.25);
    }

    /* Banana / palm trees */
    function tree(x, z, s, banana) {
      var g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); world.add(g);
      var lean = (Math.random() - 0.5) * 0.22;
      for (var ti = 0; ti < 5; ti++) { var seg = cyl(g, 0.32 - ti * 0.03, 0.38 - ti * 0.03, 1.5, banana ? 0x7fae56 : 0x8a6a48, lean * ti * ti * 0.35, 0.75 + ti * 1.35, 0, 9); seg.rotation.z = -lean; }
      var topX = lean * 5.6, topY = 7.4;
      for (var li = 0; li < (banana ? 7 : 9); li++) {
        var leafGeo = new THREE.PlaneGeometry(banana ? 1.5 : 0.8, banana ? 4.6 : 4.2, 1, 6);
        var pos = leafGeo.attributes.position;
        for (var vi = 0; vi < pos.count; vi++) { var vy = pos.getY(vi); pos.setZ(vi, -Math.pow((vy + 2.3) / 4.6, 2) * 1.5); }
        leafGeo.computeVertexNormals();
        var leaf = new THREE.Mesh(leafGeo, new THREE.MeshStandardMaterial({ color: li % 2 ? 0x2e8b47 : 0x43a85c, side: THREE.DoubleSide, roughness: 0.9 }));
        leaf.position.set(topX, topY, 0);
        leaf.rotation.set(-0.9 - Math.random() * 0.35, (li / (banana ? 7 : 9)) * Math.PI * 2, 0, 'YXZ');
        leaf.translateY(2.1); leaf.castShadow = true; g.add(leaf);
      }
      if (banana) { for (var bn = 0; bn < 6; bn++) sph(g, 0.24, 0xf2d13d, topX + 0.5, topY - 0.7 - bn * 0.18, 0.35); }
      else { sph(g, 0.42, 0x6b4a2a, topX + 0.45, topY - 0.35, 0.2); sph(g, 0.38, 0x6b4a2a, topX - 0.4, topY - 0.4, -0.15); }
      return g;
    }
    [[-11, 8, 1.15, 1], [11, 4, 1.25, 0], [-13, -8, 1.3, 0], [13, -14, 1.1, 1], [-12, -26, 1.2, 1], [12, -34, 1.35, 0],
     [-13, -46, 1.15, 0], [13, -54, 1.25, 1], [-12, -68, 1.3, 1], [12, -78, 1.15, 0], [-13, -92, 1.25, 0], [13, -102, 1.2, 1],
     [-16, -118, 1.4, 0], [16, -122, 1.35, 1]].forEach(function (t) { tree(t[0], t[1], t[2], t[3]); });

    /* Brass lamps with glow along path */
    function brassLamp(parent, x, z, s) {
      var g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); parent.add(g);
      cyl(g, 0.85, 1.05, 0.28, 0xb8860b, 0, 0.16, 0, 16);
      cyl(g, 0.16, 0.3, 1.9, 0xc99700, 0, 1.15, 0, 12);
      cyl(g, 0.95, 0.45, 0.55, 0xd4af37, 0, 2.3, 0, 16);
      var flame = cone(g, 0.3, 0.95, 0xffa726, 0, 3.05, 0, 0xff6a00, 2.4); flame.castShadow = false;
      anim.flames.push(flame);
      var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: roundTex('rgba(255,194,102,1)'), color: 0xffc266, transparent: true, opacity: 0.35, depthWrite: false }));
      glow.scale.setScalar(1.9); glow.position.y = 3.05; g.add(glow);
      return g;
    }
    for (var lz = 12; lz >= -118; lz -= 13) { brassLamp(world, -6.4, lz, 0.95); brassLamp(world, 6.4, lz - 6.5, 0.95); }

    /* Garland strings between poles */
    function garland(x1, z1, x2, z2, y) {
      var g = new THREE.Group(); world.add(g); anim.garlands.push(g);
      for (var gi = 0; gi <= 16; gi++) {
        var f = gi / 16, sag = Math.sin(f * Math.PI) * 1.1;
        sph(g, 0.21, gi % 3 === 0 ? 0xffffff : (gi % 2 ? 0xff8f1f : 0xffc61a),
          x1 + (x2 - x1) * f, y - sag, z1 + (z2 - z1) * f, 0xff8f1f, 0.3);
      }
    }
    function polePair(z) {
      cyl(world, 0.14, 0.18, 6.4, 0x0b4a36, -6.8, 3.2, z, 10);
      cyl(world, 0.14, 0.18, 6.4, 0x0b4a36, 6.8, 3.2, z, 10);
      sph(world, 0.34, 0xd4af37, -6.8, 6.6, z, 0xffb300, 0.5); sph(world, 0.34, 0xd4af37, 6.8, 6.6, z, 0xffb300, 0.5);
      garland(-6.8, z, 6.8, z, 6.45);
    }
    [10, -16, -44, -72, -100].forEach(polePair);

    /* Chapter sign boards (3D, canvas text) */
    function sign(text, x, z, ry) {
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
      var cx = cv.getContext('2d');
      cx.fillStyle = '#073d2b'; cx.fillRect(0, 0, 512, 192);
      cx.strokeStyle = '#d4af37'; cx.lineWidth = 10; cx.strokeRect(14, 14, 484, 164);
      cx.fillStyle = '#e8b64c'; cx.font = 'bold 58px Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(text, 256, 100);
      var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
      var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; world.add(g);
      cyl(g, 0.11, 0.14, 3.4, 0x5b4028, -1.5, 1.7, 0, 8); cyl(g, 0.11, 0.14, 3.4, 0x5b4028, 1.5, 1.7, 0, 8);
      var board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.65, 0.16),
        [mat(0x073d2b), mat(0x073d2b), mat(0x073d2b), mat(0x073d2b),
         new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), mat(0x073d2b)]);
      board.position.y = 3.6; board.castShadow = true; g.add(board);
      garland(x - 2.1, z + 0.3, x + 2.1, z + 0.3, 4.55);
      return g;
    }

    /* ===== Gopuram: tiered colourful tower + entrance arch (z=-24) ===== */
    var gopuram = new THREE.Group(); gopuram.position.set(-12.5, 0, -34); gopuram.scale.set(1.18, 1.38, 1.18); world.add(gopuram);
    box(gopuram, 15, 2.4, 10, 0x9a8a6a, 0, 1.2, 0);
    box(gopuram, 5.4, 5.6, 1.2, 0x3a2418, 0, 2.8, 4.6);               /* dark doorway */
    box(gopuram, 6.6, 0.8, 1.5, 0xd4af37, 0, 5.9, 4.6, 0xffb300, 0.3);
    var tierColors = [0xc62828, 0xef6c00, 0xf9a825, 0x2e7d32, 0x1565c0, 0x6a1b9a, 0xad1457];
    var tw = 13.5;
    for (var t = 0; t < 7; t++) {
      var ty = 3.6 + t * 2.15, td = 8.6 - t * 0.75;
      box(gopuram, tw, 1.9, td, tierColors[t], 0, ty, 0, tierColors[t], 0.22);
      box(gopuram, tw + 0.55, 0.34, td + 0.55, 0xffd54f, 0, ty + 1.05, 0, 0xffb300, 0.25);
      /* statue row on each tier front */
      var nStat = Math.max(3, 9 - t);
      for (var st = 0; st < nStat; st++) {
        var sx = (st / (nStat - 1) - 0.5) * (tw - 2.2);
        cone(gopuram, 0.34, 1.15, tierColors[(t + st + 2) % 7], sx, ty + 0.15, td / 2 + 0.28);
        sph(gopuram, 0.24, 0xf2c99a, sx, ty + 0.85, td / 2 + 0.28);
      }
      tw -= 1.55;
    }
    for (var fin = -1; fin <= 1; fin++) {
      cyl(gopuram, 0.32, 0.5, 1.1, 0xd4af37, fin * 1.7, 19.2, 0, 10);
      cone(gopuram, 0.55, 1.9, 0xffd54f, fin * 1.7, 20.6, 0, 0xffb300, 0.7);
    }
    /* Entrance arch over path */
    var arch = new THREE.Group(); arch.position.set(0, 0, -18); world.add(arch);
    [-5.6, 5.6].forEach(function (ax) {
      box(arch, 1.7, 8.6, 1.7, 0x0b4a36, ax, 4.3, 0);
      box(arch, 2.3, 0.7, 2.3, 0xd4af37, ax, 8.9, 0, 0xffb300, 0.3);
      cone(arch, 1.15, 2.4, 0xc62828, ax, 10.4, 0);
      sph(arch, 0.34, 0xffd54f, ax, 11.9, 0, 0xffb300, 0.8);
    });
    box(arch, 13.4, 1.5, 2.1, 0x8c2b39, 0, 9.6, 0);
    box(arch, 13.8, 0.4, 2.4, 0xd4af37, 0, 10.55, 0, 0xffb300, 0.3);
    for (var ai = 0; ai < 11; ai++) sph(arch, 0.4, tierColors[ai % 7], -5.5 + ai * 1.1, 9.6, 1.15, tierColors[ai % 7], 0.35);
    garland(-5.6, -16.8, 5.6, -16.8, 8.7);
    sign('Gopuram', 8.6, -20, -0.35);

    /* ===== Pillar Hall (z=-40..-56) ===== */
    var hall = new THREE.Group(); world.add(hall);
    for (var px = -7.5; px <= 7.5; px += 5) {
      for (var pz = -40; pz >= -56; pz -= 4) {
        cyl(hall, 0.55, 0.7, 7.5, 0xb8a888, px, 3.75, pz, 12);
        box(hall, 1.7, 0.6, 1.7, 0x0b4a36, px, 7.7, pz);
        box(hall, 1.6, 0.5, 1.6, 0x8c2b39, px, 0.45, pz);
        sph(hall, 0.3, 0xffd54f, px, 6.6, pz + 0.62, 0xffb300, 0.7);
      }
    }
    box(hall, 19, 0.8, 21, 0x7a3b2e, 0, 8.4, -48);
    box(hall, 20, 0.45, 22, 0xd4af37, 0, 8.95, -48, 0xffb300, 0.2);
    cone(hall, 3.2, 3.4, 0xc62828, 0, 10.8, -48);
    garland(-7.5, -39.4, 7.5, -39.4, 7.5); garland(-7.5, -56.6, 7.5, -56.6, 7.5);
    sign('Hall', -9.4, -42, 0.4);

    /* ===== Mandapam: muhurtham stage (z=-66) ===== */
    var mand = new THREE.Group(); mand.position.set(0, 0, -68); world.add(mand);
    box(mand, 17, 1.1, 13, 0xa88a5f, 0, 0.55, 0);
    box(mand, 15, 0.35, 11, 0x8c2b39, 0, 1.25, 0);
    [[-7, -5], [7, -5], [-7, 5], [7, 5], [-7, 0], [7, 0]].forEach(function (pp) {
      cyl(mand, 0.42, 0.52, 7.6, 0x0b4a36, pp[0], 4.9, pp[1], 12);
      sph(mand, 0.5, 0xd4af37, pp[0], 8.9, pp[1], 0xffb300, 0.6);
    });
    var roof = cone(mand, 11.5, 4.6, 0xad1457, 0, 11.2, 0); roof.scale.z = 0.78;
    cone(mand, 1.1, 2.6, 0xffd54f, 0, 14.6, 0, 0xffb300, 0.8);
    box(mand, 12, 5.4, 0.5, 0x5e1740, 0, 4.1, -5.2);                    /* backdrop */
    for (var mi = 0; mi < 9; mi++) sph(mand, 0.34, mi % 2 ? 0xffc61a : 0xff8f1f, -5 + mi * 1.25, 6.6, -4.85, 0xff8f1f, 0.5);
    /* couple seats + sacred fire */
    [-1.7, 1.7].forEach(function (sx2) {
      box(mand, 2.1, 0.7, 2.1, 0xd4af37, sx2, 1.8, -2.6, 0xffb300, 0.25);
      box(mand, 2.1, 2.6, 0.45, 0x8c2b39, sx2, 3.2, -3.6);
      sph(mand, 0.55, 0xf2c99a, sx2, 3.35, -2.6);
      cone(mand, 0.85, 1.9, sx2 < 0 ? 0x1565c0 : 0xc62828, sx2, 2.35, -2.6);
    });
    box(mand, 2.6, 0.9, 2.6, 0x6d4c41, 0, 1.85, 0.6);
    var fire = cone(mand, 0.85, 2.3, 0xff8f1f, 0, 3.4, 0.6, 0xff5722, 2.6); fire.castShadow = false;
    anim.flames.push(fire);
    brassLamp(mand, -5.6, 4.2, 1.25); brassLamp(mand, 5.6, 4.2, 1.25);
    garland(-7, -62.6, 7, -62.6, 8.2);
    sign('Muhurtham', 9.6, -62, -0.4);

    /* ===== Venue courtyard + tank (z=-82) ===== */
    var tank = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), mat(0x1d8fb8, 0x0a4a6b, 0.35, 0.35));
    tank.rotation.x = -Math.PI / 2; tank.position.set(-14, 0.18, -86); tank.receiveShadow = true; world.add(tank);
    box(world, 32, 0.5, 1.2, 0x9a8a6a, -14, 0.25, -77.6); box(world, 32, 0.5, 1.2, 0x9a8a6a, -14, 0.25, -94.4);
    for (var lot = 0; lot < 16; lot++) {
      sph(world, 0.55, 0x2e8b47, -26 + Math.random() * 24, 0.3, -80 - Math.random() * 12).scale.y = 0.25;
      sph(world, 0.3, 0xff7fa5, -26 + Math.random() * 24, 0.55, -80 - Math.random() * 12, 0xff7fa5, 0.4);
    }
    var venueHall = new THREE.Group(); venueHall.position.set(13, 0, -86); world.add(venueHall);
    box(venueHall, 13, 6.5, 11, 0xf3e2c2, 0, 3.25, 0);
    var vRoof = cone(venueHall, 10, 4.2, 0x0b4a36, 0, 8.6, 0); vRoof.scale.z = 0.82;
    box(venueHall, 3.4, 4.6, 0.6, 0x5b1a1a, 0, 2.3, 5.6);
    [-4.2, 4.2].forEach(function (wx) { box(venueHall, 2.2, 2.6, 0.4, 0xffd54f, wx, 3.6, 5.6, 0xffb300, 0.7); });
    sign('Venue', -9.4, -80, 0.4);

    /* ===== Feast area (z=-98): tables, banana leaves, dishes ===== */
    var feast = new THREE.Group(); feast.position.set(0, 0, -100); world.add(feast);
    [-6.5, 6.5].forEach(function (fx) {
      box(feast, 9, 0.35, 3.2, 0x8a6a48, fx, 1.55, 0);
      [[-4, -1.3], [4, -1.3], [-4, 1.3], [4, 1.3]].forEach(function (leg) { cyl(feast, 0.14, 0.14, 1.5, 0x5b4028, fx + leg[0], 0.75, leg[1], 8); });
      for (var di = 0; di < 4; di++) {
        var leafP = box(feast, 1.7, 0.08, 1.15, 0x2e8b47, fx - 3.3 + di * 2.2, 1.78, 0);
        leafP.rotation.y = (di % 2 ? 0.15 : -0.15);
        sph(feast, 0.34, 0xffffff, fx - 3.3 + di * 2.2, 1.95, 0).scale.y = 0.55;
        sph(feast, 0.22, [0xff8f1f, 0xc62828, 0xf9a825, 0x7b1fa2][di], fx - 3.05 + di * 2.2, 1.92, 0.38).scale.y = 0.6;
        cyl(feast, 0.2, 0.26, 0.4, 0xd4af37, fx - 3.65 + di * 2.2, 1.95, -0.42, 10);
      }
    });
    [[-6.5, -4.6], [6.5, -4.6], [-6.5, 4.6], [6.5, 4.6]].forEach(function (pp2) { cyl(feast, 0.16, 0.2, 6.8, 0x0b4a36, pp2[0], 3.4, pp2[1], 10); });
    var canopy = box(feast, 22, 0.35, 11.5, 0xef6c00, 0, 7, 0); canopy.rotation.z = 0.02;
    garland(-11, -95.2, 11, -95.2, 6.7);
    sign('Feast', 9.6, -96, -0.4);

    /* ===== RSVP desk (z=-112) ===== */
    var rsvp = new THREE.Group(); rsvp.position.set(-8.5, 0, -114); world.add(rsvp);
    box(rsvp, 6.5, 1.7, 2.4, 0x073d2b, 0, 0.95, 0);
    box(rsvp, 6.9, 0.3, 2.8, 0xd4af37, 0, 1.95, 0, 0xffb300, 0.3);
    box(rsvp, 2.4, 1.7, 0.18, 0xfff8e7, -1.2, 2.75, 0.4).rotation.x = -0.25;
    sph(rsvp, 0.5, 0xff7fa5, 1.8, 2.45, 0.3, 0xff7fa5, 0.4);
    cyl(rsvp, 0.35, 0.45, 0.8, 0xc99700, 1.8, 2.1, 0.3, 12);
    sign('RSVP', 8.8, -112, -0.4);

    /* ===== Blessings wall + lamp finale (z=-126) ===== */
    var wall = new THREE.Group(); wall.position.set(0, 0, -130); world.add(wall);
    box(wall, 20, 8.5, 0.8, 0x073d2b, 0, 4.25, 0);
    box(wall, 21, 0.6, 1.2, 0xd4af37, 0, 8.8, 0, 0xffb300, 0.35);
    var noteColors = [0xfff3c4, 0xffd6e0, 0xd6f2d0, 0xd6e8ff, 0xffe3c2];
    for (var ni = 0; ni < 28; ni++) {
      var note = box(wall, 1.9, 1.5, 0.1, noteColors[ni % 5], -8.4 + (ni % 7) * 2.8, 6.9 - Math.floor(ni / 7) * 1.95, 0.5);
      note.rotation.z = (Math.random() - 0.5) * 0.14;
    }
    garland(-10, -129.2, 10, -129.2, 8.4);
    sign('Blessings', -11.5, -124, 0.45);
    var finaleLamps = [];
    for (var fl2 = 0; fl2 < 48; fl2++) {
      var lampBowl = cyl(world, 0.42, 0.24, 0.32, 0x8a4a2a, -13.2 + (fl2 % 12) * 2.4, 0.35, -120 - Math.floor(fl2 / 12) * 2.1, 10);
      var flm = cone(world, 0.2, 0.65, 0xffa726, lampBowl.position.x, 0.85, lampBowl.position.z, 0xff6a00, 0.25);
      flm.castShadow = false; finaleLamps.push(flm); anim.flames.push(flm);
    }
    var waveStart = null;
    window.__startLampWave = function () { waveStart = performance.now(); };
    var wickFlames = anim.flames.slice(0, 5);
    window.__lightWick3D = function (i) {
      if (wickFlames[i]) wickFlames[i].material.emissiveIntensity = 3;
      lampLight.intensity = Math.min(2.5, 0.8 + (typeof litWicks !== 'undefined' ? litWicks.length : 1) * 0.4);
    };

    /* Sky lanterns + falling petals + stars */
    for (var li2 = 0; li2 < 26; li2++) {
      var lg = new THREE.Group();
      cyl(lg, 0.55, 0.42, 0.95, 0xff8f3d, 0, 0, 0, 10).material = mat(0xff8f3d, 0xff6a00, 1.1);
      cyl(lg, 0.2, 0.3, 0.25, 0x8a4a00, 0, 0.58, 0, 10);
      lg.position.set((Math.random() - 0.5) * 44, 8 + Math.random() * 13, 10 - Math.random() * 120);
      lg.userData = { baseY: lg.position.y, phase: Math.random() * 6.28 };
      world.add(lg); anim.lanterns.push(lg);
    }
    var petalCount = reducedMotion ? 0 : 420;
    if (petalCount) {
      var pGeo = new THREE.BufferGeometry();
      var pPos = new Float32Array(petalCount * 3);
      for (var pp3 = 0; pp3 < petalCount; pp3++) {
        pPos[pp3 * 3] = (Math.random() - 0.5) * 36;
        pPos[pp3 * 3 + 1] = Math.random() * 18;
        pPos[pp3 * 3 + 2] = 14 - Math.random() * 145;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      anim.petals = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: roundTex('rgba(255,183,201,1)'), color: 0xffb7c9, size: 0.2, transparent: true, opacity: 0.85, depthWrite: false }));
      scene.add(anim.petals);
    }
    var starGeo = new THREE.BufferGeometry();
    var starPos = new Float32Array(360 * 3);
    for (var s2 = 0; s2 < 360; s2++) {
      starPos[s2 * 3] = (Math.random() - 0.5) * 220;
      starPos[s2 * 3 + 1] = 22 + Math.random() * 55;
      starPos[s2 * 3 + 2] = -40 - Math.random() * 140;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ map: roundTex('rgba(255,255,255,1)'), color: 0xffffff, size: 0.28, transparent: true, opacity: 0, depthWrite: false }));
    scene.add(stars);
    sign('Opening', -8.8, 6, 0.4);

    /* Camera travel path: one pose per chapter section */
    var path = [
      { p: [3.2, 5.2, 23], l: [-7, 10, -34] },      /* opening: gopuram vista */
      { p: [5.5, 5.5, -6], l: [-11, 13, -34] },    /* gopuram */
      { p: [0, 3.2, -13], l: [0, 5, -30] },      /* threshold / arch */
      { p: [0, 3.6, -34], l: [0, 4, -52] },      /* hall */
      { p: [3, 3.8, -50], l: [0, 4.5, -68] },    /* story -> mandapam */
      { p: [0, 4.2, -55], l: [0, 4.2, -70] },    /* muhurtham */
      { p: [-4, 4.6, -66], l: [4, 4, -86] },     /* celebrations */
      { p: [0, 4.8, -74], l: [2, 4, -92] },      /* venue */
      { p: [0, 4.4, -90], l: [0, 3.4, -104] },   /* feast */
      { p: [2.5, 4, -104], l: [-4, 3.4, -116] }, /* rsvp */
      { p: [0, 4.4, -114], l: [0, 4.4, -130] },  /* blessings */
      { p: [0, 6.5, -108], l: [0, 3.5, -130] }   /* finale lamps */
    ];
    var lightStops = [
      { t: 0, sky: 0xf6c177, fog: 0xf2b880, sun: 0xffc98a, si: 2.4, hi: 0.95 },
      { t: 0.35, sky: 0x9fd0ee, fog: 0xb8d9e8, sun: 0xfff3d6, si: 2.8, hi: 1.05 },
      { t: 0.68, sky: 0xe98a5a, fog: 0xd97a6a, sun: 0xff8a4d, si: 2.0, hi: 0.8 },
      { t: 1, sky: 0x1b1f4d, fog: 0x23265a, sun: 0x8aa0ff, si: 0.7, hi: 0.45 }
    ];
    function applyLighting(t) {
      var a = lightStops[0], b = lightStops[lightStops.length - 1];
      for (var i = 0; i < lightStops.length - 1; i++) if (t >= lightStops[i].t && t <= lightStops[i + 1].t) { a = lightStops[i]; b = lightStops[i + 1]; break; }
      var f = Math.max(0, Math.min(1, (t - a.t) / Math.max(0.001, b.t - a.t)));
      var mix = function (ka, kb) { return new THREE.Color(ka).lerp(new THREE.Color(kb), f); };
      scene.background.copy(mix(a.sky, b.sky));
      scene.fog.color.copy(mix(a.fog, b.fog));
      skyMat.uniforms.mid.value.copy(mix(a.sky, b.sky));
      skyMat.uniforms.bot.value.copy(mix(a.fog, b.fog));
      sun.color.copy(mix(a.sun, b.sun));
      sun.intensity = a.si + (b.si - a.si) * f;
      stars.material.opacity = t > 0.72 ? (t - 0.72) / 0.28 : 0;
      lampLight.intensity = Math.max(lampLight.intensity * 0.98, t > 0.55 ? (t - 0.55) * 4.5 : 0);
    }
    function poseAt(t) {
      var seg = Math.min(path.length - 2, Math.floor(t * (path.length - 1)));
      var f = t * (path.length - 1) - seg;
      f = f * f * (3 - 2 * f);
      var A = path[seg], B = path[seg + 1];
      return {
        p: A.p.map(function (v, i) { return v + (B.p[i] - v) * f; }),
        l: A.l.map(function (v, i) { return v + (B.l[i] - v) * f; })
      };
    }
    var camPos = new THREE.Vector3(0, 4.6, 20), camLook = new THREE.Vector3(-3, 7, -26);
    function render(now) {
      var t = scrollProgress;
      var pose = poseAt(t);
      if (reducedMotion) { camPos.set(pose.p[0], pose.p[1], pose.p[2]); camLook.set(pose.l[0], pose.l[1], pose.l[2]); }
      else {
        camPos.lerp(new THREE.Vector3(pose.p[0], pose.p[1], pose.p[2]), 0.055);
        camLook.lerp(new THREE.Vector3(pose.l[0], pose.l[1], pose.l[2]), 0.055);
      }
      camera.position.copy(camPos);
      var lt = camLook.clone();
      lt.x += (window.__lookYaw || 0) * 14; lt.y += (window.__lookPitch || 0) * 7;
      camera.lookAt(lt);
      sun.target.position.set(camPos.x, 0, camPos.z - 25);
      applyLighting(t);
      if (!reducedMotion) {
        var sec = now * 0.001;
        anim.lanterns.forEach(function (g) {
          g.position.y = g.userData.baseY + Math.sin(sec * 0.45 + g.userData.phase) * 0.7;
          g.rotation.y = sec * 0.12 + g.userData.phase;
        });
        anim.flames.forEach(function (fl, i) { fl.scale.y = 1 + Math.sin(sec * 9 + i * 1.7) * 0.16; fl.rotation.z = Math.sin(sec * 7 + i) * 0.07; });
        if (anim.petals) {
          var arr = anim.petals.geometry.attributes.position.array;
          for (var pi2 = 0; pi2 < arr.length; pi2 += 3) {
            arr[pi2 + 1] -= 0.022; arr[pi2] += Math.sin(sec * 1.4 + pi2) * 0.008;
            if (arr[pi2 + 1] < 0.3) arr[pi2 + 1] = 17;
          }
          anim.petals.geometry.attributes.position.needsUpdate = true;
        }
        gopuram.rotation.y = window.__venueRotation || 0;
      }
      if (waveStart !== null) {
        var elapsed = (now - waveStart) / 1000;
        finaleLamps.forEach(function (fl, i) { if (elapsed > i * 0.07) fl.material.emissiveIntensity = 2.6; });
      }
      renderer.render(scene, camera);
      requestAnimationFrame(render);
    }
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    window.__venueRotation = 0;
    var rl = document.getElementById('rotate-left'), rr = document.getElementById('rotate-right');
    if (rl) rl.addEventListener('click', function () { window.__venueRotation -= 0.6; });
    if (rr) rr.addEventListener('click', function () { window.__venueRotation += 0.6; });
    requestAnimationFrame(render);
  }).catch(function () { if (canvas) canvas.style.display = 'none'; });

  /* ---------- Editable details + travel HUD (2026-12-24 redesign) ---------- */
  var DEFAULTS={groom:'Sreejith',bride:'Nilla',date:'2032-01-14',day:'',time:'07:30',venue:'',place:'Chennai, Tamil Nadu'};
  var details=Object.assign({},DEFAULTS);
  try{var savedD=JSON.parse(localStorage.getItem('wedding-details-v1')||'null');if(savedD)details=Object.assign({},DEFAULTS,savedD);}catch(e){}
  function fmtDate(iso){var d=new Date(iso+'T00:00:00');return isNaN(d)?iso:d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});}
  function autoDay(iso){var d=new Date(iso+'T00:00:00');return isNaN(d)?'':d.toLocaleDateString('en-GB',{weekday:'long'});}
  function applyDetails(){
    window.__weddingDetails=details;
    WEDDING=new Date(details.date+'T'+(details.time||'07:30')+':00+05:30');
    var names=details.groom+' & '+details.bride, day=details.day||autoDay(details.date);
    document.title=names+' — A Tamil Wedding in 3D';
    var set=function(id,txt){var el=document.getElementById(id);if(el)el.textContent=txt;};
    set('topbar-names',names);
    var h1=document.getElementById('opening-title'); if(h1)h1.innerHTML='';
    if(h1){h1.appendChild(document.createTextNode(details.groom+' '));var sp=document.createElement('span');sp.className='amp';sp.textContent='&';h1.appendChild(sp);h1.appendChild(document.createTextNode(' '+details.bride));}
    set('hero-date',day+', '+fmtDate(details.date)+' · '+(details.time||'07:30')+' Asia/Kolkata');
    set('hero-city',(details.venue?details.venue+' · ':'')+details.place);
    set('venue-name',details.venue||'[to be announced]');
    set('venue-city',details.place);
    set('med-date',day+', '+fmtDate(details.date)); set('med-city',details.place);
    set('closing-line',''); var cl=document.getElementById('closing-line');
    if(cl)cl.innerHTML=names.replace(/</g,'&lt;')+'<br><span class="tamil">வாழ்க வளமுடன் — Vazhga valamudan!</span><br>'+fmtDate(details.date)+' · '+details.place.replace(/</g,'&lt;');
    set('footer-line',names+' · '+fmtDate(details.date)+' · '+details.place+' · Showcase build, not a real invitation yet.');
    var maps=document.getElementById('maps-link');
    if(maps){maps.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((details.venue?details.venue+', ':'')+details.place);
      maps.setAttribute('data-en','Open in Maps'); if(lang!=='ta')maps.textContent='Open in Maps';}
    var stamp=function(add){return new Date(WEDDING.getTime()+add*60000).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');};
    var gcal='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(names+' Wedding')+
      '&dates='+stamp(0)+'/'+stamp(90)+'&details='+encodeURIComponent(names+' wedding muhurtham, '+details.place+'.')+
      '&location='+encodeURIComponent((details.venue?details.venue+', ':'')+details.place);
    $$('a[href*="calendar.google.com"]').forEach(function(el){el.href=gcal;});
    window.__shareText=names+' wedding showcase — '+day+', '+fmtDate(details.date)+', '+details.place;
    var wa=document.getElementById('wa-share');
    if(wa)wa.href='https://wa.me/?text='+encodeURIComponent(window.__shareText+': '+LIVE_URL);
    if(typeof tickCountdown==='function')tickCountdown();
  }
  var editPanel=document.getElementById('edit-panel');
  function fillEdit(){var v=function(id,val){var el=document.getElementById(id);if(el)el.value=val||'';};
    v('ed-groom',details.groom);v('ed-bride',details.bride);v('ed-date',details.date);
    v('ed-day',details.day);v('ed-time',details.time);v('ed-venue',details.venue);v('ed-place',details.place);}
  var editBtn=document.getElementById('edit-details-btn');
  if(editBtn)editBtn.addEventListener('click',function(){fillEdit();editPanel.hidden=false;var f=document.getElementById('ed-groom');if(f)f.focus();});
  var edClose=document.getElementById('ed-close');
  if(edClose)edClose.addEventListener('click',function(){editPanel.hidden=true;});
  if(editPanel)editPanel.addEventListener('click',function(ev){if(ev.target===editPanel)editPanel.hidden=true;});
  var edDate=document.getElementById('ed-date'),edDay=document.getElementById('ed-day');
  if(edDate)edDate.addEventListener('change',function(){if(edDay&&!edDay.value)edDay.placeholder='Auto: '+autoDay(edDate.value);});
  var edSave=document.getElementById('ed-save');
  if(edSave)edSave.addEventListener('click',function(){
    var g=function(id){var el=document.getElementById(id);return el?el.value.trim():'';};
    details={groom:g('ed-groom')||DEFAULTS.groom,bride:g('ed-bride')||DEFAULTS.bride,
      date:g('ed-date')||DEFAULTS.date,day:g('ed-day'),time:g('ed-time')||'07:30',
      venue:g('ed-venue'),place:g('ed-place')||DEFAULTS.place};
    try{localStorage.setItem('wedding-details-v1',JSON.stringify(details));}catch(e){}
    applyDetails();
    var st=document.getElementById('ed-status');if(st)st.textContent='Saved ✓ Page updated.';
    setTimeout(function(){editPanel.hidden=true;},600);
  });
  var edReset=document.getElementById('ed-reset');
  if(edReset)edReset.addEventListener('click',function(){
    details=Object.assign({},DEFAULTS);
    try{localStorage.removeItem('wedding-details-v1');}catch(e){}
    fillEdit();applyDetails();
    var st=document.getElementById('ed-status');if(st)st.textContent='Reset to default ✓';
  });
  applyDetails();

  /* Travel: prev/next chapters, minimap dot, drag to look */
  var chapters=$$('.chapter');
  function currentChapter(){var mid=window.scrollY+window.innerHeight/2,idx=0;
    chapters.forEach(function(s,i){if(s.offsetTop<=mid)idx=i;});return idx;}
  function goChapter(i){i=Math.max(0,Math.min(chapters.length-1,i));
    updateHud(i);
    chapters[i].scrollIntoView({behavior:reducedMotion?'auto':'smooth'});
    setTimeout(function(){updateHud(i);},60);}
  var prevBtn=document.getElementById('travel-prev'),nextBtn=document.getElementById('travel-next');
  if(prevBtn)prevBtn.addEventListener('click',function(){goChapter(currentChapter()-1);});
  if(nextBtn)nextBtn.addEventListener('click',function(){goChapter(currentChapter()+1);});
  var dot=document.getElementById('minimap-dot'),status=document.getElementById('travel-status');
  var mainStops=['opening','gopuram','hall','muhurtham','venue','feast','rsvp','blessings'];
  function updateHud(forceIdx){
    var max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
    var p=Math.max(0,Math.min(1,window.scrollY/max));
    if(dot)dot.style.left=(p*100)+'%';
    var idx=(typeof forceIdx==='number')?forceIdx:currentChapter(),id=chapters[idx]?chapters[idx].id:'';
    var label=id?id.charAt(0).toUpperCase()+id.slice(1):'';
    if(status)status.textContent=label+' · scroll to travel · drag to look';
    $$('#minimap-labels span').forEach(function(s,i){s.classList.toggle('here',mainStops[i]===id);});
    if(prevBtn)prevBtn.disabled=idx===0;
    if(nextBtn)nextBtn.disabled=idx===chapters.length-1;
  }
  $$('.chapter-nav a').forEach(function(a){a.addEventListener('click',function(){var t=document.querySelector(a.getAttribute('href'));if(t)updateHud(Array.prototype.indexOf.call(chapters,t));});});
  window.addEventListener('scroll',function(){updateHud();},{passive:true});
  window.addEventListener('resize',updateHud);updateHud();
  window.__lookYaw=0;window.__lookPitch=0;
  var dragging=false,lastX=0,lastY=0;
  document.addEventListener('pointerdown',function(ev){
    if(ev.target.closest('a,button,input,select,textarea,label,dialog,#edit-panel,#travel-hud,.card'))return;
    dragging=true;lastX=ev.clientX;lastY=ev.clientY;});
  document.addEventListener('pointermove',function(ev){
    if(!dragging)return;
    window.__lookYaw=Math.max(-1,Math.min(1,window.__lookYaw+(ev.clientX-lastX)/300));
    window.__lookPitch=Math.max(-0.6,Math.min(0.6,window.__lookPitch-(ev.clientY-lastY)/400));
    lastX=ev.clientX;lastY=ev.clientY;});
  var swipeY=null;
  document.addEventListener('touchstart',function(ev){if(ev.target.closest('a,button,input,select,textarea,label,dialog,#edit-panel,#travel-hud,.card'))return;swipeY=ev.touches[0].clientY;},{passive:true});
  document.addEventListener('touchend',function(ev){if(swipeY===null)return;var dy=swipeY-ev.changedTouches[0].clientY;swipeY=null;
    if(Math.abs(dy)>70)goChapter(currentChapter()+(dy>0?1:-1));},{passive:true});
  ['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){dragging=false;});});

})();

/* hero venue follows Edit Details */
(function(){function syncVenue(){try{var d=JSON.parse(localStorage.getItem('wedding-details-v1')||'null');
  var el=document.getElementById('hero-venue'); if(el&&d&&d.venue)el.textContent=d.venue;}catch(e){}}
  syncVenue(); document.addEventListener('click',function(){setTimeout(syncVenue,60);});})();
