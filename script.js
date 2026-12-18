/* =========================================================
   "Evening in the House": behaviour
   1. Business configuration (edit me)
   2. Offline demo: state, rules, dispatcher, renderer
   3. Navigation
   4. Package enquiries & contact links
   5. FAQ accordion
   6. Enquiry form validation
   7. Init
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     1. BUSINESS CONFIGURATION
     Replace the bracketed placeholders with real details.
     Values that still start with "[" are treated as "not set"
     and the page keeps showing the visible placeholder.
     --------------------------------------------------------- */
  const CONFIG = {
    companyName: 'InstallEase',
    city: 'Tema',
    serviceArea: 'Tema and Accra',
    // International format, digits only, no "+" or spaces. Example format: 233241234567
    whatsappNumber: '233599980960',
    // Shown as written; the tel: link converts a local 0XX number to +233 automatically.
    phone: '059 998 0960',
    email: 'danielbassaw590@gmail.com'
  };

  // "059 998 0960" -> "+233599980960" so the link dials correctly from any phone.
  const toInternational = (value) => {
    const digits = value.replace(/[^\d+]/g, '');
    return /^0\d{9}$/.test(digits) ? `+233${digits.slice(1)}` : digits;
  };
  const isSet = (value) => typeof value === 'string' && value.trim() !== '' && !value.trim().startsWith('[');
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------------------------------------------------------
     2. OFFLINE DEMO
     Model:
       - `state.internet`  : connectivity only. Toggling it NEVER
                             touches device states.
       - `state.devices`   : local device states, owned by the hub.
       - SOURCES           : who is asking for a change. Local
                             sources work without internet; cloud
                             sources (voice, remote) need it.
     Every interaction goes through dispatch(), which applies the
     rules, then render() repaints the whole demo from state.
     No control changes the DOM directly, so the drawing, the hall
     screen and the cloud panel cannot disagree.
     --------------------------------------------------------- */
  const DEVICES = {
    livingLight:  { name: 'Living room lights', on: 'On', off: 'Off' },
    bedroomLight: { name: 'Bedroom lights',     on: 'On', off: 'Off' },
    fan:          { name: 'Living room fan',    on: 'On', off: 'Off' },
    lock:         { name: 'Front door',         on: 'Locked', off: 'Unlocked' }
  };

  const SOURCES = {
    local:  { label: 'Hall screen (local)',          needsInternet: false },
    voice:  { label: 'Voice assistant (cloud)',      needsInternet: true },
    remote: { label: 'Phone app, away from home (cloud)', needsInternet: true }
  };

  const VOICE_DELAY_MS = 1400; // simulated "listening + cloud round trip"

  const state = {
    internet: true,
    devices: { livingLight: true, bedroomLight: false, fan: false, lock: true },
    voice: { status: 'idle', command: null, timer: null },
    lastAction: null
  };

  /* HH:MM stamp for the controller's event log */
  const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const canUse = (source) => !SOURCES[source].needsInternet || state.internet;
  const deviceStateText = (id) => (state.devices[id] ? DEVICES[id].on : DEVICES[id].off);

  /* Screen-reader announcements (polite live region). */
  let announceTimer = null;
  function announce(message) {
    const region = $('#demo-announcer');
    if (!region) return;
    region.textContent = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { region.textContent = message; }, 60);
  }

  /* The single place where a device state changes. */
  function setDevice(id, value, source) {
    if (!canUse(source)) {
      announce(`${SOURCES[source].label} needs internet. Nothing was changed.`);
      return false;
    }
    state.devices[id] = value;
    state.lastAction = `${clock()}  ${DEVICES[id].name} ${deviceStateText(id).toLowerCase()} · via ${SOURCES[source].label}`;
    announce(`${DEVICES[id].name}: ${deviceStateText(id)}.${source === 'local' ? ' Works locally.' : ''}`);
    return true;
  }

  /* Voice command builder: the phrase always matches the current living-room light state. */
  function nextVoiceCommand() {
    const turnOn = !state.devices.livingLight;
    return {
      device: 'livingLight',
      value: turnOn,
      phrase: `Turn ${turnOn ? 'on' : 'off'} the living room lights`,
      bubble: `“Lights ${turnOn ? 'on' : 'off'}”`
    };
  }

  function startVoice() {
    if (!canUse('voice')) {
      announce('Voice assistant needs internet. Local controls still work.');
      return;
    }
    if (state.voice.status !== 'idle') return;
    const command = nextVoiceCommand();
    state.voice.status = 'listening';
    state.voice.command = command;
    announce(`Voice assistant heard: ${command.phrase}.`);
    state.voice.timer = setTimeout(() => {
      state.voice.timer = null;
      state.voice.status = 'idle';
      state.voice.command = null;
      // Re-checked inside setDevice: if internet dropped meanwhile, nothing changes.
      setDevice(command.device, command.value, 'voice');
      render();
    }, VOICE_DELAY_MS);
  }

  function cancelVoice() {
    if (state.voice.status === 'idle') return;
    clearTimeout(state.voice.timer);
    state.voice = { status: 'idle', command: null, timer: null };
    state.lastAction = `${clock()}  Voice command not completed: the internet connection was lost`;
  }

  function dispatch(action, el) {
    const device = el && el.dataset.device;
    const source = (el && el.dataset.source) || 'local';

    switch (action) {
      case 'internet':
        state.internet = !state.internet;
        if (!state.internet) cancelVoice();
        announce(state.internet
          ? 'Internet on. Voice and away-from-home control are available again. Your devices kept their settings.'
          : 'Internet off. Lights, fan, door lock and hall screen keep working locally. Voice and away-from-home control are paused.');
        break;

      case 'toggle':
        if (DEVICES[device]) setDevice(device, !state.devices[device], source);
        break;

      case 'voice':
        startVoice();
        break;

      case 'remote-lock':
        setDevice('lock', !state.devices.lock, 'remote');
        break;

      case 'remote-lights-off':
        if (!canUse('remote')) {
          announce('Away-from-home control needs internet. Nothing was changed.');
          break;
        }
        state.devices.livingLight = false;
        state.devices.bedroomLight = false;
        state.lastAction = `${clock()}  All lights off · via ${SOURCES.remote.label}`;
        announce('All lights switched off from the phone app.');
        break;

      case 'focus-screen':
        focusHallScreen();
        return; // UI only, no state change

      default:
        return;
    }
    render();
  }

  function focusHallScreen() {
    const panel = $('#hall-screen');
    if (!panel) return;
    panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    panel.focus({ preventScroll: true });
    panel.classList.add('is-highlighted');
    setTimeout(() => panel.classList.remove('is-highlighted'), 1600);
  }

  /* Paint everything from state. Safe to call at any time. */
  function render() {
    const { internet, devices, voice } = state;
    const house = $('#house');
    const demo = $('#demo');
    if (!house || !demo) return;

    // Internet switch
    const sw = $('#internet-switch');
    sw.setAttribute('aria-checked', String(internet));
    bind('internetState', internet ? 'ON' : 'OFF');
    bind('internetSummary', internet
      ? 'Connected. Every feature is available.'
      : 'Offline. Local automation is still running inside the property.');
    bind('hubStatus', internet ? 'Local control active · cloud link up' : 'Local control active · cloud link down');

    // SVG classes
    house.classList.toggle('is-offline', !internet);
    demo.classList.toggle('is-offline', !internet);
    house.classList.toggle('living-on', devices.livingLight);
    house.classList.toggle('bedroom-on', devices.bedroomLight);
    house.classList.toggle('fan-on', devices.fan);
    house.classList.toggle('is-unlocked', !devices.lock);
    house.classList.toggle('is-listening', voice.status === 'listening');

    $$('[data-svg-state="lock"]', house).forEach((t) => { t.textContent = devices.lock ? 'LOCKED' : 'UNLOCKED'; });
    $$('[data-svg-state="fan"]', house).forEach((t) => { t.textContent = devices.fan ? 'FAN ON' : 'FAN OFF'; });
    $$('[data-screen-dot]', house).forEach((dot) => dot.classList.toggle('is-on', devices[dot.dataset.screenDot]));
    if (voice.command) bind('bubbleText', voice.command.bubble);

    // Device controls (panel buttons + SVG hotspots share data-device)
    $$('[data-action="toggle"][data-device]', demo).forEach((el) => {
      const id = el.dataset.device;
      const active = devices[id];
      el.classList.toggle('is-active', active);
      if (id === 'lock') {
        // Lock uses a descriptive label rather than aria-pressed ("pressed = locked" is ambiguous).
        el.setAttribute('aria-label', `${DEVICES.lock.name}: ${deviceStateText('lock')}. Activate to ${active ? 'unlock' : 'lock'}.`);
      } else {
        el.setAttribute('aria-pressed', String(active));
      }
    });
    $$('[data-state-for]', demo).forEach((el) => { el.textContent = deviceStateText(el.dataset.stateFor); });

    // Internet-dependent features
    $$('.cloud-feature', demo).forEach((card) => card.classList.toggle('is-unavailable', !internet));
    bind('voiceTag', internet ? 'Online' : 'Needs internet');
    bind('remoteTag', internet ? 'Online' : 'Needs internet');
    $$('[data-action="voice"], [data-action^="remote-"]', demo).forEach((el) => {
      if (internet) el.removeAttribute('aria-disabled');
      else el.setAttribute('aria-disabled', 'true');
    });

    const voiceBtn = $('.btn-cloud[data-action="voice"]', demo);
    voiceBtn.classList.toggle('is-busy', voice.status === 'listening');
    bind('voiceButton', voice.status === 'listening'
      ? 'Listening… sending to the cloud'
      : `Say “${nextVoiceCommand().phrase}”`);
    $('.hs-voice', house).setAttribute('aria-label', internet
      ? `Voice assistant speaker: say “${nextVoiceCommand().phrase}”`
      : 'Voice assistant speaker: needs internet');
    bind('remoteLockButton', devices.lock ? 'Unlock the front door' : 'Lock the front door');

    bind('activity', state.lastAction || 'None yet. Tap a device.');
  }

  /* Write text into every [data-bind="key"] element. */
  function bind(key, text) {
    $$(`[data-bind="${key}"]`).forEach((el) => { if (el.textContent !== text) el.textContent = text; });
  }

  function initDemo() {
    const demo = $('#demo');
    if (!demo) return;

    // One delegated listener for every demo control (buttons and SVG hotspots).
    demo.addEventListener('click', (event) => {
      const el = event.target.closest('[data-action]');
      if (!el || !demo.contains(el)) return;
      dispatch(el.dataset.action, el);
    });

    // SVG <g role="button"> elements need Enter/Space support; real <button>s already have it.
    demo.addEventListener('keydown', (event) => {
      const el = event.target.closest('svg [role="button"][data-action]');
      if (!el) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        dispatch(el.dataset.action, el);
      }
    });

    render();
  }

  /* ---------------------------------------------------------
     3. NAVIGATION
     --------------------------------------------------------- */
  function initNav() {
    const toggle = $('.menu-toggle');
    const nav = $('#primary-nav');
    const header = $('#site-header');
    if (!toggle || !nav) return;

    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      $('.menu-toggle-label', toggle).textContent = open ? 'Close' : 'Menu';
    };

    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (nav.classList.contains('is-open') && !header.contains(event.target)) setOpen(false);
    });
    window.matchMedia('(min-width: 960px)').addEventListener('change', (mq) => { if (mq.matches) setOpen(false); });

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // "Explore the system": after the anchor jump, move focus into the demo.
    $$('[data-cta="explore"]').forEach((link) => link.addEventListener('click', () => {
      const demo = $('#demo');
      if (demo) setTimeout(() => demo.focus({ preventScroll: true }), 0);
    }));
  }

  /* ---------------------------------------------------------
     4. PACKAGE ENQUIRIES & CONTACT LINKS
     --------------------------------------------------------- */
  const enquiry = { pkg: '', autoText: '' };

  function selectPackage(pkg, property) {
    const message = $('#f-message');
    const select = $('#f-property');
    enquiry.pkg = pkg;
    $('#package-field').value = pkg;
    bind('packageName', pkg);
    $('#package-chip').hidden = false;

    if (property) select.value = property;

    // The package sentence is kept as a removable first line; the visitor's own words are never overwritten.
    const text = pkg === 'Care plan'
      ? 'I would like to know more about the care plan.'
      : `I am interested in the ${pkg} package.`;
    const own = stripPrefill(message.value);
    message.value = own ? `${text}\n\n${own}` : text;
    enquiry.autoText = text;
    updateWhatsApp();
  }

  /* Remove our previous package sentence (if still unedited at the start) and return the rest. */
  function stripPrefill(value) {
    if (enquiry.autoText && value.startsWith(enquiry.autoText)) {
      return value.slice(enquiry.autoText.length).replace(/^\s+/, '');
    }
    return value.trim();
  }

  function clearPackage() {
    const message = $('#f-message');
    message.value = stripPrefill(message.value);
    enquiry.pkg = '';
    enquiry.autoText = '';
    $('#package-field').value = '';
    $('#package-chip').hidden = true;
    updateWhatsApp();
    message.focus();
  }

  function initPackages() {
    // Package links on packages.html are plain links to contact.html?package=…; only the contact page has the form.
    if (!$('#enquiry-form')) return;
    $$('[data-package]').forEach((link) => link.addEventListener('click', (event) => {
      event.preventDefault();
      selectPackage(link.dataset.package, link.dataset.property);
      const form = $('#enquiry-form');
      form.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      $('#f-name').focus({ preventScroll: true });
    }));
    $('#package-clear').addEventListener('click', clearPackage);

    // Arriving from a package link: preselect it, but only for packages the site actually offers.
    const params = new URLSearchParams(window.location.search);
    const pkg = params.get('package');
    const known = ['Short-let Automation', 'Office Automation', 'Home Starter', 'Complete Home Automation', 'Care plan'];
    if (pkg && known.includes(pkg)) {
      const prop = params.get('property');
      selectPackage(pkg, ['short-let', 'office', 'residential'].includes(prop) ? prop : '');
    }
  }

  function whatsappMessage() {
    const company = isSet(CONFIG.companyName) ? CONFIG.companyName : 'there';
    const base = `Hello ${company}, I would like to book a survey for home/office automation.`;
    return enquiry.pkg ? `${base} I am interested in: ${enquiry.pkg}.` : base;
  }

  /* Every [data-whatsapp] link (contact panel, footer) gets the same prefilled chat. */
  function updateWhatsApp() {
    const number = String(CONFIG.whatsappNumber).replace(/\D/g, '');
    if (!isSet(CONFIG.whatsappNumber) || !/^\d{10,15}$/.test(number)) return;
    $$('[data-whatsapp]').forEach((link) => {
      link.href = `https://wa.me/${number}?text=${encodeURIComponent(whatsappMessage())}`;
      link.target = '_blank';
      link.rel = 'noopener';
      link.dataset.configured = 'true';
    });
  }

  function initContactDetails() {
    // Fill text placeholders that the owner has configured.
    $$('[data-config]').forEach((el) => {
      const value = CONFIG[el.dataset.config];
      if (isSet(value)) el.textContent = value;
    });

    const phoneCell = $('[data-contact="phone"]');
    if (phoneCell && isSet(CONFIG.phone)) {
      phoneCell.innerHTML = '';
      const a = document.createElement('a');
      a.href = `tel:${toInternational(CONFIG.phone)}`;
      a.textContent = CONFIG.phone;
      phoneCell.appendChild(a);
    }
    const emailCell = $('[data-contact="email"]');
    if (emailCell && isSet(CONFIG.email)) {
      emailCell.innerHTML = '';
      const a = document.createElement('a');
      a.href = `mailto:${CONFIG.email}`;
      a.textContent = CONFIG.email;
      emailCell.appendChild(a);
    }

    // Unconfigured WhatsApp: never send visitors to a broken wa.me link; explain instead.
    updateWhatsApp();
    $$('[data-whatsapp]').forEach((link) => link.addEventListener('click', (event) => {
      if (link.dataset.configured === 'true') return;
      event.preventDefault();
      const note = $('#whatsapp-note');
      if (note) note.hidden = false;
    }));
  }

  /* ---------------------------------------------------------
     5. FAQ ACCORDION (independent items, any number open)
     --------------------------------------------------------- */
  function initAccordion() {
    $$('.acc-trigger').forEach((btn) => btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
    }));
  }

  /* ---------------------------------------------------------
     6. ENQUIRY FORM: validation, then the visitor sends it via WhatsApp or email
     --------------------------------------------------------- */
  const normalisePhone = (v) => v.replace(/[\s\-().]/g, '');
  // Ghana: 0 + 9 digits (e.g. 024..., 055..., 030...) or +233/233 + 9 digits without the leading 0.
  const isGhanaPhone = (v) => /^0[235]\d{8}$/.test(v) || /^\+?233[235]\d{8}$/.test(v);
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  const RULES = {
    name: (v) => (v.trim().length < 2 ? 'Enter your full name.' : ''),
    phone: (v) => {
      if (!v.trim()) return 'Enter your phone number.';
      return isGhanaPhone(normalisePhone(v)) ? '' : 'Enter a valid Ghanaian number, e.g. 024 123 4567 or +233 24 123 4567.';
    },
    email: (v) => (v.trim() && !isEmail(v.trim()) ? 'Enter a valid email address, or leave this blank.' : ''),
    property: (v) => (v ? '' : 'Choose a property type.'),
    location: (v) => (v.trim() ? '' : 'Enter your city or location.'),
    message: (v) => (v.trim() ? '' : 'Tell us what you would like automated.')
  };

  function validateField(field) {
    const rule = RULES[field.name];
    if (!rule) return true;
    const error = rule(field.value);
    const errEl = document.getElementById(`${field.id}-err`);
    errEl.textContent = error;
    if (error) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !error;
  }

  function initForm() {
    const form = $('#enquiry-form');
    if (!form) return;
    const success = $('#form-success');
    const fields = Object.keys(RULES).map((name) => form.elements[name]);

    // After a field has shown an error, re-check it as the visitor types.
    fields.forEach((field) => {
      const evt = field.tagName === 'SELECT' ? 'change' : 'input';
      field.addEventListener(evt, () => { if (field.hasAttribute('aria-invalid')) validateField(field); });
      field.addEventListener('blur', () => { if (field.value.trim()) validateField(field); });
    });

    form.addEventListener('submit', (event) => {
      // The site itself stores and transmits nothing: the visitor sends the
      // prepared enquiry from their own WhatsApp or email app.
      event.preventDefault();
      success.hidden = true;
      const results = fields.map(validateField);
      const firstInvalid = fields[results.indexOf(false)];
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }
      const text = enquiryText(form);
      const wa = $('#send-whatsapp');
      const number = String(CONFIG.whatsappNumber).replace(/\D/g, '');
      if (isSet(CONFIG.whatsappNumber) && /^\d{10,15}$/.test(number)) {
        wa.href = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
        wa.target = '_blank';
        wa.rel = 'noopener';
        wa.hidden = false;
      } else {
        wa.hidden = true;
      }
      const mail = $('#send-email');
      if (isSet(CONFIG.email)) {
        const subject = `Survey enquiry: ${form.elements.name.value.trim()}`;
        mail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        mail.hidden = false;
      } else {
        mail.hidden = true;
      }
      success.hidden = false;
      success.focus();
    });
  }

  /* Plain-text summary of the enquiry, used for WhatsApp and email. */
  function enquiryText(form) {
    const el = form.elements;
    const property = el.property.options[el.property.selectedIndex].text;
    const lines = [
      `Hello ${isSet(CONFIG.companyName) ? CONFIG.companyName : 'there'}, I would like to book a survey.`,
      '',
      `Name: ${el.name.value.trim()}`,
      `Phone: ${el.phone.value.trim()}`
    ];
    if (el.email.value.trim()) lines.push(`Email: ${el.email.value.trim()}`);
    lines.push(`Property: ${property}`, `Location: ${el.location.value.trim()}`);
    if (enquiry.pkg) lines.push(`Package: ${enquiry.pkg}`);
    lines.push('', el.message.value.trim());
    return lines.join('\n');
  }

  /* ---------------------------------------------------------
     7. SCROLL MOTION: reveals and a slow photo drift.
     Off entirely for reduced-motion users or browsers without IntersectionObserver,
     and content is only hidden once the .motion class is set, so nothing can get stuck invisible.
     --------------------------------------------------------- */
  function initMotion() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;

    // Hero headline: wrap each word so it can rise in on its own beat.
    // The heading keeps its full text as its accessible name; the word spans are hidden from screen readers.
    const headline = $('#hero-title');
    let wordCount = 0;
    if (headline) {
      headline.setAttribute('aria-label', headline.textContent.replace(/\s+/g, ' ').trim());
      const splitWords = (node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === Node.ELEMENT_NODE) { splitWords(child); return; }
          if (child.nodeType !== Node.TEXT_NODE) return;
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const word = document.createElement('span');
            word.className = 'word';
            word.setAttribute('aria-hidden', 'true');
            word.style.setProperty('--w', String(wordCount++));
            word.textContent = part;
            frag.appendChild(word);
          });
          child.replaceWith(frag);
        });
      };
      splitWords(headline);
      headline.classList.add('is-split');
    }

    // Stagger the children of each reveal group.
    $$('[data-reveal="group"]').forEach((group) => {
      Array.from(group.children).forEach((child, i) => child.style.setProperty('--i', String(i)));
    });
    // Let the lede and buttons follow once most of the headline has landed.
    if (headline && wordCount) {
      const after = Array.from(headline.parentElement.children).slice(Array.from(headline.parentElement.children).indexOf(headline) + 1);
      after.forEach((el, k) => el.style.setProperty('--i', String(2 + wordCount * 0.75 + k)));
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Reveal on entry, and also anything a fast scroll or anchor jump has already carried past.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        reveal(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    const pending = new Set($$('[data-reveal]'));
    function reveal(el) {
      el.classList.add('is-in');
      io.unobserve(el);
      pending.delete(el);
    }
    pending.forEach((el) => io.observe(el));
    root.classList.add('motion');

    // Parallax: each photo drifts within its frame as the frame crosses the viewport.
    const layers = $$('[data-parallax]');
    let queued = false;
    const update = () => {
      queued = false;
      const vh = window.innerHeight;
      layers.forEach((img) => {
        const frame = img.parentElement.getBoundingClientRect();
        if (frame.bottom < -50 || frame.top > vh + 50) return;
        // -1 when the frame's centre is at the bottom of the viewport, +1 at the top
        const progress = ((vh / 2) - (frame.top + frame.height / 2)) / ((vh + frame.height) / 2);
        const shift = Math.max(-1, Math.min(1, progress)) * parseFloat(img.dataset.parallax);
        img.style.setProperty('--py', `${shift.toFixed(1)}px`);
      });
    };
    const queue = () => { if (!queued) { queued = true; window.requestAnimationFrame(update); } };
    // Backup for the observer: a fast flick can carry an element from below the screen to above it
    // between two checks, so on each scroll reveal anything whose top has reached the screen.
    const catchUp = () => {
      if (!pending.size) return;
      const limit = window.innerHeight * 0.92;
      pending.forEach((el) => { if (el.getBoundingClientRect().top < limit) reveal(el); });
    };
    const onScroll = () => { catchUp(); queue(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', queue);
    update();

    // If the visitor switches reduced motion on mid-visit, show everything and stop.
    reduce.addEventListener?.('change', (e) => {
      if (!e.matches) return;
      root.classList.remove('motion');
      window.removeEventListener('scroll', onScroll);
      layers.forEach((img) => img.style.removeProperty('--py'));
    });
  }

  /* ---------------------------------------------------------
     8. INIT
     --------------------------------------------------------- */
  function init() {
    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
    initDemo();
    initNav();
    initPackages();
    initContactDetails();
    initAccordion();
    initForm();
    initMotion();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
