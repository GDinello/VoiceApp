// UI: wiring the page to the browser's speech engine (Web Speech API).
(() => {
  const $ = (id) => document.getElementById(id);
  const synth = window.speechSynthesis;

  const UI = {
    en: {
      language: 'Language', voice: 'Voice', speed: 'Speed', speakEmoji: 'Say emoji out loud',
      autoTone: 'Emoji set the tone (😡 sounds angry)', enterSpeaks: 'Enter key speaks',
      placeholder: 'Type what you want to say…', speak: 'Speak', stop: 'Stop', show: 'Show big',
      save: 'Save phrase', clear: 'Clear', phrases: 'Quick phrases', edit: 'Edit', done: 'Done', addPhrase: 'Add phrase', allVoices: 'Every voice this browser offers',
      allVoicesHint: 'iPhone Safari only shares some voices with web pages. Downloaded Premium and Enhanced voices are usually not shared.',
      recent: 'Recent', clearHistory: 'Clear', tapClose: 'Tap to close', autoVoice: 'Automatic', systemVoice: '📱 Phone default voice (from phone settings)',
      noVoices: 'No voices found for this language. On Android install one in Settings › Text-to-speech; on iPhone in Settings › General › Read & Speak › Voices.',
      noSpeech: 'This browser cannot speak. Try Chrome, Safari or Edge.',
      tones: { colloquial: 'Colloquial', ironic: 'Ironic', sad: 'Sad', loving: 'Loving', angry: 'Angry' },
      defaults: [
        'Yes 👍', 'No 👎', 'Thank you 🙏', 'I love you ❤️', 'Give me a moment to type ⏳',
        'I can\'t speak right now, I had surgery on my vocal cords.', 'Can you help me?',
        'I\'m fine.', 'I\'m tired 😴', 'I\'m hungry', 'Water, please 💧', 'Not now.',
        'Could you repeat that?', 'Wait for me.', 'Good morning! ☀️', 'Good night ❤️',
      ],
    },
    de: {
      language: 'Sprache', voice: 'Stimme', speed: 'Tempo', speakEmoji: 'Emojis vorlesen',
      autoTone: 'Emojis bestimmen den Ton (😡 klingt wütend)', enterSpeaks: 'Enter-Taste spricht',
      placeholder: 'Schreib, was du sagen willst…', speak: 'Sprechen', stop: 'Stopp', show: 'Groß zeigen',
      save: 'Satz speichern', clear: 'Löschen', phrases: 'Schnelle Sätze', edit: 'Bearbeiten', done: 'Fertig', addPhrase: 'Satz hinzufügen', allVoices: 'Alle Stimmen dieses Browsers',
      allVoicesHint: 'Safari auf dem iPhone gibt nur manche Stimmen an Webseiten weiter. Heruntergeladene Premium- und Enhanced-Stimmen meist nicht.',
      recent: 'Zuletzt', clearHistory: 'Leeren', tapClose: 'Tippen zum Schließen', autoVoice: 'Automatisch', systemVoice: '📱 Standardstimme des Handys (aus den Einstellungen)',
      noVoices: 'Keine Stimme für diese Sprache gefunden. Android: Einstellungen › Sprachausgabe; iPhone: Einstellungen › Allgemein › Vorlesen & Sprechen › Stimmen.',
      noSpeech: 'Dieser Browser kann nicht sprechen. Versuch Chrome, Safari oder Edge.',
      tones: { colloquial: 'Locker', ironic: 'Ironisch', sad: 'Traurig', loving: 'Liebevoll', angry: 'Wütend' },
      defaults: [
        'Ja 👍', 'Nein 👎', 'Danke 🙏', 'Ich liebe dich ❤️', 'Einen Moment, ich tippe ⏳',
        'Ich kann gerade nicht sprechen, ich wurde an den Stimmbändern operiert.', 'Kannst du mir helfen?',
        'Mir geht es gut.', 'Ich bin müde 😴', 'Ich habe Hunger', 'Wasser, bitte 💧', 'Nicht jetzt.',
        'Kannst du das wiederholen?', 'Warte auf mich.', 'Guten Morgen! ☀️', 'Gute Nacht ❤️',
      ],
    },
  };

  const BAR_EMOJI = ['😂', '❤️', '😘', '🥰', '👍', '👎', '🙏', '😢', '😭', '😡', '🙄', '😏', '🤔', '😱', '🤗', '😴', '🤐', '💪', '🎉', '☕'];

  // ---------- state ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('myvoice.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('myvoice.' + k, JSON.stringify(v)); } catch {} },
  };
  const state = {
    lang: store.get('lang', (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'),
    voiceURI: '',
    speed: store.get('speed', 1),
    tone: store.get('tone', 'colloquial'),
    speakEmoji: store.get('speakEmoji', true),
    autoTone: store.get('autoTone', false),
    enterSpeaks: store.get('enterSpeaks', true),
    history: store.get('history', []),
    editing: false,
  };
  const phrasesKey = () => 'phrases.' + state.lang;
  const getPhrases = () => store.get(phrasesKey(), UI[state.lang].defaults);
  const setPhrases = (p) => store.set(phrasesKey(), p);
  const t = (k) => UI[state.lang][k];
  state.voiceURI = store.get('voiceURI.' + state.lang, '');

  // ---------- voices ----------
  let voices = [];
  function loadVoices() {
    if (!synth) return;
    voices = synth.getVoices();
    renderVoices();
  }
  function voicesForLang() {
    return voices
      .filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(state.lang))
      .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  }
  // Browsers don't report a voice's gender, so recognise common female / male voice names
  // shipped by iOS/macOS, Windows/Edge, Chrome and Android.
  const FEMALE = /\b(female|woman|samantha|karen|moira|tessa|fiona|victoria|ava|allison|susan|zoe|serena|kate|nicky|joelle|veena|siri voice [1-4]?|aria|jenny|zira|hazel|libby|sonia|michelle|emma|ana|ashley|cora|elizabeth|jane|nancy|sara|natasha|clara|anna|petra|helena|hedda|katja|amala|louisa|seraphina|marlene|vicki|ingrid|elke|gisela|tanja|klara|leni|google us english|google deutsch)\b/;
  const MALE = /\b(male|man|daniel|alex|fred|tom|aaron|arthur|oliver|rishi|gordon|guy|david|mark|george|ryan|christopher|eric|martin|conrad|killian|stefan|markus|yannick|hans|ralf|jonas|florian|kasper|bernd|reed|rocko|grandpa|eddy)\b/;
  function femaleScore(v) {
    const n = v.name.toLowerCase();
    if (/\bfemale\b/.test(n)) return 10;
    if (MALE.test(n)) return -10;
    if (FEMALE.test(n)) return 10;
    return 0;
  }
  // Downloaded high-quality voices: iPhone/Mac mark them in the name or the voice id
  // (e.g. "com.apple.voice.premium.en-US.Ava"); Edge marks its neural ones "Natural".
  function quality(v) {
    const id = (v.name + ' ' + v.voiceURI).toLowerCase();
    if (/premium/.test(id)) return 8;
    if (/enhanced|natural|neural/.test(id)) return 6;
    if (/siri/.test(id)) return 3;
    if (/compact|eloquence/.test(id)) return -1;
    return 0;
  }
  // Prefer female voices, then the nicer-sounding voices that most platforms ship.
  function score(v) {
    let s = femaleScore(v) + quality(v);
    const n = v.name.toLowerCase();
    if (/google/.test(n)) s += 2;
    if (v.localService) s += 1;
    if (v.default) s += 1;
    return s;
  }
  const SYSTEM = '__system__';
  function currentVoice() {
    if (state.voiceURI === SYSTEM) return null; // let the phone choose
    const list = voicesForLang();
    return list.find((v) => v.voiceURI === state.voiceURI) || list[0] || null;
  }
  function renderVoices() {
    const sel = $('voice');
    const list = voicesForLang();
    sel.innerHTML = '';
    const auto = document.createElement('option');
    auto.value = '';
    auto.textContent = t('autoVoice') + (list[0] ? ` (${list[0].name})` : '');
    sel.appendChild(auto);
    const sys = document.createElement('option');
    sys.value = SYSTEM;
    sys.textContent = t('systemVoice');
    sel.appendChild(sys);
    for (const v of list) {
      const o = document.createElement('option');
      o.value = v.voiceURI;
      o.textContent = `${quality(v) >= 6 ? '⭐ ' : ''}${v.name} · ${v.lang}`;
      sel.appendChild(o);
    }
    sel.value = state.voiceURI === SYSTEM || list.some((v) => v.voiceURI === state.voiceURI) ? state.voiceURI : '';
    $('allVoices').innerHTML = '';
    for (const v of voices) {
      const li = document.createElement('li');
      li.textContent = `${v.name} · ${v.lang}${v.localService ? '' : ' · online'}${v.default ? ' · default' : ''}`;
      li.title = v.voiceURI;
      $('allVoices').appendChild(li);
    }
    document.querySelector('.all-voices summary').textContent = `${t('allVoices')} (${voices.length})`;
    $('voiceNote').textContent = !synth ? t('noSpeech') : (voices.length && !list.length ? t('noVoices') : '');
  }

  // ---------- speaking ----------
  let speakingRun = 0;
  // Quick phrases: emoji are just labels unless the phrase is only emoji.
  let currentUtterance = null; // keep a reference: Chrome drops unreferenced utterances and never fires onend
  function speak(text, { phrase = false, remember = true } = {}) {
    text = (text || '').trim();
    if (!text) return;
    if (!synth) { alertBox(t('noSpeech')); return; }
    const run = ++speakingRun;
    const wasSpeaking = synth.speaking || synth.pending;
    synth.cancel();
    const parts = plan(text, {
      tone: state.tone, lang: state.lang,
      speakEmoji: state.speakEmoji && !(phrase && /[\p{L}\p{N}]/u.test(text)),
      autoTone: state.autoTone, speed: Number(state.speed),
    });
    if (!parts.length) return;
    const voice = currentVoice();
    // Phone default: give only the language ("en"/"de") so iOS uses the voice chosen in its settings.
    const langTag = voice ? voice.lang : (state.voiceURI === SYSTEM ? state.lang : (state.lang === 'de' ? 'de-DE' : 'en-US'));
    document.body.classList.add('speaking');
    // Queue one utterance at a time: more reliable on iOS and Chrome than queuing them all.
    let i = 0;
    const next = () => {
      if (run !== speakingRun) return;
      if (i >= parts.length) { document.body.classList.remove('speaking'); return; }
      const p = parts[i++];
      const u = new SpeechSynthesisUtterance(p.text);
      if (voice) u.voice = voice;
      u.lang = langTag;
      u.pitch = clamp(p.pitch, 0, 2);
      u.rate = clamp(p.rate, 0.1, 3);
      u.volume = clamp(p.volume, 0, 1);
      u.onend = next;
      u.onerror = next;
      currentUtterance = u;
      synth.speak(u);
    };
    // Safari can swallow an utterance queued right after cancel(): give it a moment.
    if (wasSpeaking) setTimeout(next, 120); else next();
    if (remember) addHistory(text);
  }
  function stop() {
    speakingRun++;
    if (synth) synth.cancel();
    document.body.classList.remove('speaking');
  }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function alertBox(msg) { $('voiceNote').textContent = msg; $('settings').hidden = false; }

  // ---------- history ----------
  function addHistory(text) {
    state.history = [text, ...state.history.filter((h) => h !== text)].slice(0, 25);
    store.set('history', state.history);
    renderHistory();
  }
  function renderHistory() {
    const ul = $('history');
    ul.innerHTML = '';
    for (const h of state.history) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.textContent = h;
      b.title = 'Speak again';
      b.onclick = () => speak(h);
      const put = document.createElement('button');
      put.className = 'mini';
      put.textContent = '✎';
      put.setAttribute('aria-label', 'Edit');
      put.onclick = () => { $('text').value = h; $('text').focus(); };
      li.append(b, put);
      ul.appendChild(li);
    }
  }

  // ---------- phrases ----------
  function renderPhrases() {
    const box = $('phrases');
    box.innerHTML = '';
    box.classList.toggle('editing', state.editing);
    const list = getPhrases();
    if (state.editing) {
      list.forEach((p, idx) => {
        const row = document.createElement('div');
        row.className = 'phrase-edit';
        const input = document.createElement('textarea');
        input.rows = 1;
        input.value = p;
        input.lang = $('text').lang;
        input.setAttribute('aria-label', t('phrases') + ' ' + (idx + 1));
        const fit = () => { input.style.height = 'auto'; input.style.height = input.scrollHeight + 2 + 'px'; };
        input.oninput = () => { const l = getPhrases(); l[idx] = input.value; setPhrases(l); fit(); };
        requestAnimationFrame(fit);
        const up = document.createElement('button');
        up.className = 'mini'; up.textContent = '↑'; up.setAttribute('aria-label', 'Move up');
        up.disabled = idx === 0;
        up.onclick = () => { const l = getPhrases(); [l[idx - 1], l[idx]] = [l[idx], l[idx - 1]]; setPhrases(l); renderPhrases(); };
        const del = document.createElement('button');
        del.className = 'mini del'; del.textContent = '✕'; del.setAttribute('aria-label', 'Delete');
        del.onclick = () => { const l = getPhrases(); l.splice(idx, 1); setPhrases(l); renderPhrases(); };
        row.append(input, up, del);
        box.appendChild(row);
      });
      const add = document.createElement('button');
      add.className = 'btn ghost add-phrase';
      add.textContent = '＋ ' + t('addPhrase');
      add.onclick = () => {
        const l = getPhrases(); l.push(''); setPhrases(l); renderPhrases();
        const inputs = box.querySelectorAll('textarea'); inputs[inputs.length - 1].focus();
      };
      box.appendChild(add);
    } else {
      list.filter((p) => p.trim()).forEach((p) => {
        const b = document.createElement('button');
        b.className = 'phrase';
        b.textContent = p;
        b.onclick = () => speak(p, { phrase: true });
        box.appendChild(b);
      });
    }
    $('editPhrases').textContent = state.editing ? t('done') : t('edit');
  }

  // ---------- tones ----------
  function renderTones() {
    const box = $('tones');
    box.innerHTML = '';
    for (const [key, T] of Object.entries(TONES)) {
      const b = document.createElement('button');
      b.className = 'tone tone-' + key;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(state.tone === key));
      b.innerHTML = `<span aria-hidden="true">${T.icon}</span>${t('tones')[key]}`;
      b.onclick = () => { state.tone = key; store.set('tone', key); renderTones(); };
      box.appendChild(b);
    }
    document.body.dataset.tone = state.tone;
  }

  // ---------- language ----------
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll('#langSwitch button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === state.lang)));
    // Tell the browser and keyboard which language is being typed (spellcheck / autocorrect follow where supported).
    const box = $('text');
    box.lang = state.lang === 'de' ? 'de-DE' : 'en-US';
    box.spellcheck = false; box.spellcheck = true; // re-run spellcheck in the new language
    renderVoices(); renderTones(); renderPhrases();
  }

  // ---------- emoji bar ----------
  function renderEmojiBar() {
    const bar = $('emojiBar');
    for (const e of BAR_EMOJI) {
      const b = document.createElement('button');
      b.textContent = e;
      b.type = 'button';
      b.onclick = () => insertAtCursor($('text'), e);
      bar.appendChild(b);
    }
  }
  function insertAtCursor(el, s) {
    const { selectionStart: a = el.value.length, selectionEnd: z = el.value.length } = el;
    const pad = a > 0 && !/\s$/.test(el.value.slice(0, a)) ? ' ' : '';
    el.value = el.value.slice(0, a) + pad + s + el.value.slice(z);
    const pos = a + pad.length + s.length;
    el.focus();
    el.setSelectionRange(pos, pos);
  }

  // ---------- big view ----------
  function showBig(text) {
    text = text.trim() || state.history[0] || '';
    if (!text) return;
    $('bigText').textContent = text;
    $('bigView').hidden = false;
  }

  // ---------- events ----------
  // Speak what's typed, then select it all so the next keystroke replaces it.
  function speakBox() {
    const box = $('text');
    if (!box.value.trim()) return;
    speak(box.value);
    box.focus();
    box.setSelectionRange(0, box.value.length);
  }
  $('speak').onclick = speakBox;
  $('stop').onclick = stop;
  $('clear').onclick = () => { $('text').value = ''; $('text').focus(); };
  $('show').onclick = () => showBig($('text').value);
  $('bigView').onclick = () => { $('bigView').hidden = true; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('bigView').hidden = true; });
  $('save').onclick = () => {
    const v = $('text').value.trim();
    if (!v) return;
    const list = getPhrases();
    if (!list.includes(v)) { list.unshift(v); setPhrases(list); renderPhrases(); }
    flash($('save'), '✓');
  };
  function flash(btn, mark) {
    const label = btn.lastElementChild;
    const old = label.textContent;
    label.textContent = mark + ' ' + old;
    btn.classList.add('done');
    setTimeout(() => { label.textContent = old; btn.classList.remove('done'); }, 1200);
  }
  $('editPhrases').onclick = () => {
    if (state.editing) setPhrases(getPhrases().filter((p) => p.trim())); // drop empty ones on Done
    state.editing = !state.editing;
    renderPhrases();
  };
  $('clearHistory').onclick = () => { state.history = []; store.set('history', []); renderHistory(); };
  $('text').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && state.enterSpeaks && !e.isComposing) {
      e.preventDefault();
      speakBox();
    }
  });
  $('settingsBtn').onclick = () => {
    const s = $('settings');
    s.hidden = !s.hidden;
    $('settingsBtn').setAttribute('aria-expanded', String(!s.hidden));
  };
  function setLang(lang) {
    state.lang = lang;
    store.set('lang', lang);
    state.voiceURI = store.get('voiceURI.' + lang, '');
    state.editing = false;
    applyLang();
    $('text').focus();
  }
  document.querySelectorAll('#langSwitch button').forEach((b) => { b.onclick = () => setLang(b.dataset.lang); });
  $('voice').onchange = (e) => {
    state.voiceURI = e.target.value; store.set('voiceURI.' + state.lang, state.voiceURI);
    speak(state.lang === 'de' ? 'Hallo, so klinge ich.' : 'Hi, this is how I sound.', { remember: false });
  };
  $('speed').value = state.speed;
  $('speed').oninput = (e) => { state.speed = Number(e.target.value); store.set('speed', state.speed); };
  for (const k of ['speakEmoji', 'autoTone', 'enterSpeaks']) {
    $(k).checked = state[k];
    $(k).onchange = (e) => { state[k] = e.target.checked; store.set(k, state[k]); };
  }

  // ---------- start ----------
  renderEmojiBar();
  renderHistory();
  applyLang();
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
    setTimeout(loadVoices, 500); // some browsers fill the list late without firing the event
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
