// Shroot web app. The checks are the Shroot Python package, run in the browser with Pyodide.
// JavaScript only draws the page, reads files and fetches reference records from Crossref and OpenAlex.
(function () {
  'use strict';
  const STR = window.SHROOT_STR, EX = window.SHROOT_EXAMPLES;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : '{' + k + '}'));
  const MAX_SOURCES = 12;

  let lang = 'en';
  let py = null;
  const loc = () => (lang === 'ne' ? 'ne-NP-u-nu-deva' : 'en');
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
    $('#ai-guide').innerHTML = t('ai_guide');
    $('#scope').innerHTML = t('scope');
    $('#faq').innerHTML = STR[lang].faq.map(([q, ans]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(ans) + '</p></details>').join('');
    $$('.sources-list').forEach((l) => $$('.source', l).forEach((x, i) => labelSource(x, i)));
    if (!py && !$('#loading').dataset.failed) $('#loading').textContent = t('loading');
    if ($('#loading').dataset.failed) $('#loading').textContent = t('load_failed');
    if (push) { store.set('shroot-mode', lang); history.replaceState(null, '', '#' + lang); }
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
  async function boot() {
    try {
      py = await loadPyodide();
      const files = await (await fetch('py/manifest.json')).json();
      py.FS.mkdirTree('/home/pyodide/shroot');
      await Promise.all(files.map(async (f) => {
        py.FS.writeFile('/home/pyodide/shroot/' + f, await (await fetch('py/shroot/' + f)).text());
      }));
      py.runPython('import sys, json\nsys.path.insert(0, "/home/pyodide")\nimport shroot.portal as portal');
      $('#loading').hidden = true;
      $('#refs-run').disabled = false; $('#sim-run').disabled = false; $('#paper-run').disabled = false;
      document.documentElement.dataset.ready = '1';
    } catch (e) {
      py = null;
      const l = $('#loading'); l.dataset.failed = '1'; l.textContent = t('load_failed'); l.classList.add('bad');
      console.error(e);
    }
  }
  function call(fn, args) {
    py.globals.set('_args', py.toPy(args));
    try { return JSON.parse(py.runPython('json.dumps(portal.' + fn + '(**_args), ensure_ascii=False)')); }
    finally { py.globals.delete('_args'); }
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
    if (!py) return;
    const text = $('#refs-text').value, out = $('#refs-out'), prog = $('#refs-progress'), btn = $('#refs-run');
    const plan = call('plan_refs', { text }).refs;
    if (!plan.length) { out.hidden = false; out.innerHTML = '<p class="warn">' + esc(t('refs_none')) + '</p>'; return; }
    btn.disabled = true; btn.textContent = t('refs_wait');
    prog.hidden = false;
    const { dois, searches } = await lookupRefs(plan, (d, n) => { prog.textContent = t('refs_progress', { done: digits(d), total: digits(n) }); });
    try { renderRefs(call('check_refs', { text, dois, searches, lang })); }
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
      '<span class="count s-' + s + '">' + r.icons[s] + ' ' + esc(r.labels[s]) + ': <b>' + digits(r.counts[s]) + '</b></span>').join('');
    const items = r.results.map((x, i) => {
      const links = x.links.length ? '<p class="links">' + esc(t('search_in')) + ' ' + x.links.map((l) =>
        '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.name) + ' ↗</a>').join(' · ') + '</p>' : '';
      const doi = x.status === 'found_without_doi' && x.found_doi
        ? '<p class="links"><a href="https://doi.org/' + esc(x.found_doi) + '" target="_blank" rel="noopener">https://doi.org/' + esc(x.found_doi) + ' ↗</a></p>' : '';
      return '<li class="ref s-' + x.status + '"><div class="ref-head"><span class="num">' + digits(i + 1) + '</span><span class="badge">' + x.icon + ' ' + esc(x.label) + '</span></div>' +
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

  $('#sim-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!py) return;
    const draft = $('#draft').value;
    const sources = $$('.source', $('#sources')).map((el, i) => ({ name: $('.src-name', el).value.trim() || t('source_n', { n: i + 1 }), text: $('.src-text', el).value }))
      .filter((s) => s.text.trim());
    const out = $('#sim-out');
    if (!draft.trim() || !sources.length) { out.hidden = false; out.innerHTML = '<p class="warn">' + esc(t('sim_need')) + '</p>'; return; }
    renderSim(call('compare_texts', { draft, sources, lang }), sources);
  });

  function renderSim(r, sources) {
    const out = $('#sim-out');
    out.hidden = false;
    out.innerHTML = simHTML(r, sources, false);
    out.focus({ preventScroll: true }); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const pct = (v) => (Math.round(v * 10) / 10).toLocaleString(loc()) + '%';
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
        '<small>' + esc(t('words_checked', { n: r.words.toLocaleString(loc()) })) + '</small></div>' +
        '<p class="note">' + esc(t('sim_percent_rule')) + '</p>';
    }
    const bars = r.per_source.map((s, i) =>
      '<li class="c' + (i % 6) + '"><span class="sname">' + esc(s.name) + (s.kind === 'abstract' ? ' <small>(' + esc(t('kind_abstract')) + ')</small>' : '') + '</span><span class="bar"><span style="width:' + Math.min(100, s.percent + s.percent_quoted) + '%"></span></span><span class="sval">' + pct(s.percent) +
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
      '<p class="advice">' + (p.quoted ? '✓ ' + esc(t('sim_quoted_ok')) : '✎ ' + esc(t('sim_fix'))) + '</p></li>').join('');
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

  // ---------- ★ · Whole paper ----------
  const paperText = $('#paper-text'), paperWarn = $('#paper-warn'), fileLabel = $('#paper-file-name');
  let paperDocx = null;
  async function openPaper(f) {
    const got = await readFileInto(f, paperText, paperWarn);
    if (got) {
      paperDocx = got instanceof ArrayBuffer ? new Uint8Array(got) : null;
      fileLabel.hidden = false; fileLabel.textContent = '✓ ' + f.name;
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
      (i < current ? '✓ ' : i === current ? '◌ ' : '') + esc(t(k, stepProgress[i] || {})) + '</li>').join('');
  }
  const STEPS = ['step_read', 'step_refs', 'step_abs', 'step_cmp'];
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

  $('#paper-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!py) return;
    const text = paperText.value, out = $('#paper-out'), btn = $('#paper-run');
    if (!text.trim()) { paperWarn.hidden = false; paperWarn.classList.add('bad'); paperWarn.textContent = t('paper_need'); return; }
    btn.disabled = true; out.hidden = true;
    try {
      steps(STEPS, 0); await nextFrame();
      const plan = call('plan_paper', { text });
      steps(STEPS, 1, { done: 0, total: plan.refs.length });
      const { dois, searches } = await lookupRefs(plan.refs, (d, n) => steps(STEPS, 1, { done: d, total: n }));
      steps(STEPS, 2);
      const found = Object.keys(dois);
      Object.values(searches).forEach((s) => (s && s.crossref || []).forEach((it) => found.push(it.DOI)));
      const works = await fetchWorks(found);
      steps(STEPS, 3); await nextFrame();
      const extra = $$('.source', $('#paper-sources')).map((el, i) => ({ name: $('.src-name', el).value.trim() || t('source_n', { n: i + 1 }), text: $('.src-text', el).value }))
        .filter((s) => s.text.trim());
      const rep = call('paper_report', { text, dois, searches, works, extra_sources: extra, lang, docx: paperDocx });
      steps(STEPS, 4);
      renderReport(rep, fileLabel.hidden ? '' : fileLabel.textContent.replace('✓ ', ''));
    } catch (err) {
      console.error(err); paperWarn.hidden = false; paperWarn.classList.add('bad'); paperWarn.textContent = t('load_failed');
    } finally { btn.disabled = false; }
  });

  function renderReport(r, fileName) {
    const out = $('#paper-out');
    const sim = r.similarity, refs = r.references, c = r.citations;
    const sources = sim.per_source;
    const problems = ['doi_mismatch', 'doi_not_found', 'check_details'].reduce((n, k) => n + (refs.counts[k] || 0), 0);
    const citeIssues = c.missing.length + c.year_mismatch.length + c.uncited.length;
    const date = new Date().toLocaleDateString(lang === 'ne' ? 'ne-NP-u-nu-deva' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    const num = (n) => Number(n).toLocaleString(loc());
    const card = (cls, big, label, sub) => '<div class="sum ' + cls + '"><span class="sum-big">' + big + '</span><span class="sum-l">' + esc(label) + '</span><span class="sum-s">' + esc(sub) + '</span></div>';
    const nAbs = r.abstracts_compared, nYours = sources.length - nAbs;

    let html = '<div class="rep-head"><div><p class="rep-kicker">स्रोत · Shroot</p><h2>' + esc(t('rep_title')) + '</h2>' +
      (fileName ? '<p class="rep-file">' + esc(fileName) + '</p>' : '') +
      '<p class="rep-meta">' + esc(t('rep_meta', { words: num(r.words), date })) + '</p></div>' +
      '<button type="button" class="chip print" id="rep-print">🖨 ' + esc(t('rep_print')) + '</button></div>';

    html += '<div class="summary">' +
      (sources.length ? card(sim.percent >= 15 ? 'bad' : sim.percent > 0 ? 'warn' : 'ok', pct(sim.percent), t('card_sim'), t(sources.length === 1 ? 'card_sim_sub1' : 'card_sim_sub', { n: num(sources.length) }))
                      : card('', '–', t('card_sim'), t('card_sim_none'))) +
      (r.has_reference_list ? card(problems ? 'bad' : 'ok', num(problems), t('card_refs'), t('card_refs_sub', { n: num(refs.results.length) })) : '') +
      (r.has_reference_list ? card(citeIssues ? 'warn' : 'ok', num(citeIssues), t('card_cites'), t('card_cites_sub', { n: num(c.citations) })) : '') +
      card(r.quotation_share > 25 ? 'warn' : 'ok', pct(r.quotation_share), t('card_quotes'), t('card_quotes_sub')) +
      card(r.integrity.warnings ? 'bad' : 'ok', num(r.integrity.warnings), t('card_integ'), t('card_integ_sub')) +
      '</div>';
    if (!r.has_reference_list) html += '<p class="warn bad">' + esc(t('no_ref_list')) + '</p>';

    // 1 · similarity
    html += '<section class="rep-sec"><h2>' + esc(t('sec_sim')) + '</h2><p class="note">' +
      esc(t('sim_scope', { a: num(nAbs), b: nYours ? t('sim_scope_b', { m: num(nYours) }) : '' })) + ' ' + esc(t('sim_percent_rule')) + '</p>' +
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
      if (c.citations && !c.missing.length && !c.year_mismatch.length && !c.uncited.length) ch = '<div class="verdict ok"><strong>✓ ' + esc(t('cites_ok')) + '</strong></div>' + ch;
      html += '<section class="rep-sec"><h2>' + esc(t('sec_cites')) + '</h2>' + ch + '</section>';
    }
    html += '<section class="rep-sec"><h2>' + esc(t('sec_integ')) + '</h2>' + integrityHTML(r.integrity, num) + '</section>';
    html += '<section class="rep-sec about"><h2>' + esc(t('sec_about')) + '</h2><p>' + esc(t('about_report')) + '</p><p class="note">https://sanjaygdrrad.github.io/shroot/</p></section>';

    out.hidden = false; out.innerHTML = html;
    const copyBtn = $('#integ-copy', out);
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(r.integrity.cleaned); copyBtn.textContent = t('integ_copied'); }
      catch (e) { const ta = $('#integ-cleaned', out); ta.hidden = false; ta.select(); }
    });
    $('#rep-print').addEventListener('click', () => {
      $$('details.textview', out).forEach((d) => { d.open = true; });
      window.print();
    });
    out.focus({ preventScroll: true }); out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showProp(k, v) {
    if ((k === 'created' || k === 'modified') && !isNaN(Date.parse(v))) {
      return new Date(v).toLocaleString(lang === 'ne' ? 'ne-NP-u-nu-deva' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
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
    if (!h) h = '<div class="verdict ok"><strong>✓ ' + esc(t('integ_ok')) + '</strong></div>';
    if (d) {
      const keys = ['author', 'last_modified_by', 'revision', 'editing_minutes', 'application', 'created', 'modified'];
      const rows = keys.filter((k) => d.properties[k]).map((k) => '<tr><th scope="row">' + esc(t('prop_' + k)) + '</th><td>' + esc(showProp(k, d.properties[k])) + '</td></tr>').join('');
      h += '<h3>' + esc(t('integ_props_h')) + '</h3>' +
        (rows ? '<table class="props">' + rows + '</table><p class="note">' + esc(t('integ_props_help')) + '</p>' : '<p class="note">' + esc(t('integ_no_props')) + '</p>') +
        (g.history.length ? '<p class="integ-h">ℹ️ ' + esc(t('integ_history')) + '</p>' : '');
    } else {
      h += '<p class="note">' + esc(t('integ_not_docx')) + '</p>';
    }
    return h;
  }

  // ---------- start ----------
  const fromHash = location.hash.replace('#', '');
  addSource();
  addSource('', '', $('#paper-sources'), $('#paper-add-source'));
  setMode(fromHash === 'ne' || fromHash === 'en' ? fromHash : (store.get('shroot-mode') || 'en'), false);
  if (!$$('input[name=mode]').some((r) => r.checked)) $$('input[name=mode]')[1].checked = true;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Offline support unavailable:', e));
  }
  if (typeof loadPyodide === 'function') boot();
  else { const l = $('#loading'); l.dataset.failed = '1'; l.textContent = t('load_failed'); l.classList.add('bad'); }
})();
