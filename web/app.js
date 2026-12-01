// Shroot web app. The checks are the Shroot Python package, run in the browser with Pyodide.
// JavaScript only draws the page, reads files and fetches reference records from Crossref and OpenAlex.
(function () {
  'use strict';
  // A sign-in link opens …/shroot/#signin=CODE&lang=ne. Take the code out of the address bar before anything
  // else runs, so it isn't left in history, bookmarks or screenshots. It is used once, below.
  let pendingSignin = null;
  function takeSigninCode() {
    const m = location.hash.match(/^#signin=([A-Za-z0-9_-]{43})(?:&lang=(en|ne))?$/);
    if (!m) return null;
    history.replaceState(null, '', location.pathname + location.search + (m[2] ? '#' + m[2] : ''));
    return { code: m[1], lang: m[2] || null };
  }
  { const got = takeSigninCode(); if (got) pendingSignin = got.code; }
  const STR = window.SHROOT_STR, EX = window.SHROOT_EXAMPLES, ICONS = window.SHROOT_ICONS || {};
  // Lucide line icons (web/icons.js). Decorative: hidden from screen readers, text always says the same thing.
  const icon = (name, cls) => '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  const hydrateIcons = (root) => (root || document).querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon, el.dataset.iconClass);
  });
  const STATUS_ICON = { verified: 'circle-check', check_details: 'triangle-alert', doi_mismatch: 'circle-x', doi_not_found: 'circle-x',
    found_without_doi: 'lightbulb', not_found_online: 'info', could_not_read: 'info', unchecked: 'circle-pause' };
  const statusIcon = (k) => icon(STATUS_ICON[k] || 'info', 'si-' + k);
  const ext = () => icon('external-link', 'ico-ext');
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // {n} is a value; {n|report|reports} picks a word by it (English plurals: "1 report", "2 reports").
  const fmt = (s, o) => s.replace(/\{(\w+)\|([^|{}]*)\|([^{}]*)\}/g, (_, k, one, many) => (String(o[k]).trim() === '1' ? one : many))
    .replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : '{' + k + '}'));
  const MAX_SOURCES = 12;

  let lang = 'en';
  let pyReady = false;
  const digits = (x) => (lang === 'ne' ? String(x).replace(/\d/g, (d) => '०१२३४५६७८९'[d]) : String(x));
  const t = (k, o) => fmt(STR[lang][k] || STR.en[k] || k, o || {});
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };

  // ---------- language / mode ----------
  function setMode(m, push) {
    lang = m === 'ne' ? 'ne' : 'en';
    document.documentElement.lang = lang;
    document.body.dataset.mode = lang;
    $$('input[name=mode]').forEach((r) => { r.checked = r.value === lang; });
    $$('[data-t]').forEach((el) => {
      const v = STR[lang][el.dataset.t];
      if (v == null) return;
      if (/<[a-z]/.test(v)) el.innerHTML = v; else el.textContent = v;
    });
    $$('[data-tp]').forEach((el) => { el.placeholder = t(el.dataset.tp); });
    $$('[data-ta]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.ta)); el.title = t(el.dataset.ta); });
    $('#ai-guide').innerHTML = t('ai_guide');
    $('#scope').innerHTML = t('scope');
    hydrateIcons(document);
    showTheme();
    renderAccount();
    $$('.privacy-link').forEach((a) => { a.href = 'privacy.html' + (lang === 'ne' ? '#ne' : ''); });
    $('#faq').innerHTML = STR[lang].faq.map(([q, ans]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(ans) + '</p></details>').join('');
    $$('.sources-list').forEach((l) => $$('.source', l).forEach((x, i) => labelSource(x, i)));
    if (!pyReady && !$('#loading').dataset.failed) $('#loading').textContent = t('loading');
    if ($('#loading').dataset.failed) $('#loading').textContent = t('load_failed');
    if (push) history.replaceState(null, '', '#' + lang);   // the address carries the choice: reload keeps it, a new visit starts in English
    $('#refs-out').hidden = true; $('#sim-out').hidden = true; $('#paper-out').hidden = true;   // results are in the old language
  }
  $$('input[name=mode]').forEach((r) => r.addEventListener('change', () => setMode(r.value, true)));

  // ---------- tabs ----------
  const tabs = $$('[role=tab]');
  function showTab(tab, focus) {
    tabs.forEach((b) => {
      const on = b === tab;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      $('#' + b.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => showTab(b));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); showTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  // ---------- Python ----------
  // The checks run in a background thread (worker.js), so even a long thesis never freezes the page.
  let worker = null, nextId = 0;
  const waiting = new Map();
  function loadFailed(e) {
    pyReady = false;
    const l = $('#loading'); l.hidden = false; l.dataset.failed = '1'; l.textContent = t('load_failed'); l.classList.add('bad');
    if (e) console.error(e);
    waiting.forEach((w) => w.fail(new Error('checker stopped'))); waiting.clear();
  }
  function boot() {
    try { worker = new Worker('worker.js'); } catch (e) { loadFailed(e); return; }
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.ready) {
        pyReady = true;
        $('#loading').hidden = true;
        $('#refs-run').disabled = false; $('#sim-run').disabled = false; $('#paper-run').disabled = false;
        document.documentElement.dataset.ready = '1';
      } else if (m.failed) loadFailed(m.failed);
      else if (waiting.has(m.id)) {
        const w = waiting.get(m.id); waiting.delete(m.id);
        if ('result' in m) w.done(m.result); else w.fail(new Error(m.error));
      }
    };
    worker.onerror = (e) => { e.preventDefault(); loadFailed(e.message || 'worker error'); };
  }
  function call(fn, args) {
    return new Promise((done, fail) => {
      const id = ++nextId;
      waiting.set(id, { done, fail });
      worker.postMessage({ id, fn, args });
    });
  }

  // ---------- 1 · References ----------
  async function getJSON(url) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
      if (r.status === 404) return { notFound: true };
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return { data: await r.json() };
    } finally { clearTimeout(timer); }
  }
  const doiPath = (d) => d.split('/').map(encodeURIComponent).join('/');
  async function fetchDoi(doi) {
    const r = await getJSON('https://api.crossref.org/works/' + doiPath(doi));
    return r.notFound ? null : r.data.message;
  }
  async function fetchSearch(q) {
    const cr = getJSON('https://api.crossref.org/works?rows=3&select=DOI,title,author,issued,container-title&query.bibliographic=' + encodeURIComponent(q))
      .then((r) => (r.data ? r.data.message.items : []), () => null);
    const oa = getJSON('https://api.openalex.org/works?per-page=3&search=' + encodeURIComponent(q))
      .then((r) => (r.data ? r.data.results : []), () => null);
    const [crossref, openalex] = await Promise.all([cr, oa]);
    return { crossref, openalex };
  }
  async function pool(tasks, n, onDone) {
    let i = 0, done = 0;
    async function worker() { while (i < tasks.length) { const k = i++; await tasks[k](); onDone(++done); } }
    await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, worker));
  }

  async function lookupRefs(plan, onProgress) {
    const dois = {}, searches = {}, tasks = [];
    plan.forEach((r) => {
      if (r.doi && !(r.doi in dois)) { dois[r.doi] = undefined; tasks.push(() => fetchDoi(r.doi).then((v) => { dois[r.doi] = v; }, () => { delete dois[r.doi]; })); }
      else if (r.query && !(r.query in searches)) { searches[r.query] = undefined; tasks.push(() => fetchSearch(r.query).then((v) => { searches[r.query] = v; })); }
    });
    onProgress(0, tasks.length);
    await pool(tasks, 3, (d) => onProgress(d, tasks.length));
    Object.keys(dois).forEach((k) => { if (dois[k] === undefined) delete dois[k]; });
    return { dois, searches };
  }

  $('#refs-example').addEventListener('click', () => { $('#refs-text').value = EX[lang].refs; $('#refs-text').focus(); });
  $('#refs-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pyReady) return;
    const text = $('#refs-text').value, out = $('#refs-out'), prog = $('#refs-progress'), btn = $('#refs-run');
    const plan = (await call('plan_refs', { text })).refs;
    if (!plan.length) { out.hidden = false; out.innerHTML = '<p class="warn">' + esc(t('refs_none')) + '</p>'; return; }
    btn.disabled = true; btn.textContent = t('refs_wait');
    prog.hidden = false;
    const { dois, searches } = await lookupRefs(plan, (d, n) => { prog.textContent = t('refs_progress', { done: digits(d), total: digits(n) }); });
    try { renderRefs(await call('check_refs', { text, dois, searches, lang })); }
    catch (err) { console.error(err); out.hidden = false; out.innerHTML = '<p class="warn bad">' + esc(t('load_failed')) + '</p>'; }
    finally { prog.hidden = true; btn.disabled = false; btn.textContent = t('refs_run'); }
  });

  function renderRefs(r) {
    const out = $('#refs-out');
    out.hidden = false;
    out.innerHTML = '<h2>' + esc(t('refs_summary', { n: digits(r.results.length) })) + '</h2>' + refsHTML(r);
    out.focus({ preventScroll: true }); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function refsHTML(r) {
    const order = ['doi_mismatch', 'doi_not_found', 'check_details', 'unchecked', 'found_without_doi', 'not_found_online', 'could_not_read', 'verified'];
    const chips = order.filter((s) => r.counts[s]).map((s) =>
      '<span class="count s-' + s + '">' + statusIcon(s) + ' ' + esc(r.labels[s]) + ': <b>' + digits(r.counts[s]) + '</b></span>').join('');
    const items = r.results.map((x, i) => {
      const links = x.links.length ? '<p class="links">' + esc(t('search_in')) + ' ' + x.links.map((l) =>
        '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + ext() + '</a>').join(' · ') + '</p>' : '';
      const doi = x.status === 'found_without_doi' && x.found_doi
        ? '<p class="links"><a href="https://doi.org/' + esc(x.found_doi) + '" target="_blank" rel="noopener">https://doi.org/' + esc(x.found_doi) + ext() + '</a></p>' : '';
      return '<li class="ref s-' + x.status + '"><div class="ref-head"><span class="num">' + digits(i + 1) + '</span><span class="badge">' + statusIcon(x.status) + ' ' + esc(x.label) + '</span></div>' +
        '<p class="raw">' + esc(x.raw) + '</p><p class="msg">' + esc(x.message) + '</p>' + doi + links + '</li>';
    }).join('');
    return '<div class="counts">' + chips + '</div><ol class="refs">' + items + '</ol><p class="note">' + esc(t('refs_note')) + '</p>';
  }

  // ---------- files (read on the device) ----------
  const libs = {};
  function loadScript(src) {
    return libs[src] || (libs[src] = new Promise((ok, fail) => {
      const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete libs[src]; fail(new Error('load ' + src)); };
      document.head.appendChild(s);
    }));
  }
  async function readDocx(buf) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
    const zip = await window.JSZip.loadAsync(buf);
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    return Array.from(doc.getElementsByTagNameNS(W, 'p')).map((p) => {
      let s = '';
      p.querySelectorAll('*').forEach((n) => {
        if (n.namespaceURI !== W) return;
        if (n.localName === 't') s += n.textContent;
        else if (n.localName === 'tab') s += '\t';
        else if (n.localName === 'br') s += '\n';
      });
      return s;
    }).join('\n');
  }
  async function readPdf(buf) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    const lib = window.pdfjsLib;
    lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await lib.getDocument({ data: buf }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const c = await (await pdf.getPage(i)).getTextContent();
      pages.push(c.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join(''));
    }
    return pages.join('\n\n');
  }
  // Reads a file into a text box; returns true when it worked.
  async function readFileInto(f, textarea, warn) {
    const name = f.name.toLowerCase();
    warn.hidden = false; warn.classList.remove('bad'); warn.textContent = t('reading_file');
    try {
      let text;
      let buf = null;
      if (name.endsWith('.docx')) { buf = await f.arrayBuffer(); text = await readDocx(buf); }
      else if (name.endsWith('.pdf')) text = await readPdf(await f.arrayBuffer());
      else if (/\.(txt|md|text)$/.test(name) || f.type.startsWith('text/')) text = await f.text();
      else { warn.classList.add('bad'); warn.textContent = t('file_unsupported'); return false; }
      textarea.value = text.trim();
      textarea.dispatchEvent(new Event('input'));
      if (name.endsWith('.pdf')) warn.textContent = t('pdf_note'); else warn.hidden = true;
      const nameBox = textarea.closest('.source') && $('.src-name', textarea.closest('.source'));
      if (nameBox && !nameBox.value) nameBox.value = f.name.replace(/\.[^.]+$/, '');
      return buf || true;                       // a Word file's bytes, for the integrity check
    } catch (e) {
      console.error(e); warn.classList.add('bad'); warn.textContent = t('file_failed');
      return false;
    }
  }
  function wireFile(input, textarea, warn) {
    input.addEventListener('change', async () => {
      const f = input.files[0]; if (!f) return;
      try { await readFileInto(f, textarea, warn); } finally { input.value = ''; }
    });
  }

  // ---------- 2 · Similarity ----------
  function labelSource(el, i) {
    const n = (i == null ? $$('.source', el.parentNode).indexOf(el) : i) + 1;
    const name = $('.src-name', el), text = $('.src-text', el);
    name.placeholder = t('source_name'); text.placeholder = t('source_ph');
    name.setAttribute('aria-label', t('source_n', { n }) + ': ' + t('source_name'));
    text.setAttribute('aria-label', t('source_n', { n }));
    $$('[data-t]', el).forEach((x) => { x.textContent = t(x.dataset.t); });
    el.dataset.color = (n - 1) % 6;
  }
  function addSource(name, text, list, addBtn) {
    list = list || $('#sources'); addBtn = addBtn || $('#add-source');
    if ($$('.source', list).length >= MAX_SOURCES) return null;
    const el = $('#source-tpl').content.firstElementChild.cloneNode(true);
    list.appendChild(el);
    $('.src-name', el).value = name || ''; $('.src-text', el).value = text || '';
    wireFile($('.src-file', el), $('.src-text', el), $('.warn', el));
    $('.remove', el).addEventListener('click', () => {
      if ($$('.source', list).length > 1) el.remove(); else { $('.src-name', el).value = ''; $('.src-text', el).value = ''; }
      $$('.source', list).forEach((x, i) => labelSource(x, i));
      addBtn.hidden = false;
    });
    labelSource(el);
    addBtn.hidden = $$('.source', list).length >= MAX_SOURCES;
    return el;
  }
  $('#add-source').addEventListener('click', () => { const el = addSource(); if (el) $('.src-name', el).focus(); });
  wireFile($('#draft-file'), $('#draft'), $('#draft-warn'));

  $('#sim-example').addEventListener('click', () => {
    const ex = EX[lang];
    $('#draft').value = ex.draft;
    $('#sources').innerHTML = '';
    ex.sources.forEach((s) => addSource(s.name, s.text));
    $('#draft').focus();
  });

  $('#sim-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pyReady) return;
    const draft = $('#draft').value;
    const sources = $$('.source', $('#sources')).map((el, i) => ({ name: $('.src-name', el).value.trim() || t('source_n', { n: i + 1 }), text: $('.src-text', el).value }))
      .filter((s) => s.text.trim());
    const out = $('#sim-out');
    if (!draft.trim() || !sources.length) { out.hidden = false; out.innerHTML = '<p class="warn">' + esc(t('sim_need')) + '</p>'; return; }
    const btn = $('#sim-run'); btn.disabled = true;
    try { renderSim(await call('compare_texts', { draft, sources, lang }), sources); }
    catch (err) { console.error(err); out.hidden = false; out.innerHTML = '<p class="warn bad">' + esc(t('load_failed')) + '</p>'; }
    finally { btn.disabled = false; }
  });

  function renderSim(r, sources) {
    const out = $('#sim-out');
    out.hidden = false;
    out.innerHTML = simHTML(r, sources, false);
    out.focus({ preventScroll: true }); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const pct = (v) => digits((Math.round(v * 10) / 10).toLocaleString('en')) + '%';
  // Dates and numbers are formatted by hand in Nepali: not every browser has Nepali locale data.
  const NE_MONTHS = ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'];
  function fmtDate(dt) {
    if (lang !== 'ne') return dt.toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' });
    const hh = String(dt.getHours()).padStart(2, '0'), mm = String(dt.getMinutes()).padStart(2, '0');
    return digits(dt.getDate()) + ' ' + NE_MONTHS[dt.getMonth()] + ' ' + digits(dt.getFullYear()) + ', ' + digits(hh + ':' + mm);
  }
  function simHTML(r, sources, inReport) {
    const pid = inReport ? 'rp' : 'p';
    const warn = r.legacy_font.draft || r.legacy_font.sources.some(Boolean)
      ? '<p class="warn bad">' + esc(t('legacy_font')) + '</p>' : '';
    let head;
    if (!r.passages.length) {
      head = '<div class="verdict ok"><strong>' + esc(t('sim_zero')) + '</strong><small>' + esc(t('sim_zero_sub')) + '</small></div>';
    } else {
      head = '<div class="verdict ' + (r.percent > 0 ? 'warn' : 'ok') + '"><span class="big">' + pct(r.percent) + '</span> ' + esc(t('sim_big')) +
        (r.percent_quoted > 0 ? '<small>+ ' + pct(r.percent_quoted) + ' ' + esc(t('sim_big_q')) + '</small>' : '') +
        '<small>' + esc(t('words_checked', { n: digits(r.words.toLocaleString('en')) })) + '</small></div>' +
        '<p class="note">' + esc(t('sim_percent_rule')) + '</p>';
    }
    const kindLabel = { abstract: 'kind_abstract', fulltext: 'kind_fulltext', wikipedia: 'kind_wikipedia', open: 'kind_open' };
    const bars = r.per_source.map((s, i) => (['wikipedia', 'open'].includes(s.kind) && !(s.percent + s.percent_quoted)) ? '' :
      '<li class="c' + (i % 6) + '"><span class="sname">' + esc(s.name) + (kindLabel[s.kind] ? ' <small>(' + esc(t(kindLabel[s.kind])) + ')</small>' : '') + '</span><span class="bar"><span style="width:' + Math.min(100, s.percent + s.percent_quoted) + '%"></span></span><span class="sval">' + pct(s.percent) +
      (s.percent_quoted ? ' <small>(+' + pct(s.percent_quoted) + ' “ ”)</small>' : '') + '</span></li>').join('');
    const text = r.segments.map((s) => {
      if (s.skipped) return '<span class="skipped">' + esc(s.text) + '</span>';
      if (s.passage == null) return esc(s.text);
      return '<a href="#' + pid + s.passage + '" class="hl c' + (s.source % 6) + (s.quoted ? ' quoted' : '') + '" title="' + esc(t('sim_matches', { source: sources[s.source].name })) + '">' + esc(s.text) + '</a>';
    }).join('');
    const list = r.passages.map((p, i) =>
      '<li id="' + pid + i + '" class="passage c' + (p.source % 6) + (p.quoted ? ' quoted' : '') + '" tabindex="-1">' +
      '<p class="p-head"><b>' + esc(t('sim_matches', { source: sources[p.source].name })) + '</b> · ' + esc(t('sim_words', { n: digits(p.words) })) + '</p>' +
      '<div class="side"><div><span class="side-l">' + esc(t('sim_your')) + '</span><p>' + esc(p.draft_text) + '</p></div>' +
      '<div><span class="side-l">' + esc(t('sim_source')) + '</span><p>' + esc(p.source_text) + '</p></div></div>' +
      '<p class="advice">' + (p.quoted ? icon('check') + ' ' + esc(t('sim_quoted_ok')) : icon('pencil-line') + ' ' + esc(t('sim_fix'))) + '</p></li>').join('');
    const textBlock = '<p class="legend">' + esc(t('sim_legend')) + '</p><div class="draft-view">' + text + '</div>';
    return warn + (inReport ? '' : head) +
      (r.passages.length ? '<h3>' + esc(t('sim_by_source')) + '</h3><ul class="bars">' + bars + '</ul>' : '') +
      (inReport ? '<details class="textview"><summary>' + esc(t('show_text')) + '</summary>' + textBlock + '</details>'
                : '<h3>' + esc(t('sim_your_text')) + '</h3>' + textBlock) +
      (r.passages.length ? '<h3>' + esc(t('sim_passages')) + '</h3><ol class="passages">' + list + '</ol>' : '');
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.hl'); if (!a) return;
    e.preventDefault();
    const li = $(a.getAttribute('href'), a.closest('.out')); if (li) { li.scrollIntoView({ behavior: 'smooth', block: 'center' }); li.focus({ preventScroll: true }); }
  });

  // ---------- Whole paper ----------
  const paperText = $('#paper-text'), paperWarn = $('#paper-warn'), fileLabel = $('#paper-file-name');
  let paperDocx = null, paperFileName = '';
  async function openPaper(f) {
    const got = await readFileInto(f, paperText, paperWarn);
    if (got) {
      paperDocx = got instanceof ArrayBuffer ? new Uint8Array(got) : null;
      paperFileName = f.name;
      fileLabel.hidden = false; fileLabel.innerHTML = icon('circle-check') + ' ' + esc(f.name);
      $('#paper-out').hidden = true;
    }
  }
  $('#paper-file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (f) await openPaper(f); e.target.value = '';
  });
  const drop = $('#paper-drop');
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) openPaper(f); });
  paperText.addEventListener('input', (e) => { if (e.isTrusted) { paperDocx = null; fileLabel.hidden = true; } });
  $('#paper-add-source').addEventListener('click', () => {
    const el = addSource('', '', $('#paper-sources'), $('#paper-add-source')); if (el) $('.src-name', el).focus();
  });
  $('#paper-example').addEventListener('click', () => {
    paperText.value = EX[lang].paper; fileLabel.hidden = true; paperWarn.hidden = true; paperDocx = null;
    paperText.closest('details').open = true; paperText.focus();
  });

  let stepProgress = {};
  function steps(list, current, progress) {
    const el = $('#paper-steps'); el.hidden = false;
    if (current === 0) stepProgress = {};
    if (progress) stepProgress[current] = { done: digits(progress.done), total: digits(progress.total) };
    el.innerHTML = list.map((k, i) => '<li class="' + (i < current ? 'done' : i === current ? 'now' : '') + '">' +
      (i < current ? icon('check') : i === current ? icon('loader-circle', 'ico-spin') : icon('circle-pause', 'ico-wait')) + ' ' + esc(t(k, stepProgress[i] || {})) + '</li>').join('');
  }
  const STEPS_ALL = ['step_read', 'step_refs', 'step_abs', 'step_open', 'step_cmp'];

  // Open sources: exact-phrase search on Wikipedia (Nepali Wikipedia for Devanagari phrases) and
  // keyword search on OpenAlex. Only the probe phrases are sent; everything is compared on the device.
  const MAX_WIKI_PAGES = 6;
  const wikiApi = (host) => 'https://' + host + '.wikipedia.org/w/api.php?format=json&origin=*&';
  async function fetchOpenSources(probes, onProgress) {
    const pages = new Map(), works = new Map(), tasks = [];
    let wikiOk = false, oaOk = false;            // did at least one search reach the service?
    probes.forEach((p) => {
      const host = p.script === 'deva' ? 'ne' : 'en';
      tasks.push(async () => {
        try {
          const r = await getJSON(wikiApi(host) + 'action=query&list=search&srlimit=2&srsearch=' + encodeURIComponent('"' + p.phrase + '"'));
          if (r.data) wikiOk = true;
          ((r.data && r.data.query && r.data.query.search) || []).forEach((h) => {
            const key = host + '|' + h.title;
            if (pages.size < MAX_WIKI_PAGES && !pages.has(key)) pages.set(key, { lang: host, title: h.title, text: '' });
          });
        } catch (e) { /* a failed search only means fewer sources */ }
      });
      tasks.push(async () => {
        try {
          const r = await getJSON('https://api.openalex.org/works?per-page=3&select=id,doi,display_name,publication_year,authorships,abstract_inverted_index&search=' + encodeURIComponent(p.phrase));
          if (r.data) oaOk = true;
          ((r.data && r.data.results) || []).forEach((w) => { if (w.abstract_inverted_index && !works.has(w.id)) works.set(w.id, w); });
        } catch (e) { /* same */ }
      });
    });
    await pool(tasks, 3, (d) => onProgress(d, tasks.length));
    const list = Array.from(pages.values());
    await pool(list.map((pg) => async () => {
      try {
        const r = await getJSON(wikiApi(pg.lang) + 'action=query&prop=extracts&explaintext=1&exlimit=1&redirects=1&titles=' + encodeURIComponent(pg.title));
        const first = Object.values((r.data && r.data.query && r.data.query.pages) || {})[0];
        pg.text = first && first.extract ? first.extract.slice(0, 80000) : '';
      } catch (e) { pg.text = ''; }
    }), 3, () => {});
    return { wiki_pages: list.filter((pg) => pg.text), open_works: Array.from(works.values()), wikiOk, oaOk };
  }
  const nextFrame = () => new Promise((ok) => setTimeout(ok, 30));

  async function fetchWorks(dois) {
    const works = {};
    const list = Array.from(new Set(dois.filter(Boolean).map((d) => d.toLowerCase())));
    for (let i = 0; i < list.length; i += 40) {
      const chunk = list.slice(i, i + 40).map((d) => encodeURIComponent(d)).join('|');
      try {
        const r = await getJSON('https://api.openalex.org/works?per-page=50&select=doi,abstract_inverted_index&filter=doi:' + chunk);
        ((r.data && r.data.results) || []).forEach((w) => { if (w.doi) works[w.doi.toLowerCase().replace('https://doi.org/', '')] = w; });
      } catch (e) { /* abstracts are a bonus: carry on without them */ }
    }
    return works;
  }

  // Open-access full texts of the cited works, from Europe PMC. Only the DOIs are sent. Anything that
  // fails (not open access, no PMC copy, service down) just leaves that work compared by its abstract.
  const EPMC = 'https://www.ebi.ac.uk/europepmc/webservices/rest/';
  const MAX_FULLTEXTS = 30, MAX_FULLTEXT_CHARS = 200000;
  function textFromJats(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const body = doc.getElementsByTagName('body')[0];
    if (!body || doc.getElementsByTagName('parsererror').length) return '';
    ['xref', 'table-wrap', 'fig', 'disp-formula', 'inline-formula', 'supplementary-material', 'ref-list', 'fn-group']
      .forEach((tag) => Array.from(body.getElementsByTagName(tag)).forEach((el) => el.parentNode && el.parentNode.removeChild(el)));
    const abs = Array.from(doc.getElementsByTagName('abstract')).map((a) => a.textContent);
    const parts = Array.from(body.querySelectorAll('title, p')).map((el) => el.textContent);
    return abs.concat(parts).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, MAX_FULLTEXT_CHARS);
  }
  async function fetchFullTexts(dois) {
    const out = {};
    const list = Array.from(new Set(dois.filter(Boolean).map((d) => d.toLowerCase()))).slice(0, MAX_FULLTEXTS);
    await pool(list.map((doi) => async () => {
      try {
        const s = await getJSON(EPMC + 'search?format=json&resultType=lite&pageSize=1&query=' + encodeURIComponent('DOI:"' + doi + '"'));
        const hit = s.data && s.data.resultList && (s.data.resultList.result || [])[0];
        if (!hit || !hit.pmcid || hit.isOpenAccess !== 'Y' || (hit.doi || '').toLowerCase() !== doi) return;
        const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
        try {
          const r = await fetch(EPMC + encodeURIComponent(hit.pmcid) + '/fullTextXML', { signal: ctl.signal });
          if (r.ok) { const text = textFromJats(await r.text()); if (text) out[doi] = text; }
        } finally { clearTimeout(timer); }
      } catch (e) { /* full texts are a bonus: the abstract is used instead */ }
    }), 4, () => {});
    return out;
  }

  $('#paper-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pyReady) return;
    const text = paperText.value, out = $('#paper-out'), btn = $('#paper-run');
    if (!text.trim()) { paperWarn.hidden = false; paperWarn.classList.add('bad'); paperWarn.textContent = t('paper_need'); return; }
    btn.disabled = true; out.hidden = true;
    const openSearch = $('#open-search').checked;
    const STEPS = STEPS_ALL.filter((k) => openSearch || k !== 'step_open');
    try {
      steps(STEPS, 0); await nextFrame();
      const plan = await call('plan_paper', { text });
      steps(STEPS, 1, { done: 0, total: plan.refs.length });
      const { dois, searches } = await lookupRefs(plan.refs, (d, n) => steps(STEPS, 1, { done: d, total: n }));
      steps(STEPS, 2);
      const found = Object.keys(dois);
      Object.values(searches).forEach((s) => (s && s.crossref || []).forEach((it) => found.push(it.DOI)));
      const [works, fulltexts] = await Promise.all([fetchWorks(found), fetchFullTexts(found)]);
      let open = { wiki_pages: [], open_works: [], wikiOk: false, oaOk: false };
      if (openSearch && plan.probes.length) {
        steps(STEPS, 3, { done: 0, total: plan.probes.length * 2 });
        open = await fetchOpenSources(plan.probes, (d, n) => steps(STEPS, 3, { done: d, total: n }));
      }
      steps(STEPS, STEPS.length - 1); await nextFrame();
      const extra = $$('.source', $('#paper-sources')).map((el, i) => ({ name: $('.src-name', el).value.trim() || t('source_n', { n: i + 1 }), text: $('.src-text', el).value }))
        .filter((s) => s.text.trim());
      const rep = await call('paper_report', { text, dois, searches, works, extra_sources: extra, lang, docx: paperDocx, wiki_pages: open.wiki_pages, open_works: open.open_works, min_match_words: Number($('#min-match').value) || 0, fulltexts });
      rep.open_search = { on: openSearch, probes: plan.probes.length, wiki: open.wiki_pages.length, works: open.open_works.length, wikiOk: open.wikiOk, oaOk: open.oaOk };
      steps(STEPS, STEPS.length);
      renderReport(rep, fileLabel.hidden ? '' : paperFileName, await sha256(text));
    } catch (err) {
      console.error(err); paperWarn.hidden = false; paperWarn.classList.add('bad'); paperWarn.textContent = t('load_failed');
    } finally { btn.disabled = false; }
  });

  async function sha256(text) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) { return ''; }                      // only available on https and localhost
  }

  // Page 1: the one-page summary sheet (document details, results table, top sources).
  function sheetHTML(r, fileName, fp, num) {
    const sim = r.similarity, refs = r.references, c = r.citations, g = r.integrity, d = g.docx;
    const sources = sim.per_source;
    const sumBy = (kind, quoted) => sources.filter((x) => x.kind === kind).reduce((n, x) => n + (quoted ? x.matched_words_quoted : x.matched_words), 0);
    const share = (w) => (r.words ? pct(100 * w / r.words) : pct(0));
    const st = (k) => '<span class="st st-' + k + '">' + esc(t('st_' + k)) + '</span>';
    const rowHtml = (labelHtml, result, status) => '<tr><th scope="row">' + labelHtml + '</th><td>' + result + '</td><td>' + st(status) + '</td></tr>';
    const row = (label, result, status) => rowHtml(esc(label), result, status);
    const group = (label) => '<tr class="grp"><th colspan="3" scope="colgroup">' + esc(label) + '</th></tr>';
    const n = (x) => esc(num(x));
    const date = fmtDate(new Date());
    const unquotedPassages = sim.passages.filter((p) => !p.quoted).length;
    const pubWords = sumBy('abstract') + sumBy('open') + sumBy('fulltext');
    const breakdown = sources.length ? '<span class="index-break"><span>' + esc(t('br_pub')) + ' <b>' + share(pubWords) + '</b></span><span>' +
      esc(t('br_web')) + ' <b>' + share(sumBy('wikipedia')) + '</b></span><span>' + esc(t('br_yours')) + ' <b>' + share(sumBy('yours')) + '</b></span></span>' : '';
    const styleCount = (r.style || []).reduce((k, f) => k + f.count, 0);
    // Open-source rows say what really happened: searched, not searched, nothing to search, or the search failed.
    const os = r.open_search || { on: false };
    const openRow = (label, kind, okKey) => {
      if (!os.on) return row(label, esc(t('not_searched')), 'info');
      if (!os.probes) return row(label, esc(t('no_probes')), 'info');
      if (!os[okKey]) return row(label, esc(t('not_reached')), 'review');
      return row(label, share(sumBy(kind)), sumBy(kind) ? 'review' : 'ok');
    };

    let rows = group(t('g_sim')) +
      row(t('m_sim_overall'), '<b>' + pct(sim.percent) + '</b>', sim.percent > 0 ? 'review' : 'ok') +
      row(t('m_sim_abs'), share(sumBy('abstract') + sumBy('fulltext')), sumBy('abstract') + sumBy('fulltext') ? 'review' : 'ok') +
      row(t('m_sim_yours'), share(sumBy('yours')), sumBy('yours') ? 'review' : 'ok') +
      openRow(t('m_sim_wiki'), 'wikipedia', 'wikiOk') + openRow(t('m_sim_open'), 'open', 'oaOk') +
      row(t('m_sim_quoted'), pct(sim.percent_quoted), 'info') +
      row(t('m_passages'), n(unquotedPassages), unquotedPassages ? 'review' : 'ok') +
      row(t('m_sources'), n(sources.length), 'info') +
      row(t('m_quotes'), pct(r.quotation_share), 'info') +
      row(t('m_min_match'), r.min_match_words ? esc(t('mm_ignored', { n: num(r.min_match_words) })) : esc(t('mm_none')), 'info');

    rows += group(t('g_refs'));
    if (r.has_reference_list) {
      const order = [['verified', 'ok'], ['found_without_doi', 'review'], ['check_details', 'review'], ['doi_mismatch', 'fix'],
        ['doi_not_found', 'fix'], ['not_found_online', 'review'], ['could_not_read', 'review'], ['unchecked', 'review']];
      rows += row(t('m_refs_total'), n(refs.results.length), 'info');
      order.forEach(([k, bad]) => {
        const v = refs.counts[k] || 0;
        if (v || ['verified', 'doi_mismatch', 'doi_not_found', 'check_details'].includes(k)) rows += rowHtml(statusIcon(k) + ' ' + esc(refs.labels[k]), n(v), v ? bad : 'ok');
      });
      rows += group(t('g_cites')) +
        row(t('m_cites_found'), n(c.citations), c.citations ? 'info' : 'review') +
        row(t('m_cites_style'), esc(t(c.style === 'numbered' ? 'style_numbered' : 'style_author')), 'info') +
        row(t('m_cites_missing'), n(c.missing.length), c.missing.length ? 'fix' : 'ok') +
        row(t('m_cites_uncited'), n(c.uncited.length), c.uncited.length ? 'review' : 'ok') +
        (c.style === 'numbered' ? '' : row(t('m_cites_year'), n(c.year_mismatch.length), c.year_mismatch.length ? 'fix' : 'ok')) +
        (r.style_numbered ? row(t('m_style'), esc(t('style_na')), 'info') : row(t('m_style'), n(styleCount), styleCount ? 'review' : 'ok'));
    } else {
      rows += row(t('m_refs_total'), esc(t('no_list')), 'review');
    }

    const hiddenWords = d ? d.white + d.tiny + d.hidden : 0;
    const leftovers = d ? d.comments + d.insertions + d.deletions : 0;
    rows += group(t('g_integ')) +
      row(t('m_inv'), n(g.text.invisible), g.text.invisible ? 'fix' : 'ok') +
      row(t('m_mixed'), n(g.text.mixed_words), g.text.mixed_words ? 'fix' : 'ok') +
      row(t('m_spaces'), n(g.text.odd_spaces), g.text.odd_space_examples.length ? 'review' : 'ok') +
      row(t('m_hidden_words'), d ? n(hiddenWords) : esc(t('na_docx')), d ? (hiddenWords ? 'fix' : 'ok') : 'info') +
      row(t('m_leftovers'), d ? n(leftovers) : esc(t('na_docx')), d ? (leftovers ? 'review' : 'ok') : 'info');

    const top = sources.map((x, i) => ({ ...x, i })).filter((x) => x.matched_words + x.matched_words_quoted > 0)
      .sort((a, b) => (b.matched_words + b.matched_words_quoted) - (a.matched_words + a.matched_words_quoted)).slice(0, 5);
    const topRows = top.length ? top.map((x, k) => '<tr><td class="num">' + digits(k + 1) + '</td><td><span class="dot c' + (x.i % 6) + '"></span>' +
        (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.name) + '</a>' : esc(x.name)) + '</td><td>' +
        esc(t({ abstract: 'type_abstract', fulltext: 'type_fulltext', wikipedia: 'type_wikipedia', open: 'type_open' }[x.kind] || 'type_yours')) + '</td><td class="num">' + n(x.matched_words + x.matched_words_quoted) + '</td><td class="num">' +
        pct(x.percent + x.percent_quoted) + '</td></tr>').join('')
      : '<tr><td colspan="5">' + esc(t('top_none')) + '</td></tr>';

    return '<div class="sheet">' +
      '<div class="sheet-head"><div><p class="rep-kicker">स्रोत · Shroot</p><h2>' + esc(t('sheet_title')) + '</h2></div>' +
      '<div class="index-box"><span class="index-num">' + (sources.length ? pct(sim.percent) : '–') + '</span><span class="index-l">' + esc(t('overall_sim')) + '</span>' + breakdown + '</div></div>' +
      '<table class="kv"><caption>' + esc(t('doc_h')) + '</caption>' +
      '<tr><th scope="row">' + esc(t('d_file')) + '</th><td>' + esc(fileName || t('d_pasted')) + '</td><th scope="row">' + esc(t('d_mode')) + '</th><td>' + esc(t('d_mode_val')) + '</td></tr>' +
      '<tr><th scope="row">' + esc(t('d_words')) + '</th><td>' + n(r.words) + ' <small>· ' + esc(t('chars_fmt', { n: num(r.characters || 0) })) + '</small></td><th scope="row">' + esc(t('d_date')) + '</th><td>' + esc(date) + '</td></tr>' +
      '<tr><th scope="row">' + esc(t('d_fp')) + '</th><td class="fp" colspan="1">' + esc(fp || '—') + '</td><th scope="row">' + esc(t('d_version')) + '</th><td>Shroot v' + esc(r.version) + '</td></tr>' +
      '</table>' +
      '<table class="metrics"><caption>' + esc(t('m_h')) + '</caption><thead><tr><th scope="col">' + esc(t('m_check')) + '</th><th scope="col">' + esc(t('m_result')) +
      '</th><th scope="col">' + esc(t('m_status')) + '</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<table class="top-src"><caption>' + esc(t('top_h')) + '</caption><thead><tr><th scope="col">#</th><th scope="col">' + esc(t('t_source')) + '</th><th scope="col">' +
      esc(t('t_type')) + '</th><th scope="col" class="num">' + esc(t('t_words')) + '</th><th scope="col" class="num">' + esc(t('t_share')) + '</th></tr></thead><tbody>' + topRows + '</tbody></table>' +
      '<p class="sheet-scope">' + esc(t('sheet_scope')) + '</p>' +
      '<p class="sheet-foot">sanjaygdrrad.github.io/shroot · Shroot v' + esc(r.version) + '</p>' +
      '</div>';
  }

  function renderReport(r, fileName, fp) {
    const out = $('#paper-out');
    const sim = r.similarity, refs = r.references, c = r.citations;
    const sources = sim.per_source;
    const num = (n) => digits(Number(n).toLocaleString('en'));
    const nAbs = r.abstracts_compared, nYours = sources.filter((x) => x.kind === 'yours').length;

    let html = '<p class="save-note" id="save-note" hidden></p><div class="rep-actions"><button type="button" class="chip print" id="rep-print-1">' + icon('printer') + ' ' + esc(t('pdf_summary')) + '</button>' +
      '<button type="button" class="chip print" id="rep-print-all">' + icon('printer') + ' ' + esc(t('pdf_full')) + '</button></div>';
    html += sheetHTML(r, fileName, fp, num);
    html += '<div class="rep-details"><h2 class="details-h">' + esc(t('details_h')) + '</h2>';
    if (!r.has_reference_list) html += '<p class="warn bad">' + esc(t('no_ref_list')) + '</p>';

    // 1 · similarity
    html += '<section class="rep-sec"><h2>' + esc(t('sec_sim')) + '</h2><p class="note">' +
      esc(t('sim_scope', { a: num(nAbs + (r.fulltexts_compared || 0)), b: nYours ? t('sim_scope_b', { m: num(nYours) }) : '' })) +
      (r.fulltexts_compared ? ' ' + esc(t('sim_scope_full', { f: num(r.fulltexts_compared) })) : '') +
      (r.open_search && r.open_search.on && (r.open_search.wikiOk || r.open_search.oaOk) ? ' ' + esc(t('sim_scope_open', { p: num(r.open_search.probes), w: num(r.open_search.wiki), o: num(r.open_search.works) })) : '') +
      ' ' + esc(t('sim_percent_rule')) + '</p>' +
      (sim.passages.length ? simHTML(sim, sources, true) : '<div class="verdict ok"><strong>' + esc(t('sim_zero')) + '</strong></div>' + simHTML(sim, sources, true)) +
      '</section>';

    if (r.has_reference_list) {
      // 2 · references
      html += '<section class="rep-sec"><h2>' + esc(t('sec_refs')) + '</h2>' + refsHTML(refs) + '</section>';
      // 3 · citations
      const li = (items) => '<ul class="cite-list">' + items.join('') + '</ul>';
      let ch = '';
      if (c.style === 'numbered') ch += '<p class="note">' + esc(t('cites_numbered')) + '</p>';
      if (!c.citations) ch += '<p class="warn">' + esc(t('cites_none')) + '</p>';
      if (c.missing.length) ch += '<h3 class="bad-h">' + esc(t('cites_missing_h')) + '</h3>' + li(c.missing.map((m) => '<li><q>' + esc(m.text) + '</q></li>'));
      if (c.year_mismatch.length) ch += '<h3 class="warn-h">' + esc(t('cites_year_h')) + '</h3>' + li(c.year_mismatch.map((m) => '<li><q>' + esc(m.text) + '</q>: ' + esc(t('cites_year_item', { years: m.ref_years.map(digits).join(', ') })) + '</li>'));
      if (c.uncited.length) ch += '<h3 class="warn-h">' + esc(t('cites_uncited_h')) + '</h3>' + li(c.uncited.map((u) => '<li>' + esc(u.raw) + '</li>'));
      if (c.maybe_missing && c.maybe_missing.length) ch += '<h3>' + esc(t('cites_maybe_h')) + '</h3>' + li(c.maybe_missing.map((m) => '<li><q>' + esc(m.text) + '</q></li>'));
      if (c.citations && !c.missing.length && !c.year_mismatch.length && !c.uncited.length) ch = '<div class="verdict ok"><strong>' + icon('circle-check') + ' ' + esc(t('cites_ok')) + '</strong></div>' + ch;
      html += '<section class="rep-sec"><h2>' + esc(t('sec_cites')) + '</h2>' + ch + '</section>';
    }
    if (r.has_reference_list) {
      html += '<section class="rep-sec"><h2>' + esc(t('sec_style')) + '</h2>' + (r.style_numbered ? '<p class="note">' + esc(t('style_numbered_note')) + '</p>' : styleHTML(r.style || [], num)) + '</section>';
    }
    html += '<section class="rep-sec"><h2>' + esc(t('sec_integ')) + '</h2>' + integrityHTML(r.integrity, num) + '</section>';
    html += '<section class="rep-sec about"><h2>' + esc(t('sec_about')) + '</h2><p>' + esc(t('about_report')) + '</p><p class="note">https://sanjaygdrrad.github.io/shroot/</p></section>';
    html += '</div>';

    out.hidden = false; out.innerHTML = html;
    const copyBtn = $('#integ-copy', out);
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(r.integrity.cleaned); copyBtn.innerHTML = icon('check') + ' ' + esc(t('integ_copied')); }
      catch (e) { const ta = $('#integ-cleaned', out); ta.hidden = false; ta.select(); }
    });
    $('#rep-print-1').addEventListener('click', () => {
      document.body.classList.add('print-summary');
      window.print();
    });
    $('#rep-print-all').addEventListener('click', () => {
      document.body.classList.remove('print-summary');
      $$('details.textview', out).forEach((d) => { d.open = true; });
      window.print();
    });
    saveToHistory(r, fp);
    out.focus({ preventScroll: true }); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // APA 7 suggestions: what the rule is, how to fix it, and up to 5 examples from the paper.
  function styleHTML(list, num) {
    if (!list.length) return '<div class="verdict ok"><strong>' + icon('circle-check') + ' ' + esc(t('style_ok')) + '</strong></div><p class="note">' + esc(t('style_note')) + '</p>';
    return list.map((f) => '<div class="integ warn"><p class="integ-t">' + esc(t('style_' + f.code)) + ' · ' + esc(num(f.count)) + '</p>' +
      '<p class="integ-h">' + esc(t('fix_' + f.code)) + '</p><ul class="cite-list">' +
      f.examples.map((x) => '<li><q>' + esc(x) + '</q></li>').join('') + '</ul></div>').join('') +
      '<p class="note">' + esc(t('style_note')) + '</p>';
  }

  function showProp(k, v) {
    if ((k === 'created' || k === 'modified') && !isNaN(Date.parse(v))) {
      return fmtDate(new Date(v));
    }
    return k === 'revision' || k === 'editing_minutes' ? digits(v) : v;
  }
  function integrityHTML(g, num) {
    const tx = g.text, d = g.docx;
    const item = (cls, title, help, extra) => '<div class="integ ' + cls + '"><p class="integ-t">' + esc(title) + '</p>' +
      (help ? '<p class="integ-h">' + esc(help) + '</p>' : '') + (extra || '') + '</div>';
    const ul = (xs) => '<ul class="cite-list">' + xs.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
    let h = '';
    if (tx.invisible) {
      h += item('bad', t('integ_invisible', { n: num(tx.invisible) }), t('integ_invisible_help'),
        ul(tx.invisible_examples.map((x) => '<span class="mono">' + esc(x) + '</span>')));
    }
    if (tx.mixed_words) {
      h += item('bad', t('integ_mixed', { n: num(tx.mixed_words) }), t('integ_mixed_help'),
        ul(tx.mixed_examples.map((m) => '<q>' + esc(m.word) + '</q>: ' + esc(t('integ_mixed_item', { letters: m.letters.join(' '), scripts: m.scripts.join(' + ') })))));
    }
    if (tx.odd_space_examples.length) {
      h += item('warn', t('integ_spaces', { n: num(tx.odd_spaces) }), t('integ_spaces_help'),
        ul(tx.odd_space_examples.map((x) => '<span class="mono">' + esc(x) + '</span>')));
    }
    if (g.cleaned) {
      h += '<p><button type="button" class="chip" id="integ-copy">' + esc(t('integ_copy')) + '</button></p>' +
        '<textarea id="integ-cleaned" rows="4" hidden readonly>' + esc(g.cleaned) + '</textarea>';
    }
    if (d) {
      const kinds = [['white', 'integ_white'], ['tiny', 'integ_tiny'], ['hidden', 'integ_hidden']].filter(([k]) => d[k]);
      if (kinds.length) {
        h += item('bad', kinds.map(([k, key]) => t(key, { n: num(d[k]) })).join(' · '), t('integ_hidden_help'),
          ul(kinds.flatMap(([k]) => d.examples[k].map((x) => '<q>' + esc(x) + '</q>'))));
      }
      if (d.comments || d.insertions || d.deletions) {
        h += item('warn', t('integ_leftovers', { c: num(d.comments), i: num(d.insertions), d: num(d.deletions) }), t('integ_leftovers_help'));
      }
    }
    if (!h) h = '<div class="verdict ok"><strong>' + icon('circle-check') + ' ' + esc(t('integ_ok')) + '</strong></div>';
    if (d) {
      const keys = ['author', 'last_modified_by', 'revision', 'editing_minutes', 'application', 'created', 'modified'];
      const rows = keys.filter((k) => d.properties[k]).map((k) => '<tr><th scope="row">' + esc(t('prop_' + k)) + '</th><td>' + esc(showProp(k, d.properties[k])) + '</td></tr>').join('');
      h += '<h3>' + esc(t('integ_props_h')) + '</h3>' +
        (rows ? '<table class="props">' + rows + '</table><p class="note">' + esc(t('integ_props_help')) + '</p>' : '<p class="note">' + esc(t('integ_no_props')) + '</p>') +
        (g.history.length ? '<p class="integ-h">' + icon('info') + ' ' + esc(t('integ_history')) + '</p>' : '');
    } else {
      h += '<p class="note">' + esc(t('integ_not_docx')) + '</p>';
    }
    return h;
  }

  window.addEventListener('afterprint', () => document.body.classList.remove('print-summary'));

  // ---------- light / dark ----------
  const themeBtn = $('#theme-toggle');
  function showTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    const label = t(dark ? 'theme_light' : 'theme_dark');
    themeBtn.setAttribute('aria-label', label); themeBtn.title = label;
    themeBtn.innerHTML = icon(dark ? 'sun' : 'moon');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#1b1f23' : '#ffffff';
  }
  themeBtn.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    store.set('shroot-theme', dark ? 'dark' : 'light');
    showTheme();
  });

  // ---------- account (optional) ----------
  // Sign-in by email link against the Shroot API. Every check works without an account; the API never
  // receives any of the writing. The session key is kept in this browser only.
  const API = 'https://api.sanzay.com.np';
  let me = null;
  const session = {
    get() { return store.get('shroot-session'); },
    set(v) { store.set('shroot-session', v); },
    clear() { try { localStorage.removeItem('shroot-session'); localStorage.removeItem('shroot-user'); } catch (e) { /* private mode */ } },
  };
  async function api(method, path, body) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
    const headers = {}; const s = session.get();
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (s) headers.Authorization = 'Bearer ' + s;
    try {
      const r = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: ctl.signal });
      const data = await r.json().catch(() => null);
      if (!data) return { ok: false, status: r.status, error: 'blocked' };       // e.g. a firewall page instead of JSON
      return { ...data, status: r.status };
    } catch (e) {
      return { ok: false, status: 0, error: 'network' };
    } finally { clearTimeout(timer); }
  }
  const errText = (code) => t({ invalid_email: 'err_invalid_email', too_many_requests: 'err_too_many', mail_failed: 'err_mail',
    invalid_link: 'err_link' }[code] || 'err_network');

  const toastEl = $('#toast'); let toastTimer = null;
  function toast(msg, bad) {
    toastEl.textContent = msg; toastEl.classList.toggle('bad', !!bad); toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 6000);
  }

  const acctBtn = $('#acct-btn'), acctMenu = $('#acct-menu');
  function renderAccount() {
    if (!acctBtn) return;
    if (me) {
      const label = me.name || me.email.split('@')[0];
      acctBtn.innerHTML = icon('circle-user-round') + ' <span class="acct-name">' + esc(label) + '</span>';
      acctBtn.setAttribute('aria-label', t('account') + ': ' + me.email);
      acctBtn.setAttribute('aria-haspopup', 'true');
      $('#acct-who').textContent = me.email;
    } else {
      acctBtn.innerHTML = icon('log-in') + ' <span class="acct-name">' + esc(t('sign_in')) + '</span>';
      acctBtn.setAttribute('aria-label', t('sign_in'));
      acctBtn.removeAttribute('aria-haspopup');
      closeMenu();
    }
  }
  function closeMenu() { acctMenu.hidden = true; acctBtn.setAttribute('aria-expanded', 'false'); }
  function setUser(u) {
    me = u || null;
    if (me) store.set('shroot-user', JSON.stringify(me));
    renderAccount();
  }

  const signinDlg = $('#signin-dlg'), profileDlg = $('#profile-dlg');
  $$('.dlg [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  function openSignin(message, bad) {
    const msg = $('#signin-msg');
    msg.hidden = !message; msg.textContent = message || ''; msg.classList.toggle('bad', !!bad);
    $('#signin-send').disabled = false; $('#signin-send').textContent = t('send_link');
    signinDlg.showModal(); $('#signin-email').focus();
  }
  acctBtn.addEventListener('click', () => {
    if (!me) { openSignin(); return; }
    const open = acctMenu.hidden;
    acctMenu.hidden = !open; acctBtn.setAttribute('aria-expanded', String(open));
    if (open) $('#acct-profile').focus();
  });
  document.addEventListener('click', (e) => { if (!acctMenu.hidden && !e.target.closest('.acct')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !acctMenu.hidden) { closeMenu(); acctBtn.focus(); } });

  $('#signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#signin-email').value.trim(), msg = $('#signin-msg'), btn = $('#signin-send');
    if (!email || !$('#signin-email').checkValidity()) { msg.hidden = false; msg.classList.add('bad'); msg.textContent = t('err_invalid_email'); return; }
    btn.disabled = true; btn.textContent = t('sending');
    const r = await api('POST', '/v1/auth/request', { email, lang });
    btn.disabled = false; btn.textContent = t('send_link');
    msg.hidden = false; msg.classList.toggle('bad', !r.ok);
    msg.textContent = r.ok ? t('link_sent', { email }) : errText(r.error);
  });

  $('#acct-profile').addEventListener('click', () => {
    closeMenu();
    $('#p-name').value = me.name || ''; $('#p-university').value = me.university || ''; $('#p-level').value = me.level || '';
    $('#profile-msg').hidden = true; $('#data-msg').hidden = true; hideDelete(); profileDlg.showModal(); $('#p-name').focus();
  });
  $('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#profile-msg'), btn = $('#profile-save');
    btn.disabled = true;
    const r = await api('POST', '/v1/me', { name: $('#p-name').value, university: $('#p-university').value, level: $('#p-level').value || null, lang });
    btn.disabled = false;
    if (r.ok) { setUser(r.user); profileDlg.close(); toast(t('saved')); }
    else if (r.status === 401) { session.clear(); setUser(null); profileDlg.close(); openSignin(); }
    else { msg.hidden = false; msg.classList.add('bad'); msg.textContent = errText(r.error); }
  });

  // Your data: download it (as a JSON file) or delete the account. The email must be typed to delete.
  function dataMsg(text, bad) { const m = $('#data-msg'); m.hidden = !text; m.textContent = text || ''; m.classList.toggle('bad', !!bad); }
  function signedOutBy401() { session.clear(); setUser(null); profileDlg.close(); openSignin(); }
  function hideDelete() { $('#del-confirm').hidden = true; $('#del-email').value = ''; $('#del-go').disabled = true; $('#data-delete').hidden = false; }
  $('#data-export').addEventListener('click', async () => {
    const btn = $('#data-export'); btn.disabled = true; dataMsg('');
    const r = await api('GET', '/v1/me/export');
    btn.disabled = false;
    if (r.status === 401) { signedOutBy401(); return; }
    if (!r.ok || !r.export) { dataMsg(errText(r.error), true); return; }
    const blob = new Blob([JSON.stringify(r.export, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'shroot-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    dataMsg(t('data_exported', { n: digits(String(r.export.reports.length)) }));
  });
  $('#data-delete').addEventListener('click', () => {
    dataMsg(''); $('#data-delete').hidden = true; $('#del-confirm').hidden = false; $('#del-email').focus();
  });
  $('#del-cancel').addEventListener('click', () => { hideDelete(); $('#data-delete').focus(); });
  $('#del-email').addEventListener('input', () => {
    $('#del-go').disabled = $('#del-email').value.trim().toLowerCase() !== (me && me.email || '').toLowerCase();
  });
  $('#del-email').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!$('#del-go').disabled) $('#del-go').click(); } });
  $('#del-go').addEventListener('click', async () => {
    const btn = $('#del-go'); btn.disabled = true;
    const r = await api('POST', '/v1/me/delete', { confirm_email: $('#del-email').value });
    if (r.status === 401) { signedOutBy401(); return; }
    if (!r.ok) { btn.disabled = false; dataMsg(r.error === 'confirm_email_mismatch' ? t('del_mismatch') : errText(r.error), true); return; }
    session.clear(); setUser(null); profileDlg.close(); hideDelete();
    toast(t('acct_deleted')); acctBtn.focus();
  });

  $('#acct-signout').addEventListener('click', async () => {
    closeMenu();
    await api('POST', '/v1/auth/logout', {});        // best effort: the key is forgotten here either way
    session.clear(); setUser(null); toast(t('signed_out')); acctBtn.focus();
  });

  async function useSigninCode(code) {
    const r = await api('POST', '/v1/auth/verify', { token: code, lang });
    if (r.ok && r.session) { session.set(r.session); setUser(r.user); if (signinDlg.open) signinDlg.close(); toast(t('signed_in', { email: r.user.email })); }
    else openSignin(errText(r.error), true);
  }
  // The link can also be opened in a tab where Shroot is already open: then only the #… part changes.
  window.addEventListener('hashchange', () => {
    const got = takeSigninCode();
    if (!got) return;
    if (got.lang && got.lang !== lang) setMode(got.lang, true);
    useSigninCode(got.code);
  });

  // ---------- report history (signed in only; numbers and fingerprint only) ----------
  function summaryOf(r, fp) {
    const c = r.references.counts, cit = r.citations;
    return { fingerprint: fp, lang, shroot_version: r.version, words: r.words,
      similarity: r.similarity.percent, quoted: r.similarity.percent_quoted, sources_compared: r.similarity.per_source.length,
      references_total: r.has_reference_list ? r.references.results.length : 0,
      reference_problems: r.has_reference_list ? (c.doi_mismatch || 0) + (c.doi_not_found || 0) + (c.check_details || 0) : 0,
      citation_issues: r.has_reference_list ? cit.missing.length + cit.year_mismatch.length + cit.uncited.length : 0,
      style_suggestions: (r.style || []).reduce((k, f) => k + f.count, 0), integrity_warnings: r.integrity.warnings };
  }
  async function saveToHistory(r, fp) {
    const note = $('#save-note');
    if (!note || !fp || !r.words) return;
    note.hidden = false; note.classList.remove('bad');
    if (!me) {
      note.innerHTML = icon('history') + ' ' + esc(t('history_hint')) + ' <button type="button" class="linkish" id="save-signin">' + esc(t('sign_in')) + '</button>';
      $('#save-signin').addEventListener('click', () => openSignin());
      return;
    }
    const res = await api('POST', '/v1/reports', summaryOf(r, fp));
    if (res.ok) note.innerHTML = icon('check', 'ico-ok') + ' ' + esc(t('history_saved'));
    else { note.classList.add('bad'); note.textContent = t('history_failed'); }
  }

  const reportsDlg = $('#reports-dlg');
  async function showReports() {
    const box = $('#reports-list');
    box.innerHTML = '<p class="note">' + esc(t('loading_reports')) + '</p>';
    if (!reportsDlg.open) reportsDlg.showModal();
    const res = await api('GET', '/v1/reports');
    if (res.status === 401) { reportsDlg.close(); session.clear(); setUser(null); openSignin(); return; }
    if (!res.ok) { box.innerHTML = '<p class="dlg-msg bad">' + esc(t('err_network')) + '</p>'; return; }
    if (!res.reports.length) { box.innerHTML = '<p class="note">' + esc(t('no_reports')) + '</p>'; return; }
    const num = (n) => digits(Number(n).toLocaleString('en'));
    box.innerHTML = '<div class="rep-table-wrap"><table class="rep-table"><thead><tr><th scope="col">' + esc(t('h_date')) + '</th><th scope="col">' +
      esc(t('d_words')) + '</th><th scope="col">' + esc(t('card_similarity')) + '</th><th scope="col">' + esc(t('h_refs')) + '</th><th scope="col">' +
      esc(t('h_cites')) + '</th><th scope="col">' + esc(t('h_integrity')) + '</th><th scope="col">' + esc(t('h_fingerprint')) + '</th><th scope="col"><span class="sr">' +
      esc(t('delete')) + '</span></th></tr></thead><tbody>' + res.reports.map((x) => '<tr><td>' + esc(fmtDate(new Date(x.created_at))) +
      ' <small>' + (x.lang === 'ne' ? 'ने' : 'EN') + '</small></td><td class="num">' + num(x.words) + '</td><td class="num">' + (x.sources_compared ? pct(x.similarity) : '–') +
      '</td><td class="num">' + num(x.reference_problems) + ' / ' + num(x.references_total) + '</td><td class="num">' + num(x.citation_issues) +
      '</td><td class="num">' + num(x.integrity_warnings) + '</td><td><code title="' + esc(x.fingerprint) + '">' + esc(x.fingerprint.slice(0, 8)) + '…</code></td>' +
      '<td><button type="button" class="icon-btn" data-del="' + esc(x.id) + '" aria-label="' + esc(t('delete')) + '" title="' + esc(t('delete')) + '">' +
      icon('trash-2') + '</button></td></tr>').join('') + '</tbody></table></div><p class="hint">' + esc(t('reports_fp_hint')) + '</p>';
  }
  $('#reports-list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (!window.confirm(t('confirm_delete'))) return;
    b.disabled = true;
    const res = await api('POST', '/v1/reports/delete', { id: b.dataset.del });
    if (res.ok || res.status === 404) showReports(); else { b.disabled = false; toast(t('err_network'), true); }
  });
  $('#acct-reports').addEventListener('click', () => { closeMenu(); showReports(); });

  async function initAccount() {
    if (pendingSignin) {
      const code = pendingSignin; pendingSignin = null;
      await useSigninCode(code);
      return;
    }
    if (!session.get()) { renderAccount(); return; }
    try { me = JSON.parse(store.get('shroot-user') || 'null'); } catch (e) { me = null; }
    renderAccount();                                   // show the cached account at once, then check it
    const r = await api('GET', '/v1/me');
    if (r.ok) setUser(r.user);
    else if (r.status === 401) { session.clear(); setUser(null); }   // expired or signed out elsewhere
    // network or firewall trouble: keep the cached account; checks don't need the server anyway
  }

  // ---------- start ----------
  const fromHash = location.hash.replace('#', '');
  addSource();
  addSource('', '', $('#paper-sources'), $('#paper-add-source'));
  try { localStorage.removeItem('shroot-mode'); } catch (e) { /* older versions remembered the language; English is now the default */ }
  setMode(fromHash === 'ne' ? 'ne' : 'en', false);
  if (!$$('input[name=mode]').some((r) => r.checked)) $$('input[name=mode]')[1].checked = true;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Offline support unavailable:', e));
  }
  initAccount();
  boot();
})();
