// Every piece of interface text, in English and Nepali. Keys match data-t / data-tp attributes in index.html.
window.SHROOT_STR = {
  en: {
    skip: 'Skip to the checker',
    source_code: 'Open source', theme_dark: 'Dark mode', theme_light: 'Light mode',
    h1: 'Check your thesis before you submit it.',
    lede: "Free for every student in Nepal, from Bachelor's to PhD. Find invented or wrong references, and passages too close to your sources, so you can fix them in time.",
    mode_q: 'What language is your paper in?',
    privacy: 'Your writing stays on your device. Nothing is uploaded or stored. Only reference titles and DOIs are sent to Crossref and OpenAlex (free public databases) to look them up, and DOIs to Europe PMC for open-access full texts. If you turn on the open-source search, up to 8 short phrases from your paper are also sent to Wikipedia and OpenAlex.',
    loading: 'Getting the checker ready… The first visit takes a moment.',
    load_failed: 'The checker could not load. Check your internet connection and reload the page.',
    tab_refs: 'References', tab_sim: 'Compare with my sources', tab_ai: 'Using AI honestly',
    refs_h: 'Are all your references real?',
    refs_help: 'Paste your whole reference list. Shroot checks each one: does the DOI exist, and does it belong to the paper you cited? AI tools often invent references that look real.',
    example: 'Try an example',
    refs_lbl: 'Your reference list',
    refs_ph: 'Sharma, R. (2021). Title of the article. Journal Name, 12(2), 1–10. https://doi.org/…',
    refs_hint: 'APA style works best. One reference per line or separated by blank lines. Bikram Sambat years (२०७८) and Devanagari names are understood.',
    refs_run: 'Check references', refs_wait: 'Please wait…',
    refs_none: 'No references found. Paste your reference list above.',
    refs_progress: 'Looking up {done} of {total}…',
    refs_summary: '{n} {n|reference|references} checked',
    refs_note: 'A reference that isn\'t found is not necessarily fake: books, reports, theses and many Nepali sources aren\'t in these databases. Check those against the original or in your library.',
    search_in: 'Search in:',
    add_doi: 'Add this DOI',
    sim_h: 'Is your writing too close to your sources?',
    sim_help: 'Add your draft and the articles, books or web pages you used. Shroot highlights passages that are copied or only lightly changed, so you can quote and cite them, or rewrite them in your own words.',
    draft_lbl: 'Your draft', draft_ph: 'Paste your thesis, chapter or report…',
    open_file: 'Open a file', reading_file: 'Reading the file…',
    file_hint: 'Word (.docx), PDF or text files. Files are read on your device, never uploaded. Your reference list is skipped automatically.',
    file_failed: 'Could not read this file. Copy and paste the text instead.',
    file_unsupported: 'This file type can\'t be read. Use .docx, .pdf or .txt, or paste the text.',
    pdf_note: 'Text taken from a PDF can lose letters, especially in Nepali. If it looks broken, paste the text from the original Word file instead.',
    legacy_font: 'This looks like Nepali typed in a Preeti or Kantipur font (stored as English letters). Convert it to Unicode first, then paste it again.',
    sources_h: 'Your sources',
    source_name: 'Source name, e.g. Sharma 2021',
    source_ph: 'Paste the text of an article, book chapter or web page you used…',
    remove: 'Remove', add_source: '+ Add another source',
    sim_run: 'Compare', sim_need: 'Add your draft and at least one source.',
    sim_big: 'of your text closely matches your sources',
    sim_big_q: 'more is quoted from them, in quotation marks',
    sim_zero: 'No passages closely match your sources.',
    sim_zero_sub: 'Shroot only compares with the sources you added. Keep citing every idea you took from them.',
    sim_by_source: 'By source',
    sim_your_text: 'Your text, with matching passages highlighted',
    sim_legend: 'Highlighted: too close to a source. Dotted: quoted. Faded: reference list (not checked).',
    sim_passages: 'Passages to fix',
    sim_matches: 'Matches {source}',
    sim_quoted_ok: 'Quoted. Fine, as long as it is cited. Don\'t let quotations do most of the work.',
    sim_fix: 'Put it in quotation marks and cite it, or rewrite it in your own words and still cite it.',
    sim_your: 'Your text', sim_source: 'Source',
    sim_words: '{n} {n|word|words}',
    sim_percent_rule: 'There is no "safe" percentage. Ask your department for its rule. What matters is that every passage is either quoted or rewritten, and cited.',
    words_checked: '{n} {n|word|words} checked',
    ai_guide: `
      <h2>Using AI tools honestly</h2>
      <p class="callout"><strong>Shroot does not guess whether your text was written by AI.</strong> AI detectors make mistakes, and research has found they wrongly flag writing by non-native English speakers more often. A false accusation can cost a student their degree, so we don't give "AI %" scores.</p>
      <h3>If you used ChatGPT, Gemini or another AI tool</h3>
      <ol>
        <li><strong>Check the rules.</strong> Ask your supervisor or department what is allowed. Rules differ between universities and courses.</li>
        <li><strong>Say how you used it.</strong> Add a short note, for example in your methodology or acknowledgements. Name the tool and what you used it for.</li>
        <li><strong>Never take references from AI without checking.</strong> AI tools invent papers, authors and DOIs. Check every reference with tab 1.</li>
        <li><strong>Keep your drafts.</strong> Notes, outlines and version history (in Word or Google Docs) show your own work if anyone asks.</li>
        <li><strong>You are responsible</strong> for every fact, number and claim in your thesis, whoever or whatever helped you write it.</li>
      </ol>
      <h3>An example note you can adapt</h3>
      <blockquote>"I used ChatGPT (OpenAI, version used in March 2026) to check grammar and to suggest clearer wording in Chapters 1 and 2. All ideas, analysis and references are my own, and I checked every reference against its original source."</blockquote>`,
    scope: `
      <div><h3><span data-icon="circle-check" data-icon-class="ico-ok"></span> It can</h3><ul>
        <li>Check that references exist and that each DOI belongs to the paper cited</li>
        <li>Find passages copied or lightly changed from the sources <em>you add</em></li>
        <li>Search Wikipedia (English and Nepali) and open research for passages you didn't cite</li>
        <li>Point out APA 7 style mistakes in the reference list and citations</li>
        <li>Read Nepali properly: Devanagari, Bikram Sambat years, spelling variants</li>
        <li>Work for free, without an account, on a phone or a computer</li>
      </ul></div>
      <div><h3><span data-icon="triangle-alert" data-icon-class="ico-warn"></span> It can't</h3><ul>
        <li>Search every web page, journal and past thesis, the way Turnitin's private database does</li>
        <li>Tell you whether text was written by AI (no tool can, reliably)</li>
        <li>Replace your university's official check or your supervisor's judgement</li>
      </ul></div>`,
    foot: 'Shroot is free and open source (MIT). Made in Nepal by <a href="https://sanzay.com.np" target="_blank" rel="noopener">Sanzay Bhandari</a>. Found a mistake? <a href="https://github.com/sanjaygdrrad/shroot/issues" target="_blank" rel="noopener">Tell us on GitHub</a>.',
    tab_paper: 'Whole paper',
    paper_h: 'Check your whole paper',
    paper_help: 'Open your thesis, report or article, or paste it. You get one report: references, citations, similarity with the works you cite, and quotations.',
    drop: 'Choose your paper (.docx, .pdf or .txt)',
    drop_sub: 'or drop it here. It is read on your device, never uploaded.',
    paper_or_paste: '…or paste the full text',
    extra_h: 'Add sources yourself (optional)',
    extra_help: 'Shroot already compares your paper with the abstracts of the works you cite. Add the full text of key sources for a deeper check.',
    paper_run: 'Check my paper', paper_need: 'Choose your paper or paste its text first.',
    step_read: 'Reading your paper', step_refs: 'Checking references ({done} of {total})', step_abs: 'Getting abstracts and open full texts of the works you cite',
    step_cmp: 'Comparing and writing the report', step_done: 'Done',
    no_ref_list: 'No reference list found, so references and citations were not checked. Put a heading such as "References" or "Bibliography" on its own line before the list.',
    sec_sim: '1 · Similarity', sec_refs: '2 · References', sec_cites: '3 · Citations', sec_about: 'About this report',
    sim_scope: 'Compared with the abstracts of {a} {a|work|works} you cite{b}. Shroot does not search the whole web or other theses, so a low number is not a guarantee.',
    sim_scope_full: 'For {f} of them the whole open-access article from Europe PMC was used, not just the abstract.',
    sim_scope_b: ', and with {m} {m|source|sources} you added',
    kind_abstract: 'abstract', kind_fulltext: 'full text', show_text: 'Show your text with highlights',
    cites_ok: 'Every in-text citation matches an entry in the reference list.',
    cites_missing_h: 'Cited in the text, but not in the reference list',
    cites_maybe_h: 'These look like citations, but may not be: please check',
    cites_year_h: 'The year differs from the reference list',
    cites_year_item: 'the reference list has {years}',
    cites_uncited_h: 'In the reference list, but never cited in the text',
    cites_numbered: 'Your paper uses numbered citations ([1], [2]…).',
    cites_none: 'No in-text citations were found. Shroot reads APA/Harvard style, e.g. (Sharma, 2021) or Sharma (2021), and numbered style, e.g. [1].',
    about_report: 'Made on your device by Shroot, a free and open-source self-check. It helps you find and fix problems before you submit. It is not an official plagiarism decision.',
    sec_integ: '5 · Text integrity',
    integ_ok: 'No hidden characters, look-alike letters or hidden text found.',
    integ_invisible: 'Invisible characters in the text: {n}',
    integ_invisible_help: 'Tools that "humanize" or disguise text often plant these, and plagiarism checkers flag them. Copy the cleaned text below back into your file.',
    integ_copy: 'Copy cleaned text', integ_copied: 'Copied',
    integ_mixed: 'Words that mix letters from different alphabets: {n}',
    integ_mixed_help: 'A letter that looks Latin but is Cyrillic or Greek (for example "а" instead of "a") hides a word from checkers. Retype these words, or use the cleaned text below.',
    integ_mixed_item: 'contains {letters} ({scripts})',
    integ_spaces: 'Unusual space characters between words: {n}',
    integ_spaces_help: 'Unusual spaces can break up text matching. The cleaned text replaces them with normal spaces.',
    integ_white: 'Words in white or almost-white text: {n}', integ_tiny: 'Words in text too small to read (2 pt or less): {n}',
    integ_hidden: 'Words in hidden text: {n}',
    integ_hidden_help: 'Plagiarism checkers still read hidden text, and it looks like an attempt to cheat. Delete it from your file.',
    integ_leftovers: 'Left in your file: {c} {c|comment|comments}, {i} tracked {i|insertion|insertions}, {d} tracked {d|deletion|deletions}.',
    integ_leftovers_help: 'Accept or reject all tracked changes and delete comments before you submit (Review tab in Word).',
    integ_props_h: 'File properties',
    integ_props_help: 'Anyone who receives your file can see these. Check that the names are right.',
    prop_author: 'Author', prop_last_modified_by: 'Last saved by', prop_revision: 'Times saved', prop_editing_minutes: 'Editing time (minutes)',
    prop_application: 'Made with', prop_created: 'Created', prop_modified: 'Last changed',
    integ_history: 'This file shows little editing history. That happens when text is pasted into a new file or converted from another format. It is not wrong in itself, but keep your earlier drafts in case you are asked how you wrote it.',
    integ_no_props: 'This file has no properties (author, dates). Some tools remove them.',
    integ_not_docx: 'Open your paper as a .docx file to also check for hidden text, leftover comments and file history.',
    faq_h: 'Questions',
    faq: [
      ['Is Shroot really free?', 'Yes. There is no sign-up needed and no limit on how many papers you check.'],
      ['Do I need an account?', 'No. Every check works without one. An optional account (sign-in by email link, no password) keeps a history of your whole-paper checks under My reports, and later will let your supervisor verify your reports. It stores your email, name, university and level, and for each check only the summary numbers and the fingerprint, never your writing.'],
      ['Is my thesis uploaded or stored anywhere?', 'No. Your file is read and checked inside your own browser. To look up references, only their titles and DOIs are sent to Crossref and OpenAlex, two free public databases of research papers, and abstracts of the works you cite are fetched from them. The DOIs are also sent to Europe PMC, which gives the full text of open-access articles. If you leave "Also search Wikipedia and open research" on, up to 8 short phrases (8 words each) from your paper are also sent to Wikipedia and OpenAlex as search terms. Nothing else from your writing leaves your device.'],
      ["Why can my similarity be lower than Turnitin's?", 'Shroot compares your paper with the abstracts of the works you cite, with any sources you add and, when turned on, with Wikipedia articles and research abstracts found from short phrases of your paper. Turnitin also searches web pages, journals and past student papers in its private database. So a low number in Shroot is useful, but it is not a guarantee.'],
      ['Does Shroot detect AI writing?', 'No, on purpose. AI detectors make mistakes and wrongly flag non-native English writers more often. Instead, the "Using AI honestly" tab explains how to disclose AI use, and the reference check catches references invented by AI tools.'],
      ['A reference says "Not found online". Is it fake?', 'Not necessarily. Books, reports, theses and many Nepali sources are not in Crossref or OpenAlex. Check them against the original or in your library. A reference whose DOI belongs to a different paper, or whose DOI is not registered, is the real warning sign.'],
      ['Which files can I open?', 'Word (.docx), PDF and plain text. Use .docx when you can: text taken from a PDF can lose letters, especially in Nepali, and the hidden-text and file-history checks only work on Word files. Nepali typed in Preeti or Kantipur fonts must be converted to Unicode first.'],
      ['Which citation styles does it understand?', 'Author–year styles such as APA and Harvard, e.g. (Sharma, 2021) or Sharma (2021), and numbered styles such as IEEE, e.g. [1]. Put your reference list under a heading such as "References" or "सन्दर्भ सामग्री" on its own line.'],
      ['What is the text integrity check?', 'It looks for tricks that hide copying: invisible characters, letters from other alphabets that look like English ones, and white, tiny or hidden text in Word files. Some "humanizer" tools add these without telling you. Shroot shows them and gives you a cleaned copy of the text.'],
      ['Can I use it on my phone or without internet?', 'Yes. Install it: in Chrome on Android, open the ⋮ menu and choose "Install app" or "Add to Home screen"; on iPhone, tap Share and then "Add to Home Screen". After your first visit it opens without internet. Reference lookups still need a connection.'],
      ['Is this an official plagiarism check?', "No. It is a self-check to help you fix problems before you submit. Your university may still run its own check, and your supervisor's judgement matters most."],
      ['I found a mistake. Where do I report it?', 'Please open an issue on GitHub (link at the bottom of the page). Shroot is open source, and real examples help it improve.'],
    ],
    sheet_title: 'Similarity & Reference Report',
    pdf_summary: 'PDF: 1-page summary', pdf_full: 'PDF: full report',
    overall_sim: 'Similarity index',
    doc_h: 'Document', d_file: 'File', d_pasted: 'Pasted text', d_mode: 'Paper language', d_mode_val: 'English',
    d_words: 'Words checked', d_date: 'Checked on', d_fp: 'Fingerprint (SHA-256)', d_version: 'Checked with',
    m_h: 'Results', m_check: 'Check', m_result: 'Result', m_status: 'Status',
    g_sim: 'Similarity', g_refs: 'References', g_cites: 'Citations', g_integ: 'Text integrity',
    m_sim_overall: 'Similarity index (outside quotation marks)', m_sim_abs: 'Matched with cited works (abstracts and open full texts)',
    m_sim_yours: 'Matched with sources you added', m_sim_quoted: 'Matched text inside quotation marks',
    m_passages: 'Passages to review', m_sources: 'Sources compared', m_quotes: 'All text in quotation marks',
    m_refs_total: 'References in the list',
    m_cites_found: 'In-text citations found', m_cites_style: 'Citation style',
    style_author: 'Author–year (APA, Harvard)', style_numbered: 'Numbered ([1])',
    m_cites_missing: 'Cited, but not in the reference list', m_cites_uncited: 'In the list, but never cited',
    m_cites_year: 'Year differs from the list',
    m_inv: 'Invisible characters', m_mixed: 'Words with look-alike letters', m_spaces: 'Unusual spaces',
    m_hidden_words: 'Hidden, white or tiny words (Word file)', m_leftovers: 'Comments and tracked changes left in the file',
    na_docx: 'only checked in .docx files', no_list: 'not checked: no reference list found',
    st_ok: 'OK', st_review: 'Review', st_fix: 'Fix', st_info: '—',
    top_h: 'Top matching sources', t_source: 'Source', t_type: 'Type', t_words: 'Words matched', t_share: 'Share of text',
    type_abstract: 'Abstract of a cited work', type_fulltext: 'Full text of a cited work (open access)', type_yours: 'Added by you', top_none: 'No matching sources.',
    sheet_scope: 'Scope: Shroot compares the text with the abstracts of the works it cites (the whole article when it is open access in Europe PMC), with sources the student added and, when turned on, with Wikipedia and open research abstracts found by phrase search; it does not search the whole web or other theses. References are checked against Crossref and OpenAlex. The fingerprint changes if even one character changes, so this report can be matched to the exact text checked. This is a self-check, not an official plagiarism decision.',
    details_h: 'Details',
    open_search: 'Also search Wikipedia and open research',
    open_search_hint: 'Sends up to 8 short phrases (8 words each) from your paper to Wikipedia and OpenAlex. Nothing else from your paper leaves your device.',
    step_open: 'Searching Wikipedia and open research ({done} of {total})',
    m_sim_wiki: 'Matched with Wikipedia', m_sim_open: 'Matched with research you did not cite',
    type_wikipedia: 'Wikipedia article', type_open: 'Abstract of an uncited work',
    kind_wikipedia: 'Wikipedia', kind_open: 'not cited', not_searched: 'not searched',
    not_reached: 'could not be searched (no connection)', no_probes: 'nothing to search: every sentence is cited or quoted',
    sim_scope_open: 'Wikipedia and OpenAlex were also searched with {p} {p|phrase|phrases} from your paper: {w} Wikipedia {w|article|articles} and {o} research {o|abstract|abstracts} were compared. Matches with these count only when 8 words or longer.',
    m_style: 'APA 7 style suggestions', sec_style: '4 · APA 7 style',
    style_ok: 'No APA 7 style problems found in the reference list or the in-text citations.',
    style_note: 'These are style suggestions based on APA 7th edition. If your department uses another style, follow its guide.',
    style_ref_order: 'Reference list not in alphabetical order', fix_ref_order: "Sort the list by the first author's surname (Nepali entries in Nepali alphabetical order).",
    style_ref_and: 'References use "and" between authors', fix_ref_and: 'In the reference list, use "&" before the last author: Sharma, R., & Gurung, P. (2021).',
    style_ref_doi_format: 'DOIs not written as links', fix_ref_doi_format: 'Write every DOI as a link: https://doi.org/10.xxxx/…',
    style_ref_retrieved: '"Retrieved from" before a web address', fix_ref_retrieved: 'APA 7 drops "Retrieved from": end the reference with the URL. Keep it only with a retrieval date, for pages that change.',
    style_ref_duplicate: 'The same work is listed twice', fix_ref_duplicate: 'Keep one entry and delete the copy.',
    style_ref_same_author_year: 'Two works with the same author and year', fix_ref_same_author_year: 'Add letters to tell them apart, in the list and in the text: (2021a), (2021b).',
    style_cite_comma: 'Missing comma between author and year', fix_cite_comma: 'Put a comma before the year: (Sharma, 2021).',
    style_cite_and_paren: '"and" inside parentheses', fix_cite_and_paren: 'Use "&" inside parentheses: (Sharma & Gurung, 2021).',
    style_cite_amp_narrative: '"&" in running text', fix_cite_amp_narrative: 'Use "and" in a sentence: Sharma and Gurung (2021).',
    style_cite_etal: 'All authors named for a work with three or more', fix_cite_etal: 'From the first citation, use the first author and "et al.": (Thapa et al., 2019).',
    sign_in: 'Sign in', account: 'Account', profile: 'Profile', sign_out: 'Sign out', close: 'Close',
    signin_h: 'Sign in to Shroot',
    signin_help: "An account is optional: every check works without one. Enter your email and we'll send you a sign-in link. No password needed.",
    email_lbl: 'Email address', send_link: 'Send sign-in link', sending: 'Sending…',
    link_sent: "Check your inbox at {email}. The link works once, for 15 minutes. If it doesn't arrive, look in spam.",
    acct_privacy: 'Your account stores only your email, name, university and level, never your writing. You can download or delete it any time from Profile.',
    err_invalid_email: "That email address doesn't look right.", err_too_many: 'Too many links requested. Please wait an hour and try again.',
    err_mail: 'The email could not be sent right now. Please try again later.',
    err_network: 'Could not reach the Shroot server. Check your connection and try again.',
    err_link: 'This sign-in link has expired or was already used. Request a new one.',
    signed_in: 'Signed in as {email}', signed_out: 'Signed out',
    profile_h: 'Your profile', profile_help: 'Optional. It helps your supervisor or institution recognise your reports later.',
    p_name: 'Full name', p_university: 'University or college', p_level: 'Level',
    lv_none: 'Choose…', lv_bachelor: "Bachelor's", lv_master: "Master's", lv_mphil: 'MPhil', lv_phd: 'PhD', lv_other: 'Other',
    save: 'Save', saved: 'Profile saved',
    my_reports: 'My reports', reports_help: 'Your saved checks. Only the numbers and the fingerprint are kept, never your text.',
    loading_reports: 'Loading…', no_reports: 'No saved reports yet. Check a whole paper while signed in and its summary is saved here.',
    h_date: 'Date', card_similarity: 'Similarity', h_refs: 'Reference problems', h_cites: 'Citation issues', h_integrity: 'Integrity',
    h_fingerprint: 'Fingerprint', delete: 'Delete', confirm_delete: 'Delete this saved report? This cannot be undone.',
    reports_fp_hint: 'The fingerprint matches the one on the PDF of the same check, so you can tell which report is which.',
    history_saved: 'Saved to My reports (numbers only, no text).', history_failed: "Couldn't save to My reports right now. The report itself is fine.",
    history_hint: 'Sign in to keep a history of your checks (numbers only, never your text).',
    min_match_lbl: 'Ignore matches shorter than', mm_off: 'Show all matches', mm_8: '8 words', mm_12: '12 words', mm_20: '20 words',
    m_min_match: 'Short matches ignored', mm_ignored: 'under {n} words', mm_none: 'none',
    br_pub: 'Publications', br_web: 'Internet', br_yours: 'Your sources',
    chars_fmt: '{n} {n|character|characters} without spaces',
    style_na: 'not applicable (numbered style)',
    style_numbered_note: 'Your paper uses a numbered citation style (Vancouver or IEEE), so APA 7 suggestions do not apply. Shroot still checks every reference and the citation numbers above.',
    data_h: 'Your data', data_help: 'Download everything Shroot keeps about you, or delete it all. Your writing is never stored, so it is not in either.',
    data_export: 'Download my data', data_delete: 'Delete my account', data_exported: 'Downloaded: your profile and {n} saved {n|report|reports}.',
    del_warn: "This deletes your account, all your saved reports and signs out every browser. It can't be undone. Checks still work without an account.",
    del_type: 'Type your email address to confirm', del_go: 'Delete my account for ever', cancel: 'Cancel',
    del_mismatch: "That isn't the email address of this account.", acct_deleted: 'Your account and all its data were deleted.',
    privacy_link: 'Privacy and terms',
    scope_h: "What Shroot can and can't do",
    source_n: 'Source {n}',
  },

  ne: {
    skip: 'जाँचमा जानुहोस्',
    source_code: 'खुला स्रोत', theme_dark: 'डार्क मोड', theme_light: 'लाइट मोड',
    h1: 'पेश गर्नु अघि आफ्नो शोधपत्र आफैं जाँच्नुहोस्!',
    lede: 'स्नातकदेखि विद्यावारिधिसम्म, नेपालका सबै विद्यार्थीका लागि निःशुल्क! बनावटी वा गलत सन्दर्भ, र स्रोतसँग धेरै मिल्ने अंश समयमै पत्ता लगाएर सच्याउनुहोस्।',
    mode_q: 'तपाईंको लेख/पेपर कुन भाषामा छ?',
    privacy: 'तपाईंको लेख तपाईंकै उपकरणमा रहन्छ। केही पनि अपलोड वा सुरक्षित गरिँदैन। सन्दर्भ खोज्न केवल शीर्षक र DOI मात्र Crossref र OpenAlex (निःशुल्क सार्वजनिक डाटाबेस) मा, र खुला पूर्ण पाठका लागि DOI मात्र Europe PMC मा पठाइन्छ। खुला स्रोत खोज रोज्नुभयो भने पेपरबाट बढीमा ८ वटा छोटा वाक्यांश पनि Wikipedia र OpenAlex मा पठाइन्छ।',
    loading: 'जाँच तयार हुँदैछ… पहिलो पटक अलि समय लाग्छ।',
    load_failed: 'जाँच खुल्न सकेन। इन्टरनेट जडान जाँचेर पेज फेरि खोल्नुहोस्।',
    tab_refs: 'सन्दर्भ', tab_sim: 'मेरा स्रोतसँग तुलना', tab_ai: 'AI को इमानदार प्रयोग',
    refs_h: 'तपाईंका सबै सन्दर्भ साँचो हुन्?',
    refs_help: 'आफ्नो पूरा सन्दर्भ सूची टाँस्नुहोस्। स्रोतले हरेक सन्दर्भ जाँच्छ: DOI छ कि छैन, र त्यो DOI तपाईंले उल्लेख गरेकै लेखको हो कि होइन। AI उपकरणहरूले प्रायः साँचो जस्तै देखिने बनावटी सन्दर्भ बनाउँछन्।',
    example: 'उदाहरण हेर्नुहोस्',
    refs_lbl: 'तपाईंको सन्दर्भ सूची',
    refs_ph: 'शर्मा, र. (२०७८). लेखको शीर्षक। पत्रिकाको नाम, १२(२), १–१०। https://doi.org/…',
    refs_hint: 'APA शैली सबैभन्दा राम्रो चल्छ। हरेक सन्दर्भ छुट्टै लाइनमा वा खाली लाइनले छुट्याएर राख्नुहोस्। विक्रम संवत् (२०७८) र देवनागरी नाम बुझिन्छ।',
    refs_run: 'सन्दर्भ जाँच्नुहोस्', refs_wait: 'कृपया पर्खनुहोस्…',
    refs_none: 'कुनै सन्दर्भ भेटिएन। माथि आफ्नो सन्दर्भ सूची टाँस्नुहोस्।',
    refs_progress: '{total} मध्ये {done} खोजियो…',
    refs_summary: '{n} सन्दर्भ जाँचियो',
    refs_note: 'भेटिएन भन्दैमा सन्दर्भ नक्कली हुँदैन: पुस्तक, प्रतिवेदन, शोधपत्र र धेरै नेपाली स्रोत यी डाटाबेसमा हुँदैनन्। यस्ता सन्दर्भ मूल प्रति वा पुस्तकालयमा मिलाएर हेर्नुहोस्।',
    search_in: 'यहाँ खोज्नुहोस्:',
    add_doi: 'यो DOI थप्नुहोस्',
    sim_h: 'तपाईंको लेख स्रोतसँग धेरै मिल्छ कि?',
    sim_help: 'आफ्नो मस्यौदा र प्रयोग गरेका लेख, पुस्तक वा वेब पेज थप्नुहोस्। सारिएका वा थोरै मात्र फेरिएका अंश स्रोतले देखाउँछ, अनि तपाईं तिनलाई उद्धरण चिह्नमा राखेर स्रोत उल्लेख गर्न, वा आफ्नै शब्दमा लेख्न सक्नुहुन्छ।',
    draft_lbl: 'तपाईंको मस्यौदा', draft_ph: 'आफ्नो शोधपत्र, अध्याय वा प्रतिवेदन यहाँ टाँस्नुहोस्…',
    open_file: 'फाइल खोल्नुहोस्', reading_file: 'फाइल पढ्दैछ…',
    file_hint: 'Word (.docx), PDF वा text फाइल। फाइल तपाईंकै उपकरणमा पढिन्छ, अपलोड हुँदैन। सन्दर्भ सूची आफैं छोडिन्छ।',
    file_failed: 'यो फाइल पढ्न सकिएन। पाठ कपी गरेर टाँस्नुहोस्।',
    file_unsupported: 'यो किसिमको फाइल पढ्न सकिँदैन। .docx, .pdf वा .txt प्रयोग गर्नुहोस्, वा पाठ टाँस्नुहोस्।',
    pdf_note: 'PDF बाट निकालेको पाठमा, विशेषगरी नेपालीमा, अक्षर बिग्रन सक्छन्। बिग्रेको देखिए मूल Word फाइलबाट पाठ टाँस्नुहोस्।',
    legacy_font: 'यो पाठ प्रीति वा कान्तिपुर फन्टमा टाइप गरिएको जस्तो देखिन्छ (अंग्रेजी अक्षरमा सुरक्षित)। पहिले युनिकोडमा बदलेर फेरि टाँस्नुहोस्।',
    sources_h: 'तपाईंका स्रोत',
    source_name: 'स्रोतको नाम, जस्तै: शर्मा २०७८',
    source_ph: 'प्रयोग गरेको लेख, पुस्तकको अध्याय वा वेब पेजको पाठ यहाँ टाँस्नुहोस्…',
    remove: 'हटाउनुहोस्', add_source: '+ अर्को स्रोत थप्नुहोस्',
    sim_run: 'तुलना गर्नुहोस्', sim_need: 'मस्यौदा र कम्तीमा एउटा स्रोत थप्नुहोस्।',
    sim_big: 'तपाईंको लेखको यति अंश स्रोतसँग धेरै मिल्छ',
    sim_big_q: 'थप यति अंश उद्धरण चिह्नभित्र उद्धृत छ',
    sim_zero: 'स्रोतसँग धेरै मिल्ने कुनै अंश भेटिएन।',
    sim_zero_sub: 'स्रोतले तपाईंले थपेका स्रोतसँग मात्र तुलना गर्छ। तीबाट लिएका हरेक विचारको स्रोत उल्लेख गरिरहनुहोस्।',
    sim_by_source: 'स्रोत अनुसार',
    sim_your_text: 'तपाईंको लेख, मिल्ने अंश रङ लगाएर',
    sim_legend: 'रङ लगाएको: स्रोतसँग धेरै मिल्ने। थोप्लाले रेखाङ्कित: उद्धृत। धमिलो: सन्दर्भ सूची (जाँच नगरिएको)।',
    sim_passages: 'सच्याउनुपर्ने अंश',
    sim_matches: '{source} सँग मिल्छ',
    sim_quoted_ok: 'उद्धृत छ। स्रोत उल्लेख गरिएको भए ठीक छ। तर लेखको धेरैजसो भाग उद्धरणले मात्र नभरियोस्।',
    sim_fix: 'यसलाई उद्धरण चिह्नमा राखेर स्रोत उल्लेख गर्नुहोस्, वा आफ्नै शब्दमा लेखेर पनि स्रोत उल्लेख गर्नुहोस्।',
    sim_your: 'तपाईंको लेख', sim_source: 'स्रोत',
    sim_words: '{n} शब्द',
    sim_percent_rule: '"सुरक्षित" प्रतिशत भन्ने हुँदैन। आफ्नो विभागको नियम सोध्नुहोस्। मुख्य कुरा: हरेक अंश उद्धृत वा आफ्नै शब्दमा लेखिएको, र स्रोत उल्लेख गरिएको हुनुपर्छ।',
    words_checked: '{n} शब्द जाँचियो',
    ai_guide: `
      <h2>AI उपकरणको इमानदार प्रयोग</h2>
      <p class="callout"><strong>तपाईंको लेख AI ले लेखेको हो कि होइन भनेर स्रोतले अनुमान गर्दैन।</strong> AI पत्ता लगाउने उपकरणहरू गल्ती गर्छन्, र अनुसन्धानले देखाएअनुसार अंग्रेजी मातृभाषा नभएका लेखकको लेखलाई तिनले बढी गलत ठम्याउँछन्। गलत आरोपले विद्यार्थीको डिग्री नै जोखिममा पर्न सक्छ, त्यसैले हामी "AI %" दिँदैनौं।</p>
      <h3>ChatGPT, Gemini वा अरू AI उपकरण प्रयोग गर्नुभएको छ भने</h3>
      <ol>
        <li><strong>नियम बुझ्नुहोस्।</strong> के अनुमति छ भनेर आफ्नो सुपरिवेक्षक वा विभागलाई सोध्नुहोस्। विश्वविद्यालय र विषय अनुसार नियम फरक हुन्छन्।</li>
        <li><strong>कसरी प्रयोग गर्नुभयो, लेख्नुहोस्।</strong> विधि वा आभार खण्डमा छोटो टिप्पणी थप्नुहोस्: कुन उपकरण, केका लागि।</li>
        <li><strong>AI ले दिएको सन्दर्भ नजाँची प्रयोग नगर्नुहोस्।</strong> AI ले लेख, लेखक र DOI बनाइदिन्छ। हरेक सन्दर्भ पहिलो ट्याबमा जाँच्नुहोस्।</li>
        <li><strong>मस्यौदाहरू राख्नुहोस्।</strong> टिपोट, रूपरेखा र version history (Word वा Google Docs मा) ले कसैले सोधेमा तपाईंकै मेहनत देखाउँछ।</li>
        <li><strong>जिम्मेवारी तपाईंकै हो:</strong> शोधपत्रका हरेक तथ्य, अंक र दाबीको, जसले वा जुन उपकरणले सघाए पनि।</li>
      </ol>
      <h3>आफ्नो अनुसार मिलाउन सकिने उदाहरण टिप्पणी</h3>
      <blockquote>"अध्याय १ र २ को व्याकरण जाँच्न र वाक्य अझ स्पष्ट बनाउने सुझावका लागि मैले ChatGPT (OpenAI, चैत २०८२ मा प्रयोग गरिएको संस्करण) प्रयोग गरेको छु। सबै विचार, विश्लेषण र सन्दर्भ मेरा आफ्नै हुन्, र हरेक सन्दर्भलाई मूल स्रोतसँग मिलाएर जाँचेको छु।"</blockquote>`,
    scope: `
      <div><h3><span data-icon="circle-check" data-icon-class="ico-ok"></span> यसले गर्न सक्ने कार्यहरु</h3><ul>
        <li>सन्दर्भ साँचो हो कि होइन, र DOI उल्लेख गरिएकै लेखको हो कि होइन जाँच्न</li>
        <li><em>तपाईंले थपेका</em> स्रोतबाट सारिएका वा थोरै फेरिएका अंश भेट्टाउन</li>
        <li>उल्लेख नगरिएका अंश Wikipedia (अंग्रेजी र नेपाली) र खुला अनुसन्धानमा खोज्न</li>
        <li>सन्दर्भ सूची र उद्धरणमा APA 7 शैलीका गल्ती देखाउन</li>
        <li>नेपाली राम्ररी पढ्न: देवनागरी, विक्रम संवत्, हिज्जेका फरक रूप</li>
        <li>खाता नखोली, मोबाइल वा कम्प्युटरमा, निःशुल्क चल्न</li>
      </ul></div>
      <div><h3><span data-icon="triangle-alert" data-icon-class="ico-warn"></span> यसले गर्न नसक्ने कार्यहरु</h3><ul>
        <li>Turnitin को निजी डाटाबेसले जस्तै संसारभरका वेब पेज, जर्नल र पुराना शोधपत्र खोज्न</li>
        <li>लेख AI ले लेखेको हो कि होइन भन्ने निर्क्यौल गर्न (खासमा कुनै पनि उपकरणले यो जाँच्न भरपर्दो गरी सक्दै-सक्दैन)</li>
        <li>विश्वविद्यालयको आधिकारिक जाँच वा सुपरिवेक्षकको मूल्याङ्कनको ठाउँ ओगट्न</li>
      </ul></div>`,
    foot: 'स्रोत निःशुल्क र खुला स्रोत (MIT) हो। नेपालमा <a href="https://sanzay.com.np" target="_blank" rel="noopener">सन्जय भण्डारी</a>द्वारा निर्मित हो। गल्ती भेट्नुभयो? <a href="https://github.com/sanjaygdrrad/shroot/issues" target="_blank" rel="noopener">GitHub मा भन्नुहोस्</a>।',
    tab_paper: 'पूरा पेपर',
    paper_h: 'आफ्नो पूरा पेपर जाँच्नुहोस्',
    paper_help: 'आफ्नो शोधपत्र, प्रतिवेदन वा लेख खोल्नुहोस् वा टाँस्नुहोस्। एउटै प्रतिवेदनमा पाउनुहुन्छ: सन्दर्भ, उद्धरण, उल्लेख गरिएका लेखसँगको समानता, र उद्धृत अंश।',
    drop: 'आफ्नो पेपर छान्नुहोस् (.docx, .pdf वा .txt)',
    drop_sub: 'वा यहाँ ल्याएर छोड्नुहोस्। फाइल तपाईंकै उपकरणमा पढिन्छ, अपलोड हुँदैन।',
    paper_or_paste: '…वा पूरा पाठ टाँस्नुहोस्',
    extra_h: 'आफैं स्रोत थप्नुहोस् (ऐच्छिक)',
    extra_help: 'तपाईंले उल्लेख गरेका लेखका सारांशसँग स्रोतले आफैं तुलना गर्छ। अझ गहिरो जाँचका लागि मुख्य स्रोतको पूरा पाठ थप्नुहोस्।',
    paper_run: 'मेरो पेपर जाँच्नुहोस्', paper_need: 'पहिले आफ्नो पेपर छान्नुहोस् वा पाठ टाँस्नुहोस्।',
    step_read: 'पेपर पढ्दै', step_refs: 'सन्दर्भ जाँच्दै ({total} मध्ये {done})', step_abs: 'उल्लेख गरिएका लेखका सारांश र खुला पूर्ण पाठ ल्याउँदै',
    step_cmp: 'तुलना गर्दै र प्रतिवेदन तयार पार्दै', step_done: 'सकियो',
    no_ref_list: 'सन्दर्भ सूची भेटिएन, त्यसैले सन्दर्भ र उद्धरण जाँचिएनन्। सूचीअघि छुट्टै लाइनमा "सन्दर्भ सामग्री" वा "References" जस्तो शीर्षक राख्नुहोस्।',
    sec_sim: '१ · समानता', sec_refs: '२ · सन्दर्भ', sec_cites: '३ · उद्धरण', sec_about: 'यो प्रतिवेदनबारे',
    sim_scope: 'तपाईंले उल्लेख गरेका {a} लेखका सारांश{b}सँग तुलना गरियो। स्रोतले पूरा इन्टरनेट वा अरूका शोधपत्र खोज्दैन, त्यसैले कम प्रतिशत आउनु ग्यारेन्टी होइन।',
    sim_scope_full: 'तीमध्ये {f} लेखको सारांश मात्र होइन, Europe PMC बाट खुला पहुँचको पूरा लेख प्रयोग गरियो।',
    sim_scope_b: ' र तपाईंले थपेका {m} स्रोत',
    kind_abstract: 'सारांश', kind_fulltext: 'पूर्ण पाठ', show_text: 'रङ लगाइएको आफ्नो पाठ हेर्नुहोस्',
    cites_ok: 'पाठभित्रका सबै उद्धरण सन्दर्भ सूचीसँग मिल्छन्।',
    cites_missing_h: 'पाठमा उल्लेख छ, तर सन्दर्भ सूचीमा छैन',
    cites_maybe_h: 'यी उद्धरण जस्ता देखिन्छन्, तर नहुन पनि सक्छन्: जाँच्नुहोस्',
    cites_year_h: 'सन्दर्भ सूचीसँग वर्ष मिलेन',
    cites_year_item: 'सन्दर्भ सूचीमा {years} छ',
    cites_uncited_h: 'सन्दर्भ सूचीमा छ, तर पाठमा कतै उल्लेख छैन',
    cites_numbered: 'तपाईंको पेपरमा अंकित उद्धरण ([1], [2]…) प्रयोग भएको छ।',
    cites_none: 'पाठभित्र कुनै उद्धरण भेटिएन। स्रोतले APA/Harvard शैली, जस्तै (शर्मा, २०७८) वा शर्मा (२०७८), र अंकित शैली, जस्तै [1], पढ्छ।',
    about_report: 'निःशुल्क र खुला स्रोतको आत्म-जाँच उपकरण "स्रोत" ले तपाईंकै उपकरणमा तयार पारेको। यसले बुझाउनुअघि समस्या पत्ता लगाएर सच्याउन मद्दत गर्छ। यो चोरी (plagiarism) सम्बन्धी आधिकारिक निर्णय होइन।',
    sec_integ: '५ · पाठको अखण्डता',
    integ_ok: 'लुकेका अक्षर, उस्तै देखिने अक्षर वा लुकेको पाठ भेटिएन।',
    integ_invisible: 'पाठमा {n} अदृश्य अक्षर भेटिए।',
    integ_invisible_help: 'पाठ "मानवीकरण" गर्ने वा लुकाउने उपकरणहरूले प्रायः यस्ता अक्षर राख्छन्, र चोरी जाँच्ने प्रणालीले तिनलाई समात्छ। तलको सफा पाठ कपी गरेर आफ्नो फाइलमा राख्नुहोस्।',
    integ_copy: 'सफा पाठ कपी गर्नुहोस्', integ_copied: 'कपी भयो',
    integ_mixed: '{n} शब्दमा फरक लिपिका अक्षर मिसिएका छन्।',
    integ_mixed_help: 'ल्याटिन जस्तै देखिने तर सिरिलिक वा ग्रिक अक्षर (जस्तै "a" को सट्टा "а") ले शब्दलाई जाँचबाट लुकाउँछ। यी शब्द फेरि टाइप गर्नुहोस्, वा तलको सफा पाठ प्रयोग गर्नुहोस्।',
    integ_mixed_item: '{letters} ({scripts}) समावेश',
    integ_spaces: 'शब्दहरूबीच {n} असामान्य खाली ठाउँ (space) भेटिए।',
    integ_spaces_help: 'असामान्य खाली ठाउँले पाठ मिलान तोड्न सक्छ। सफा पाठमा तिनलाई सामान्य खाली ठाउँले बदलिएको छ।',
    integ_white: 'सेतो वा झन्डै सेतो रङमा {n} शब्द', integ_tiny: 'पढ्नै नसकिने सानो अक्षरमा {n} शब्द (२ pt वा कम)',
    integ_hidden: 'लुकाइएको (hidden) पाठमा {n} शब्द',
    integ_hidden_help: 'चोरी जाँच्ने प्रणालीले लुकेको पाठ पनि पढ्छ, र यो ठगी गर्ने प्रयास जस्तो देखिन्छ। यसलाई फाइलबाट हटाउनुहोस्।',
    integ_leftovers: 'फाइलमा बाँकी: {c} टिप्पणी (comment), {i} ट्र्याक गरिएका थप, {d} ट्र्याक गरिएका मेटाइ।',
    integ_leftovers_help: 'बुझाउनुअघि सबै ट्र्याक गरिएका परिवर्तन स्वीकार वा अस्वीकार गर्नुहोस् र टिप्पणी मेटाउनुहोस् (Word को Review ट्याब)।',
    integ_props_h: 'फाइलको विवरण (properties)',
    integ_props_help: 'तपाईंको फाइल पाउने जोकोहीले यी विवरण देख्न सक्छ। नाम ठीक छन् कि जाँच्नुहोस्।',
    prop_author: 'लेखक', prop_last_modified_by: 'अन्तिम पटक सेभ गर्ने', prop_revision: 'सेभ गरिएको पटक', prop_editing_minutes: 'सम्पादन समय (मिनेट)',
    prop_application: 'बनाइएको सफ्टवेयर', prop_created: 'बनाइएको मिति', prop_modified: 'अन्तिम परिवर्तन',
    integ_history: 'यो फाइलमा सम्पादनको इतिहास थोरै देखिन्छ। नयाँ फाइलमा पाठ टाँस्दा वा अर्को ढाँचाबाट बदल्दा यस्तो हुन्छ। यो आफैंमा गलत होइन, तर कसैले कसरी लेख्नुभयो भनेर सोधेमा देखाउन आफ्ना पुराना मस्यौदा राख्नुहोस्।',
    integ_no_props: 'यो फाइलमा विवरण (लेखक, मिति) छैन। केही उपकरणले यी हटाउँछन्।',
    integ_not_docx: 'लुकेको पाठ, बाँकी टिप्पणी र फाइलको इतिहास पनि जाँच्न आफ्नो पेपर .docx फाइलको रूपमा खोल्नुहोस्।',
    faq_h: 'प्रश्नोत्तर',
    faq: [
      ['के स्रोत साँच्चै निःशुल्क हो?', 'हो। दर्ता गर्नु पर्दैन, र कति पेपर जाँच्ने भन्ने कुनै सीमा छैन।'],
      ['के खाता चाहिन्छ?', 'चाहिँदैन। सबै जाँच खाताबिना पनि चल्छन्। ऐच्छिक खाता (इमेल लिंकबाट साइन इन, पासवर्ड नचाहिने) ले पूरा पेपर जाँचहरूको इतिहास "मेरा प्रतिवेदन" मा राख्छ, र पछि सुपरिवेक्षकलाई तपाईंका प्रतिवेदन प्रमाणित गर्न दिन्छ। यसमा तपाईंको इमेल, नाम, विश्वविद्यालय र तह, अनि हरेक जाँचको सारांशका अंक र पहिचान-छाप मात्र रहन्छ, तपाईंको लेख कहिल्यै होइन।'],
      ['के मेरो शोधपत्र कतै अपलोड वा सुरक्षित हुन्छ?', 'हुँदैन। तपाईंको फाइल तपाईंकै ब्राउजरभित्र पढिन्छ र जाँचिन्छ। सन्दर्भ खोज्न केवल तिनका शीर्षक र DOI अनुसन्धान लेखका दुई निःशुल्क सार्वजनिक डाटाबेस Crossref र OpenAlex मा पठाइन्छ, र तपाईंले उल्लेख गरेका लेखका सारांश त्यहीँबाट ल्याइन्छ। खुला पहुँचका लेखको पूर्ण पाठका लागि DOI हरू Europe PMC मा पनि पठाइन्छ। "Wikipedia र खुला अनुसन्धानमा पनि खोज्नुहोस्" रोजिएको छ भने पेपरबाट बढीमा ८ वटा छोटा वाक्यांश (प्रत्येक ८ शब्दको) खोजका लागि Wikipedia र OpenAlex मा पठाइन्छ। तपाईंको लेखको अरू कुनै अंश उपकरणबाट बाहिर जाँदैन।'],
      ['मेरो समानता प्रतिशत Turnitin भन्दा कम किन आउन सक्छ?', 'स्रोतले तपाईंको पेपरलाई उल्लेख गरिएका लेखका सारांश, तपाईंले थपेका स्रोत, र रोजिएको भए पेपरका छोटा वाक्यांशबाट भेटिएका Wikipedia लेख तथा अनुसन्धान सारांशसँग तुलना गर्छ। Turnitin ले आफ्नो निजी डाटाबेसका वेब पेज, जर्नल र पुराना विद्यार्थीका पेपर पनि खोज्छ। त्यसैले स्रोतमा कम प्रतिशत आउनु उपयोगी जानकारी हो, ग्यारेन्टी होइन।'],
      ['के स्रोतले AI ले लेखेको पत्ता लगाउँछ?', 'लगाउँदैन, जानीजानी। AI पत्ता लगाउने उपकरण गल्ती गर्छन् र अंग्रेजी मातृभाषा नभएका लेखकलाई बढी गलत ठम्याउँछन्। बरु "AI को इमानदार प्रयोग" ट्याबले AI प्रयोग कसरी खुलाउने भन्छ, र सन्दर्भ जाँचले AI ले बनाएका नक्कली सन्दर्भ समात्छ।'],
      ['एउटा सन्दर्भमा "अनलाइन भेटिएन" लेखिएको छ। के त्यो नक्कली हो?', 'जरुरी छैन। पुस्तक, प्रतिवेदन, शोधपत्र र धेरै नेपाली स्रोत Crossref वा OpenAlex मा हुँदैनन्। तिनलाई मूल प्रति वा पुस्तकालयमा मिलाएर हेर्नुहोस्। DOI अर्कै लेखको हुनु, वा DOI दर्ता नै नहुनु चाहिँ साँचो चेतावनी हो।'],
      ['कुन फाइल खोल्न सकिन्छ?', 'Word (.docx), PDF र सादा पाठ (.txt)। सकेसम्म .docx प्रयोग गर्नुहोस्: PDF बाट निकालेको पाठमा, विशेषगरी नेपालीमा, अक्षर बिग्रन सक्छन्, र लुकेको पाठ तथा फाइल इतिहासको जाँच Word फाइलमा मात्र हुन्छ। प्रीति वा कान्तिपुर फन्टमा टाइप गरिएको नेपाली पहिले युनिकोडमा बदल्नुपर्छ।'],
      ['कुन उद्धरण शैली बुझ्छ?', 'APA र Harvard जस्ता लेखक–वर्ष शैली, जस्तै (शर्मा, २०७८) वा शर्मा (२०७८), र IEEE जस्ता अंकित शैली, जस्तै [1]। सन्दर्भ सूचीलाई छुट्टै लाइनमा "सन्दर्भ सामग्री" वा "References" जस्तो शीर्षकमुनि राख्नुहोस्।'],
      ['पाठको अखण्डता जाँच भनेको के हो?', 'सारिएको पाठ लुकाउने चालहरू खोज्ने जाँच: अदृश्य अक्षर, अंग्रेजी जस्तै देखिने अर्को लिपिका अक्षर, र Word फाइलमा सेतो, अति सानो वा लुकाइएको पाठ। केही "humanizer" उपकरणले यस्ता कुरा थाहै नदिई राखिदिन्छन्। स्रोतले तिनलाई देखाउँछ र पाठको सफा प्रति दिन्छ।'],
      ['के मोबाइलमा वा इन्टरनेट बिना चलाउन सकिन्छ?', 'सकिन्छ। यसलाई इन्स्टल गर्नुहोस्: Android को Chrome मा ⋮ मेनु खोलेर "Install app" वा "Add to Home screen" छान्नुहोस्; iPhone मा Share थिचेर "Add to Home Screen" छान्नुहोस्। पहिलो पटक खोलेपछि इन्टरनेट बिना पनि खुल्छ। सन्दर्भ खोज्न भने इन्टरनेट चाहिन्छ।'],
      ['के यो आधिकारिक चोरी (plagiarism) जाँच हो?', 'होइन। यो बुझाउनुअघि समस्या सच्याउन मद्दत गर्ने आत्म-जाँच हो। तपाईंको विश्वविद्यालयले आफ्नै जाँच गर्न सक्छ, र सुपरिवेक्षकको मूल्याङ्कन नै सबैभन्दा महत्त्वपूर्ण हुन्छ।'],
      ['गल्ती भेटें। कहाँ भन्ने?', 'कृपया GitHub मा issue खोल्नुहोस् (लिंक पेजको तल छ)। स्रोत खुला स्रोत हो, र वास्तविक उदाहरणले यसलाई सुधार्न मद्दत गर्छ।'],
    ],
    sheet_title: 'समानता तथा सन्दर्भ प्रतिवेदन',
    pdf_summary: 'PDF: १ पृष्ठको सारांश', pdf_full: 'PDF: पूरा प्रतिवेदन',
    overall_sim: 'समानता सूचकाङ्क',
    doc_h: 'कागजात', d_file: 'फाइल', d_pasted: 'टाँसिएको पाठ', d_mode: 'पेपरको भाषा', d_mode_val: 'नेपाली',
    d_words: 'जाँचिएका शब्द', d_date: 'जाँच मिति', d_fp: 'पहिचान-छाप (SHA-256)', d_version: 'जाँच गर्ने उपकरण',
    m_h: 'नतिजा', m_check: 'जाँच', m_result: 'नतिजा', m_status: 'स्थिति',
    g_sim: 'समानता', g_refs: 'सन्दर्भ', g_cites: 'उद्धरण', g_integ: 'पाठको अखण्डता',
    m_sim_overall: 'समानता सूचकाङ्क (उद्धरण चिह्नबाहिर)', m_sim_abs: 'उल्लेख गरिएका लेखसँग मिलेको (सारांश र खुला पूर्ण पाठ)',
    m_sim_yours: 'तपाईंले थपेका स्रोतसँग मिलेको', m_sim_quoted: 'उद्धरण चिह्नभित्र मिलेको पाठ',
    m_passages: 'हेर्नुपर्ने अंश', m_sources: 'तुलना गरिएका स्रोत', m_quotes: 'उद्धरण चिह्नभित्रको सबै पाठ',
    m_refs_total: 'सूचीमा भएका सन्दर्भ',
    m_cites_found: 'पाठभित्र भेटिएका उद्धरण', m_cites_style: 'उद्धरण शैली',
    style_author: 'लेखक–वर्ष (APA, Harvard)', style_numbered: 'अंकित ([1])',
    m_cites_missing: 'उल्लेख गरिएको, तर सन्दर्भ सूचीमा नभएको', m_cites_uncited: 'सूचीमा भएको, तर कतै उल्लेख नगरिएको',
    m_cites_year: 'सूचीसँग वर्ष नमिलेको',
    m_inv: 'अदृश्य अक्षर', m_mixed: 'उस्तै देखिने अक्षर भएका शब्द', m_spaces: 'असामान्य खाली ठाउँ',
    m_hidden_words: 'लुकेका, सेता वा अति साना शब्द (Word फाइल)', m_leftovers: 'फाइलमा बाँकी टिप्पणी र ट्र्याक गरिएका परिवर्तन',
    na_docx: '.docx फाइलमा मात्र जाँचिन्छ', no_list: 'जाँचिएन: सन्दर्भ सूची भेटिएन',
    st_ok: 'ठीक', st_review: 'हेर्नुहोस्', st_fix: 'सच्याउनुहोस्', st_info: '—',
    top_h: 'सबैभन्दा बढी मिल्ने स्रोत', t_source: 'स्रोत', t_type: 'किसिम', t_words: 'मिलेका शब्द', t_share: 'पाठको अंश',
    type_abstract: 'उल्लेख गरिएको लेखको सारांश', type_fulltext: 'उल्लेख गरिएको लेखको पूर्ण पाठ (खुला पहुँच)', type_yours: 'तपाईंले थपेको', top_none: 'मिल्ने स्रोत छैन।',
    sheet_scope: 'दायरा: स्रोतले पाठलाई त्यसमा उल्लेख गरिएका लेखका सारांश (Europe PMC मा खुला पहुँच भए पूरा लेख), विद्यार्थीले थपेका स्रोत, र रोजिएको भए वाक्यांश खोजबाट भेटिएका Wikipedia तथा खुला अनुसन्धान सारांशसँग तुलना गर्छ; पूरा इन्टरनेट वा अरूका शोधपत्र खोज्दैन। सन्दर्भ Crossref र OpenAlex सँग जाँचिन्छ। पाठको एउटा अक्षर फेरिए पनि पहिचान-छाप फेरिन्छ, त्यसैले यो प्रतिवेदन जाँचिएकै पाठसँग मिलाउन सकिन्छ। यो आत्म-जाँच हो, चोरी (plagiarism) सम्बन्धी आधिकारिक निर्णय होइन।',
    details_h: 'विस्तृत विवरण',
    open_search: 'Wikipedia र खुला अनुसन्धानमा पनि खोज्नुहोस्',
    open_search_hint: 'तपाईंको पेपरबाट बढीमा ८ वटा छोटा वाक्यांश (प्रत्येक ८ शब्दको) Wikipedia र OpenAlex मा पठाइन्छ। पेपरको अरू कुनै अंश तपाईंको उपकरणबाट बाहिर जाँदैन।',
    step_open: 'Wikipedia र खुला अनुसन्धानमा खोज्दै ({total} मध्ये {done})',
    m_sim_wiki: 'Wikipedia सँग मिलेको', m_sim_open: 'उल्लेख नगरिएका अनुसन्धानसँग मिलेको',
    type_wikipedia: 'Wikipedia लेख', type_open: 'उल्लेख नगरिएको लेखको सारांश',
    kind_wikipedia: 'Wikipedia', kind_open: 'उल्लेख नगरिएको', not_searched: 'खोजिएन',
    not_reached: 'खोज्न सकिएन (जडान छैन)', no_probes: 'खोज्नुपर्ने वाक्य छैन: सबै वाक्य उद्धृत वा सन्दर्भसहित छन्',
    sim_scope_open: 'तपाईंको पेपरका {p} वाक्यांशले Wikipedia र OpenAlex मा पनि खोजियो: {w} Wikipedia लेख र {o} अनुसन्धान सारांशसँग तुलना गरियो। यिनीहरूसँग ८ वा बढी शब्द मिलेको अंश मात्र गनिन्छ।',
    m_style: 'APA 7 शैलीका सुझाव', sec_style: '४ · APA 7 शैली',
    style_ok: 'सन्दर्भ सूची र पाठभित्रका उद्धरणमा APA 7 शैलीको कुनै समस्या भेटिएन।',
    style_note: 'यी APA 7 औं संस्करणमा आधारित शैलीका सुझाव हुन्। तपाईंको विभागले अर्को शैली प्रयोग गर्छ भने त्यसैको निर्देशिका पालना गर्नुहोस्।',
    style_ref_order: 'सन्दर्भ सूची वर्णानुक्रममा छैन', fix_ref_order: 'सूचीलाई पहिलो लेखकको थरअनुसार मिलाउनुहोस् (नेपाली सन्दर्भलाई नेपाली वर्णमालाको क्रममा)।',
    style_ref_and: 'सन्दर्भमा लेखकहरूबीच "and" प्रयोग भएको छ', fix_ref_and: 'अंग्रेजी सन्दर्भमा अन्तिम लेखकअघि "&" लेख्नुहोस्: Sharma, R., & Gurung, P. (2021).',
    style_ref_doi_format: 'DOI लिंकको रूपमा लेखिएको छैन', fix_ref_doi_format: 'हरेक DOI लिंकको रूपमा लेख्नुहोस्: https://doi.org/10.xxxx/…',
    style_ref_retrieved: 'वेब ठेगानाअघि "Retrieved from"', fix_ref_retrieved: 'APA 7 मा "Retrieved from" चाहिँदैन: सन्दर्भ URL मा टुङ्ग्याउनुहोस्। परिवर्तन भइरहने पेजमा मात्र हेरेको मितिसहित राख्नुहोस्।',
    style_ref_duplicate: 'एउटै सन्दर्भ दुई पटक', fix_ref_duplicate: 'एउटा राखेर अर्को मेटाउनुहोस्।',
    style_ref_same_author_year: 'एउटै लेखक र वर्षका दुई सन्दर्भ', fix_ref_same_author_year: 'छुट्याउन सूची र पाठ दुवैमा वर्षपछि a, b थप्नुहोस्: (2021a), (2021b)।',
    style_cite_comma: 'लेखक र वर्षबीच अल्पविराम छैन', fix_cite_comma: 'वर्षअघि अल्पविराम राख्नुहोस्: (शर्मा, २०७८)।',
    style_cite_and_paren: 'कोष्ठभित्र "and" प्रयोग', fix_cite_and_paren: 'अंग्रेजी उद्धरणको कोष्ठभित्र "&" लेख्नुहोस्: (Sharma & Gurung, 2021)।',
    style_cite_amp_narrative: 'वाक्यभित्र "&" प्रयोग', fix_cite_amp_narrative: 'अंग्रेजी वाक्यभित्र "and" लेख्नुहोस्: Sharma and Gurung (2021)।',
    style_cite_etal: 'तीन वा बढी लेखकको कृतिमा सबै लेखकको नाम', fix_cite_etal: 'पहिलो उद्धरणदेखि नै पहिलो लेखक र "et al." (नेपालीमा "र अन्य") लेख्नुहोस्: (Thapa et al., 2019)।',
    sign_in: 'साइन इन', account: 'खाता', profile: 'प्रोफाइल', sign_out: 'साइन आउट', close: 'बन्द गर्नुहोस्',
    signin_h: 'स्रोतमा साइन इन गर्नुहोस्',
    signin_help: 'खाता ऐच्छिक हो: सबै जाँच खाताबिना पनि चल्छन्। आफ्नो इमेल लेख्नुहोस्, हामी साइन इन लिंक पठाउँछौं। पासवर्ड चाहिँदैन।',
    email_lbl: 'इमेल ठेगाना', send_link: 'साइन इन लिंक पठाउनुहोस्', sending: 'पठाउँदै…',
    link_sent: '{email} को इनबक्स हेर्नुहोस्। लिंक एक पटक, १५ मिनेटसम्म मात्र चल्छ। आएन भने spam मा पनि हेर्नुहोस्।',
    acct_privacy: 'तपाईंको खातामा इमेल, नाम, विश्वविद्यालय र तह मात्र रहन्छ, तपाईंको लेख कहिल्यै होइन। प्रोफाइलबाट जुनसुकै बेला यो डाउनलोड गर्न वा मेटाउन सकिन्छ।',
    err_invalid_email: 'यो इमेल ठेगाना मिलेन।', err_too_many: 'धेरै पटक लिंक मागियो। एक घण्टा पर्खेर फेरि प्रयास गर्नुहोस्।',
    err_mail: 'अहिले इमेल पठाउन सकिएन। केही बेरपछि फेरि प्रयास गर्नुहोस्।',
    err_network: 'स्रोतको सर्भरसम्म पुग्न सकिएन। इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्।',
    err_link: 'यो साइन इन लिंकको म्याद सकियो वा पहिले नै प्रयोग भइसक्यो। नयाँ लिंक माग्नुहोस्।',
    signed_in: '{email} को रूपमा साइन इन भयो', signed_out: 'साइन आउट भयो',
    profile_h: 'तपाईंको प्रोफाइल', profile_help: 'ऐच्छिक। पछि सुपरिवेक्षक वा संस्थाले तपाईंका प्रतिवेदन चिन्न यसले मद्दत गर्छ।',
    p_name: 'पूरा नाम', p_university: 'विश्वविद्यालय वा कलेज', p_level: 'तह',
    lv_none: 'छान्नुहोस्…', lv_bachelor: 'स्नातक', lv_master: 'स्नातकोत्तर', lv_mphil: 'एमफिल', lv_phd: 'विद्यावारिधि', lv_other: 'अन्य',
    save: 'सुरक्षित गर्नुहोस्', saved: 'प्रोफाइल सुरक्षित भयो',
    my_reports: 'मेरा प्रतिवेदन', reports_help: 'तपाईंका सुरक्षित जाँचहरू। अंक र पहिचान-छाप मात्र राखिन्छ, तपाईंको लेख कहिल्यै होइन।',
    loading_reports: 'खुल्दैछ…', no_reports: 'अहिलेसम्म कुनै प्रतिवेदन सुरक्षित छैन। साइन इन गरेर पूरा पेपर जाँच्नुहोस्, यसको सारांश यहाँ सुरक्षित हुन्छ।',
    h_date: 'मिति', card_similarity: 'समानता', h_refs: 'सन्दर्भमा समस्या', h_cites: 'उद्धरणमा समस्या', h_integrity: 'अखण्डता',
    h_fingerprint: 'पहिचान-छाप', delete: 'मेटाउनुहोस्', confirm_delete: 'यो सुरक्षित प्रतिवेदन मेटाउने हो? पछि फर्काउन सकिँदैन।',
    reports_fp_hint: 'पहिचान-छाप उही जाँचको PDF मा भएको छापसँग मिल्छ, त्यसैले कुन प्रतिवेदन कुन हो भनेर चिन्न सकिन्छ।',
    history_saved: 'मेरा प्रतिवेदनमा सुरक्षित भयो (अंक मात्र, लेख होइन)।', history_failed: 'अहिले मेरा प्रतिवेदनमा सुरक्षित गर्न सकिएन। प्रतिवेदन आफैं ठीक छ।',
    history_hint: 'जाँचहरूको इतिहास राख्न साइन इन गर्नुहोस् (अंक मात्र, तपाईंको लेख कहिल्यै होइन)।',
    min_match_lbl: 'यसभन्दा छोटा मिलान नगन्नुहोस्', mm_off: 'सबै मिलान देखाउनुहोस्', mm_8: '८ शब्द', mm_12: '१२ शब्द', mm_20: '२० शब्द',
    m_min_match: 'नगनिएका छोटा मिलान', mm_ignored: '{n} शब्दभन्दा छोटा', mm_none: 'छैन',
    br_pub: 'प्रकाशन', br_web: 'इन्टरनेट', br_yours: 'तपाईंका स्रोत',
    chars_fmt: 'खाली ठाउँबाहेक {n} अक्षर',
    style_na: 'लागू हुँदैन (अंकित शैली)',
    style_numbered_note: 'तपाईंको पेपरमा अंकित उद्धरण शैली (Vancouver वा IEEE) प्रयोग भएकाले APA 7 का सुझाव लागू हुँदैनन्। स्रोतले हरेक सन्दर्भ र माथिका उद्धरण अंक भने जाँच्छ।',
    data_h: 'तपाईंको विवरण', data_help: 'स्रोतले तपाईंबारे राखेका सबै विवरण डाउनलोड गर्नुहोस्, वा सबै मेटाउनुहोस्। तपाईंको लेख कहिल्यै राखिँदैन, त्यसैले त्यो दुवैमा पर्दैन।',
    data_export: 'मेरो विवरण डाउनलोड गर्नुहोस्', data_delete: 'मेरो खाता मेटाउनुहोस्', data_exported: 'डाउनलोड भयो: तपाईंको प्रोफाइल र सुरक्षित {n} प्रतिवेदन।',
    del_warn: 'यसले तपाईंको खाता र सुरक्षित सबै प्रतिवेदन मेटाउँछ, र सबै ब्राउजरबाट साइन आउट गर्छ। यो फिर्ता हुँदैन। खाताबिना पनि सबै जाँच चल्छन्।',
    del_type: 'पक्का गर्न आफ्नो इमेल ठेगाना टाइप गर्नुहोस्', del_go: 'मेरो खाता सधैँका लागि मेटाउनुहोस्', cancel: 'रद्द गर्नुहोस्',
    del_mismatch: 'यो यस खाताको इमेल ठेगाना होइन।', acct_deleted: 'तपाईंको खाता र त्यसका सबै विवरण मेटिए।',
    privacy_link: 'गोपनीयता र सर्तहरू',
    scope_h: 'स्रोतले के गर्न सक्छ, के सक्दैन',
    source_n: 'स्रोत {n}',
  },
};

// Examples. Every text here is written for Shroot. 10.1038/nature14539 is a real paper (LeCun et al., Nature 2015);
// 10.5555 is Crossref's reserved example prefix, so those DOIs are never real.
window.SHROOT_EXAMPLES = {
  en: {
    paper: `Community radio and flood warnings in the Tarai

1. Introduction
Floods affect thousands of households in the Tarai every monsoon (Sharma & Gurung, 2021). Early warning works best when people trust the messenger, and community radio remains the most trusted channel in rural Nepal (Khadka, 2020).

2. Literature review
New forecasting tools are changing early warning. Deep learning allows computational models that are composed of multiple processing layers to learn representations of data with multiple levels of abstraction (LeCun et al., 2015). Smith (2015) applied neural networks to flood forecasting in Nepal. As one review puts it, "warnings only save lives when people understand them and know what to do" (Gurung, 2020).

3. Method
I interviewed 40 households in two wards of Bardiya and asked how they first heard about the 2021 flood.

References

Gurung, P. (2020). Early warning in Nepal: A review. Example Journal, 3, 1–12.

LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539

Sharma, R., & Gurung, P. (2021). Floods in the Tarai. Example Journal of Nepal, 2, 5–9. https://doi.org/10.5555/does-not-exist

Smith, J. (2015). Neural networks for flood forecasting in Nepal. Journal of Hydrology, 4, 1–9. https://doi.org/10.1038/nature14539

Wagle, T. (2017). Radio in rural Nepal. Kathmandu: Example Publications.`,
    refs: `LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539

Smith, J. (2015). Neural networks for flood forecasting in Nepal. Journal of Hydrology, 4, 1–9. https://doi.org/10.1038/nature14539

Doe, A. (2023). A study that does not exist. Journal of Examples, 1, 1–2. https://doi.org/10.5555/does-not-exist

Adhikari, K. (2018). Disaster management in Nepal: A handbook for local governments. Kathmandu: Example Publications.`,
    draft: `Chapter 2: Literature review

Floods affect thousands of households in the Tarai every monsoon. Early warning systems reduce flood deaths when warnings reach people in time, and community radio remains the most trusted channel in rural Nepal.

As one review puts it, "warnings only save lives when people understand them and know what to do" (Gurung, 2020). In my study area, many families said they first heard about the 2021 flood from neighbours, not from official messages.

Most early warning research focuses on forecasting models rather than on how messages are understood by the people who receive them.

References
Gurung, P. (2020). Early warning in Nepal: A review. Example Journal, 3, 1–12.`,
    sources: [
      { name: 'Gurung 2020', text: `Early warning systems reduce flood deaths when warnings reach people in time. However, warnings only save lives when people understand them and know what to do. Community radio remains the most trusted channel in rural Nepal, especially during the monsoon, when roads are often blocked.` },
      { name: 'Thapa 2019', text: `Most early warning research focuses on forecasting models instead of on how messages are understood by the people who receive them. This gap matters most in multilingual communities.` },
    ],
  },
  ne: {
    paper: `तराईमा बाढी पूर्वसूचना र सामुदायिक रेडियो

१. परिचय
तराईमा हरेक वर्ष बाढीले हजारौं घरपरिवार प्रभावित हुन्छन् (शर्मा, २०७८)। समुदायमा आधारित पूर्वसुचना प्रणालीले ज्यान बचाउन मद्दत गर्छ र गाउँमा सामुदायिक रेडियो नै सबैभन्दा भरपर्दो माध्यम बनेको छ (खड्का, २०७७)।

२. साहित्य समीक्षा
नयाँ प्रविधिले पूर्वानुमानलाई बदलिरहेको छ। लेकुन र अन्य (२०७२) ले डिप लर्निङको व्याख्या गरेका छन्। एक अध्ययनका अनुसार, "मानिसले सूचना बुझे र के गर्ने थाहा पाए मात्र पूर्वसूचनाले ज्यान बचाउँछ" (गुरुङ, २०७६)।

३. अध्ययन विधि
बर्दियाका दुई वडाका ४० घरपरिवारसँग २०७८ को बाढीबारे पहिलो सूचना कसरी पाए भनेर अन्तर्वार्ता लिइयो।

सन्दर्भ सामग्री

गुरुङ, प. (२०७७). नेपालमा पूर्वसूचना: एक समीक्षा। उदाहरण पत्रिका, ३, १–१२।

लेकुन, या., बेन्जियो, यो., र हिन्टन, जे. (२०७२). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539

शर्मा, र. (२०७८). तराईमा बाढी। उदाहरण पत्रिका, २, ५–९। https://doi.org/10.5555/does-not-exist

वाग्ले, त. (२०७४). ग्रामीण नेपालमा रेडियो। काठमाडौं: उदाहरण प्रकाशन।`,
    refs: `लेकुन, या., बेन्जियो, यो., र हिन्टन, जे. (२०७२). Deep learning. Nature, 521(7553), 436–444. https://doi.org/10.1038/nature14539

शर्मा, र. (२०७२). नेपालमा बाढी पूर्वानुमानका लागि न्युरल नेटवर्क। जलविज्ञान पत्रिका, ४, १–९। https://doi.org/10.1038/nature14539

डोटेल, अ. (२०८०). कहिल्यै नभएको अध्ययन। उदाहरण पत्रिका, १, १–२। https://doi.org/10.5555/does-not-exist

अधिकारी, क. (२०७५). नेपालको विपद् व्यवस्थापन: स्थानीय तहका लागि पुस्तिका। काठमाडौं: उदाहरण प्रकाशन।`,
    draft: `अध्याय २: साहित्य समीक्षा

तराईमा हरेक वर्ष बाढीले हजारौं घरपरिवार प्रभावित हुन्छन्। समुदायमा आधारित पूर्वसुचना प्रणालीले ज्यान बचाउन मद्दत गर्छ र गाउँमा सामुदायिक रेडियो नै सबैभन्दा भरपर्दो माध्यम बनेको छ।

एक अध्ययनका अनुसार, "मानिसले सूचना बुझे र के गर्ने थाहा पाए मात्र पूर्वसूचनाले ज्यान बचाउँछ" (गुरुङ, २०७७)। मेरो अध्ययन क्षेत्रमा धेरै परिवारले २०७८ को बाढीबारे पहिलो पटक छिमेकीबाट सुनेको बताए।

सन्दर्भ सामग्री
गुरुङ, प. (२०७७). नेपालमा पूर्वसूचना: एक समीक्षा। उदाहरण पत्रिका, ३, १–१२।`,
    sources: [
      { name: 'गुरुङ २०७७', text: `नेपालमा हरेक वर्ष मनसुनको समयमा बाढी र पहिरोले ठूलो धनजनको क्षति पुर्‍याउँछ। समुदायमा आधारित पूर्वसूचना प्रणालीले ज्यान बचाउन मद्दत गर्छ। तर मानिसले सूचना बुझे र के गर्ने थाहा पाए मात्र पूर्वसूचनाले ज्यान बचाउँछ। गाउँमा सामुदायिक रेडियो नै सबैभन्दा भरपर्दो माध्यम बनेको छ।` },
    ],
  },
};
