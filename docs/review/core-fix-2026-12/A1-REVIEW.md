# A1 independent review

I read all 40 changed lessons: every core diff and scene diff, and the tr and es packs against the new core with refs expanded. My helper scripts are in `_review/` (v.py = viewer, scan.py = duplicate/stray-run scan, must.py = mustUse coverage check, packfix.py = my pack edits).

Final state: `author-cores --level A1 --dry` passes with no warnings. `core-fix check` gives 40 passing with 0 errors. The 3 warnings are the pre-existing identical es byGender variants (are-you-a-student, whats-your-job, where-are-you-from). Nothing was written to the DB and nothing was committed.

## Problems found and fixed

### Regression: a role-play target lost its teaching (a1-this-that-these-those)
The author deleted the "mine" claim and changed p1e3 "These bags are mine." to "These bags are very heavy.". But the catalog `targetPhrases`, which is the practice `mustUse` that gets measured, still holds **"these are mine"**. Two scene openings also ask "Are these yours?". After the edit, that target was taught nowhere (dsl rule 4). `must.py` showed it as the only mustUse that was covered before and uncovered after.
- Core: restored the point under p1, worded so that it ties to the form: claim "When the things near you belong to you, say 'these are mine'." Restored p1e3 to "These bags are mine.". The q1 distractor fix ("Those shoes are new.") stays.
- tr and es p1: added a sentence that explains "these are mine" / "mine" before ⟦p1e3⟧.

### Quiz items that duplicated another item or gave the answer away
- **a1-people-in-my-life q3**: the new "He's really kind." was the exact answer to q2 ("He is my brother. ___ really kind."). The stem "Which sentence makes the description stronger?" did not fit either, because all three options contain "really". Changed to "Which sentence is correct?" with "My sister is really kind." / "…really kindly." / "…really a kind.". Updated the tr and es feedback ("he's" → "is").
- **a1-around-my-neighbourhood q3**: the new "The park is not far from my house." tested the same thing as q2 ("The bus stop is not ___ from my flat.") and gave away its answer. Replaced it with the p2 claim that the quiz did not test yet: "It's ten minutes on foot from here." / "on feet" / "in foot". Rewrote the tr and es feedback.
- **a1-my-morning q3**: the new options "After that I have a shower." / "First I have a shower." were the same two sentences as the p1 `sit` drill, and the unit test draws from both pools. Kept the author's idea but used a new sentence: "You have a shower. The next step is to get dressed." → "After that I get dressed." / "First I get dressed." / "After I that get dressed.". Rewrote the tr and es feedback.
- **a1-last-weekend q3**: the stem "Your Sunday **was** quiet and nice" gave away the answer, which tests was vs is/were. Changed it to "You had a quiet, nice Sunday. How do you end your story?". The feedback is unaffected.

### Truncated form
- **a1-what-are-you-doing p3**: "but today I'm taking the bus" is a fragment that starts with "but". It also no longer matched any example once p3e1 changed. Changed it to the full sentence "I usually walk, but today I'm driving.". The 9-word version "…taking the bus." tripped the lint's >8-word form warning. Neither pack references the p3 form, so no pack change was needed.

### Pack rendering defects in points the author rewrote (tr + es)
Refs render inline, so "⟦form⟧ … ⟦example⟧" with the same text is read twice, and a lone "." run after a ref prints "?. ." or "bag. .".
- a1-how-much-is-it p1 (tr, es): the form "How much is it?" and p1e1 "How much is it?" were both referenced, and es had a stray "." too. I dropped the form ref.
- a1-how-old-are-you p1 (tr, es): the same problem with "How old are you?". I dropped the form ref and the stray ".".
- a1-what-does-she-look-like p3 (tr, es): the same problem with "What does she look like?". I dropped the form ref. In es I also wrote a lead-in before p3e2.
- a1-im-not-from-here p2 (tr, es): removed stray "." runs after the refs. The narration fits the new form.
- a1-she-works-at-night p2: in tr, "-es ekleriz: ⟦she watches / he goes / she has⟧" listed "has" as an -es form, so I dropped the form ref and the examples carry it. In es I removed a trailing stray ".".

### Scene wording
- a1-i-wake-up-at-seven everyday persona goal: changed "to compare your two days" (ambiguous, from the character's point of view) to "to compare the two daily routines". Persona goals are not in the packs.

## Checked and found fine
- Sweep A (character gender) across about 40 lessons: every changed objective, scene and persona goal is neutral and still coherent. I found no remaining he/she that refers to the character. The tr scenes were already neutral. The es byGender variants follow the tutor's gender, and the learner is never gendered.
- The core fixes in hello-im, can-you-help-me, how-much-is-it, how-old-are-you, i-love-cooking, im-not-from-here, last-weekend p2, lost-found, on-in-under, one-book-two-books (no fish left anywhere), she-works-at-night, some-bread-any-milk, we-watched-a-film, what-does-she-look-like and at-the-market are all true, natural and backed by examples. The packs describe the new English, and the quiz feedback is aligned to the new options.

## Left as is (pre-existing, outside this change)
- Several untouched points still have the same form+example duplication or stray "." runs: whats-your-job p2, where-are-you-from p2, its-cold-today p1–p3 (es), im-not-from-here p1, last-weekend tr p1, she-works-at-night es p1. `_review/scan.py` lists them. They are cosmetic, and fixing them belongs in a pack-wide pass.
- what-are-you-doing p1 claim "make becomes making" has no example that shows it. The claim and the packs name it inline. This is pre-existing.
- last-weekend: the everyday scene is a colleague at work, and the travel scene is a phone call to a friend. Both are track mismatches that were already there; only the objective pronouns changed.
- Some mustUse targets differ from the core text only in punctuation ("yes I am", "nice to meet you", "this is my" in people-in-my-life). All of this is pre-existing.
- The "siz" in untouched tr text (where-are-you-from, i-dont-drink-coffee scenes, and others) is left for the separate sen pass.
