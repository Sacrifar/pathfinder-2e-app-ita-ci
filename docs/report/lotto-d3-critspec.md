# Lotto D3: specializzazione critica da regola e Rope Runner

Branch `claude/lotto-d3-critspec-7a3783` (da `lavoro/migliorie-6`). Conteggi K16 prima → dopo (rilevatore `ruleCoverage.ts`, dati reali): `CriticalSpecialization` 32 → **11** (il «33» di `copertura-regole.md` contava anche una voce poi letta in modo dedicato; l'audit del 2026-11-22 sul branch di base dà 32) (dopo la revisione: Aristocratic Arms torna manuale), `AdjustDegreeOfSuccess` 1 → **0**; non coperte nei tipi parziali 892 → 870 (misurato in locale con il solo audit `ruleCoverage`; totale da confermare con l'audit del coordinatore).

## Correzioni dopo la revisione di #140

- **Aristocratic Arms**: il talento dà l'effetto solo alle armi **scelte** («one of the selected weapons»); il predicato Foundry copre tutta la lista della casata. Le atom `chelaxian-noble-house:` sono di nuovo non decise (nessuna concessione automatica, rilevatore: manuale, 8 regole).
- **Signature Weapon**: confronto solo con lo slug del nome (un'arma), tolto il ramo `baseItem`.
- **Rope Runner (decisione del coordinatore, Player Core 2)**: il critico su Scalare ed Equilibrio è generale; solo velocità di scalata e «fuori guardia» sono legati alle corde. `expandStatisticRule` toglie l'atom `rope-runner` dal predicato ridotto: la spunta compare su ogni Scalare (Atletica) ed Equilibrio (Acrobazia), anche con l'interruttore spento.
- Test aggiunti: Aristocratic Arms (manuale), Screaming Pinion (interruttore + arma stessa, non altra arma da fuoco), Sun Sling (non una fionda normale), Bestial Manifestation (con e senza Bestial Brutality), Iruxi `fangs` (Claw non attiva), Brawling Focus e Monastic Weaponry con asserzioni separate e arma monk con e senza il talento.
- Commenti di `ruleCoverage.ts` aggiornati (Rope Runner, elenco di ciò che resta manuale).

## CriticalSpecialization (`src/utils/grantedCritSpec.ts`)

Il valutatore a tre valori (pass / fail / unknown) legge ora, oltre ad arma, livello e rank:

| Forma | Regole | Come si decide |
|---|---|---|
| Arma scelta (`item:base:{item\|flags…rulesSelections.weapon}`) | Samsaran Weapon Memory (due scelte), Surki Weapon Familiarity, Student of Archery | scelta salvata nella voce del talento/background, confrontata con base o slug del nome |
| Arma scelta come id (`item:id:{…weapon}`) | Signature Weapon | la scelta salvata è lo slug dell'arma posseduta: vale per quell'arma (due copie della stessa arma sono indistinguibili nel modello) |
| Flag d'attore (`{actor\|flags.system.godlingWeapon}`) | Gird Champion | stessa scelta salvata (`actorFlag`) |
| Strike della regola stessa (`item:id:{item\|id}`) | Iruxi Armaments (zanne, coda), Bestial Manifestation, Sun Sling | id dello Strike concesso (`granted-<fonte>-…`) o dell'oggetto che porta la regola |
| Tag dello Strike (`item:tag:`) | Iruxi (artigli), Hunter's Fangs, Oni Weapon Familiarity | nuovo `LoadedWeapon.tags`, riempito da `getRuleGrantedStrikes` dall'`other-tags` della fonte; solo i tag in `READABLE_TAGS` |
| Fatti della scheda | Monastic Weaponry (`feature:`), Brawling Focus (`feat:`), Screaming Pinion (interruttore), Iruxi (`iruxi-armaments:claw`) | `evaluateSheetPredicate` sulla voce propria del talento |
| Gruppo alternativo | Spike Launcher (usa l'arco, non le armi da fuoco) | `getAlternateCritSpecGroup`, letto da `strikeData.ts` |

Non c'è più il blocco generale «le regole degli oggetti non si decidono»: una regola d'oggetto vale solo per l'oggetto stesso.

Non da concedere / dedicate (il rilevatore le conta come lette):
- **Drake Rifle (5 varianti) e Lavasoul**: la regola `alternate` dice solo che l'arma NON prende l'effetto del gruppo; il danno persistente sul critico è già la regola propria dell'arma (`weaponOwnRules.ts`, test `weaponFormulaRules.test.ts`). `isOwnDamageCritSpecRule`.
- **Undersea Privateer Dedication**: lettura dedicata (`underseaPrivateer.ts`, spunta «sott'acqua» + abilità).

Restano alla spunta manuale (11, compresa Aristocratic Arms ×8, vedi «Correzioni dopo la revisione» in alto): **Tengu Weapon Familiarity** (la spada «esercitata ogni giorno» non esiste nel modello; le altre alternative della stessa regola concedono già), **Improvised Critical** (il GM sceglie l'effetto per l'arma improvvisata), **Secrets of Steel** (tag dello Strike con Bespell Strikes, interruttore a parte).

## Rope Runner (`src/utils/situationalEffects.ts`)

Regola: `AdjustDegreeOfSuccess` selettore `skill-check`, predicato `rope-runner` + `or[and[action:balance, check:statistic:acrobatics], and[action:climb, check:statistic:athletics]]`. L'atomo `check:statistic:` sceglie la prova, non il d20. `expandStatisticRule` spezza la regola in una per abilità (selettore = l'abilità, predicato ridotto a ciò che il giocatore conferma): sul tiro di Atletica compare solo «Salire» (`action:climb`), su Acrobazia solo «Equilibrio» (`action:balance`), come Sure Feet. Dopo la revisione l'interruttore `rope-runner` è tolto dal predicato ridotto (decisione del coordinatore, Player Core 2: il critico su Scalare ed Equilibrio è generale, solo velocità di scalata e «fuori guardia» sono legati alle corde): la spunta c'è su ogni Scalare ed Equilibrio. `hasD20Condition` ignora gli atomi `check:statistic:`.

Verificato sulla description: «Whenever you succeed at an Athletics check to Climb or an Acrobatics check to Balance, you get a critical success instead».

## Test

- `grantedCritSpec.test.ts` (22): Samsaran, Signature Weapon (anche Singing Sword, stessa base ma altro nome: no), Surki, Gird Champion, Brawling Focus e Monastic Weaponry (asserzioni separate, arma monk con e senza il talento), Aristocratic Arms (Chelaxian Scion con casata Thrune: Crossbow e Club no), Screaming Pinion, Sun Sling, Bestial Manifestation, Iruxi (artigli con ascendenza Lucertoloide, zanne, Claw non attiva con `fangs`), Spike Launcher, decidibilità, scelta non fatta = nessuna arma.
- `checkRollDegree.test.ts` (+1): Rope Runner, due spunte, ognuna solo sulla propria abilità, esito «successo critico (Rope Runner)», spunte presenti anche con l'interruttore spento.
- Altri file pertinenti verdi: `weaponFormulaRules`, `sf2ColpiStirpe`, `finalizzatoriLancio`, `weaponStrikeView`, `attackRollDegree`, `situationalEffects`; audit `ruleCoverage` e `situational`.

## Non verificato

- `tsc -b`: unici errori `qrcode-generator` mancante in `shareQr.ts` (modulo non installato nel worktree, preesistente, non toccato). Suite completa, `test:isolated` e audit completo: in CI sulla PR.
- Nessuna prova nel browser.

## Da ricontrollare nel browser

- Scheda con Samsaran Weapon Memory (5° livello, due armi scelte): sulla riga del Colpo di quelle armi l'effetto di specializzazione critica è mostrato e «attivo»; su un'altra arma no.
- Lucertoloide con Iruxi Armaments (artigli) a livello 5: riga «Artiglio» con l'effetto del gruppo brawling attivo; a livello 4 no.
- Rope Runner: sul tiro di Atletica compare la spunta «Salire», su Acrobazia «Equilibrio», con o senza l'interruttore del talento.
- Spike Launcher in mano (con una fonte che concede la specializzazione): il testo è quello dell'arco.

## Decisioni richieste

Nessuna. Nota di design: Signature Weapon salva lo slug dell'arma, non l'istanza; con due copie uguali l'effetto vale per entrambe.
