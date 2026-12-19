# B1 review — core fixes + tr/es packs

Read all 55 exported lessons: every changed point (form, claims, examples) with the tr and es runs expanded against newCore, every changed quiz item with both feedback sets, and every changed scene with tr, es and the es byGender variants. Renderer: `_review/render.py`. Pack edits: `_review/apply_pack_edits.py`.

Final checks: `author-cores --level B1 --dry` passed. `core-fix check`: 55 passed, 0 errors. Nothing was written to the DB and nothing was committed.

## Core fixes (authored TS)

| Lesson | Problem | Change |
|---|---|---|
| by-the-time-i-got-there | q4 qfill now accepted "had already" and "had", so it had several valid answers ("had just" was also valid but rejected). Breaks dsl rule 17. | Changed to qmcq: had already / have already / has already. Wrote new q4 feedback in tr and es. |
| if-i-had-more-time | The p1 form "If I had more time, I would" was cut off mid-clause. | Form is now "If I had more time, I would travel". |
| ive-lived-here-for-years | The forms "I've lived here for" and "I've lived here since" ended on the preposition. | Forms are now "I've lived here for years" (the phrase claim 4 uses) and "I've lived here since 2019" (claim 2 names 2019). |
| setting-the-scene | The p3 form "I was walking when I saw" was cut off. | Form is now "I was walking home when I saw her". It does not repeat p3e1. |
| ive-been-working-on-it (travel) | The rewritten scene said "during your check-in", but the opening says "Welcome back! You've been out all day." The goal mentioned "checking their booking". | Scene: "You come back to your hotel after a long day in the city and chat with Linda at the front desk." Goal: "…a guest who has been out all day". The tr and es scenarios (including byGender) were updated. |
| its-worth-trying (academic) | The new role is "classmate", but the name was still "Mr. Harris". A classmate with a title does not fit. | Name changed to "Sam". No pack text uses the name. |
| saying-it-more-precisely (everyday) | The neutralised goal read badly: "to understand exactly what is wrong to help or suggest…". | Now reads "…what is wrong, then help or suggest someone who can fix it". |

## Pack fixes

- **have-you-finished-yet tr p3:** "Sorularda ve olumsuz cümlelerde cümlenin sonunda yer alır" had no subject, so it read as if "Not yet" goes at the end. It now says "Yet ise…".
- **how-long-have-you-been-doing-that p2 (tr + es):** the new form "Have you been feeling okay?" is the same sentence as p2e1, so the learner heard it twice in a row. The duplicate p2e1 ref was dropped and p2e2 kept, with the text "Bir örnek daha:" / "Otro ejemplo:".
- **it-was-built-in-1900 es p1:** the text presented "They were made by hand" as an example of adding the doer with "by", but "by hand" is a manner, not an agent. It is now the plural-were example, and the by-agent sentence follows separately.
- **likely-bound-to-unlikely es p2:** the comment "En el segundo ejemplo…" came before both examples. It now sits between them.
- **setting-the-scene tr p1:** the examples were described as interruption ("bir şey olurken başka bir şey olabilir"). That is p3; p1 is about an ongoing action. Reworded.
- **keeping-a-conversation-going:** the tr and es academic goals still said "talk about their interests", but the new English objective is follow-up questions about the story. Both were aligned. The es neutral goals (everyday, work, exam) were rewritten to match the new English objectives, without the clitics "invítala/anímalo".
- **es neutral fallbacks that gendered the character where the English does not** (this was the author's open note):
  - although-however-despite academic: "el Dr. Patel" → "Patel, que te asesora académicamente".
  - someone-i-admire academic: "la doctora Patel" → neutral.
  - suddenly-meanwhile-later academic: "la doctora Patel" → neutral.
  - the-place-where-we-met academic: "el Dr. Patel" → neutral.
  - then-and-now academic: "la doctora Patel" ×2 → "Patel".
  - they-told-me-to-wait academic userGoal: "la doctora Patel … tu profesor" → "Patel … tu docente".
  - they-told-me-to-wait everyday: "tu vecina Lucy" and personaRole "tu vecina" → "Lucy, que vive en tu edificio" and "persona del vecindario".

## Verified as fine (author's claims checked)

- The quiz rewrites have one correct answer each and match their feedback: apparently q3, he-said q1/q3, enough q1, have-you-finished q4, im-getting-used-to q3, she-must-be-tired q3, so-tired q3/q4, she-asked q3, then-and-now q4. The new examples match their claims (in-case p1e3, i-wish p1e3/p3e2/p3e3, it-looks-like p1e3, its-worth p2e2, although p3e2, english-is-spoken p2e1, getting-used-to p1e3, he-said p2e2/p2e3).
- The new scene texts are gender-neutral for the character: passing-on-a-message (partner/they, the travel companion version), unless-you-ask, look-up-look-after (the tr "büyük kardeşin", the es byGender), and the sweep-A lessons. All es byGender variants follow the tutor's gender. No learner is gendered.
- No stale English wording appears in the packs for changed points.

## Left deliberately

- **es neutral "el señor / la señora / la examinadora Green / el profesor Carter" for Mr./Ms./Mrs. characters:** the English name itself carries that gender, and the neutral fallback is used only when no tutor is pinned, so the name stays as written. "Persona vecina" is grammatically neutral (it agrees with "persona").
- **Chunk forms** such as "he admitted that", "she suggested that", "they denied", "They asked whether", "we could always", "there may be", "she must be" and "apparently he/she": these are teachable chunks of the same kind as the catalog targetPhrases, not meta labels.
- **then-and-now q4:** it is now a meaning item for "now I tend to", which q2 also tests, so "so much has changed" is tested only by q3. Still valid, just redundant. A human could swap it for a "so much has changed" meaning item.
- **who-was-it-made-by travel/exam objective "…and say who did it":** the character knows the answer and the learner asks. This was pre-existing and not touched.
- **"siz" in tr scenes:** some exist (she-must-be-tired exam, milestones, the-year-ahead). They were not converted; that is the separate pass.
- **"Mr. Carter" in ive-lived-here academic and others:** this is a teacher with a title, which is correct.
