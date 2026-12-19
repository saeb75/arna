# A1 core fix — report

Status: `author-cores --level A1 --dry` passes. `core-fix check` gives 40/40 passing with 0 errors. The 3 warnings are pre-existing ones: identical es byGender variants in a1-are-you-a-student, a1-whats-your-job and a1-where-are-you-from.

`a1-what-time-is-it` was already applied. Its files are moved to `_applied/` so that `apply` does not trip over them: the DB core no longer matches that old export.

Nothing was written to the DB.

## Core fixes from core-issues.md (19 lessons, 22 notes fixed, 0 skipped)

| Lesson | Core change | Pack change (tr + es) |
|---|---|---|
| a1-around-my-neighbourhood | quiz q3 tested there is/are, which the lesson does not teach. Replaced with "The park is not far from my house." against the distractors "far of" and "far my house". | q3 feedback rewritten |
| a1-can-you-help-me | p3 form "Of course / Sorry, I can't" → "Of course!". Refusal stays in claims and p3e2. | tr p3 now names Of course / Sure / Sorry, I can't. es was already fine. |
| a1-hello-im | Work scene no longer names David or says "he": "your new colleague… they stop by your desk". | tr scenario: "David'ın" → "Yeni iş arkadaşının". es scenario: neutral text plus byGender male/female. |
| a1-how-much-is-it | p1 examples → "How much is it?" / "How much are they?" / "How much does it cost?". Every claim now has an example. | tr and es p1 rewritten with refs |
| a1-how-old-are-you | p2 form "numbers up to one hundred" → "twenty-one, forty-six, one hundred". p1e3 → "She's ten, and her brother is eight." to show the bare number. | tr p1 and p2 rewritten (names years / years old and the tens). es p1 rewritten. |
| a1-i-love-cooking | p1 claim 1 reordered: like/love/hate first, enjoy second | no change needed |
| a1-im-not-from-here | p2 form "No, but..." → "No, it isn't. It's her bag." | existing narration fits as is |
| a1-last-weekend | p2 form → "and then". The opinion stays in p2e2. q3 now tests the opinion: "It was really relaxing." vs is/were. | tr p2 + q3 feedback, es q3 feedback |
| a1-lost-found | q1 distractor "loosed" → "losted" | q1 feedback |
| a1-my-morning | q3 tested "usually" position. Now "After that I have a shower." vs "First…" / "After I that…". | q3 feedback |
| a1-on-in-under | p2e3 added: "The bus stop is in front of the bank." | tr p2 and es p2 add p2e3 |
| a1-one-book-two-books | p1 form "-s and -es" → "two books, three boxes". Dropped the "one fish, two fish" claim, which had no example and no drill. | tr p1 and p2 now name -s/-es/-ies and men/women/children/people. es p2 drops the fish sentence. |
| a1-people-in-my-life | q3 tested a "Nice to meet you" reaction, which is not taught. Now "He's really kind." vs "really kindly" / "really a kind". | q3 feedback |
| a1-she-works-at-night | p2 form "-es and has" → "she watches / he goes / she has". p2e3 added: "He goes to the gym and she does yoga." | tr p2 and es p2 |
| a1-some-bread-any-milk | p3 form "countable and uncountable" → "a bottle of water". p2e3 added: "Would you like some tea?" for the offers claim tested in quiz q1. | tr p2 and p3 (the old p3 sentence broke with the new form), es p2 |
| a1-this-that-these-those | Dropped the "mine" claim from p1. p1e3 → "These bags are very heavy." q1 distractor → "Those shoes are new." (one error, distance only). | tr and es p1, q1 feedback |
| a1-what-are-you-doing | p1 form "am / is / are + verb-ing" → "I'm working / she's cooking". p3 form "now versus every day" → "but today I'm taking the bus". p3e1 → "I usually work at home, but I'm working at the office today." to match the claim. | tr p1 and p3, es p1 |
| a1-what-does-she-look-like | p3e3 added: "What is she like? She's really friendly." (the personality contrast). q1 distractor "She has got green eyes are." → "She have green eyes." | tr p3 and es p3, q1 feedback |
| a1-whats-your-job / a1-where-are-you-from | Scene objectives no longer use her/his/hers (see sweep A) | already neutral |

## Sweep B: meta or truncated forms not in the list

- a1-at-the-market p2: "how much is" → "How much is that altogether?". tr and es p2 no longer reference the form; they use the examples.
- a1-we-watched-a-film p1: "verb + -ed" → "we watched / she worked". tr p1 now names -ed / -d and the verbs; es p1 updated.

Left as they are: word-list forms such as "a / an", "this / these" and "on / in / under". These are real words the learner says, not descriptions.

## Sweep A: character gender in scenes (72 edits across about 40 lessons)

Every he/she/his/her/him/hers that refers to the character the tutor plays is now neutral. Examples:
- "a neighbour with her hands full" → "a neighbour carrying heavy shopping bags"
- "a flatmate who has lost her phone" → "a flatmate looking for a lost phone"
- "Correct him politely" → "Correct your colleague politely"
- "the examiner asks you to interview her" → "…to ask the questions"
- "to learn about his new students" → "…the new students"

Pronouns for third parties stay as they are (cousin, brother, mother, the visitor, people in photos). Character names, including Mr./Ms. titles, are unchanged because the server swaps the exact name. No track or role mismatches were found in A1.

Packs: the tr and es scene translations were already neutral, or had es byGender. The only exception was the David scenario above. The other scene-only lessons pass check with unchanged packs.

## For the parent

- Several A1 Turkish packs still use "siz" (for example a1-lost-found: "Kaybettiğiniz"). I did not convert them, because the sen pass is planned separately. All new Turkish text I wrote uses "sen".
- The shared helper files `corefix/packedit.py` and `corefix/view.py` were overwritten by another level's fork while I was working. My later tools live in `A1/_t/`. My first batch of pack edits was verified after the overwrite and is intact.
