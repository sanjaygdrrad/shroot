# Shroot · स्रोत

**Know your sources, cite them right.** A free self-check tool for university writing in Nepal.

Shroot helps students at Nepali universities (Bachelor's, Master's, MPhil and PhD) check **their own** thesis or report **before submission**: are the references real, and is the writing properly quoted, paraphrased and cited?

### **[→ Try it free in your browser](https://sanjaygdrrad.github.io/shroot/)** &nbsp; [![CI](https://github.com/sanjaygdrrad/shroot/actions/workflows/ci.yml/badge.svg)](https://github.com/sanjaygdrrad/shroot/actions/workflows/ci.yml) [![Browser tests](https://github.com/sanjaygdrrad/shroot/actions/workflows/pages.yml/badge.svg)](https://github.com/sanjaygdrrad/shroot/actions/workflows/pages.yml)

Choose **नेपाली पेपर** or **English paper**. The whole interface, the messages and the text matching follow your choice. No account, no upload. It works on a phone.

> **Status:** v0.12. **Whole-paper report** with a **one-page PDF summary**: references, citations (author–year and **numbered styles such as Vancouver and IEEE**), **APA 7 style suggestions**, similarity (cited works, with the **whole article when it is open access in Europe PMC**, your sources, **Wikipedia and open research**) broken down by source type like Turnitin, an option to **ignore short matches**, quotations and **text integrity**. Long theses are checked in the background, so the page never freezes. Installable on phones, works offline after the first visit. Plain white design with an optional dark mode. Optional sign-in by email link (no password) with **My reports**, a history of your checks that keeps only the summary numbers and the fingerprint, and **download or delete your data** at any time. Every check still works without an account, and the server never receives any writing. See [Privacy and terms](https://sanjaygdrrad.github.io/shroot/privacy.html).

## Whole-paper report (web app, ★ tab)
Open your paper or paste it. Shroot finds the reference list itself and gives one printable report (save it as a PDF for your supervisor):

| Section | What it shows |
|---|---|
| **Summary** | Similarity %, reference problems, citation issues, share of text in quotation marks |
| **1 · Similarity** | Passages too close to the **abstracts of the works you cite** (fetched automatically from OpenAlex and Crossref), plus any full-text sources you add, side by side |
| **2 · References** | Every reference checked: invented DOIs, DOIs of other papers, wrong years, missing DOIs |
| **3 · Citations** | Cited in the text but missing from the reference list; listed but never cited; years that don't match. Reads APA/Harvard, narrative ("Sharma (2021)"), numbered ([1]) and Nepali citations ((शर्मा, २०७८)) |
| **4 · Text integrity** | Tricks that hide copying, which some "humanizer" tools add without telling you: invisible characters, look-alike letters from other alphabets (Cyrillic "а" for Latin "a"), unusual spaces, and in Word files white, tiny (≤ 2 pt) or hidden text, plus leftover comments, tracked changes and the file's properties. Offers a cleaned copy of the text. Nepali zero-width joiners (पुर्‍याउँछ) and mixed words like "DOIमा" are normal and not flagged |

**One-page PDF summary.** Page 1 of the report is a standard sheet: document details (file, language, words, date, SHA-256 fingerprint of the text, Shroot version), a results table (similarity by source type, references by status, citations, integrity) with OK / Review / Fix status, and the top matching sources. "PDF: 1-page summary" prints only that page; "PDF: full report" adds the details.

**Open sources (optional, on by default).** Shroot picks up to 8 distinctive phrases (8 words each) from sentences that are neither quoted nor cited, searches them on Wikipedia (exact phrase; Nepali Wikipedia for Devanagari) and OpenAlex, and compares the articles and abstracts it finds with the paper. Only those phrases are sent. Matches from these wider searches count only when 8 words or longer, and if a search fails the report says "could not be searched" instead of showing 0 %.

**APA 7 style (report section 4).** Reference list: alphabetical order (Nepali entries in Nepali alphabetical order), "&" before the last author, DOIs written as https://doi.org/ links, no "Retrieved from", duplicates, and a/b letters for two works by the same authors in the same year. In the text: a comma before the year, "&" inside parentheses but "and" in a sentence, and "et al." for three or more authors. Rules about "&" and "and" apply to English names only, because Nepali writing uses "र". These are suggestions; other styles should follow their own guide.

Phase 2 continues with accounts and payments (Mero Dream, eSewa/Khalti) on the project's own server, then web-wide search and institution features.

## Principles
1. **Help, don't police.** Results show students how to fix problems: quote, paraphrase or cite.
2. **No "AI-written %" verdicts.** AI-text detectors are unreliable and have been found to flag non-native English writers more often. A false accusation can cost a student their degree, so Shroot doesn't guess. It offers guidance on disclosing AI use instead.
3. **Honest scope.** Shroot compares against the student's own sources and openly available data, not every document in the world, and says so.
4. **Free and private.** Built to run in the browser: theses are never uploaded or stored.
5. **Nepali and English** from day one.

## Planned features
| # | Feature | Status |
|---|---|---|
| 1 | **Reference checker:** does every cited paper exist? Does the DOI belong to the paper cited? (Catches references invented by AI tools.) | ✅ web + command line |
| 2 | **Similarity check against the student's own sources:** copied or lightly changed passages, side by side | ✅ web |
| 3 | **Similarity check against open sources:** Wikipedia (English and Nepali) and research abstracts on OpenAlex, including works the paper does not cite | ✅ web |
| 4 | **Citation-style help:** APA 7 suggestions for the reference list and in-text citations | ✅ web |
| 4b | **Numbered citation styles** (Vancouver, IEEE): superscript citation numbers and reference lists without a heading, as journal PDFs give them | ✅ web |
| 5 | Guidance on disclosing AI use | ✅ web |
| 6 | Nepali-language interface | ✅ web |
| 7 | **Text-integrity check:** hidden characters, look-alike letters, hidden Word text | ✅ web |
| 8 | Installable app (works offline) and FAQ, in Nepali and English | ✅ web |

See [docs/PLAN.md](docs/PLAN.md).

## Reference checker
Paste your reference list into a text file and run:

```bash
pip install -e .
shroot refs my-references.txt
```

Each reference is looked up in **Crossref**, the free global DOI registry (it includes Nepali journals on NepJOL):

| Result | Meaning |
|---|---|
| ✅ Verified | The DOI exists, and its title, author and year match |
| ❌ DOI belongs to a different publication | The DOI is real but belongs to another paper: a typical sign of an AI-invented reference |
| ❌ DOI not registered | No publication has this DOI |
| ⚠️ Check details | Same paper, but the year, title or author differs |
| 💡 Found: DOI missing | No DOI given, but the paper was found; Shroot suggests the DOI |
| ℹ️ Not found online | Not in Crossref: common for books, reports and Nepali-language sources. **Not** a sign it is fake |

Built for Nepali theses:
- **Bikram Sambat years** like *(२०७८)* are recognised and compared with the AD year.
- **Devanagari digits** are read correctly.
- **Author names across scripts** match: शर्मा = Sharma, गुरुङ = Gurung, श्रेष्ठ = Shrestha.

Try it with `examples/references-sample.txt`. The tests use saved records, so they run offline. `10.5555/...` DOIs are Crossref's reserved example prefix, never real papers.

## Similarity check (web app, tab 2)
Add your draft and the sources you used (paste text, or open a **.docx**, **.pdf** or **.txt** file: files are read on your device and never uploaded).

- Finds runs of 5+ words (4+ in Nepali) that also appear in a source, and keeps them together when only a word or two was changed.
- Shows each passage **side by side** with the source, and what to do: quote and cite, or rewrite and cite.
- Text **in quotation marks** is counted separately: quoting with a citation is fine.
- The **reference list** at the end ("References", "Bibliography", "सन्दर्भ सामग्री", "सन्दर्भ सूची") is skipped.
- **Nepali:** vowel-length spelling changes (सूचना/सुचना, दीर्घ/दिर्घ), chandrabindu/anusvara, zero-width characters and Devanagari digits don't hide a copy. Text typed in **Preeti/Kantipur** fonts is detected, with a prompt to convert it to Unicode first.

## Install it
Shroot is an installable web app. On Android (Chrome): ⋮ menu → **Install app** / **Add to Home screen**. On iPhone (Safari): **Share → Add to Home Screen**. After the first visit it opens without internet; only reference lookups need a connection.

## How is this different from Turnitin?
| | Turnitin | Shroot |
|---|---|---|
| Compares with | A huge private database of web pages, journals and past student papers | The sources **you add** (open sources planned) |
| Checks that references are real | No | **Yes**, every DOI against Crossref and OpenAlex |
| Nepali | Limited | Built for it: Devanagari, Bikram Sambat, spelling variants, Preeti detection |
| "AI-written %" | Yes | **No**, on purpose (see principle 2) |
| Cost and privacy | Paid by institutions; papers stored | Free; nothing uploaded or stored |

Shroot is a self-check to get ready for submission, not a replacement for your university's official check.

## Run the web app locally
```bash
python scripts/build_web.py
python -m http.server -d _site 8000      # then open http://localhost:8000
```
The page loads the Shroot Python package into the browser with [Pyodide](https://pyodide.org), so the web app and the tests run the same code. `.github/workflows/pages.yml` tests it (Python tests, then the [browser tests](tests/browser/README.md) in a real browser) and publishes it to GitHub Pages on every push to `main`. Nothing is published if a test fails.

## Credits
Icons: [Lucide](https://lucide.dev) (lucide-static v1.57.0, ISC licence), copied into `web/icons.js` with their licence notice. Python in the browser: [Pyodide](https://pyodide.org). Reference data: [Crossref](https://www.crossref.org) and [OpenAlex](https://openalex.org). Open-access full texts: [Europe PMC](https://europepmc.org). Open-source matching: [Wikipedia](https://www.wikipedia.org).

---
Built by [Sanzay Bhandari](https://sanzay.com.np) · MIT licence
