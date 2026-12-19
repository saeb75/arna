# C2 review (independent)

Read all 46 changed lessons. For each one I read the new core with refs expanded, the quiz (old and new), every changed scene (old and new), and the tr and es packs diffed against the live DB packs. I took the DB packs read-only into `_review/old/` so I could see exactly what the author changed. Helpers are in `_review/` (`view.py`, `dup.py`, `all.txt`).

The author's REPORT.md claims hold up. All 70 form labels are now real phrases the learner would say, and every claim is visible in its form or examples. All 7 changed quiz items have one defensible answer and test a taught claim, and their tr/es feedback lines follow the new options in order. The 9 rewritten travel scenes fit the travel track, keep the character's gender neutral, and their openings still fit. The es byGender variants follow the tutor's gender and never gender the learner.

## Problems found and fixed

### Core (authored TS)
1. **c2-structure-of-a-long-story, mix `pairs` drill** (c2-u4-6.ts). The match pair was still `["But first you", "need one detail."]`, which rebuilds the truncated sentence the author removed from p2e2. The match no longer showed the taught form `but first you need to know ...`. I changed it to `"need to know one detail."`, and no pair is now valid crosswise.
2. **c2-the-language-of-leadership, travel scene role** (c2-u7-9.ts). The author changed the role to "a hiking group you are leading", so one character played a whole group, while the new tr/es packs already say "a member" (`grubundan biri`, `un/una integrante`). I changed the English to "a member of the hiking group you are leading". The opening "What exactly do you need from us?" still fits.

### Packs
3. **c2-being-interviewed tr p2.** The form was written into the l1 text as literal English (`'I suppose the honest answer is' kalıbı`) instead of a ref. This was already in the old pack, but it is the point whose form this fix completed. I replaced it with `core_ref p2` + "kalıbı, …".
4. **c2-being-interviewed tr travel scenario.** "Seyahatle geçen bir yılın hakkındaki kayıtlı bir sohbette…" was ungrammatical. It is now "Seyahatle geçirdiğin yıl üzerine kaydedilen bir sohbette zor bir soruya gelindi."
5. **c2-concession-as-strategy tr p2.** Same literal-English problem as item 3 (`'You're right about' kalıbı`), also already in the old pack. I replaced it with `core_ref p2`, since the form `you're right about ...` now renders correctly.

## Checked and deliberately left alone
- **The form is the same sentence as an example, so it is read twice.** The new forms cause this in: banter p2 (es), briefing p1 (es), defining p3 (es), devils-advocate p2 (es), digression p1 (es), trading p2 (tr+es). The same pattern was already in about 25 untouched points (for example briefing es p2/p3 and digression p2/p3). It is an established style of the corpus, so I did not fix it piecemeal.
- **trading p1 `if you can ..., we can ...`.** The example p1e2 "If you can do that, we have a deal." does not use "we can". It is still a conditional trade said in one breath and is good English, so I left it, and the speak card along with it.
- **briefing.** The listen-choose audio and the correct chat option are now the same sentence ("Three things you need to know, then questions."). That is redundant but not wrong.
- **public-speaking travel.** The new scene is a farewell dinner. "Thank you for having me" is a little odd from a group member, but still natural when you have been asked to say a few words. I kept it; the old "small event" would not have been a travel scene.
- **pitching-an-idea q1.** The distractor "It makes it more polite" is unchanged from the old quiz and I left it.

## Needs a human decision
- **The role-play target list still shows the truncated catalog phrases.** `practice.mustUse` comes from the catalog `targetPhrases`, which this fix did not touch: "I suppose the honest", "thank you for having", "what I'm asking of", "three things you need", "I want to leave you", "not bad for" and others. Matching still works because they are substrings of the full phrases. But the mobile target list shows these labels, which disagree with the completed forms. Fixing this is a catalog change (lint + seed) and is outside this pass.
- **Character names with Mr./Ms.** The author's note is right: "Mr. Dunne" (faint-praise work) and "Mr. Takahashi" (leadership work, who still plays "your team") carry a gender. I left them as instructed.

## Final checks
- `core-fix export --level C2` was re-run: 46 lessons.
- `author-cores --level C2 --dry` is clean: 65 lessons; only `zz-test-lesson` is unwritten, as before.
- `core-fix check`: **46 passed, 0 errors.** The only 2 warnings are old ones (es everyday byGender has two identical versions in a-conversation-that-matters and interviewing-someone).

Process note: the read-only DB dump script briefly sat in `apps/backend/scripts/` so its imports would resolve. It was deleted right after it ran. Nothing was written to the DB, nothing was applied, nothing was committed.
