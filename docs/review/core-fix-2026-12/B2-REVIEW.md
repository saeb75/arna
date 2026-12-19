# B2 independent review

I read all 39 changed lessons: the core diff (forms, claims, examples, quiz) and the changed scenes. Each lesson had a tr and an es pack. I diffed every pack against the DB original (re-exported read-only to `_review/orig`), and read each changed run with the refs expanded against newCore.

Helper scripts are in `_review/`: `show.py` for the diff and render, `full.py` for the full core dump, `inline.py`, and `toref.py`.

## Core fixes (authored TS)

| Lesson | Problem | Change |
|---|---|---|
| b2-rumour-has-it q3 | Distractor `rumour has it` can also come at the end of a claim ("He's leaving, rumour has it"), so the item had two defensible answers. | Option changed to `rumour has it that`, which can only come first. es feedback q3[1] updated to match. |
| b2-despite-being-tired q3 | New stem "Which sentence uses a full clause with a subject and a verb?" is true of all three options, because each has "he changed his mind". | Stem changed to "In which sentence is the first part a full clause with a subject and a verb?". Existing tr and es feedback still fits. |
| b2-i-regret-to-tell-you p1 | Claim 2 named `regret informing`, but the new example is "I regret telling her about it." | Claim changed to "'Regret' plus -ing is different: it regrets something you already said or did." Both packs already explain it as regret + -ing. |

## Pack fixes

- **es, own form named inline instead of by ref.** These forms used to be truncated, so the old pack quoted the full phrase inline. The forms are now complete, so the inline «…» became a `core_ref` (shown highlighted, read in English). Affected:
  - an-alternative-life p1
  - it-was-meant-to-be p3
  - its-bound-to-happen p3
  - looking-back p3
  - love-it-or-hate-it-tech p3
  - pros-and-cons p2
  - the-turning-point p1
  - was-it-worth-it p1
  - where-do-you-stand p1
  - whereas-i-prefer-quiet p3
  - would-you-be-so-kind p3
  - whereas-i-prefer-quiet p2: the mention of «whereas» is now a ref to p1.
- **tr whereas-i-prefer-quiet p2.** Bare inline "whereas" is now a ref to p1.
- **tr it-might-have-been-worse p3.** The text named `could've` but never said what it shortens. "Could of" was only hinted at ("written with a different word"). It now names “could have” and says “could of” is never written that way.
- **tr + es i-had-my-hair-cut p3.** The new form ref and the p3e1 ref sat next to each other with nothing between them. Added "Başka bir örnek:" / "Otro ejemplo:" between them.

## Verified, no change needed

- I checked every other author claim in REPORT.md, and they hold.
- **Scene rewrites:** if-i-had-known, i-should-have-listened, what-id-do-differently, we-got-the-roof-fixed, built-in-1920, reading-the-signs.
  - Every character is gender-neutral.
  - Each setting fits its track.
  - Each opening line now matches the scene.
  - The es byGender variants follow the tutor's gender and never gender the learner.
- **Quiz feedback** matches the new options in remember-to-do q1 and rumour-has-it q3. For what-i-need-is-time q3, the stem "delays the key point to the end" matches the p1 claim wording.
- **Drills:** none tests anything the core no longer teaches, and none duplicates a changed quiz item in a way that breaks a rule.

## Deliberately left

- **i-am-writing-to-enquire p1.** The form is now `I am writing to enquire about`, but p1e2 ("I am writing to confirm our order") and an arrange drill use other purpose verbs. The example still teaches the frame, so I left it.
- **same-thing-two-ways forms.** `formally you'd say` and `but you'd tell a friend` are near-meta frames. The author kept them because the drills use them as sentences learners actually say, so they stay. This needs a human call only if those frames should be phased out across levels.
- **sorting-out-the-house p2.** The form `We'd like to get it done` is not itself an example sentence. It is a real phrase and the mix drill uses "get it redone", so it is fine.
- **Other inline «…» English in the es packs.** These are secondary mentions such as «still», «worth doing» and «looking back» inside p3. They are pre-existing style and were not converted.
- **Pre-existing es byGender warnings.** In would-you-be-so-kind (everyday) and wrapping-up-a-discussion (travel), both gender versions are identical. This is a warning only and I did not touch it.
- **tr "siz" in untouched text.** Out of scope, as the brief says.

## Final check

- `core-fix export` was re-run.
- `author-cores --level B2 --dry`: 78/78 authored, no lint errors.
- `core-fix check`: **39 passed, 0 errors**, with only the two pre-existing byGender warnings above.
