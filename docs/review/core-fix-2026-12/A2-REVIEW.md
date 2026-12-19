# A2 review: core fixes + tr/es packs

Read all 36 changed lessons: core diffs, new points/quiz, changed scenes, and both packs with refs expanded against the new core (`_review/render.py` → `_review/all.txt`). The drills were checked against the claims that were removed.

## Fixed: core (authored TS)

1. **a2-what-do-you-think, quiz q3.** The correct option "I'm not sure about that." was no longer taught: the author had removed "I'm not sure" from the p3 claims. It is now "I don't agree with that, I'm afraid.", which follows the p3 claim and is not a drill string (the drill already uses "I see what you mean, but I don't agree."). The tr/es q3 feedback still fits as written.
2. **a2-ill-get-it, p3.** The claim "'Don't worry' and 'leave it to me' both sound friendly" had no example for "leave it to me". Added p3e3 "Leave it to me, I'll call them." and referenced it in the tr and es p3.
3. **a2-something-anything-nothing, p1.** The claim "'Something' is used in positive sentences and in offers" contradicted the new p2e1 "Would you like anything else?", which is an offer with *anything*. Changed it to "…in positive sentences." and dropped "tekliflerde" / "en ofrecimientos" from the tr and es p1. No drill tested something-in-offers.

## Fixed: packs (unnamed English / vague circumlocutions)

- **a2-as-soon-as-i-arrive.** tr p3 now names *until* and *will* (it was "o ana kadar anlamı veren bağlantı"). tr q1 and q3 feedback now say *will* (and *I'll* / *won't*) instead of "gelecek zaman yardımcı fiili".
- **a2-i-think-it-will-rain.** tr p1 and p2 now name *will*, *I think* and *probably* (they were "yardımcı sözcük" and "olasılık bildiren sözcük"). tr q1 feedback now names *will* / *to* / *be*.
- **a2-tomorrow-next-week.** tr and es p2 now name *in ten minutes*. tr and es p3 now name *at the end of the month* (es had "la expresión del segundo ejemplo").
- **a2-what-do-you-think.** tr p1 was vague and put the positive example after a sentence about negatives. It now names *I think not* / *I don't think so*.
- **a2-what-were-you-doing.** tr p1 and p3 now name *did* (they were "başka bir geçmiş zaman yardımcı fiili").
- **a2-how-long-how-far.** tr p1 now names *it takes*.
- **a2-i-came-here-to-learn.** tr p2 started with the ref and ran straight into "in order to, …". It now has a lead-in.
- **a2-whats-the-matter.** tr p2 now names *hurts*, *I have a* and *I have a headache*. It is a siz pack, so the text stays in siz.
- **a2-i-prefer-this-one.** tr p1 and p3 now name *to* / *than* (they were "karşılaştırma edatı" and "mastar işareti"). It is a siz pack, and these sentences have no address form.

## Verified, no change needed

All the author's REPORT claims hold: forms are now real phrases, the new examples match the claims, quiz distractors are clearly wrong, and the scene genders are neutral. The es byGender variants follow the tutor and never gender the learner.

The tr personaRole capitalisation varies between packs, but it is consistent within each pack, so I left it.

## Left deliberately (human may want to look)

- **a2-absolutely-freezing, q1.** The new distractors ("absolute freezing", "absolutely freeze") are correct as a quiz, but they now test adverb/verb form rather than the lesson's core point ("very freezing" is not used). The old item tested the taught claim more directly. I kept the author's version, since it follows the core-issues note.
- **a2-you-should-rest, travel scene.** A doctor asking the patient what advice to give their travel companion is coherent but a little contrived. It is better than the old version, where the roles were inverted, so I left it.
- **a2-it-happened-while, p2 form "when and while".** This is a two-word list rather than a sentence. It is acceptable, and I left it as the author decided.
- **a2-whats-the-matter, p2.** "I have a headache" appears only in a claim and a match drill, not in an example. This predates the edit, so the core is unchanged; the tr text now names it.
- Pre-existing "siz" in untouched tr text (been-or-gone, i-came-here-to-learn q3, etc.) was not converted.
- The lint warning "a2-what-do-you-think es travel byGender identical" predates this review.

## Final check

- `author-cores --level A2 --dry`: passes.
- `core-fix check`: 36 passed · 0 errors (the one warning above).
