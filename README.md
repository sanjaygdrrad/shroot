# Shroot · स्रोत

**Know your sources, cite them right.** A free self-check tool for university writing in Nepal.

Shroot helps students at Nepali universities (Bachelor's, Master's, MPhil and PhD) check **their own** thesis or report **before submission**: are the references real, and is the writing properly quoted, paraphrased and cited?

> **Status:** early (v0.1). The **reference checker** works from the command line; a browser version is next.

## Principles
1. **Help, don't police.** Results show students how to fix problems: quote, paraphrase or cite.
2. **No "AI-written %" verdicts.** AI-text detectors are unreliable and have been found to flag non-native English writers more often. A false accusation can cost a student their degree, so Shroot doesn't guess. It offers guidance on disclosing AI use instead.
3. **Honest scope.** Shroot compares against the student's own sources and openly available data, not every document in the world, and says so.
4. **Free and private.** Built to run in the browser: theses are never uploaded or stored.
5. **Nepali and English** from day one.

## Planned features
| # | Feature | Status |
|---|---|---|
| 1 | **Reference checker:** does every cited paper exist? Does the DOI belong to the paper cited? (Catches references invented by AI tools.) | ✅ v0.1 (command line) |
| 2 | Similarity check against the student's own sources | 📋 planned |
| 3 | Similarity check against open sources (Wikipedia, open-access abstracts) | 📋 planned |
| 4 | Citation-style help (APA and styles used by Nepali universities) | 📋 planned |
| 5 | Guidance on disclosing AI use | 📋 planned |
| 6 | Nepali-language interface | 📋 planned |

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

---
Built by [Sanzay Bhandari](https://sanzay.com.np) · MIT licence
