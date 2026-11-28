# Shroot · स्रोत

**Know your sources, cite them right.** A free self-check tool for university writing in Nepal.

Shroot helps students at Nepali universities (Bachelor's, Master's, MPhil and PhD) check **their own** thesis or report **before submission**: are the references real, and is the writing properly quoted, paraphrased and cited?

### **[→ Try it free in your browser](https://sanjaygdrrad.github.io/shroot/)** &nbsp; [![CI](https://github.com/sanjaygdrrad/shroot/actions/workflows/ci.yml/badge.svg)](https://github.com/sanjaygdrrad/shroot/actions/workflows/ci.yml)

Choose **नेपाली पेपर** or **English paper**. The whole interface, the messages and the text matching follow your choice. No account, no upload. It works on a phone.

> **Status:** v0.4. **Whole-paper report** (references, citations, similarity, quotations and **text integrity**), installable on phones, works offline after the first visit.

## Whole-paper report (web app, ★ tab)
Open your paper or paste it. Shroot finds the reference list itself and gives one printable report (save it as a PDF for your supervisor):

| Section | What it shows |
|---|---|
| **Summary** | Similarity %, reference problems, citation issues, share of text in quotation marks |
| **1 · Similarity** | Passages too close to the **abstracts of the works you cite** (fetched automatically from OpenAlex and Crossref), plus any full-text sources you add, side by side |
| **2 · References** | Every reference checked: invented DOIs, DOIs of other papers, wrong years, missing DOIs |
| **3 · Citations** | Cited in the text but missing from the reference list; listed but never cited; years that don't match. Reads APA/Harvard, narrative ("Sharma (2021)"), numbered ([1]) and Nepali citations ((शर्मा, २०७८)) |
| **4 · Text integrity** | Tricks that hide copying, which some "humanizer" tools add without telling you: invisible characters, look-alike letters from other alphabets (Cyrillic "а" for Latin "a"), unusual spaces, and in Word files white, tiny (≤ 2 pt) or hidden text, plus leftover comments, tracked changes and the file's properties. Offers a cleaned copy of the text. Nepali zero-width joiners (पुर्‍याउँछ) and mixed words like "DOIमा" are normal and not flagged |

Phase 2 (planned) adds web-wide matching and a shared database of past theses for institutions.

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
| 3 | Similarity check against open sources (Wikipedia, open-access abstracts) | 📋 planned |
| 4 | Citation-style help (APA and styles used by Nepali universities) | 📋 planned |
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
The page loads the Shroot Python package into the browser with [Pyodide](https://pyodide.org), so the web app and the tests run the same code. `.github/workflows/pages.yml` tests and publishes it to GitHub Pages on every push to `main`.

---
Built by [Sanzay Bhandari](https://sanzay.com.np) · MIT licence
