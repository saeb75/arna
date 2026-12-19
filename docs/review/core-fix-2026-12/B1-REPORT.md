# B1 core fix — report

check: 55/55 passed, 0 errors (`core-fix.ts check`). `author-cores --level B1 --dry` passed. Nothing written to the DB.
Every exported lesson has its tr and es pack edited where the narration, quiz feedback or scene changed. A stale-string grep (old core strings in packs) came back empty.

## Notes from core-issues.md (35)

| Lesson | Change |
|---|---|
| a-nice-old-wooden-table | p1 form → "a nice old table"; p2 form → "a nice old wooden table". Dropped the p2 claim "material never takes very" (no example possible). Packs: removed the circumlocutions ("one" is now named). |
| although-however-despite | p3 ex2 → "It was late. However, they kept working." The claim no longer embeds the example. Drill p3 tested "However" without an example; it now has one. **Skipped** quiz q1/q3: distractors wrong only by form IS what the lesson teaches (what follows each phrase). |
| apparently-it-turns-out | q3 rewritten (one correct answer, a form test). **Skipped** form "apparently he": it is the catalog targetPhrase. |
| by-the-time-i-got-there | Forms → "the bus had left" / "had just left". q1 distractor → "We had already eat…". q4 qfill also accepts "had". |
| english-is-spoken-here | p1 form → "is spoken". p2 ex1 → "The city is known for its food." (a known-for example). |
| enough-too-much-plenty | q1 stem → "Don't worry, we cooked a little extra. There's ___ food for everyone." |
| have-you-finished-yet | Forms → "Have you finished?" / "I did that yesterday" / "Not yet". q4 qfill "did" (many valid answers) → mcq finished/have finished/have finish. New q4 feedback in both packs. |
| he-said-he-was-tired (3 notes) | q1 now gives the direct speech; options are single-error. q3 "they'd ___" → "they would ___" ("sent" was valid with 'd = had). p2 form → "He said he was tired". p2e2 uses "they'd". New p2e3 shows past simple → past perfect. |
| i-wish-things-were-different | p1e3 "I wish I could sing." p3: "If only it were Saturday." + "I wish it was easier." (was + if only now shown). Formula forms → "I wish I had" / "if only I knew". |
| ill-have-finished-by-then | All 5 scene objectives lost the odd "will have moved". The travel goal/objective now matches the opening (what you'll have done by the end of your stay). Forms → "I'll have finished" / "by next month". |
| im-getting-used-to-it | p1e3 "I used to work at night." (claim 4 is now shown). q3 rewritten (context forces "getting used to"; distractors are form errors). |
| in-case-it-rains | p1e3 → "Take some cash, just in case." Forms → "in case it rains" / "If it rains". |
| it-cant-have-been-him | Exam scene/objective consistent (classmate who missed an exam). Formula forms → "must have forgotten" etc. |
| it-had-already-started | Forms → "I had finished" / "It had already started". |
| it-looks-like-rain | p1e3 "It looks like rain." (noun pattern). |
| its-worth-trying | Academic roles fixed: the character is now a classmate and the learner tells them whether the session is worth it. Character-gendered goals neutralised. p2e2 shows "no point in". Formula forms → real phrases. |
| ive-lived-here-for-years | Forms → "I've lived here for" / "I've lived here since". |
| look-up-look-after | Role "older sister" → "older sibling". tr personaRole "abla" → "büyük kardeşin"; es neutral role → "hermano o hermana mayor" (the byGender variants were already right). |
| might-may-could | 4 objectives "Help X discuss" → "Talk with X about". Formula forms → "it might rain" / "we could always" / "there may be". |
| my-brother-who-lives-abroad | Forms → "my brother, who lives abroad," / "who happens to be". |
| on-the-one-hand | Summary typo. |
| passing-on-a-message | Everyday "her husband" → partner ("they"); the es packs now use "su pareja" (tr "eşi" was already neutral). Travel scene rewritten: the character is now a travel companion and you pass on the receptionist's message about tomorrow's tour. |
| setting-the-scene | Forms → "I was walking" / "She called me" / "I was walking when I saw". |
| she-asked-where-i-lived | Forms → "She asked me where I worked" / "They asked whether". q3 correct → "where I lived". |
| she-must-be-tired | q3 distractor → "It might be true." Formula forms → "she must be" / "he might be" / "it can't be". |
| so-tired-such-a-long-day | q3 distractor "so long a day" (valid formal English) → "such long day". q4 qfill "so" ("very" is also valid) → mcq so/such/such a. Formula forms → "so tired" / "such a long day". |
| then-and-now | q4 (agreement, never taught) → a meaning item for "now I tend to". |
| unless-you-ask | Scene neutralised (her lawnmower). **Skipped** forms "unless you" / "provided that you": they are the catalog targetPhrases and natural chunks. |
| we-would-spend-summers-there | Forms → "we'd go camping" / "I used to be shy". |
| what-did-they-tell-you | p2 claim now about "apparently" (form kept: it is the targetPhrase). |
| what-would-you-do | Summary person switch fixed. |
| who-was-it-made-by | Travel scene: you ask about the basket you found. Exam "she has" removed. |
| youre-coming-arent-you | p1 form → "It's a nice day, isn't it?" |

## Sweep A: character gender, 20 more lessons

Scene text referring to the character with he/she/his/her was neutralised. The rewrites use the name, "the office", "their", "a/the", and so on. Third parties in openings (Anna, the porter, "my sister") are left as they are.

Lessons: what-had-happened-before, suddenly-meanwhile-later, ive-lived-here-for-years, ive-been-working-on-it, how-long-have-you-been-doing-that (objectives also rewritten to match the openings), milestones-and-firsts, the-year-ahead, they-told-me-to-wait, how-its-made (the travel receptionist is now "new to the job"), the-woman-who-called, the-place-where-we-met, someone-i-admire, i-stopped-smoking-i-stopped-to-smoke, saying-it-more-precisely, keeping-a-conversation-going (5 objectives), telling-it-like-it-is, apparently-it-turns-out.

Packs: most were already neutral or already carried byGender. I edited them only where the meaning changed (how-long…, how-its-made travel, the passing-on-a-message cases above).

## Sweep B: formula/meta forms, 16 more lessons

"+ verb-ing" / "subject + had + pp" labels were turned into real phrases. Lessons: what-had-happened-before, ive-been-working-on-it, how-long-have-you-been-doing-that, this-time-next-year, likely-bound-to-unlikely, if-i-had-more-time, admit-deny-suggest, it-was-built-in-1900, always-complaining, i-enjoy-reading-i-want-to-read (plus the ones in the table).

Every pack sentence of the form "<pN> yapısı…" / "Usa <pN>…" was rewritten. The English item is now named, followed by the form ref.

Kept on purpose: "stop doing vs stop to do"-style contrast labels, "how long / since / for", "which and that", "isn't it / haven't we" (real words), and the catalog-targetPhrase chunks.

## Packs: also fixed in passing

Circumlocutions in the edited points now name the English item: always, help, too, can/could, was/were, did, until/since, mastar → to'lu yapı.

## Not done (out of scope)

- Several tr B1 scenes address the learner as "siz" (milestones-and-firsts, the-year-ahead, …).
- Neutral es fallbacks sometimes contain "la doctora Patel" / "Vecina". These are only used when no tutor is pinned.
