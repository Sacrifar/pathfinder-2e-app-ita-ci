# Lotto 1I-b: effetti d'eredità, scelte, spunta e incantesimo (parte di N16: BE-24, BE-26, BE-29)

## Esito

- **Corrette:** BE-24, BE-26 (confermata dal manuale) e BE-29.
- Branch `claude/fix-1i-b-scelte` da `origin/lavoro/migliorie-6` (5d42477c8).
- `featSupplementRules.ts` e `originGrants.ts`, indicati dal piano, **non sono stati toccati**.

## Chiavi: prima → dopo (audit di background ed eredità)

| Difetto | Chiavi prima → dopo |
|---|---|
| BE-24 Umano Custode (BB) | 4 → 0 |
| BE-26 Lucertoloide Makari | 1 → 0 |
| BE-29 Marchiato dalla Maledizione | 2 → 0 |

Giro completo (`AUDIT_FULL=1`, **tutte e due le parti**, filtro `backgroundHeritage`) con l'elenco già accorciato: **verde**, 2 file, 7/7, 526 s: nessuna chiave nuova. `KNOWN_CASES` invariato.

**Lo stesso audit andava corretto per BE-24.** Il primo `audit:effects` era rosso su `backgroundHeritageParte2` con le due regole del Custode come «difetti nuovi»: le scelte «armatura» e «Tempra» erano provate solo sul Guerriero, che quei gradi li ha già, e il Mago di prova prendeva la prima scelta (Punti Ferita). Ho aggiunto in `backgroundHeritageChecks.ts` la scheda mancante: il Mago di 20° e di 1° livello con la scelta che la regola nomina (al 20° ha già Tempra esperto). Vale solo per le regole `ActiveEffectLike` su `system.saves.*` o `system.proficiencies.*` che aspettano una scelta della fonte; con questi due stati il file è verde. Un giro intermedio, fatto prima su una sola parte e dichiarato verde da me, non copriva il Custode.

## File e comportamento

File fuori dall'elenco del brief (che nominava `featSupplementRules.ts`, `originGrants.ts`, spunte e incantesimi innati): `recalcDefenses.ts`, `spellListData.ts`, `adjustModifierRules.ts`, `innateSpellSources.ts`, `types/character.ts`, `visibleSheet.ts`, `backgroundHeritageChecks.ts` (gli ultimi tre non erano nel mio messaggio al coordinatore).

| File | Cambio |
|---|---|
| `src/utils/recalcDefenses.ts` | `heritageDefenseRanks`: gli `ActiveEffectLike upgrade` del retaggio sui tiri salvezza e sulle categorie di armatura, col predicato deciso sulla scheda. L'Umano Custode con «Tempra» è esperto, con «armatura» è addestrato nelle armature medie (e la CA con un'armatura media indossata lo somma). Non abbassa mai un grado della classe |
| `src/data/innateSpellSources.ts` | le righe innate del retaggio ricevono `removedTraits` dalle `ItemAlteration` sugli incantesimi (`traits` / `remove`, solo lancio innato); Makari: tradizione **divina** (prima usciva arcana) e `nameIt` «Lucertoloide Makari» (prima «Lizardfolk Makari» nella fonte della riga) |
| `src/types/character.ts` | campo `InnateSpell.removedTraits` |
| `src/utils/spellListData.ts` | `getInnateSpellList` dà una copia dell'incantesimo senza quei tratti: riga, dettaglio, tiro e stampa leggono quella |
| `src/utils/adjustModifierRules.ts` | `bonus:tag:<tag>` non è più una condizione del tiro: la regola cambia le FlatModifier della stessa fonte con quel tag; `listTaggedToggleAdjustments` per il pannello |
| `src/utils/situationalEffects.ts` | riga del pannello per l'interruttore «Sono maledetto»; accesa, le due spunte sul tiro passano da +2 a −2 di circostanza (nessuna spunta in più) |
| `src/i18n/it.ts`, `en.ts` | `situational.situation.curse-marked:cursed`: «Sono maledetto (esclusa la maledizione di classe)» / «I am cursed (class curses excluded)». «Sono maledetto» viene dal brief; la parentesi riprende la description |
| `docs/MAPPA-APP.md` | i tre percorsi nuovi (§1.1 e spunte) |
| `src/utils/heritageEffects1ib.test.ts` (nuovo) | test dei tre punti |

**Schede salvate.** Un Umano Custode con la scelta già fatta riceve ora il grado. Un Makari vede il trucchetto divino invece che arcano (i numeri degli innati non cambiano per la tradizione, salvo effetti che nominano una tradizione). Nessuna scelta e nessun talento si cancella.

## Regole e frasi

| Voce | Frase della description | Test |
|---|---|---|
| Warden Human (BB) | «You become an expert in Fortitude saving throws» / «You become trained in medium armor» | BE-24 |
| Makari Lizardfolk | «which you can cast as a divine innate cantrip at will […] When you cast this cantrip, it loses the manipulate trait» | BE-26 |
| Curse-Marked | «As long as you are not cursed yourself (barring a class-based curse […]) you gain a +2 circumstance bonus […] If you are cursed, you instead gain a –2 circumstance penalty to these rolls» | BE-29 |

**Manuali.** BE-26: *Lost Omens Tian Xia Character Guide*, «Makari Lizardfolk»: stesso testo della description («it loses the manipulate trait»). Cumulo delle penalità: *Player Core*, p. 10 (numero di pagina del testo estratto), «Bonuses and Penalties»: dello stesso tipo si usa solo la penalità peggiore (provato con un'altra penalità di circostanza). Livello: nessuno dei tre effetti dipende dal livello.

## Dopo la revisione (0 alte, 0 medie, 1 bassa)

**Bassa corretta: la tradizione divina del Makari vale anche per i talenti di stirpe.** *Tian Xia Character Guide*: «The tradition of any spells or magical abilities you gain from a lizardfolk heritage or ancestry feat is divine instead of its normal tradition». In `getAllInnateSpellsForCharacter` le righe innate dei talenti col tratto `lizardfolk` diventano divine quando il retaggio è il Makari (la frase è solo nel testo: nessuna regola nei dati). Cambiato retaggio tornano alla loro tradizione; nessuna scelta si cancella.

Censimento dei talenti lucertoloidi con incantesimi o magia (sonda temporanea sulla scheda, poi cancellata; il registro si riempie in parte in automatico dal testo, quindi un grep sul file non basta):

| Talento | Fonte innata | Altro retaggio → Makari |
|---|---|---|
| Bone Magic | sì (a mano) | trucchetto primale → divino |
| Ancestral Form, Bone Caller, Bone Investiture, Primal Rampage, Fossil Rider, Mooneater | sì (in automatico) | primale → divino |
| River Adaptation | sì (in automatico) | già divino nel testo |
| Spiritual Headhunter (Talking Corpse) | **no** | non è tra gli incantesimi della scheda: non coperto |
| Scion Transformation (Enlarge permanente) | **no** | nessuna riga: non coperto |
| Spirit Coffin (Colpi magici), Crocodile's Twin (famiglio) | no | la scheda non dà una tradizione a queste capacità |

**Note di `ruleCoverage.json`** (autorizzate dal coordinatore): le righe di Makari `property:traits` e di Marchiato `AdjustModifier` ora dicono quale codice legge la regola. Chiavi e conteggi invariati. 5 file di audit (`ruleCoverage`, `k16Occorrenze`, `ruleFields`…) 108/108 e 11 file di `src/utils` che la leggono 355/355.

**Controlli sul codice finale, dopo la revisione:** `AUDIT_FULL=1` col filtro `backgroundHeritage` (due parti) verde 7/7; test collegati agli innati 26 file, 333/333 (prima dei sei test per talento), `heritageEffects1ib` 28/28; **test:guardie: esito verde**, 232 s; `check:delegato` **VERDE**; `npm run lint` 0 errori, 62 avvisi (il tetto). `audit:effects` intero non ripetuto.

## Estensione dei lettori

I tre lettori sono generici, ma oggi toccano **una sola voce ciascuno** (grep sui dati):

- gradi di salvezza o armatura da `ActiveEffectLike` in retaggi: solo `warden-human-bb`;
- `ItemAlteration` su incantesimi con `mode: remove` tra i retaggi con `itemType: spell`: solo `makari-lizardfolk`;
- `bonus:tag:`: solo `curse-marked` e `effect-sheltering-wing` (un effetto: le sue AdjustModifier non sono tra le fonti lette qui, quindi non cambia).

## Altri lettori controllati

`armorProficiencies` (`syncArmorClassProficiency`, CA con armatura media nel test); `saves` (ricalcolo); righe innate: `SpellsPanel` e `printSpells` passano da `getInnateSpellList`, il dettaglio e il tiro ricevono l'incantesimo della riga; `visibleSheet` (audit); tick: `listOptionalRollModifiers` e `getOptionalRollModifiers`; `applyAdjustModifierBuffs` richiede uno `slug` e non cambia.

## Modifiche sotto `src/audit`

| File | Cambio |
|---|---|
| `backgroundHeritage.known.ts` | tolte le voci BE-24, BE-26, BE-29. Restano le eccezioni del Makari (`ChoiceSet(cantrip)`) |
| `visibleSheet.ts` | la riga innata fotografata include `removedTraits` (si vede nel dettaglio e nel tiro): senza, l'audit non vede la regola agire |
| `backgroundHeritageChecks.ts` | stati «Mago 20 e 1 con la scelta» per i gradi che aspettano una scelta (vedi sopra) |

## Comandi eseguiti (con risultato)

| Comando | Risultato |
|---|---|
| `heritageEffects1ib.test.ts` prima di ogni fix | BE-24: 4 rossi; BE-26: 3 rossi; BE-29: 4 rossi |
| file di test collegati ai tre punti (12 file) | 193/193 |
| pannello e AdjustModifier (17 file, con `situationalNoChange`, `situationalRowNames`, `backgroundToggleNames`) | 296/296; `situationalNoChange.baseline.json` non riscritto |
| `AUDIT_FULL=1 … backgroundHeritage` (due parti, sul codice finale) | verde, 7/7 |
| `npx tsc -b`; eslint sui file toccati | 0 errori; 0 problemi |
| `npm run audit:effects` (prima della correzione dell'audit) | 60 file su 61 verdi (684 test, 5 saltati; compresi `k16Occorrenze`, `ruleCoverage`, `obsidianEsporta`), **1 rosso**: `backgroundHeritageParte2`, vedi sopra. Dopo la correzione ho rilanciato **solo** le due parti di background ed eredità, in giro completo e normale: `audit:effects` intero non ripetuto. La funzione cambiata (`buildContext`) è usata solo da `backgroundHeritageSuite.ts`; `sceltaTalenti` importa dallo stesso file altre funzioni, non cambiate |
| due parti di background ed eredità, giro normale (sul codice finale) | verde, 2 file, 7/7 |
| `k16Occorrenze` (dentro `audit:effects`) | verde; `k16Occorrenze.baseline.json` non riscritto e senza righe di queste tre voci (grep senza maiuscole su `warden human`, `makari`, `curse-marked`: nessuna) |
| test:guardie: esito | **verde**, 361 s (63 file principali, 12 di audit, 1 isolato) |
| `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`) | **VERDE** (area, residui, sezioni, i18n, dati, `tsc -b` 0 errori, eslint 0 su 12 file, fixture QA, 5 file di test dei file cambiati) |
| `npm run lint` | 0 errori, 62 avvisi (il tetto) |

Suite completa, `test:isolated`, build: non lanciati (li fa il coordinatore). Nessuna fotografia riscritta.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì |
| 2 | Stringhe in due lingue | sì: una chiave nuova in en e it, testata |
| 3 | Niente inglese nell'interfaccia italiana | sì per la riga nuova e la fonte del Makari; il testo «solo se» delle due spunte c'era già (vedi browser) |
| 4 | Slug e `_id` | n.a.: nessun rilevatore di talento o oggetto |
| 5 | Livello | n.a.: nessun effetto dipende dal livello; il non abbassare i gradi di classe è provato al 9° e all'11° |
| 6 | Righe inerti nel pannello | sì: la riga cambia le due spunte da +2 a −2, e nasce solo se la regola ha bersagli |
| 7 | Dati calcolati non salvati | gradi e `removedTraits` ricostruiti a ogni ricalcolo; spariscono cambiando retaggio (testato) |
| 8 | Desktop e telefono | stessa logica; non verificato nel browser |
| 9 | Doppia applicazione | sì: con la spunta accesa restano due tick (testato), nessun tick alternativo |
| 10 | Report = codice | sì |
| 11 | Regola con frase | tabella sopra |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | vedi «Estensione dei lettori» |
| 14 | Test dell'area | sì, grep senza distinzione di maiuscole sugli slug toccati |
| 15 | Tutte le strade | «Altri lettori controllati» |
| 16 | Collisioni | la riga usa gli id dei tick (da accesa non li ripete); due fonti innate dello stesso incantesimo: vedi «Non verificato» |

## Test visti rossi prima del fix

`src/utils/heritageEffects1ib.test.ts`:

- BE-24 › «Tempra: diventa esperto…», «armatura media: addestrato…», «armatura media indossata: la CA somma la competenza», «cambiato retaggio, i gradi spariscono…»
- BE-26 › «Divine Lance: la riga innata non ha Manipolazione ed è divina», «Forbidding Ward: …», «cambiato retaggio la riga sparisce…»
- BE-29 › «spenta: la riga c’è…», «accesa: i due tiri diventano −2…», «sul tiro salvezza il −2 si sottrae…», «il nome della riga è nelle due lingue»

Dopo la revisione (visti rossi disattivando la correzione): «Magia delle Ossa (_id) col Makari», «Magia delle Ossa (slug) col Makari», «cambiato retaggio torna primale; la scelta resta», e i sei «<talento>: primale con un altro retaggio, divino col Makari» (9).

Gli altri sono guardie, verdi anche prima.

## Da ricontrollare nel browser

A 1440 e 375:

1. Umano Custode (BB), Mago: scelta «Tempra» il tiro salvezza risulta Esperto; scelta «armatura», con un'armatura media indossata la CA somma la competenza.
   (L'armatura del test è «Corazza», nome dell'app per Breastplate.)
2. Lucertoloide Makari, tab Incantesimi, Innati: il trucchetto è divino; aprendo il dettaglio non c'è Manipolazione.
3. Marchiato dalla Maledizione, pannello situazionale: riga «Sono maledetto…» spenta (elenca −2 su tiri salvezza e abilità, «serve un tiro») e accesa (le due spunte sul tiro diventano −2). Guardare il testo «solo se» in italiano (condizioni «maledizione» e «disattivare un pericolo»).

## Non verificato

- Niente nel browser; CI di GitHub non lanciata.
- Il Beginner Box e la guida di Bastion of Blasphemies non sono tra i manuali: per BE-24 e BE-29 vale la description.
- La prova di contrasto (`counteract-check`) non arriva a nessun tiro della scheda (già dichiarato in `ruleCoverage.json`): il ±2 vale per tiri salvezza e abilità.
- Magia delle Ossa: il testo fa scegliere se i suoi innati sono primali od occulti; l'app li segna sempre primali (anche con un trucchetto occulto), tranne col Makari, dove sono divini. Comportamento preesistente.
- Due fonti innate dello stesso incantesimo si fondono in una riga (per `spellId`, come prima): i tratti e la tradizione seguono la fonte che vince, il retaggio.

## Resta aperto (non di questo lotto)

- `ruleCoverage` non ha un rilevatore per i due lettori nuovi: le due occorrenze restano «ignorate con motivo», con il motivo vero.
- Spiritual Headhunter e Scion Transformation non sono fonti innate della scheda (vedi censimento).
- Magia delle Ossa con la scelta «occulto» (vedi «Non verificato»).

## Lezione nuova

- Lezione nuova: docs/lezioni/test-tipi-lint.md — l'audit di background ed eredità è in due file: col percorso gira solo la parte 1, serve il filtro `backgroundHeritage`.

## Candidato strumento

- Candidato strumento: note di `ruleCoverage.json` che restano dopo che la scheda comincia a leggere la regola → `ruleCoverage` dovrebbe segnalare un'occorrenza ignorata il cui esito cambia quando si toglie la regola.

## Decisioni richieste

Nessuna.

## Advisor

- Prima di scrivere codice: due cause distinte per BE-29 (`slug` assente e `bonus:tag:` letto come condizione), scale diverse dei gradi per BE-24, gancio `getInnateSpellList` e tradizione arcana per BE-26.
- A lavoro committato: nessun cambio al codice; chiesti tipi, `audit:effects`, grep dei test senza maiuscole, e corretti un titolo e la stirpe di un test.
- Prima del push: nessun cambio al codice; chiesti la prova su K16 e sul giro normale, il grep sugli usi del file di audit cambiato e le righe di report qui sopra.
