# Shroot (स्रोत): project brief

*"Know your sources, cite them right."* A free self-check tool for university writing in Nepal.

## Audience
Students at Nepali universities, from **Bachelor's and Master's to MPhil/PhD**, checking **their own** work **before submission**. Teachers and universities can recommend it, but v1 is a student self-check, not a policing tool.

## Principles (agreed)
1. **Help, don't police.** Results guide the student to quote, paraphrase or cite correctly.
2. **No "AI-written %" verdicts.** AI-text detectors are unreliable and are known to flag non-native English writers more often. A false accusation can cost a student their degree. Instead: guidance on disclosing AI use, and on keeping drafts as evidence of one's own work.
3. **Honest scope.** Compares against the student's own sources and openly available text, not every document in the world (unlike Turnitin's private databases). Say so clearly.
4. **Free and private.** Runs in the browser (the same approach as the Sachet portal). Theses are never uploaded or stored. No server costs.
5. **Nepali and English.** Devanagari support from day one (reuse Sachet's Nepali normalisation: digits, conjuncts, zero-width joiners, legacy-font corruption checks).

## Features, by priority
| # | Feature | Why |
|---|---|---|
| 1 | **Reference checker:** verify every citation exists (DOI lookup via Crossref and OpenAlex, both free); flag references that look **invented by AI** | Most reliable piece; a real, current problem |
| 2 | **Similarity vs. your sources:** student adds the papers and pages they used; side-by-side highlighting of passages that are too close | Core plagiarism self-check |
| 3 | **Similarity vs. open sources:** Wikipedia, open-access abstracts (OpenAlex, arXiv), Nepali open repositories where licensing allows | Wider coverage, clearly labelled |
| 4 | **Citation-style help:** APA and other common styles used by Nepali universities; consistency checks | Practical day-to-day value |
| 5 | **Honest AI-use guidance:** how to disclose AI assistance; keeping draft history | Replaces unreliable "AI detection" |
| 6 | **Nepali-language interface** | Accessibility |

## Build approach
- Static site on GitHub Pages; logic in Python via Pyodide (like Sachet) or plain JavaScript.
- Open source (MIT); a test suite from day one; real but anonymised or public sample texts only.
- Start with **feature 1**, the reference checker.

## Open questions for later
- Which citation styles do TU, PU, KU and others actually require?
- Which open Nepali academic repositories exist, and under what licences?
- Partnerships: university libraries, research departments, Merit Nepal student networks.
