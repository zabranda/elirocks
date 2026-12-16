# JPZ trénink – data formats (app version 1.7.0)

Two contracts live here:

1. **`trenink/trenink.js`** – personal training data that Anna writes and pushes; the app (Elena's "Trénink" section) loads it.
2. **Results block** – what the "Odeslat Anně" button puts into an email to `analyticka@agentmail.to`; Anna parses it. Since app 1.3.0 this e-mail is only the fallback: when Elena is logged in the same data goes to Supabase (see §5).

Live site: https://zabranda.github.io/elirocks/ (GitHub Pages serves the repo root; a push goes live in about 1 minute).
Repo: `zabranda/elirocks`, branch `main`. Source of the page: `/workspace/cermat/app_build/` (`template.html` + `build_html.py --site`).
**To change training you only edit `trenink/trenink.js` (and add images) and push – no rebuild needed.**

---------------------------------------------------------------------

## 1. `trenink/trenink.js`

Must be a plain JS file that assigns one global (JSON-compatible object literal, UTF-8):

```js
window.ELENA_TRENINK = {
  "updated": "2026-12-05",        // free text/ISO date, shown to Elena
  "note": "Zaměřili jsme se na procenta.",  // shown at top of Trénink (supports **bold**, \n)
  "items": [ ... ],
  "explanations": [ ... ]
};
```

The empty initial state is `items: []`, `explanations: []` (app shows "Žádný trénink zatím…").
The file is loaded with a cache-busting query (`?t=timestamp`) every time the app starts, so a push is visible after a page reload.
Elena's progress/answers are in her browser's localStorage; training attempts keep a **snapshot** of each item, so editing/removing items later does not break old results.

Text fields (`text`, `title`, `label`, `solution`, `steps[]`, `note`, ...) are plain text: HTML is escaped, `**bold**` → bold, `\n` → line break. No LaTeX; write fractions like `3/4`, powers like `x²`, use unicode `−`, `·`, `√`.
Images (`image`, `stim_image`, `explanation.image`) are paths relative to the site root, e.g. `"trenink/img/t-m-001.png"` (put the file in the repo). Optional on every item.

### 1.1 Item (`items[]`)

| field | req | meaning |
|---|---|---|
| `id` | yes | unique string, **must not equal a Cermat id** (`M-2026-A-05`, `CJ-…`). Convention `T-M-001`, `T-CJ-001`. Used as key in results. Never reuse an id for a different task. |
| `subj` | yes | `"M"` (matematika) or `"CJ"` (čeština) |
| `kind` | yes | `mc`, `tf`, `match`, `order`, `open`, `num`, `text`, `errlist`, `manual` (see 1.2) |
| `text` | yes | task text shown to Elena |
| `skill` | recommended | skill id from the list in 1.6 (inherited from `source_item` when omitted) |
| `source_item` | recommended | id of the Cermat item this one twins, e.g. `"M-2026-A-05"`. Enables: skill/area inheritance, comparison with gymnazisté (`pctAll`), the "Procvičit podobnou úlohu" button on that missed Cermat item. Warning (not error) if the id is unknown. |
| `title` | no | short heading |
| `points` | no | total points (defaults described per kind) |
| `image` | no | image under the task text |
| `stim_text` / `stim_image` | no | shared stimulus (text of passage / image) shown above the task |
| `options` | mc/match/order | array `["a","b","c"]` (→ letters A,B,C…) or object `{"A":"…","B":"…"}` |
| `explanation` | no | inline explanation: a string, or `{title, steps:[…], text, image}` (shown after answering, see 1.4) |
| `explanation_id` | no | id of an entry in top-level `explanations` |
| `solution` | no | text shown as the solution (`manual`) |
| `pct_gy4` | no | % of gymnazisté who solve it (number), optional info |

### 1.2 Kinds (shorthand forms)

All score exactly like the Cermat items in the main app. Auto-scored kinds are scored immediately; `manual` is scored by the parent (0..max buttons in the feedback view and "Pro rodiče" review).

* **`mc`** – `options` + `answer: "B"` (letter), `points` default 1.
  `{"id":"T-M-001","subj":"M","kind":"mc","skill":"M-A2","source_item":"M-2026-A-05","text":"…","options":["2 000 Kč","3 000 Kč"],"answer":"B","points":2}`
* **`tf`** – `statements:[{text, answer:"ANO"|"NE"|true|false}, …]`. Default points: 3 statements→4, 4→2, otherwise n. Default scoring rule: all correct = `points`; for n≥3 exactly one mistake = `floor(points/2)`, otherwise 0; 3 st./4 pts → {3:4, 2:2}, 4 st./2 pts → {4:2, 3:1} (as in Cermat). Override with `rule` (see below).
* **`match`** – `options` object/array, `rows:[{text, answer:"B"}, …]`, `points` default = number of rows; default rule: k correct rows → `floor(points·k/n)`.
* **`order`** – like `match` but full points only if **all** rows correct.
* **`num`** – numeric answer: `answer: "3/4"` or `12.5` or `"3 600"`; optional `unit` (`"Kč"`), `tol` (absolute tolerance). A fraction answer (`"a/b"`) requires the reduced form (equal value but not reduced is wrong) unless `allow_unreduced: true`. Accepts `,` or `.` decimals, thousand spaces, mixed numbers `2 1/2`. `points` default 1.
* **`text`** – short text; `answer: "mladých"`, optional `alts: ["mladych", …]` (compared case-insensitively, whitespace-collapsed, ignoring quotes and `. ! ? ;`; **diacritics matter** – spelling is the point; also accepted: variants separated by `/` or `nebo` inside `answer`, and the text without a `(…)` part). `points` default 1.
* **`errlist`** – list the wrongly written words: `answers: ["vísce","mokré"]`; `points` = max; each missed or extra word costs 1 point (min 0); order irrelevant; Elena types words separated by commas/semicolons/new lines (case-insensitive).
* **`manual`** – open task scored by parent: `solution` (text shown to the parent), `points`. Not auto-scored; counted as pending until the parent enters points.
* **`open`** – several parts, each with its own type: `subs:[{label, answer|answers|alts, unit, tol, points, type?, solution?}, …]`. The type of a sub is inferred: has `answers` list → errlist; no `answer` → manual; numeric-looking answer → num; otherwise text (set `type` explicitly to override). Total points = sum of sub points (a warning is logged if `points` disagrees; the sum wins).
* `num/text/errlist/manual` with a single answer can be used directly (no `subs`), as in the first examples.

**Explicit form** (full control, same structure as Cermat items): instead of the shorthand give `parts:[…]` plus `kind` and optional `rule`:

```json
{"id":"T-M-009","subj":"M","kind":"open","text":"…","points":3,
 "parts":[{"id":"1","type":"num","key":"12","max":1,"unit":"cm","tol":0.1},
          {"id":"2","type":"text","key":"Praha","alts":["praha"],"max":1},
          {"id":"3","type":"manual","keytxt":"řešení pro rodiče","max":1}]}
```
Part types: `mc`/`letter` (`key` = letter, `opts` default A–D or the letters of `options`), `tf` (`key` ANO/NE), `num` (`key`, `tol`, `unit`, `frac:[a,b]`, `allow_unreduced`), `text` (`key`, `alts`), `errlist` (`key` = array), `manual` (`keytxt`). `label` = per-part prompt, `max` = points (mc/open kinds; for tf/match/order parts scoring comes from `rule`).
`rule` = object `{ "<number of correct parts>": points, … }` – **exact lookup** by the count of correct parts; a count that is not a key scores 0 (so list every count you want to award). Example `{"3":4,"2":2}` = 3 correct → 4 b., 2 correct → 2 b., else 0. (`order` ignores `rule`: all rows correct = `points`, else 0.)

### 1.3 Validation

On load the app validates every item; invalid items are **skipped** and the problems are listed in a "Technické hlášení (pro rodiče)" box at the bottom of the Trénink page (no box = no warnings). Warnings: missing `id`/`subj`/`kind`/answers, duplicate id, id equal to a Cermat id, unknown part `type`, non-numeric `num` answer, bad `tf`/`match` answers, `source_item`/`for_item` not found (item/explanation is kept), points mismatch in `open`.
Check before pushing: serve the folder locally (section 4) or run `#traintest` headlessly; it prints `INFO items=N explanations=M warnings=[...]` – `warnings` must be `[]`.

### 1.4 Explanations (`explanations[]` and `item.explanation`)

```json
{"id":"E-001",                   // unique, optional if for_item given
 "for_item":"M-2026-A-05",       // Cermat item id OR training item id (required unless referenced by explanation_id)
 "title":"Procenta – sleva",
 "steps":["25 % ze 4 000 je 1 000.","4 000 − 1 000 = 3 000."],   // numbered list, step by step
 "text":"Závěrečná poznámka / tip.",                                // optional
 "image":"trenink/img/e-001.png"}                                    // optional
```
Where shown:
* `for_item` = a **training item**: in the feedback right after Elena answers it (and in training results).
* `for_item` = a **Cermat item**: in the feedback view of that item, in the review of missed items on the results page, and in the missed-items list, whenever Elena got that Cermat item wrong/partly wrong.
* Several explanations for one item are all shown. `item.explanation` / `explanation_id` are shown too.
Anna's usual twin workflow: add `T-…` items with `source_item`, and an explanation with `for_item` = the Cermat id (what to learn) and/or inline `explanation` on the twin.

### 1.5 Behaviour of the Trénink section

* The "Trénink" page shows `updated` + `note`, per subject a table of items (title, skill name, points, status "nová" / "hotovo" / "zkusit znovu" derived from Elena's attempts; "hotovo" = full points in at least one attempt), buttons **Spustit trénink (n)** (only items not yet fully correct) and **Všechny znovu**, and a "Vysvětlení k úlohám" card listing all `explanations`.
* A training attempt is stored like any attempt with `type:"trenink"` (split into parts of about 10 (M) / 11 (CJ) items); feedback after each item (key + explanation), results page with points and per-skill summary, and the same **Odeslat Anně** button (`mode:"trenink"` in the results block).
* Empty file (`items:[]`, `explanations:[]`) → "Žádný trénink zatím. Nejdřív napiš diagnostiku a odešli výsledky Anně".

### 1.6 Skill ids (`skill`)

* `M-A1` – Zlomky a číselné výrazy (pořadí operací; vč. smíšených čísel)
* `M-A2` – Procenta a finanční matematika (část z celku; změna o %; úrok; sleva/zdražení)
* `M-A3` – Jednotky; mocniny/odmocniny; dělitelnost (NSD/NSN 2 čísla; prvočísla)
* `M-B1` – Úpravy výrazů a vzorce (roznásobení; (a±b)^2; a^2-b^2; vytýkání)
* `M-B2` – Lineární rovnice (zlomky; závorky)
* `M-B3` – Soustavy dvou rovnic (libovolná metoda)
* `M-B4` – Slovní úlohy -> výraz/rovnice (věk; čísla; peníze)
* `M-B5` – Slovní úlohy pohyb / společná práce / směsi
* `M-C1` – Data: tabulky; sloupcové/kruhové grafy; aritmetický průměr
* `M-C2` – Přímá/nepřímá úměrnost; poměr; měřítko plánu
* `M-C3` – Funkce / vztahy z grafu a tabulky (čtení závislostí)
* `M-D1` – Konstrukce: trojúhelník (SSS/SAS/ASA; výška; těžnice)
* `M-D2` – Konstrukce: čtyřúhelníky / rovnoběžník / lichoběžník
* `M-D3` – Konstrukce: kružnice; osa úsečky/úhlu; množiny bodů; (tečna/Thaletova/opsaná kružnice REMOVED from 2026/27)
* `M-E1` – Obvody a obsahy rovinných obrazců
* `M-E2` – Tělesa: objem a povrch (kvádr; krychle; hranol; (válec/koule REMOVED))
* `M-E3` – Úhly (trojúhelník; rovnoběžky; vedlejší/vrcholové)
* `M-E4` – Pythagorova věta
* `M-E5` – Kruh a kružnice (délka; obsah; mezikruží)
* `M-E6` – Prostorová představivost (sítě; pohledy)
* `M-F1` – Logika; kombinatorika; úlohy s podmínkami (task 16)
* `M-F2` – Posloupnosti; vzory; číselné hádanky
* `M-F3` – Nestandardní aplikační úlohy (modelování; odhady; dopravní/jízdní řády)
* `CJ-A1` – Pravopis: lexikální (i/y po obojetných; slovní základ; předpony s-/z-/vz-)
* `CJ-A2` – Pravopis: morfologický (shoda podmětu s přísudkem; koncovky -ě/-e; -i/-y)
* `CJ-A3` – Pravopis: syntaktický + velká písmena + ne-/nie; slovo 'ne' a 'se/si'
* `CJ-A4` – Oprava pravopisných chyb v souvislém textu (otevřená; 4 b)
* `CJ-A5` – Interpunkce (věty hlavní a vedlejší; vsuvky; oslovení)
* `CJ-B1` – Slovní zásoba: význam slova; synonyma/antonyma/homonyma; frazémy
* `CJ-B2` – Tvoření slov (kořen; předpona; přípona; slova příbuzná; zkratky)
* `CJ-B3` – Slovní zásoba: spisovnost; jazykové vrstvy; cizí slova
* `CJ-C1` – Větné členy (podmět; přísudek; předmět; příslovečné určení; přívlastek)
* `CJ-C2` – Souvětí: typy vedlejších vět; poměry; počet vět
* `CJ-C3` – Základní skladební dvojice
* `CJ-D1` – Slovní druhy (určení; přechodník ne/ano; zájmena; číslovky)
* `CJ-D2` – Mluvnické kategorie slovesa (osoba; číslo; čas; způsob; rod; vid)
* `CJ-D3` – Tvary slov: skloňování; stupňování; vzory; správný tvar slova v kontextu
* `CJ-E1` – Porozumění textu: vyplývá / nevyplývá (A/N)
* `CJ-E2` – Porozumění: vyhledání informace; hlavní myšlenka; vyvození
* `CJ-E3` – Porozumění: nesouvislý/pragmatický text (tabulky; reklama; návod; graf)
* `CJ-F1` – Řazení částí textu; textová návaznost; spojovací prostředky
* `CJ-F2` – Funkční styly; slohové postupy; komunikační situace
* `CJ-F3` – Literární pojmy; žánry; rozbor úryvku (poezie/próza/drama; tropy; figury)

Areas = the letter of the skill id (M-A… = A, CJ-C… = C). Authoritative copy: `/workspace/cermat/skills_outline.csv` (and `DATA.skills` in `index.html`). An unknown skill id is accepted but the summary shows the bare id.

---------------------------------------------------------------------

## 2. Results block (what Anna receives)

### 2.1 Email

* To: `analyticka@agentmail.to` (mailto link built in the browser; **no keys/secrets in the page**; Elena presses Send in her mail app).
* **Subject** always starts with `JPZ vysledky` (ASCII, no diacritics):
  `JPZ vysledky <Name> <YYYY-MM-DD> <matematika|cestina> <what>` where `<what>` is
  * `cely` – whole full test (button on the results page), e.g. `JPZ vysledky Elena 2026-12-05 matematika cely`
  * `cast <n>` – part n of a full test, e.g. `… matematika cast 2`
  * `mini` / `mini cast 1` – mini test; `trenink` / `trenink cast 1` – training attempt
  * if split: ` (k/n)` appended, e.g. `… matematika cely (2/3)`.
  `<Name>` = the name in app settings "who" stripped to ASCII letters/digits (default `Elena`). Date = Elena's local date at the moment of sending.
* **Body**: one Czech sentence, then the block between the markers (CRLF line breaks):

```
Výsledky z diagnostiky JPZ – stačí stisknout Odeslat, nic neměň.
===JPZ-DATA===
{...one-line JSON...}
===KONEC===
```
Parse: take text between `===JPZ-DATA===` and `===KONEC===` (mail clients may re-wrap/quote – strip `>` prefixes, whitespace/newlines inside the JSON are safe to remove only outside strings; the strings contain no newlines or `"`), `JSON.parse`.

### 2.2 JSON

```json
{"v":1,"app":"1.2.0","who":"Elena","kind":"M","mode":"full","att":"<attempt id>","part":2,"parts":6,
 "ts":"2026-12-05T10:31:07Z","fin":0,"chunk":[1,1],
 "it":["M-2026-A-05~B~2~2~~34", "M-2026-B-02~1/3~0~1~u~51", "..."],
 "sk":["M-A2~2~2~1.3","M-B1~0~1~0.6"]}
```
| key | meaning |
|---|---|
| `v` | block format version (1) |
| `app` | app version |
| `who` | name from settings |
| `kind` | `M` or `CJ` |
| `mode` | `full` (whole test, sent per part or whole), `mini`, `trenink` |
| `att` | attempt id (same across the emails of one attempt; use with `part`, `chunk` to dedupe/merge; a re-send of changed results has the same `att`/`part` – **latest `ts` wins**) |
| `part`, `parts` | part number sent (1-based) and number of parts in the attempt; `part:null` = whole attempt (`parts` still says how many) |
| `ts` | UTC timestamp when the email was built (ISO, `Z`) |
| `fin` | 1 if the attempt was finished (evaluated) when sent, else 0 |
| `chunk` | `[k, n]` – this email is chunk k of n for the same subject/part (split, see 2.4); `[1,1]` if not split |
| `it` | array of item strings (below) |
| `sk` | per-skill summary for the **whole part/whole send** (only present in chunk 1): `"<skill>~<got>~<max>~<expectedGY4>"` – points got, max points, and expected points of an average GY4-applicant on the same items (0 for training items without `source_item`; then it is the training item's own max). |

**Item string** `id~resp~got~max~flags~time`, fields separated by `~` (the characters `~`, `*`, `"`, `\`, newlines/tabs are stripped from answers, answers are truncated to 40 characters per part):
* `id` – Cermat item id or training item id (`T-…`)
* `resp` – Elena's answer(s); for multi-part items the parts are separated by `*` in part order (`id` of part = 1,2,3…). `tf` answers are `A` (ANO) / `N` (NE); mc/letter answers are letters; num/text/errlist answers are the typed text (errlist: words as she typed them). Empty = no answer. Empty string for unanswered items.
* `got` – points earned (auto score, or with parent points/override applied)
* `max` – maximum points for the item
* `flags` – concatenated letters:
  * `n` – not answered/not done (no response)
  * `s` – skipped
  * `u` – unscored: has parts waiting for parent (manual tasks not yet graded); `got` excludes them
  * `p` – parent entered points for a manual part
  * `o` – parent override (the parent marked an auto-scored answer correct/incorrect manually, so `got` ≠ auto result)
  * `x` – item id unknown to the app version (should not happen)
* `time` – seconds spent on the item (cumulative), may be empty.

Math/Czech item ids with `max` per item, answers and the key are all derivable from the repo's `index.html` data (`DATA.items`, source `/workspace/cermat/app_build/appdata.json`) and from `trenink/trenink.js` for `T-…` ids.
For manual items in a **part** send before review: `u` flag, `got` = 0 – score unknown; the **whole-test** send (`cely`) after parent grading has final points. Anna should prefer the latest `cely` for the same `att`.

### 2.3 Size limit

The mailto URL (`mailto:…?subject=…&body=…`, percent-encoded) is kept ≤ **1800 characters** per email.
Measured: a typical part of ~10 items = 1.0–1.3 kB. A full 61-item math test = **3 emails** (≈1.78 kB, 1.77 kB, 1.2 kB); a full 64-item Czech test = 3 emails.

### 2.4 Splitting

If the items do not fit one URL they are split greedily into numbered emails `JPZ vysledky … (k/n)`; each is **self-contained** (own full header: `v, app, who, kind, mode, att, part, parts, ts, fin, chunk`), `sk` only in chunk 1. Elena sees "Otevřít e-mail 1/3, 2/3, 3/3" buttons and sends them all. Merge by `att` + `part` + subject; complete when all `chunk[0]` 1..n have arrived.

### 2.5 Fallback (Stáhnout / Kopírovat)

In the send dialog ("E-mail se neotevřel? Jiný způsob odeslání"):
* **Stáhnout výsledky** downloads `jpz-vysledky-<date>-<kind>-<mode>[-castN].json` containing the same object **in one piece** (`chunk:[1,1]`, all items, `sk`). The dialog tells Elena/Václav to attach it to a new email to `analyticka@agentmail.to` with the **same subject** shown in the dialog.
* **Kopírovat text** copies the whole body text (intro + markers + JSON, unsplit) for pasting into an email.
So Anna can accept: block in body, or attached `.json` (parse the JSON directly; no markers inside the file).

### 2.6 "Sent" tracking (localStorage, informational only)

`cermat-diag-v1.sent["<attemptId>|<part or all>"] = {ts, hash}`. The "odesláno" badge means the mail app was **opened** with the message, not that it was delivered; if the results change afterwards (e.g. parent grading) the badge turns to "odesláno dříve – změněno" and the button invites re-sending. So duplicates are possible: dedupe by `att`+`part`, latest `ts`.

---------------------------------------------------------------------

### 2.7 Ostrá simulace (app 1.2.0)

When the attempt is a simulation (`mode` in the JSON is `simulace`), the subject is
`JPZ vysledky <Name> <date> matematika|cestina simulace <src>`
where `<src>` is the paper id without the subject prefix: `2026-B`, `2026-D`, `S1`, `S2`.
Examples: `JPZ vysledky Elena 2026-12-05 matematika simulace 2026-B`,
`JPZ vysledky Elena 2026-12-05 cestina simulace S1`.
The send is always the **whole test** (`part: null`); splitting into mailto chunks still applies (`chunk`).

Chunk 1 (and the fallback JSON) also contains a compact `sim` object:

```json
{"src":"M-2026-B","lim":70,"ph":[35,20,15],"t":[35.0,18.2,9.1],"pau":[1,3.5],"mk":4,"c2":3,"c3":1,"em":2,"ec":1,"to":0,"c2i":[3,7,11],"c3i":[1]}
```

| key | meaning |
|---|---|
| `src` | paper id: official math `M-2026-B` (JPZ 2026 řádný B, 16 úloh / 50 b.) or `M-2026-D` (náhradní D, 16/50); compiled Czech `CJ-S1` or `CJ-S2` (30 úloh / 50 b. according to the 2026/27 blueprint: 17×1b mc, 4×2b tf, 4×2b open, 1×3b errlist, 1×4b errlist, 1×3b match, 1×4b match, 1×3b order). The app prefers a paper Elena has seen the least (diagnostic, mini, training or a previous sim all count). Default unused math paper is 2026 B. |
| `lim` | official time in minutes (70 math / 60 Czech) |
| `ph` | planned phase lengths in minutes: math `[35,20,15]` (1. průchod, 2. průchod, kontrola), Czech `[40,15,5]` |
| `t` | actual minutes spent in each phase (1 decimal; the last phase may be short if she handed in early) |
| `pau` | `[count, minutes]` – explicit pauses only |
| `mk` | how many tasks were still flagged "na později" at the end |
| `c2`, `c3` | how many tasks she changed or first edited in pass 2 / in the final check |
| `c2i`, `c3i` | 1-based indices of those tasks in `it` (same order as the test) |
| `em` | empty tasks at the end |
| `ec` | of those, closed tasks (mc / tf / match / order) left empty |
| `to` | 1 if the test locked because time ran out, else 0 |

Item strings are unchanged, with one extra **flag** `k` = the item was still marked "na později" at send time. Per-task time is the existing last field (seconds).

The 1800-character URL limit and splitting rules are unchanged. A 16-item math sim typically fits in **one** email (~1.6 kB); a 30-item Czech sim may split into two. `sim` is only in chunk 1 (together with `sk`).


## 3. Example `trenink.js`

```js
window.ELENA_TRENINK = {
 "updated": "2026-12-12",
 "note": "Procenta a slovní úlohy – 3 podobné úlohy + postup.",
 "items": [
  {"id":"T-M-001","subj":"M","kind":"mc","skill":"M-A2","source_item":"M-2026-A-05","title":"Sleva",
   "text":"Kolo stálo 4 000 Kč. Zlevnilo o 25 %. Kolik stojí nyní?",
   "options":["2 000 Kč","3 000 Kč","3 500 Kč","4 250 Kč"],"answer":"B","points":2,
   "explanation":{"title":"Procenta","steps":["25 % ze 4 000 je 1 000.","4 000 − 1 000 = 3 000."],"text":"Odpověď: **3 000 Kč**."}},
  {"id":"T-M-002","subj":"M","kind":"tf","skill":"M-C1","text":"Rozhodni o tvrzeních.",
   "statements":[{"text":"Průměr čísel 2 a 4 je 3.","answer":"ANO"},{"text":"2+2=5","answer":"NE"},{"text":"Polovina z 10 je 5.","answer":true}],"points":4},
  {"id":"T-M-003","subj":"M","kind":"num","skill":"M-A1","text":"Vypočtěte: 1/2 + 1/4 (zlomek v základním tvaru).","answer":"3/4","points":1},
  {"id":"T-M-004","subj":"M","kind":"manual","skill":"M-D1","text":"Sestrojte trojúhelník ABC, |AB|=5, |BC|=4, |AC|=3 cm.","points":3,"solution":"Pravoúhlý 3-4-5; body: strana AB, oblouky, trojúhelník."},
  {"id":"T-CJ-001","subj":"CJ","kind":"text","skill":"CJ-D3","text":"Napište správný tvar: u (mladý) lidí","answer":"mladých","alts":["mladych"],"points":1}
 ],
 "explanations": [
  {"id":"E-001","for_item":"M-2026-A-05","title":"Jak na úlohu 5","steps":["Přečti zadání.","Převeď jednotky.","Dosaď a vypočti."],"text":"Tip: zkontroluj jednotky."}
 ]
};
```
A fuller sample covering every kind lives in the test fixture used by the headless tests (`#traintest`); see `/workspace/cermat/app_build/` for the build and test code.

## 4. Testing a change locally

```
cd /workspace/jpz-site && python3 -m http.server 8000      # then open http://localhost:8000/
google-chrome --headless=new --no-sandbox --allow-file-access-from-files --virtual-time-budget=10000 \
  --dump-dom "file:///workspace/jpz-site/index.html#traintest"   # prints <pre id="selftest"> with PASS/FAIL lines
```
`#traintest` runs a built-in scenario against **whatever is in trenink/trenink.js** (loaded items listed, warnings printed as `INFO items=… warnings=[…]`). `#selftest`, `#flowtest`, `#flowtest-CJ`, `#mailtest` are the regression tests of scoring, full flow and mail building.

## 5. Cloud (Supabase) – how app 1.3.0 reads and writes (Phase 5)

The app is local-first: `localStorage` (`cermat-diag-v1`) stays the working copy; when Elena is logged in (Supabase Auth e-mail + password, session kept by supabase-js) it is mirrored to the database. Anna reads results **directly from the DB** (`anna.v_answers`, `public.attempts`, …) – the e-mail block of §2 is only the fallback ("Poslat i e-mailem").

**Reading training** (instead of `trenink/trenink.js`) when logged in: `training_meta` (`updated`, `note`), `training_items.spec where active`, `training_explanations.spec where active` become `window.ELENA_TRENINK` (same schema as §1, `spec` = the exact item / explanation object). Rules: DB wins when it returns at least one row (meta, item or explanation); an empty DB result, being logged out, or an old app falls back to `trenink/trenink.js` (keep the file). If the DB is unreachable the last copy from the cloud is used (localStorage cache, same user). Anna edits training with `execute_sql` upserts (see SCHEMA.md §4) – no push or rebuild needed; Elena sees it after a reload / next login.

**Writing** (all upserts, idempotent, debounced 1.5 s after every `save()`, plus on login and when the browser comes back online; failed batches are retried with back-off and shown as "Čeká na odeslání"):

| table | row | how |
|---|---|---|
| `attempts` | one per attempt `(user_id, id)` | `subj`, `type` (`full` / `mini` / `trenink` / **`simulace`**), `items` (ordered ids), `pos`, `started_at`, `finished_at` (null = in progress), `sim`, `skill_summary` `{skill:{got,max,gy4}}` (same numbers as `sk` of the e-mail block; manual tasks not yet graded are not counted), `total_got/total_max`, `snap` (training item snapshots), `app_version`, `extra` |
| `answers` | one per `(user_id, attempt_id, item_id)` | `resp` `{partId: answer}`, `done`, `skipped`, `time_s`, `answered_at`, `got`/`max` (points incl. parent points and overrides), `flags` (`n s u p o x k`, §2.2), `parent` `{partId: points}`, `overrides`, `skill`, `source_item`, `subj` |
| `sends` | one per `(user_id, send_key)`, key `<attemptId>\|all` or `<attemptId>\|<part>` | automatically for every **finished** attempt after it was uploaded (`channel:'db'`, `hash` = same results hash as the badge); again when the results change (e.g. parent grading); also when Elena presses "Odeslat Anně teď". `channel:'email'` when she used the e-mail fallback |
| `profiles` | one per login | `display_name`, `settings` = `{who, showKeyAfter, sound, active, lu}` |

`attempts.extra`: `{ "lu": <ms, last local change of this attempt – used for "newest wins">, "v": "<app version>", "rest": { …unknown future fields of the attempt… } }`.

**Simulation timing** (`attempts.sim`, for `type='simulace'`): the app's own `sim` object (= `sim` of §2.7 plus raw details: `src`, `title`, `official`, `plan`, `limitMs`, `phMs`, `t0`, `pauseMs`, `pauses:[{t,d}]` (explicit pauses, ms), `marked:{itemId:true}` (still marked at the end), `ch:{"2":[ids changed in pass 2],"3":[…]}`, `snap:[{el,empty,mark,done}]` (state at the end of pass 1 and 2), `alerted`, `phaseMs:[ms in pass1, pass2, check]`, `usedMs`, `empty:[ids]`, `emptyClosed:[ids]`, `timedOut`, `closed`) **plus** the normalised keys suggested in SCHEMA.md §2: `mode:'sim'`, `limit_s`, `phases:[{name:'pass1'|'pass2'|'check', planned_s, used_s}]`, `paused_s`, `over_limit_s` (always 0; the test locks at the limit). Per-item seconds stay in `answers.time_s`. Per-task changes in pass 2/3 = `sim.ch`; flag `k` in `answers.flags` = still marked.
Unfinished simulations are uploaded as well (so Anna sees a started one) but are **not** pulled onto another device (a running timer must live on one device).

**Merge** (login on another device, and on every sync): the app downloads the user's attempts, answers, sends and profile, then merges into localStorage – **never deleting anything on either side**:
* attempts only on one side are kept (and uploaded / downloaded);
* same attempt on both sides: per answer, a non-empty answer beats an empty one; otherwise the newer `answered_at` wins (tie → the side whose attempt has the newer `extra.lu`); `time_s` = max; `parent` points and `overrides` are merged key by key (newer attempt wins a conflict); `finished` = earliest of the two non-null values; `pos`/`sim` from the newer side (a closed simulation beats an open one); `snap` = union;
* if the merged result differs from the cloud copy it is uploaded again; if it equals it, nothing is written;
* `sends`: union, newer `sent_at` wins when hashes differ; profile settings: newer `settings.lu` wins.
Anna should treat `attempts.updated_at` as server time of the last write, `extra.lu` as client time of the last change.


---------------------------------------------------------------------

## 6. App 1.4.0 (Phase 6) – vysvětlení, záznamový arch, Můj pokrok

Nothing in §1–§5 changed: `trenink.js`, the results e-mail/JSON, localStorage keys
(`cermat-diag-v1`, `elirocks-sync-v1`, `elirocks-remember`, `elirocks-train-cache-v1`, `sb-…-auth-token`)
and the Supabase tables are the same. New things:

### 6.1 `vysvetleni/vysvetleni.js` (static, loaded lazily)
Loaded with a `<script>` tag only when an explanation or scoring guide is first shown (works on `file://` too),
so the first page load is not slower. Format:

```js
window.ELI_VYSV = { v: "1.4.0", n: 213, items: {
  "M-2026-D-02": {
    s: ["2.1 0,5·(−0,04) = −0,02 … = **−2,02**.", "…"],   // steps, **bold** = final answer (rendered with fmt())
    z: "Řešení krok za krokem (ověřeno podle oficiálního klíče Cermat)",   // source label
    u: "https://prijimacky.cermat.gov.cz/…/M9D_2026_KSR.pdf",  ul: "Klíč správných řešení (PDF)",
    u2: "https://prijimacky.cermat.gov.cz/…/M9D_2026_VZA.pdf", u2l: "Správně vyplněný záznamový arch (PDF)",
    g: "2 max. 4 b.\n 2.1 −2,02 1 b. …"   // only items with parent-scored parts: partial-credit rules copied from the KSR/rozšířený klíč
  } } };
```
Keys are the item ids of `appdata.json`. Training items (`trenink.js`) keep their own `explanations[]` (§1.4).
Source/build: `/workspace/cermat/vysv/` (`m_expl.py` math, `cj_manual.py` + `cj_auto.json` Czech, `ksr_blocks.json` guides, `build_vysv.py` → `vysvetleni.js`).

When it is shown: after each submitted item in **mini tests and Trénink** (feedback step), and in **results/review only after
a diagnostic test or ostrá simulace is finished** (`vysvAllowed(att)`); never while a timed simulation or an unfinished diagnostic is running.
Results have a "Postup ke všem úlohám" section; parent review has "Jak bodovat" (field `g` + generic rules) per item.

### 6.2 Attempt fields (new, optional, inside `attempt.sim`; synced as part of the existing `sim` jsonb)
| field | meaning |
|---|---|
| `sim.fix` | `{ itemId: { partId: ["A", …] } }` – closed answers Elena changed in the arch view (old box shown "zabarvený"). Purely informational; scoring uses `answers[..].resp` as before. |
| `sim.archRem` | timestamp (sim clock) of the "zbývá 5 minut – přenos do archu" reminder (matematika only; ČJ already has the 5-min kontrola message). |

Older attempts without these fields work unchanged.

### 6.3 Data fixes in `appdata.json` (1.4.0)
* `M-2026-C-14` was a closed A–E item mis-typed as manual → now `kind:"mc"`, key `C` (auto-scored).
* `CJ-2024-D-16` had a garbled key → now `kind:"errlist"`, key `bezobratlých, spletly, změti, zpočátku` (auto-scored, −1 b. per error).
* `keytxt` of parent-scored parts whose formulas were lost in PDF extraction were corrected from the KSR (e.g. `M-2026-D-05` 5.2 `3r/8`).

### 6.4 New routes
`#pokrok` (Můj pokrok – computed client-side from `S.attempts`, i.e. local + synced attempts; latest answer per item),
`#arch` (Jak neztratit body na archu). Tests: `#vysvtest`, `#archtest`, `#pokroktest` (plus all older suites).


## 7. App 1.5.0 (Phase 7) – Pasti z matematiky, Tahák vzorců

Nothing in §1–§6 changed: item ids, item order, the diagnostic item set, the attempt/answer data format, localStorage keys
and the Supabase tables are the same. Phase 7 never calls `save()` and adds no stored state.

### 7.1 `pasti/pasti-tahak.js` (static, loaded lazily)
`window.ELI_P7` = `{ v, src, license, author, web, pasti:{intro, traps:[{n,t,h}], chapters:[{id,t,h}], formulas}, tahak:{intro, areas:[{n,id,t,h}], formulas} }`.
`h` is sanitized HTML with MathML (`<math>`, native browser rendering; the TeX annotations of the source are dropped). Loaded with `?v=<APP_VER>` on first use of the page
(no service worker, so this query string is the cache buster). Source (CC BY-NC 4.0, author zdenekmach, web Patrick Zandl a Hlídač státu):
https://www.prijimackynaskolu.cz/pasti-a-tahaky/pasti-matematika (12 pastí + 4 další kapitoly, 213 vzorců) and /tahak-matematika (12 oblastí, 172 vzorců).
Build: `/workspace/jpz-p7/` (`extract.py` page → content, `build_maps.py` item maps, `patch_phase7.py` template → `app_build/template.html`, `build_html.py --site` copies the data file).

### 7.2 Mapping (inline in index.html, `P7_MAP`)
* `traps[itemId] = [[trapNo, note], …]` – conservative: items that the source cites as its example, or that clearly have the same structure.
  Shown as an orange box **only when the item was answered and scored below its maximum**, together with the explanation (`vysvHTML` wrapper).
* `areas[itemId] = [areaNo, …]` (1–12 = tahák areas) – "📒 Připomeň si vzorec: <oblast>" link(s). Items from `trenink.js` (not in `appdata.json`) get links by `skillAreas[skill]`; they never get trap boxes.
* Visibility = same rule as the explanation (`vysvAllowed(att)`): never in an unfinished diagnostic (type full) or a running simulation; shown in mini tests / Trénink (also while answering, for the link) and on feedback/results/review screens.

### 7.3 Routes and tests
Menu `⚠️ Pasti` (route `pasti`) and `📒 Tahák` (route `tahak`; ARG `{a:'<n>', back:{r,a}}` scrolls to the trap/area and shows "← Zpět"). "Pro rodiče" has a "Zdroje studijních materiálů" card.
Test suite `#p7test`; demos `#demo-p7-pasti`, `-past3`, `-tahak`, `-tahak4`, `-training`, `-wrong`, `-diag`, `-results`.

## 8. App 1.6.0 (Phase 8) – rýsování v aplikaci (konstrukční úlohy)

Nothing in §1–§7 changed in a breaking way: item ids, order, the diagnostic set and the `cermat-diag-v1` structure are the same.
What is new:

* **Which items get the drawing pad:** every part with `why: "konstrukce"` (Cermat items of skills M-D1/M-D2/M-D3, 13 items, 7 in the diagnostic). Only the first such part of an item gets the pad.
  Background = the item's first stimulus image (`stim[0]`, the figure with the given points/lines) – for training items `stim_image`, else `image`, else a blank 803×560 sheet.
  **Training items** can use it too: explicit form, `"parts":[{"id":"1","type":"manual","why":"konstrukce","keytxt":"…","max":3}]` plus `stim_image` with the figure (110 dpi, i.e. 1 cm = 43.3 px, if the ruler readout should be true to scale).
* **Answer:** `resp[part]` = `"✏️ nákres v aplikaci"` (drawing has ≥1 element) or `"📝 rýsováno na papíře"` (the "Rýsuji na papíře" choice), optionally `" – <poznámka>"` (the note field). Such an answer counts as answered (`hasAns`), is never auto-scored and stays pending (`u`) until the parent enters points.
  In the e-mail results block the item looks like before (`~u~` flag, the marker as the response text).
* **Storage:** vectors in localStorage `elirocks-draw-v1` (not inside `cermat-diag-v1`), cloud = table `public.drawings` + private bucket `drawings` (`<uid>/<attempt>/<item>.png`). Format, RLS and Anna's SQL: `/workspace/cermat/supabase/SCHEMA.md` §8. Anna renders drawings with `/workspace/cermat/drawings/render_drawings.py`.
* **Visibility:** the pad itself never shows a key/solution. The drawing is shown next to the Cermat key in "Hodnocení rodičem", in Výsledky (per-item details) and in "Kontrola úlohy" (mini test / Trénink / showKeyAfter) – i.e. only where the key was already shown before.
* **Home:** for an unfinished full diagnostic, construction items before the current position that were answered with nothing (no note, no drawing, no paper choice) get a "Narýsovat je teď" button (sets `pos` to the first one).
* **Routes/tests:** suite `#p8test` (42 checks); demos `#demo-p8-diag`, `-blank`, `-sim`, `-review`, `-results`, `-fb`, `-home`. Build: `/workspace/jpz-p8/` (`phase8.js`, `phase8.css`, `patch_phase8.py` → `app_build/template.html`, then `build_html.py --site`).

## 9. App 1.7.0 (Phase 9) – Snadné body napřed, nápovědy krok za krokem, Plán do dubna

### 9.1 Hint usage – `attempt.hints` (optional, additive)
```json
"hints": {"M-2026-B-15": 2, "T-M-001": 1}
```
* Keyed by item id; value = number of hint steps Elena revealed **before answering** in a mini test or training attempt (max over re-visits). Reviewing steps in finished results is not recorded.
* Stored on the attempt object, so it syncs through the existing `attempts.extra.rest` jsonb (no DB migration). On merge between devices the per-item maximum is kept. Attempts pulled for the first time get it from `extra.rest`.
* Never written in the diagnostic (`type:"full"`) or simulations – the hint button does not exist there.
* Score is unchanged. In **Můj pokrok** (`pkLatest`) a correct answer with `hints > 0` counts as half of its points (weaker mastery); wrong answers are unchanged.

### 9.2 Results for Anna
* Email / results block: an item answered with hints gets flag `h` in the flags field (`id~resp~got~max~flags~time`), and the first chunk (and `full`) gets `"hints": {itemId: n}`.
* SQL: `select id, extra->'rest'->'hints' as hints from public.attempts where extra->'rest' ? 'hints';`

### 9.3 Snadné body napřed
For each answered item: lost = scored max − got (parts pending parent grading are excluded and shown as pending). Value = lost × pctAll / 100 (falls back to pctGy4, then 40). Bands by pctAll: snadná ≥ 45 %, střední 25–45 %, těžká < 25 %. Easy/medium misses are listed by value with a “Procvičit” button (`startMiniSkill`, 6 items). Estimate: +lost(easy+medium) scaled to 50 points of the subject; combined with the other subject’s “Můj pokrok” estimate vs CUT (Čakovice 60–65, Patočka 77–90). On “Můj pokrok” the rows come from the latest attempt per item and the base estimate is the progress-model estimate.

### 9.4 Plán do dubna
* Route `plan` (menu “📅 Plán”), home card, parent card. Dates (Cermat, https://prijimacky.cermat.gov.cz/menu/jednotna-prijimaci-zkouska.html): 4-year fields 1st term 12 April 2027, 2nd term 13 April 2027, alternate 29 and 30 April 2027; applications 1–22 February 2027.
* Phases: until 31 Jan 2027 topic training by weakest skills (`pkTodo`); February mixed mini tests + review; March–April simulation every second week from the week of 1 March (M, CJ, M), review after each.
* While any diagnostic subject is unfinished, the plan is “finish the diagnostic first”.
* 3 blocks per week (Tue/Thu/Sat; simulation weeks Wed/Sat/Sun). Done automatically: skill mini = an answered item of that skill in a mini/training attempt that week; mixed = ≥ 3 answered items of a mini of that subject that week; simulation = finished simulation of that subject that week; diagnostic = diagnostic finished. Review/reading blocks can be ticked manually.
* localStorage `elirocks-plan-v1` = `{v:1, manual:{"<monday ISO>|<index>": timestamp}}` – only manual ticks; everything else is computed. Not synced, no DB change.

### 9.5 Tests
`#p9test` (plus regressions `#p8test #p7test #realtest #selftest #vysvtest #archtest #pokroktest #simtest #traintest #flowtest #flowtest-CJ #mailtest #synctest`). Build: `/workspace/jpz-p9/patch_phase9.py` (template_phase8.html → template.html), then `build_html.py --site`.


## 10. Kam bych se dostal(a) + aktivní záložka (app 1.8.0, 2026-12-16) – no migration

**Menu.** Každé tlačítko v `header.top nav` má `data-route`; po každém `render()` dostane aktivní `.is-active` + `aria-current="page"`. Mapování: run/fb → Simulace (simulace), Trénink (mini, trénink) nebo Domů (diagnostika); review → Výsledky; mini → Trénink; kam → Výsledky (nebo Pokrok, když se tam přišlo z Pokroku); login → nic. Na šířce ≤ 600 px je menu jeden vodorovně posuvný řádek a aktivní záložka se posune doprostřed.

**Kam bych se dostal(a)** (route `kam`, karta `#p10teaser` ve Výsledcích dokončeného celého testu/simulace a v Mém pokroku).
- Blokace (`p10Block`): běžící simulace (i pozastavená) → nic; rozdělaný celý test/simulace novější než poslední dokončený → nic; žádný dokončený celý test → jen informace. V `run` se nikdy nevykresluje.
- Body: poslední dokončený celý test nebo simulace pro každý předmět, `round(50 × got / max)` (úlohy čekající na hodnocení rodičem se nepočítají). Chybí-li předmět, je to odhad z posuvníku (výchozí = body z druhého předmětu). Součet ČJ + M (max 100) se porovná s `nejnizsi_vysledek_prijatych` (nejnižší výsledek JPZ mezi přijatými, CERMAT, jen při ≥ 10 přijatých): ≥ +5 „s rezervou“, 0…+4 „těsně“, −1…−8 „kousek chybí“, horší „zatím mimo dosah“; bez minima srovnání s průměrem přijatých.
- Data (`skoly/skoly-data.js`, `window.ELI_KAM`): 274 škol / 611 oborů (Praha + Středočeský kraj; typy G4, lycea, SOŠ, SOU s maturitou) z `obory-1-kolo-2026.csv` (prijimackynaskolu.cz/pro-novinare, CC BY 4.0, stav CERMAT k 17. 8. 2026), průměry ČJ/M přijatých, poloha a web ze školních JSON stránek téhož webu, podíl JPZ v hodnocení z `kriteria-2026-obory.csv` (strojový přepis, neověřený). Seznam 7 244 uzlů zastávek PID `[název, lat, lon, pásmo]`.
- Jízdní doby (`skoly/tt/<buňka>.json`, buňka = floor(lat/0.05)_floor(lon/0.08)): `{c, i:[index uzlu], t:[řetězec]}`, znak k = minuty k-té škole: kód 33 `!` = víc než 90 min / bez spojení, jinak m = kód − 35 (kódy > 92 o 1 méně, \\ se vynechává). Výpočet: `/workspace/jpz-p10/tt/raptor.js` (reverzní Connection Scan na GTFS PID pro čtvrtek 17. 12. 2026, příjezd nejpozději 7:30 / 7:45 / 8:00, bere se nejkratší; pěší přestupy ≤ 450 m, 1 min rezerva; chůze od zastávky ke škole ≤ 15 min; chůze 4,8 km/h × 1,3) → `/workspace/jpz-p10/build_kam_data.py`. V prohlížeči: domov = zastávka (+ zvolené minuty pěšky, + uzly do 450 m) nebo souřadnice (uzly do 1,3 km) a min(chůze + jízda, chůze přímo ke škole).
- localStorage `elirocks-kam-v1` = `{home:{kind:'stop'|'geo'|'addr', la, lo, i?, nm?, walk?}, limit, types, cjGuess?, mGuess?, walkPref?, tt:{key,t}}`; nesynchronizuje se, do databáze nic nejde.
- Aktualizace na 2027: stáhnout nové CSV z prijimackynaskolu.cz/pro-novinare (po srpnu 2027) a nový GTFS z data.pid.cz, spustit `node tt/raptor.js` a `python3 build_kam_data.py`, pak `build_html.py --site`.

## 11. Multi-user (app 1.9.0, 2026-12-16) – personal vs. shared training
* **Personal training (default)** – content Anna writes for one student after analysing *their* attempts: `public.training_items`, `training_explanations`, `training_meta`, always with that student's `user_id` (`select user_id, display_name from anna.v_users`). Ids are unique per user (`T-M-001`, `T-CJ-001`, `E-001` …); the same id may exist for two users with different content. Never write one student's personal item for another user and never put it in `trenink/trenink.js`.
* **Shared pool (optional)** – items useful for everyone (e.g. a generic drill): `public.training_shared_items` (ids `T-S-…`) and `training_shared_explanations` (ids `E-S-…`), same `spec` format as §1; readable by every signed-in user, written only by Anna. The app shows personal items first, then shared ones (a personal id wins on collision).
* `trenink/trenink.js` is now only the **public offline copy of the shared pool** (`window.ELIROCKS_TRENINK`, alias `ELENA_TRENINK`) – used when nobody is signed in or the cloud has nothing. Keep it generic or empty.
* Results/analyses: insert one `anna_analyses` row per analysed attempt with the student's `user_id` – the student and the parent see it in the app (📝 Rozbory od Anny). E-mail the parent only if `anna.v_users.notify_parent_email` is true (then send to `parent_email` and set `anna_analyses.emailed_to/emailed_at`).
* Wording: use the student's `gender` (f / m / n) and `vocative` from the profile in texts addressed to them; neutral wording when `n`.
* School targets come from `profiles.target_schools` (`[{id?, name, prog?, lo, hi, note?}]`, JPZ points out of 100), not from the app code.
