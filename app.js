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

  /* ---------- Three.js world: primitives only ---------- */
  var canvas = $('#scene');
  function loadThree() {
    return import('three').then(function (m) { return m; });
  }
  loadThree().then(function (THREE) {
    if (!canvas) return;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, reducedMotion ? 1 : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7c873);
    scene.fog = new THREE.Fog(0xf7c873, 30, 160);
    var camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 300);

    var sun = new THREE.DirectionalLight(0xffb36b, 1.2);
    sun.position.set(20, 30, 10); scene.add(sun);
    var ambient = new THREE.AmbientLight(0xffe0b3, 0.7); scene.add(ambient);
    var hemi = new THREE.HemisphereLight(0xbfd9ff, 0x8a6a4a, 0.5); scene.add(hemi);
    var lampLight = new THREE.PointLight(0xffb300, 0, 60); lampLight.position.set(0, 4, -60); scene.add(lampLight);

    function mat(color, emissive, ei) {
      return new THREE.MeshStandardMaterial({ color: color, emissive: emissive || 0x000000, emissiveIntensity: ei || 0, roughness: 0.85, metalness: 0.05 });
    }
    function box(w, h, d, color, x, y, z, emissive, ei) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, emissive, ei));
      m.position.set(x, y, z); return m;
    }
    function cyl(rt, rb, h, color, x, y, z, emissive, ei, seg) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat(color, emissive, ei));
      m.position.set(x, y, z); return m;
    }

    var world = new THREE.Group(); scene.add(world);
    // Ground: a long temple walk
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 220), mat(0x8a7a5a));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -60); world.add(ground);
    var walk = box(10, 0.2, 220, 0xb09a72, 0, 0.1, -60); world.add(walk);

    // Lanterns in the sky (opening)
    var lanternGroup = new THREE.Group(); world.add(lanternGroup);
    var lanterns = [];
    for (var i = 0; i < 24; i++) {
      var g = new THREE.Group();
      var body = cyl(0.55, 0.45, 0.9, 0xff8f3d, 0, 0, 0, 0xff6a00, 0.9, 10);
      var cap = cyl(0.2, 0.3, 0.25, 0x8a4a00, 0, 0.55, 0);
      g.add(body); g.add(cap);
      g.position.set((Math.random() - 0.5) * 36, 6 + Math.random() * 10, 8 - Math.random() * 30);
      g.userData.baseY = g.position.y; g.userData.phase = Math.random() * 6.28;
      lanternGroup.add(g); lanterns.push(g);
    }

    // Gopuram: stepped painted tower (primitives only)
    var gopuram = new THREE.Group(); world.add(gopuram);
    gopuram.position.set(0, 0, -12);
    gopuram.add(box(8, 2, 5, 0x9a8a6a, 0, 1, 0));
    var tierColors = [0xd32f2f, 0xf57f17, 0x388e3c, 0x1976d2, 0x7b1fa2];
    var tw = 7;
    for (var t = 0; t < 5; t++) {
      gopuram.add(box(tw, 1.6, 4.2 - t * 0.3, tierColors[t], 0, 2.8 + t * 1.6, 0));
      gopuram.add(box(tw + 0.4, 0.3, 4.4 - t * 0.3, 0xffd54f, 0, 3.7 + t * 1.6, 0));
      tw -= 1;
    }
    var finial = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 8), mat(0xffd54f, 0xffb300, 0.4));
    finial.position.set(0, 11.8, 0); gopuram.add(finial);
    gopuram.add(box(1.2, 3, 0.4, 0x5b1a1a, -2, 1.5, 2.6)); // doors
    gopuram.add(box(1.2, 3, 0.4, 0x5b1a1a, 2, 1.5, 2.6));

    // Pillar hall
    var hall = new THREE.Group(); world.add(hall);
    for (var px = -4; px <= 4; px += 4) {
      for (var pz = -28; pz >= -42; pz -= 3.5) {
        hall.add(cyl(0.45, 0.55, 6, 0xa89a80, px, 3, pz, 0, 0, 10));
        hall.add(box(1.4, 0.5, 1.4, 0x8a7a5a, px, 6.2, pz));
      }
    }
    hall.add(box(11, 0.6, 18, 0x7a6a4a, 0, 6.8, -35));

    // Brass lamps / kuthuvilakku at the muhurtham courtyard
    var lampGroup = new THREE.Group(); world.add(lampGroup);
    var wickFlames = [];
    function brassLamp(x, z, scale) {
      var g = new THREE.Group();
      g.add(cyl(0.9, 1.1, 0.25, 0xc99700, 0, 0.15, 0, 0x000000, 0, 14));
      g.add(cyl(0.18, 0.25, 1.6, 0xc99700, 0, 1, 0, 0x000000, 0, 10));
      g.add(cyl(0.9, 0.5, 0.5, 0xd4af37, 0, 1.9, 0, 0x000000, 0, 14));
      g.position.set(x, 0, z); g.scale.setScalar(scale || 1);
      return g;
    }
    lampGroup.add(brassLamp(0, -60, 1.4));
    for (var w = 0; w < 5; w++) {
      var flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 8),
        new THREE.MeshStandardMaterial({ color: 0xff9800, emissive: 0xff6a00, emissiveIntensity: 0.15 }));
      flame.position.set(-0.8 + w * 0.4, 2.9, -60);
      lampGroup.add(flame); wickFlames.push(flame);
    }
    window.__lightWick3D = function (i) {
      if (wickFlames[i]) wickFlames[i].material.emissiveIntensity = 2.2;
      lampLight.intensity = Math.min(2.5, 0.6 + litWicks.length * 0.4);
    };

    // Temple tank + floating lamps (blessings / finale)
    var tank = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), mat(0x1d6fb8, 0x0a3a6b, 0.25));
    tank.rotation.x = -Math.PI / 2; tank.position.set(0, 0.15, -112); world.add(tank);
    var finaleLamps = [];
    for (var f = 0; f < 60; f++) {
      var fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 6),
        new THREE.MeshStandardMaterial({ color: 0xff9800, emissive: 0xff6a00, emissiveIntensity: 0.1 }));
      fl.position.set(-12 + (f % 10) * 2.6, 0.5, -104 - Math.floor(f / 10) * 2.4);
      world.add(fl); finaleLamps.push(fl);
    }
    var waveStart = null;
    window.__startLampWave = function () { waveStart = performance.now(); };

    // Stars (visible at night)
    var starGeo = new THREE.BufferGeometry();
    var starPos = new Float32Array(300 * 3);
    for (var s = 0; s < 300; s++) {
      starPos[s * 3] = (Math.random() - 0.5) * 160;
      starPos[s * 3 + 1] = 12 + Math.random() * 40;
      starPos[s * 3 + 2] = -20 - Math.random() * 120;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0 }));
    scene.add(stars);

    // Camera path: one keyframe per chapter, dawn -> night
    var path = [
      { p: [0, 7, 16], l: [0, 6, -12] }, { p: [0, 5, 2], l: [0, 6, -12] },
      { p: [0, 3, -6], l: [0, 2, -12] }, { p: [0, 3, -24], l: [0, 3, -35] },
      { p: [0, 3.5, -44], l: [0, 2, -56] }, { p: [0, 3, -54], l: [0, 2, -60] },
      { p: [0, 4, -64], l: [0, 2, -72] }, { p: [0, 4, -74], l: [0, 2, -82] },
      { p: [0, 3.5, -84], l: [0, 2, -92] }, { p: [0, 3.5, -94], l: [0, 2, -102] },
      { p: [0, 4, -104], l: [0, 1, -112] }, { p: [0, 5, -96], l: [0, 2, -112] }
    ];
    var lightStops = [
      { t: 0, sky: 0xf7c873, fog: 0xf7c873, sun: 0xffb36b, si: 1.2, ai: 0.7, li: 0 },
      { t: 0.33, sky: 0x8ec9ee, fog: 0x9ecfe8, sun: 0xfff3d6, si: 2.2, ai: 0.9, li: 0.3 },
      { t: 0.62, sky: 0xe98a5a, fog: 0xd97a6a, sun: 0xff7a3d, si: 1.4, ai: 0.6, li: 1.2 },
      { t: 1, sky: 0x0f1233, fog: 0x0f1233, sun: 0x8aa0ff, si: 0.4, ai: 0.35, li: 2.5 }
    ];
    function lerpStops(stops, t, key) {
      var a = stops[0], b = stops[stops.length - 1];
      for (var i = 0; i < stops.length - 1; i++) {
        if (t >= stops[i].t && t <= stops[i + 1].t) { a = stops[i]; b = stops[i + 1]; break; }
      }
      var f = (t - a.t) / Math.max(0.001, b.t - a.t);
      return { a: a, b: b, f: Math.max(0, Math.min(1, f)) };
    }
    var tmpA = new THREE.Color(), tmpB = new THREE.Color();
    function applyLighting(t) {
      var s = lerpStops(lightStops, t, 'sky');
      tmpA.setHex(s.a.sky); tmpB.setHex(s.b.sky);
      scene.background.copy(tmpA).lerp(tmpB, s.f);
      tmpA.setHex(s.a.fog); tmpB.setHex(s.b.fog);
      scene.fog.color.copy(tmpA).lerp(tmpB, s.f);
      tmpA.setHex(s.a.sun); tmpB.setHex(s.b.sun);
      sun.color.copy(tmpA).lerp(tmpB, s.f);
      sun.intensity = s.a.si + (s.b.si - s.a.si) * s.f;
      ambient.intensity = s.a.ai + (s.b.ai - s.a.ai) * s.f;
      lampLight.intensity = Math.max(lampLight.intensity, s.a.li + (s.b.li - s.a.li) * s.f);
      stars.material.opacity = t > 0.7 ? (t - 0.7) / 0.3 : 0;
    }
    function poseAt(t) {
      var seg = Math.min(path.length - 2, Math.floor(t * (path.length - 1)));
      var f = t * (path.length - 1) - seg;
      var a = path[seg], b = path[seg + 1];
      return {
        p: [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f, a.p[2] + (b.p[2] - a.p[2]) * f],
        l: [a.l[0] + (b.l[0] - a.l[0]) * f, a.l[1] + (b.l[1] - a.l[1]) * f, a.l[2] + (b.l[2] - a.l[2]) * f]
      };
    }
    var camPos = new THREE.Vector3(0, 7, 16), camLook = new THREE.Vector3(0, 6, -12);
    function render(now) {
      var t = scrollProgress;
      var pose = poseAt(t);
      if (reducedMotion) {
        camPos.set(pose.p[0], pose.p[1], pose.p[2]);
        camLook.set(pose.l[0], pose.l[1], pose.l[2]);
      } else {
        camPos.lerp(new THREE.Vector3(pose.p[0], pose.p[1], pose.p[2]), 0.06);
        camLook.lerp(new THREE.Vector3(pose.l[0], pose.l[1], pose.l[2]), 0.06);
      }
      camera.position.copy(camPos);
      var lookTarget=camLook.clone();lookTarget.x+=(window.__lookYaw||0)*12;lookTarget.y+=(window.__lookPitch||0)*6;camera.lookAt(lookTarget);
      applyLighting(t);
      if (!reducedMotion) {
        var sec = now * 0.001;
        lanterns.forEach(function (g) {
          g.position.y = g.userData.baseY + Math.sin(sec * 0.5 + g.userData.phase) * 0.6;
          g.rotation.y = sec * 0.1 + g.userData.phase;
        });
        wickFlames.forEach(function (fl, i) {
          if (fl.material.emissiveIntensity > 1) fl.scale.y = 1 + Math.sin(sec * 9 + i) * 0.15;
        });
        gopuram.rotation.y = window.__venueRotation || 0;
      }
      if (waveStart !== null) {
        var elapsed = (now - waveStart) / 1000;
        finaleLamps.forEach(function (fl, i) {
          var dist = Math.abs(fl.position.x) + Math.abs(fl.position.z + 104);
          if (elapsed > dist * 0.25) fl.material.emissiveIntensity = 2.2;
        });
      }
      renderer.render(scene, camera);
      requestAnimationFrame(render);
    }
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    // Venue rotate buttons turn the gopuram model
    window.__venueRotation = 0;
    var rl = document.getElementById('rotate-left'), rr = document.getElementById('rotate-right');
    if (rl) rl.addEventListener('click', function () { window.__venueRotation -= 0.6; });
    if (rr) rr.addEventListener('click', function () { window.__venueRotation += 0.6; });
    requestAnimationFrame(render);
  }).catch(function () {
    // CDN / WebGL unavailable: leave the flat page background as the backdrop.
    if (canvas) canvas.style.display = 'none';
  });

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
    chapters[i].scrollIntoView({behavior:reducedMotion?'auto':'smooth'});}
  var prevBtn=document.getElementById('travel-prev'),nextBtn=document.getElementById('travel-next');
  if(prevBtn)prevBtn.addEventListener('click',function(){goChapter(currentChapter()-1);});
  if(nextBtn)nextBtn.addEventListener('click',function(){goChapter(currentChapter()+1);});
  var dot=document.getElementById('minimap-dot'),status=document.getElementById('travel-status');
  var mainStops=['opening','gopuram','hall','muhurtham','venue','feast','rsvp','blessings'];
  function updateHud(){
    var max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
    var p=Math.max(0,Math.min(1,window.scrollY/max));
    if(dot)dot.style.left=(p*100)+'%';
    var idx=currentChapter(),id=chapters[idx]?chapters[idx].id:'';
    var label=id?id.charAt(0).toUpperCase()+id.slice(1):'';
    if(status)status.textContent=label+' · scroll to travel · drag to look';
    $$('#minimap-labels span').forEach(function(s,i){s.classList.toggle('here',mainStops[i]===id);});
    if(prevBtn)prevBtn.disabled=idx===0;
    if(nextBtn)nextBtn.disabled=idx===chapters.length-1;
  }
  window.addEventListener('scroll',updateHud,{passive:true});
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
  ['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){dragging=false;});});

})();

/* ===== 2026-12-24g travel zoom/pan across image backdrop ===== */
(function(){
  var img=document.getElementById('image-backdrop-img'); if(!img) return;
  var focal={opening:[0,0,1.02],gopuram:[7,1,1.15],threshold:[6,-2,1.13],hall:[-7,1,1.14],story:[5,-1,1.1],muhurtham:[7,-3,1.13],celebrations:[-8,0,1.14],venue:[-7,-2,1.13],feast:[-8,-3,1.15],rsvp:[-6,-3,1.12],blessings:[-8,-4,1.15],finale:[0,-3,1.08]};
  var lookX=0,lookY=0,cur='opening';
  function apply(){var f=focal[cur]||focal.opening;
    img.style.transform='translate('+(f[0]+lookX)+'%,'+(f[1]+lookY)+'%) scale('+f[2]+')';}
  function update(){var mid=window.scrollY+window.innerHeight/2,id='opening';
    document.querySelectorAll('main .chapter').forEach(function(s){if(s.offsetTop<=mid)id=s.id;});
    if(id!==cur){cur=id;apply();}}
  window.addEventListener('scroll',update,{passive:true}); update(); apply();
  var drag=false,lx=0,ly=0;
  document.addEventListener('pointerdown',function(e){
    if(e.target.closest('a,button,input,select,textarea,label,dialog,#edit-panel,#travel-hud,.card'))return;
    drag=true;lx=e.clientX;ly=e.clientY;});
  document.addEventListener('pointermove',function(e){if(!drag)return;
    lookX=Math.max(-3,Math.min(3,lookX+(e.clientX-lx)/220));
    lookY=Math.max(-2,Math.min(2,lookY+(e.clientY-ly)/220));lx=e.clientX;ly=e.clientY;apply();});
  ['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){drag=false;});});
  /* hero venue follows Edit Details */
  function syncVenue(){try{var d=JSON.parse(localStorage.getItem('wedding-details-v1')||'null');
    var el=document.getElementById('hero-venue');
    if(el&&d&&d.venue)el.textContent=d.venue;}catch(e){}}
  syncVenue(); document.addEventListener('click',function(){setTimeout(syncVenue,60);});
})();
