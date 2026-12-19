# C1 review

I read all 30 exported lessons: every changed point (form, claims, examples, drills, quiz) and every changed scene, with tr + es runs expanded against the new English. Helper scripts: `_review/dump.py` (review dump) and `_review/fix.py` (pack edits).

## Core problems fixed (`apps/backend/scripts/authored/c1-u1-4.ts`)

| Lesson | Problem | Change |
|---|---|---|
| c1-the-committee-recommends | The author replaced p3e2 "Implementation will follow approval." but left quiz q2 "___ will follow approval. (implement)". The quiz now tested a nominalisation the lesson no longer shows. | q2 is now "___ was given to the safety concerns. (consider)" → Consideration. It is a fill_blank, so no quizFeedback is needed. |
| c1-should-you-require-assistance | Same thing: p3e2 "Were the situation to change…" was replaced, but quiz q2 still asked "___ the situation to change, we would review it." The p3 form is now "were you to", so a non-"you" subject is untaught. | q2 is now "___ you to miss the deadline, please contact us. (be)" → Were. |
| c1-supposing-that-were-true (travel) | The new opening, "…where would that leave us?", uses the target phrase of the next lesson (c1-a-thought-experiment p3). That breaks dsl rule 4. | Opening is now "…You doubt it, but what if I'm right?" (it invites "Supposing that were true…"). |
| c1-a-thought-experiment (travel) | The opening was an imperative with a question mark ("Give me … take me through it?"). | Changed to "Can you give me an impossible what-if and take me through it?" |
| c1-presenting-to-a-board (travel) | The learner was the tour group's guide, which is a work role, not travel. | The learner is now travelling with friends and presents tomorrow's plan; the role is "a friend in your travel group" and the mood is curious. The opening is unchanged. |
| c1-its-time-you-decided (travel) | The persona goal "to be pushed into booking without a fight" was the learner's goal, not the character's. | Changed to "to put off booking without an argument". |
| Residents' association repetition | Unit 4 had four of six lessons set in the residents' association or building (committee-recommends, it-was-agreed, should-you-require, presenting-to-a-board), plus were-i-to-suggest in unit 2. Unit 8 already has two residents' meetings. | were-i-to-suggest everyday → the chair of your sports club (spare money, annual meeting). committee-recommends everyday → a cycling club writing to the town council about a dangerous junction. it-was-agreed everyday → the community garden coordinator (delay building the new shed). Kept: presenting-to-a-board (solar panels fits best) and should-you-require (a water-cut notice, which is a different setting). |

## Pack fixes (tr + es)

- The scenes above were rewritten in tr and es (es as neutral + male/female from one sentence; the learner is never gendered).
- presenting-to-a-board tr: the everyday role is now "site yönetim kurulu başkanı", replacing the unnatural "site sakinleri derneği". tr p1 now names «by» vs «with», which the new claim teaches.
- i-would-if-i-could tr p1: added that the rule works with any auxiliary (the new claim 2); before, it only came through the example.
- were-i-to-suggest tr p2: it did not say that "for" drops in "were it not so late"; it now does.
- committee-recommends tr p3: "Eylemi doğrudan ifade etmek daha kısa…" was followed by the nominalised example, which read as a contradiction. It now names «we considered» as the shorter version.

## Verified, no change needed

- Every new form is a complete phrase and appears in at least one example or claim. Pack runs describe the new forms, and no old truncated wording remains in tr/es.
- The drills on changed points (pacing commas, chairing "of time", formal-complaint "your", negotiating, not-that-id-mind, had-it-not-been, i-would) agree with the new forms. Each still has one correct option.
- quizFeedback: no mcq option changed in any C1 lesson.
- Gendered character pronouns: none remain. es byGender variants follow the tutor; the learner is never gendered.

## Left on purpose

- Pre-existing "siz" in untouched teach-point text (e.g. formal-complaint, chairing, presenting p1). That is a separate pass.
- negotiating-position p1: the form is "there's room on price" but p1e1 is "There's room on the timeline." The claim is about naming one item, so the variation helps.
- the-detail-that-matters p2: the form "I'll spare you the details" does not appear verbatim in either example ("the paperwork", "the three hours"). The pattern is clear, so I left it.
- imply-and-infer tr travel userGoal is in infinitive form ("ayırmak"). That text is untouched.
- The pre-existing warning on c1-had-it-not-been-for-you es everyday (byGender has two identical versions).

## Checks

- `core-fix export --level C1`: 30 lessons re-exported.
- `author-cores --level C1 --dry`: passes (66/66 authored, no errors).
- `core-fix check`: 30 passed, 0 errors, plus 1 old warning (above).
