# Seguiti degli innati, sesto giro

## Esito

Fatti i quattro punti, più un difetto trovato col punto 3. Branch `claude/fix-innati-6` (da `9a39c240d`; poi unita la base aggiornata di `lavoro/migliorie-6`, senza conflitti). PR in bozza [#720](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/720) verso `lavoro/migliorie-6`. Revisione senza rilievi; dopo il via, con la base `17b867e14` unita (con la #716 e la #719), `check:delegato` e `test:guardie` sono **verdi**.

| Punto | Commit | Esito |
|---|---|---|
| 1. Bonus di Percezione con un'abilità | `f6a977b7a` | corretti due casi veri: la premessa del brief era vera solo in parte |
| 2. Forme di battaglia e One with the Spirits | `d89b71012` | l'interruttore vale anche per le forme: collegato |
| 3. Tiro con l'interruttore spirituale | `3f1cb9b13` | il tiro era giusto, tranne su un'arma con tipo di danno personalizzato: corretto |
| 4. Chiave `dice.skillCheck` | `60e7f4476` | tolta |
| Fixture QA e istantanea | `9e786146a`, `f644ee79b` | fixture `I6a`; l'istantanea del danno guadagna solo la sua voce |

## File e comportamento

- `initiativeSkill.ts`, `situationalEffects.ts`: con l'iniziativa tirata con un'abilità non contano più il campo di sorveglianza (spunta del pannello e voce di libreria «Overwatch Field») né la spunta di Ambush Awareness.
- `errataSystem.ts`, `en.ts`, `it.ts`: la carta di «Overwatch Field» dice che vale solo con la Percezione.
- `battleFormView.ts`: con l'interruttore acceso i Colpi di una forma di battaglia (anche il Colpo proprio e quelli a distanza) infliggono danno spirituale; con l'effetto acceso hanno il Tocco Spettrale.
- `grantedStrikeAlterations.ts`, `damageTypes.ts` (`weaponStrikeDamageType`), `pf2e-loader.ts` (`damageTypeFromEffect`), `WeaponsPanel.tsx`, `strikeDamageSources.ts`, `damageBreakdown.ts`, `pf2e-math.ts`: con l'interruttore acceso un'arma con «Tipo di danno personalizzato» infligge danno spirituale (scheda, riepilogo e tiro); la personalizzazione salvata resta e torna a valere spegnendolo.
- `en.ts`, `it.ts`: tolta `dice.skillCheck`.
- Test e fixture: `initiativePerceptionOnly.test.ts`, `battleFormSpiritDamage.test.ts`, `WeaponsPanel.spiritDamageRoll.dom.test.tsx`, `qaFixturesInnati6.ts` + `scripts/qa/fixtures/I6a-goloma-sorveglianza-L8.json` (in `qaFixtures.test.ts` aggiunti i PF del Goloma, 8).
- `docs/MAPPA-APP.md`: tre righe (forme di battaglia, iniziativa con la Percezione, tipo di danno cambiato da un effetto).

## Censimento del punto 1

Cercato in tutte le regole (`system.rules`) e nei testi di talenti, privilegi, oggetti, retaggi, background, effetti e incantesimi.

| Fonte | Frase | Prima | Ora |
|---|---|---|---|
| Proximity Alert, Elven Instincts (5°), Eye of Ozem | «+2 circumstance bonus to Perception checks made as initiative rolls» / «to initiative rolls when using Perception» | già giusti: spunta su `initiative-perception`, con Furtività non c'è | invariati, ora coperti da test |
| Battlefield Surveyor, The Trumpet | «Perception checks for initiative» | già giusti | invariati |
| The Winged Serpent, Whispering Veil, Staff of the Unblinking Eye (3), Medium's Awareness | regola su `perception` | già giusti | invariati |
| Ambush Awareness (5°) | «+2 circumstance bonus to Perception checks attempted as initiative rolls» | **la spunta valeva anche con Furtività** (atomo `check:statistic:base:perception`) | corretto |
| Overwatch Dedication / Wide Overwatch (spunta del pannello) e voce di libreria «Overwatch Field» | «When you roll Perception for initiative, you and allies within your overwatch field receive a +2 circumstance bonus» | **+2 sempre, anche con un'abilità** | corretto; la carta dell'effetto lo dice |
| Overwatch Field ricevuto da un alleato | stessa frase | già giusto | invariato |

Frasi senza regola nei dati (la scheda non applica nulla, quindi niente da correggere): Zerk, Lookout's Spyglass, Ghost Scarf. Energizing Pill ha il predicato `perception` ma il suo effetto non è in libreria.

## Regole

Pagine ricavate dai numeri di piè di pagina dei .txt.

- Proximity Alert, Lost Omens Ancestry Guide p. 72: «+2 circumstance bonus to Perception checks made as initiative rolls».
- Elven Instincts, Lost Omens Character Guide p. 27: stessa frase.
- Ambush Awareness, The Mwangi Expanse p. 117: «Perception checks attempted as initiative rolls».
- Eye of Ozem, Lost Omens World Guide p. 47: «initiative rolls when using Perception».
- Overwatch Dedication, Guns & Gears p. 50: «When you roll Perception for initiative…».
- One with the Spirits, Divine Mysteries pp. 294-295: «Your Strikes gain the benefits of a ghost touch property rune. Whenever you deal damage with a Strike, you can choose to have that Strike deal spirit damage». Gli attacchi di una forma di battaglia sono Colpi, e «rather than its usual damage type» vale qualunque sia il tipo di partenza, anche quello personalizzato dal giocatore.
- Polymorph, Player Core p. 301: le statistiche della forma si correggono solo con bonus di circostanza, di stato e penalità. Riguarda i numeri, non il tipo di danno.

Casi limite provati: interruttore spento; effetto tolto con l'interruttore rimasto acceso; dadi extra di un altro tipo (tengono il loro); +1 spirituale della Trance (a parte con l'interruttore spento, nel totale con l'interruttore acceso, mai due volte); talento di 5° sotto e sopra il livello; slug e `_id`.

## Altri lettori controllati

- Iniziativa: `getInitiativeCheck` → `useInitiativeRoll` (desktop, mobile, dado fisico); offerte degli alleati; carta dell'effetto (`describeActiveEffect`).
- Tipo di danno del Colpo: i quattro lettori di «Tipo di danno personalizzato» (finestra dei dadi, `getStrikeDamageSources`, `damageBreakdown`, `getWeaponDamageParts`); riga del Colpo; ramo delle posizioni (passa dalla stessa `applyStrikeAlterationTraits`, non provato a parte).
- Forme: `computeBattleFormView` → linguetta «Forma».
- `dice.skillCheck`: grep di chiave e chiavi composte; la usava solo `RollableStatBox`, mai importato (`git log`), quindi nessun tiro salvato la porta.

## Comandi eseguiti

Vitest sempre con `--poolOptions.forks.maxForks=2`.

| Comando | Risultato |
|---|---|
| test di iniziativa, effetti attivi e trance (punto 1) | 14 file, 320 test verdi; poi 141 verdi |
| `src/utils/battleForm*`, `BattleFormTab*`, `importCycles`, `maelstromRivethunEffects` (punto 2) | 29 file, 425 verdi |
| 74 file di test dell'area (Colpi, tipo di danno, iniziativa, fixture del danno), prima di unire la base | 1 rosso: istantanea del danno, per la sola fixture nuova; aggiornata (45 righe aggiunte, 0 tolte) |
| dopo l'unione della base: istantanea, `qaFixtures`, i tre test nuovi, `i18nParity`, `importCycles` | 7 file, 3179 verdi, 32 saltati; `tsc -b` exit 0 |
| dopo le ultime aggiunte ai test: `battleFormSpiritDamage`, `qaFixtures` | 3146 verdi, 32 saltati; `tsc -b` exit 0; `eslint` pulito |
| `qaFixtures.test.ts`, alterazioni dei Colpi (SF2, H4, materiali, dadi) | verdi |
| `i18nParity` | verde |
| `npx tsc -b` | exit 0 |
| `eslint` sui file toccati | 0 errori; 4 avvisi preesistenti (`errataSystem.ts`, `pf2e-loader.ts`) |
| `generate:pf2e-data` e `tsc -b`, con la base `17b867e14` unita | exit 0 |
| `check:delegato --base origin/lavoro/migliorie-6` | **VERDE**: 23 file, tutti nell'area; 18 file di test verdi |
| `test:guardie`: esito | **verde**, circa 10 minuti: 94 + 14 + 3 file; 5869 test verdi, 35 saltati |

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì, con le eccezioni dette sotto |
| 2 | Stringhe in entrambe le lingue | sì: la nota della carta ha EN e IT, provata |
| 3 | Niente nomi inglesi in italiano | sì: nessun testo nuovo oltre alla nota |
| 4 | Slug e `_id` | sì per i talenti del punto 1 |
| 5 | Livello | sì per Elven Instincts e Ambush Awareness |
| 6 | Righe inerti nel pannello | non applicabile: nessuna riga nuova |
| 7 | Dati calcolati non salvati | sì: `damageTypeFromEffect` sta solo sulla copia del Colpo, la personalizzazione salvata resta (test) |
| 8 | Desktop e mobile | sì per codice comune; ricette a 1440 e 375 |
| 9 | Doppia applicazione | sì: il +1 spirituale non compare due volte (test sul tiro) |
| 10 | Il report dice quello che fa il codice | sì |
| 11 | Regola dal manuale | sì, sezione «Regole» |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | non applicabile: la precedenza sul tipo personalizzato vale solo per le alterazioni da effetto, oggi solo One with the Spirits |
| 14 | Test di tutta l'area | sì: 74 file |
| 15 | Tutte le strade dello stesso dato | sì, vedi «Altri lettori»; l'etichetta dei tiri delle forme non porta il tipo (visto di passaggio) |
| 16 | Collisioni e doppioni | non applicabile |

## Test visti rossi prima del fix

- `initiativePerceptionOnly.test.ts` › Ambush Awareness; i due casi di Overwatch Dedication con la spunta del pannello; l'effetto di libreria (4).
- `battleFormSpiritDamage.test.ts` › interruttore acceso; Tocco Spettrale; tentacolo della Devouring Dark Form (3).
- `WeaponsPanel.spiritDamageRoll.dom.test.tsx` › arma con tipo di danno personalizzato (la finestra diceva `1d4 + 11 fire + 1 spirit`).

Nati verdi, e perché: la nota della carta e i casi «già giusti» del punto 1 sono guardie; nel punto 3 gli altri casi sono nati verdi perché il tiro usava già l'arma alterata dal quinto giro. A mostrare che il test distingue è il confronto con l'interruttore spento (perforante, +1 spirituale a parte).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Ogni riga a 1440 e 375, in italiano e in inglese. «Effetti» si apre da «+Bonus → Effetti».

1. Fixture `I6a-goloma-sorveglianza-L8`, iniziativa con Percezione: **+17**. In «Effetti situazionali», tra i «Modificatori opzionali per un tiro», spuntare «Consapevolezza dell'Imboscata» (Ambush Awareness): **+19**. Scegliere «Furtività» come abilità per l'iniziativa e spuntare «Stavo Evitando l'Individuazione prima dell'incontro», lasciando la spunta accesa: **+2**, e il tiro non nomina il talento.
2. Stessa fixture, spunta del talento spenta: in «Effetti situazionali» accendere l'interruttore «Campo di Sorveglianza»: Percezione **+19**, Furtività **+2**. Con anche la spunta del talento: Percezione resta **+19** (due bonus di circostanza).
3. Stessa fixture, interruttore e spunta spenti: «Effetti» → «Campo di Sorveglianza» (in inglese «Overwatch Field»). La carta dice «Solo se tiri l'iniziativa con la Percezione»; Percezione **+19**, Furtività **+2**.
4. Fixture `O3S1-druido-forma-L12`, linguetta «Forma», anteprima Forma Animale (Scimmia): Pugno **+20**, `2d6+1` contundente. «Effetti» → «Uno con gli Spiriti»: ancora contundente, con Tocco Spettrale. In «Effetti situazionali» accendere «Danno spirituale (Uno con gli Spiriti)»: Pugno `2d6+1` **spirituale**, attacco invariato. Spegnere l'effetto: torna contundente senza Tocco Spettrale.
5. Fixture `I5a-guerriero-invocatore-L16`: «Effetti» → «Trance dello Spirito» e «Uno con gli Spiriti». Dalle opzioni del Pugnale scrivere «fuoco» in «Tipo di danno personalizzato» e salvare: scheda `1d4+11` fuoco +1 spirituale. Accendere l'interruttore: scheda `1d4+12` spirituale; tiro dei danni: titolo e storico dicono spirituale, totale = dado + 12, nessun «fuoco». Spegnerlo: torna fuoco.
6. Stessa scheda, interruttore acceso, Arco Lungo: tiro dei danni `1d8+6` spirituale. Con il pulsante del critico il tipo resta spirituale (la formula del critico non è verificata qui).

## Non verificato

- Nessuna prova nel browser (da brief).
- Suite completa, `test:isolated` per intero, audit degli effetti per intero, build.
- Il tipo spirituale sui Colpi di una posizione (stance): passa dallo stesso codice, nessun test dedicato.
- Un'arma magica a danno fisso o un'arma con colpi versatili scelti a mano insieme all'interruttore.

## Visto di passaggio

- La linguetta «Forma» tira i danni senza passare il tipo (`BattleFormTab.rollDamage(nome, formula)`): nella finestra dei dadi l'etichetta non nomina nessun tipo, né spirituale né quello della forma. La riga del Colpo lo mostra.
- Le spunte d'iniziativa legate a un'abilità (Harmlessly Cute e Ant Kholo: Inganno; Escaped from Time: Occultismo; Operatic Adventurer) si possono accendere con qualunque abilità d'iniziativa.
- Proximity Alert, Elven Instincts, Ambush Awareness ed Eye of Ozem sono spunte da accendere a ogni tiro, anche se il bonus vale sempre con la Percezione: è il disegno attuale (e i test lo affermano), forse meritano di essere automatici.
- Il +1 spirituale di Enter Spirit Trance non è letto dalle forme di battaglia (un test lo tiene fuori: è danno senza tipo di bonus, che Polymorph esclude).
- Zerk, Lookout's Spyglass e Ghost Scarf hanno il bonus solo nel testo.

## Decisioni

- Il campo di sorveglianza resta un bonus automatico dietro il suo interruttore; viene escluso quando l'iniziativa è con un'abilità.
- Aggiunta una nota sulla carta di «Overwatch Field».
- One with the Spirits vale per le forme di battaglia, Tocco Spettrale compreso; l'interruttore è spento di partenza, quindi il GM può dire di no. I dadi extra con un tipo proprio lo tengono.
- Un tipo di danno imposto da un effetto acceso vince sul «Tipo di danno personalizzato» dell'arma. Le alterazioni che non vengono da un effetto (fiala del Firework Technician) restano come prima: lì il tipo scritto dal giocatore vince ancora.

## Advisor

Quattro consultazioni: prima dei test del punto 1 e prima del codice del punto 2 (il contenuto non è più nel mio contesto dopo la compattazione); sul rosso del punto 3, da cui la correzione in un punto condiviso con asserzione anche sulla scheda e sulla personalizzazione salvata; prima di chiudere, da cui il controllo che la spunta d'iniziativa stia davvero nel pannello, il test sui numeri della ricetta 4, le ricette 3 e 6 corrette e la derivazione dei numeri di `I6a`.

## Candidato hook

`Grep` con `glob` a graffe di cartelle (`{utils,data}/**/*.ts`) che risponde «No matches» → riprovare con `path` sulla cartella (lezione già scritta in `docs/lezioni/shell-comandi.md`, errore ripetuto).

## Candidato strumento

«Un tipo di danno cambiato da un effetto» ha quattro lettori che rileggono la personalizzazione per conto loro → una riga nella matrice K9 (variante «tipo personalizzato» + effetto di libreria acceso, scheda contro tiro) lo vedrebbe.
