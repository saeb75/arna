# C1 core fix — report

`author-cores --level C1 --dry` passes, and `core-fix check` gives 30/30 with 0 errors. One warning predates this work: c1-had-it-not-been-for-you es everyday `byGender` has two identical versions, and that pack is untouched.

30 lessons were exported. All tr + es packs were edited where needed; the pack-edit scripts are in `_edits/b1–b6.py`.

Scenes were rewritten in Turkish with informal "sen". In Spanish, both `byGender` versions and the neutral version come from one sentence, and the learner is never gendered.

## Fixes from the core-issues.md notes

| Lesson | Core change | Pack change |
|---|---|---|
| c1-anticipating-objections | everyday goal/objective "her / before she does" → neutral | tr everyday scene (siz → sen); es was already neutral |
| c1-delivering-bad-news | p2 form → "this wasn't an easy decision"; p3 → "I want to be straight with you" | none needed (text already named the full phrases) |
| c1-had-it-not-been-for-you | p1 form → "had it not been for"; p2 "but for your" → "but for" | none needed |
| c1-i-would-if-i-could | p1 form → "I would if I could"; p1 claim 2 now says the pattern works with any auxiliary (covers "She hasn't, but she will."); p2 form → "I'd love to" | none needed (both packs already covered it) |
| c1-idioms-worth-knowing | p3 form → "off the top of my head" | none needed |
| c1-institutional-language | everyday scene: regulator → letting agent (deposit); travel scene: housing officer → airline claims officer (cancelled flight) | tr + es both scenes |
| c1-it-is-precisely-this-that | travel scene: academic paper → fellow traveller changing the wrong part of tomorrow's plan | tr + es travel |
| c1-it-was-agreed-that | everyday scene: committee chair → residents' association chair; travel scene: compliance officer → tour group leader writing the group's summary | tr + es |
| c1-negotiating-position | p1 form → "there's room on price"; p2 → "that's not something we can move on" | es p1 redundant "como el precio" removed |
| c1-not-that-id-mind | p1 form → "not that I'd mind"; p2e1 → "It wasn't worse. If anything, it was better." and the p2 claim quotes this example | es p2: the inline duplicate quote is gone, the claim now runs through the example |
| c1-on-the-assumption-that | p1 form → "on the assumption that"; p3 → "starting from the idea that"; travel scene: academic → fellow traveller doubting your one-day mountain route | es: removed "seguido de «that»" / "y «that»"; tr + es travel |
| c1-pacing-a-story | p1 form → "for weeks nothing happened"; p2 → "and then, out of nowhere"; p2e2 and its `lc` drill get commas | none needed |
| c1-presenting-to-a-board | p1 claim now covers "begin by..." and "begin with..."; p2 form → "turning to the second point"; everyday scene: board chair → residents' association (solar panels, 3 minutes); travel scene: funding panel → briefing your own tour group | tr p1 ("followed by a noun" line) and es p1 ("by" o "with"); tr + es scenes |
| c1-retelling-for-effect | p1 form → "the short version is" | none needed |
| c1-should-you-require-assistance | p3 form → "were you to"; p3e2 → "Were you to change your plans, please let us know."; everyday scene: customer service manager → neighbour writing a water-cut notice for the building | tr p3 ("another subject" line → plans-change line); es p3 duplicate "«were you to», como en" removed; tr + es everyday |
| c1-supposing-that-were-true | p1 form → "supposing that were true"; travel scene: seminar → fellow traveller with a border-closing rumour | es: removed "seguido de «true»"; tr + es travel |
| c1-sustaining-a-long-turn | p3 form → "coming back to my second point" | es p3 redundant clause removed |
| c1-the-committee-recommends | p1 form → "it is recommended that"; p3e2 → "Careful consideration was given to the costs." (contains the form); everyday: committee secretary → residents' association letter to the building owner (broken lift); travel: legal officer → tour group writing recommendations to the tour company | es p1: removed ", seguida de «that»,"; tr + es scenes |
| c1-were-i-to-suggest | p2 form → "were it not for" (the "were it not so late" claim and example stay); everyday: formal meeting → residents' association chair; travel: vague official → airline duty manager after a cancellation | es p2: "seguido de «for»" removed, and the "so late" line now reads "Sin «for», la misma inversión…"; tr + es scenes |
| c1-what-not-to-say | p2 form → "that could be taken as"; p3 → "it's safer to say"; everyday "her landlord" ×3 / travel "cost her" → neutral | tr everyday + travel (siz → sen); es was already gendered correctly |
| c1-a-subject-you-know-nothing-about | p2 form → "correct me if I'm wrong"; p3 → "from what little I know" | none needed |
| c1-a-formal-complaint | p2 form → "I would draw your attention to" and p2e2 gets "your"; p3 → "I trust this will be resolved"; travel: generic ombudsman → travel ombudsman (package holiday) | tr + es travel |
| c1-imply-and-infer | travel objective "her reading" → "the guide's reading" | none needed (both already neutral) |

## Extra sweeps

**Sweep A: scenes that don't fit their track**
- c1-driving-a-point-home travel: journalist → car-hire agent misreading your damage dispute.
- c1-its-time-you-decided travel: family member → travel companion putting off booking the last train home. The core-issues note flags only the setting.
- c1-a-thought-experiment travel: academic contact → fellow traveller on a long bus ride.

**Sweep A: gendered pronouns**
- All C1 scenes were scanned. Every pronoun that refers to the character was fixed (see above).
- Remaining he/she in openings refer to third parties (a boss, a colleague, a student), so they were left.
- No gendered nouns (sister, husband…) were found.

**Sweep B: forms**
- Also fixed, though not listed in core-issues.md: "where would that leave" → "+ us" and "let me come back" → "+ to you" (saying-no), and "we're running short" → "we're running short of time".
- For the chairing change, p3e2 and its speak card now include "of time".
- es packs where the form ref was followed by "seguido de «X»" were cleaned (see the table).

## Skipped notes, with reasons

- **c1-its-time-you-decided "focus names suppose"**: focus is catalog data, which is out of scope. Adding "suppose" would need its own claim, example and drills inside a point labelled "I'd rather you", which would create a new claim/form mismatch. The quiz q2 "missing" was a dump artefact: q2 is a fill item.
- **c1-between-the-lines "what she really meant"**: the note itself calls it harmless. It is the learner's phrase about a third person, not about the character.
- **c1-not-that-id-mind**: only the p2 example note was applied. p1e2 "Not that I'd blame him" stays under the form "not that I'd mind", because the claim is about the afterthought pattern.
- **Lead-in chunks kept on purpose**: "given that", "I could live with", "what if we both", "taking as given", "it was agreed", "and he goes", "casually it's just". These are complete lead-ins a learner says before a complement, not cut-off idioms.
- **c1-should-you-require-assistance travel (consulate officer)**: kept. A visa/consulate setting is already travel.
- **Pre-existing Turkish "siz" in untouched teach-point text** (e.g. retelling, chairing p3): out of scope. Only the scenes I rewrote were moved to "sen".
