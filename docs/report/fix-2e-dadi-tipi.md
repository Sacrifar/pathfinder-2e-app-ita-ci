# Lotto 2E «finestra dei dadi, tipi» (N24, N25)

## Esito

Fatto. Branch `claude/fix-2e-dadi-tipi` (base `origin/lavoro/migliorie-6`, 4ebf2b704). Commit: `c1775a9e6` (N24), `64f5b3c0e` (N25), più la riga di stampa e il report.

## File e comportamento

**N24.** I dadi delle rune elementali accese e quelli dei privilegi di classe (Potenziamento Offensivo dell'Inventore, dadi degli ikon) entrano in `extraTypedDice` e `diceGroupTypes`: titoli di danno / critico / triplo ed etichetta del tiro li nominano col tipo, come la carta («+1d6 fuoco»). I numeri tirati non cambiano.
- `utils/weaponStrikeView.ts`; `utils/conditionalDamage.ts` (`activeElementalParts`: dadi e tipo da una sola funzione). `GlobalDiceDisplay.tsx` non è servito.

**N25.** Regola, GM Core «Casting Spells from a Wand» (stessa frase per i bastoni; per le pergamene la frase continua oltre la riga letta, 15585): «Because you're the one casting the spell, use your spell attack modifier and spell DC». Gli oggetti che stampano numeri propri usano quelli (description):
- Gate Attenuator: «The gate attenuator casts a 1st-rank spell, with a spell attack modifier of +7 and spell DC of 17» (superiore: +18 / 28). «If you're a kineticist and the spell's element matches one of your kinetic elements, you can use your impulse attack modifier instead of the spell attack modifier or your impulse DC instead of the spell DC»: attacco e CD si scelgono separatamente, e l'app prende il più alto di ciascuno.
- Troubadour's Cap: «You cast Hypnotize (DC 37)», «casting Prismatic Spray (DC 35)».

Ricerca: tra gli oggetti di `spellGrantingItems*.ts` trovati dalla scansione (29 file letti, 36 id estratti) solo questi tre stampano una CD o un attacco per l'incantesimo che concedono (Shadowmist Cape nomina la CD di Percezione del nemico). Per Troubadour's Cap e Gate Attenuator **cambiano i numeri a schermo e tirati** rispetto a prima (prima: quelli dell'incantatore).

Cosa si vede:
- sezione «Concessi da oggetti»: striscia con attacco e CD dell'incantatore, solo se almeno una riga non ha numeri propri e l'intestazione con quei numeri non c'è già; le righe degli oggetti con numeri propri li scrivono accanto al nome dell'oggetto;
- stampa: la stessa striscia come riga «stats»; per i numeri propri una riga intera sopra l'incantesimo (la nota accanto al nome è tagliata a 30 mm, `.ps-sp-note`). Un non incantatore senza innati prima non stampava nessun numero per gli oggetti: ora sì.

File: `utils/spellPanelStats.ts` (`getItemRowStats`, `showsItemCasterStats`), `desktop/spells/InnateSpellsTab.tsx`, `desktop/spells/buildSpellRollData.ts`, `data/spellGrantingItems.ts`, `data/spellGrantingItemsFixed.ts`, `utils/printSpells.ts`, `utils/printSpellPage.ts`, `print/PrintPage4.tsx`. `utils/innateSpellStats.ts` non è servito. **2F (stampa) parte da `printSpellPage.ts` cambiato** (tipo di riga `item-stats`).

Nessuna stringa nuova (riusate `spells.itemGranted`, `stats.spellAttack`, `stats.spellDC`, `print.attack`, `print.spells.dc`). Nessun CSS toccato.

## Chiavi: prima → dopo

| chiave | prima (normale / completa) | dopo |
|---|---|---|
| K9-01 | 2 / 22 | tolta |
| K9-09 | 8 / 20 | tolta |
| K9-E1 (eccezione, rimasta senza casi) | 16 / 52 | tolta |
| K9-05 | 2 / 2 | tolta |

Altre modifiche sotto `src/audit`:
- `k9Parity.known.ts`: tolti anche i riconoscitori delle rune.
- `k9ParityLib.audit.test.ts`: la prova del riconoscitore di K9-01 ora dice che un dado non nominato resta scoperto.
- `k9Spells.audit.test.ts`: il lettore della stampa legge anche le righe `item-stats` (attacco e CD veri, confrontati con lo schermo).
- `obsidianEsporta.audit.test.ts`: la prova sul legame K9-05 / B032 è un ciclo sui legami dichiarati.
- `k9ParityLib.ts`, `k9Strikes.audit.test.ts`: solo commenti con le chiavi tolte.

Obsidian: `DEFECT_BUGS` è vuoto. `docs/BUG-REGISTRO.md`: aggiornata B032 (corretto, «visto»).

Fotografie riscritte: `src/utils/__snapshots__/strikeDamage.json` (`-u` sul solo file): nei Colpi dell'Inventore della fixture il dado di Potenziamento Offensivo ha ora il tipo `fire` in `diceGroupTypes` ed `extraTypedDice`; formule e totali invariati.

## Comandi eseguiti (con risultato)

- **test:guardie: verde** (63, 12 e 1 file; circa 4 minuti).
- `npm run audit:effects` (PC libero): 61 file verdi.
- Audit K9 completo (`AUDIT_FULL=1`, `src/audit/k9*` e Obsidian): prima della riga di stampa 126 verdi e 1 rosso (stampa degli oggetti di Q09, poi corretto); dopo, rilanciati `k9Spells` e `k9ParityLib` completi (17 verdi), che sono i soli audit a leggere la stampa degli incantesimi.
- 76 file di test dell'area (pannello e stampa incantesimi, oggetti, costruttore del Colpo): 2108 verdi.
- `npm run obsidian:esporta -- --vault <cartella temporanea>`: 500 file, avvisi 0 (mai sul vault vero; lanciato prima della sola riga di stampa).
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): `tsc -b`, eslint, parità EN/IT, fixture QA e test dei file cambiati verdi; unico rosso il report mancante (rilanciato dopo averlo scritto).
- `situationalNoChange`: pannello situazionale non toccato.

## Test visti rossi prima del fix

- `GlobalDiceDisplay.tipiDadi.dom.test.tsx` › «runa Fiammante e Astrale accese…» e «Inventore, Potenziamento Offensivo…». Non rosso: «runa spenta: nessuna nota» (guardia).
- `itemSpellStats.dom.test.tsx` › bacchetta, Gate Attenuator, Cappello del Trovatore (rossi al primo giro per la striscia o i numeri mancanti).
- «Cineta con l'elemento dell'oggetto…»: al primo giro rosso per un errore di preparazione; rivisto rosso per il motivo giusto spegnendo `impulseForMatchingElement` (7 / 17 invece di 15 / 24).
- Le due prove di stampa sono nate dopo il codice e non sono mai state rosse da sole; il testimone della stampa è `k9Spells` rosso su Q09. La riga `item-stats` e il caso del non incantatore non sono stati visti rossi.
- Dalla prova del Cappello ho tolto il controllo sulla finestra: i suoi due incantesimi non hanno danni né tiro per colpire e la finestra non si apre.

## Checklist

1. Test rosso prima del fix: sì, con le eccezioni dichiarate sopra.
2. EN e IT: sì, nessuna stringa nuova; prove in italiano.
3. Nomi inglesi in italiano: nessuno aggiunto. Le rune di tipo `positive` e `physical` si leggono «positivo» e «fisico», le parole che usa già l'app.
4. Slug e `_id`: i numeri stampati sono legati al `_id` dell'oggetto e dell'incantesimo, come il registro degli oggetti.
5. Livello: n.a. (la CD d'impulso segue il livello tramite le funzioni esistenti).
6. Righe inerti nel pannello: n.a.
7. Dati calcolati salvati: no.
8. Desktop e mobile: stesso componente; da guardare nel browser.
9. Doppia applicazione: i bonus già nell'attacco d'impulso passano in `existingAttackBonuses` col selettore `spell-attack` (non provata con un buff acceso).
10. Report = codice: sì.
11. Regola dal manuale: sì (sopra); numero di pagina non riportato.
12. Advisor: sì.
13. Estensione ad altri oggetti: solo i tre oggetti con numeri nella description (sopra).
14. Test dell'area: sì.
15. Strade dello stesso dato: finestra (offerta, titolo, tiro), riga, stampa.
16. Collisioni: la striscia nuova riusa `innate-stats-strip` (come quella di focalizzazione) per avere la stessa regola mobile; nessun test la conta. La chiave `item:<id oggetto>` è per oggetto: due copie identiche danno gli stessi numeri, salvo due Gate Attenuator con elementi diversi su un Cineta (conta la prima voce).

Altri lettori controllati: `buildWeaponStrikeViews` (WeaponsPanel, armedTickSync con callback vuota, audit K9), `extraTypedDice` (titoli, etichetta), `diceGroupTypes` (colore dei dadi 3D, K9); righe degli oggetti: `InnateSpellsTab`, `getSpellPrintData`, `buildSpellRollData`.

## Da ricontrollare nel browser

- Scheda → Incantesimi → innati, a 1440 e 375 px, con una bacchetta, un Gate Attenuator e il Cappello del Trovatore: striscia sotto «Concessi da oggetti»; i numeri accanto al nome dell'oggetto non allargano la colonna del nome e vanno a capo senza tagli.
- Stampa, pagina incantesimi, stessi oggetti: la riga «Attenuatore del Portale · Attacco +7 · CD 17» sta in una riga della colonna senza tagli.
- Spada con runa Fiammante accesa: titoli di danno e critico ed etichetta del tiro; colori dei dadi 3D come prima.

## Non verificato

- Browser: niente.
- Con `DEFECT_BUGS` vuoto, la resa nelle note Obsidian del legame difetto ↔ bug non ha oggi un testimone (la risoluzione dei legami è provata con dati finti).
- I numeri stampati da un oggetto restano quelli della description: non ci applico condizioni (Spaventato ecc.). Le spunte della finestra si possono ancora aggiungere.
- Bastoni: la loro lista di incantesimi non passa dalla sezione «Concessi da oggetti», non l'ho toccata.

## Seguiti notati (non corretti)

- Troubadour's Cap: Hypnotize è «once per hour», l'app conta un uso al giorno per tutti e due.

- Primeval Mistletoe (Greater): la description ha anche Activate—Cultivate (effetto di Field of Life), che l'app non elenca.

## Secondo giro: difetti bassi preesistenti in `spellGrantingItems*.ts` (dal revisore di #380)

1. Gate Attenuator (Greater), Terra: ora Sand Form di rango 5 (Rage of Elements p. 224 e description), non Pressure Zone. Un salvataggio con Pressure Zone concessa dall'oggetto passa a Sand Form al ricalcolo.
2. Cappello del Trovatore: Prismatic Spray di rango 7, Hypnotize resta 3. Nuovo campo per incantesimo `spellRanks` (letto in `utils/itemGrantedSpellList.ts`).
3. Stessa causa del punto 2, trovata dalla guardia «mai sotto il rango base»: Primeval Mistletoe concedeva One with Plants (rango 2) al rango 1, e il superiore al 6. Ora 2 in tutti e due (la description alza al 6 solo Anoint).
4. Gate Attenuator (Major) aggiunto: +27 / CD 37, incantesimi di rango 8, nomi italiani già esistenti (nessuno nuovo). Livello 17.
5. `noLegacyCleanup`: gli incantesimi del maggiore e Sand Form del superiore restano fuori dalla pulizia dei salvataggi vecchi. Senza, chi aveva imparato a mano Earthquake, Whirlwind o Sand Form e teneva l'oggetto in inventario li perdeva al ricalcolo.

Test (`data/spellGrantingItems.test.ts`), visti rossi prima del fix: Terra del superiore (tabella contro description, e salvataggio con Pressure Zone), maggiore mancante, rango del Cappello, rango di Primeval Mistletoe, guardia sul rango base. I tre sugli incantesimi imparati a mano sono stati visti rossi aggiungendo le scelte senza l'esclusione. Il caso del Gate Attenuator di livello 3 era già verde.

Frequenza oraria di Hypnotize: resta un seguito, non toccata.

Comandi del secondo giro: 8 file dell'area (`spellGrantingItems*`, `itemGrantedSpellList`, `itemSpellStats.dom`, `printSpells`, `customItemSpells`, `grantedItemsInactive`): 85 test verdi; altri file che nominano gli oggetti o leggono la tabella (`summonSpellSources`, `italianLiteralPropsScan`, `i3Bacchette`, `h8Bacchetta`, `innateSlugResolution`, `spellshapeEffects`, `RestModal.wand`, di nuovo `spellGrantingItems*`): 9 file, 121 verdi; `k9Spells` e `k9ParityLib` completi: 17 verdi; test:guardie: verde (63, 12 e 1 file); `check:delegato --base origin/lavoro/migliorie-6 --allow "docs/*,docs/report/*,scripts/obsidian/*,src/**"`: VERDE. Gli ultimi tre sono stati lanciati prima del solo spazio aggiunto nella nota italiana del Cappello.

Non verificato nel secondo giro: `audit:effects` non rilanciato; browser: niente. Con il maggiore gli oggetti con numeri propri nella description diventano quattro (le frasi «tre oggetti» sopra e al punto 13 sono del primo giro).

Da ricontrollare nel browser: scelta dell'elemento sul maggiore, riga con attacco +27 e CD 37, rango 7 di Spruzzo Prismatico sul Cappello.

Seguito: la pulizia dei salvataggi vecchi continua a togliere un incantesimo imparato a mano se è tra le scelte storiche del Gate Attenuator (base e superiore, Sand Form esclusa) e l'oggetto è in inventario, anche non investito. È il comportamento voluto dal codice, non corretto.

## Terzo giro: ripiego dei salvataggi vecchi (difetto medio, dal revisore di #380)

`recalcSpells.processSpellGrantingItems` toglieva a ogni ricalcolo un incantesimo imparato a mano se in inventario c'era un oggetto che può concederlo. Ora il ripiego gira solo sui salvataggi senza `itemGrantedSpells`; il campo viene scritto allo stesso passaggio, e inizializzatore e cambio di classe lo conservano. Resta: in un salvataggio vecchio, al primo ricalcolo, la pulizia vale ancora anche per un incantesimo imparato a mano. Questo sostituisce il seguito sulla pulizia scritto sopra.

Test visti rossi prima del fix: «un incantesimo imparato a mano resta» (oggetto non investito; attunato a un altro elemento). Guardia verde anche prima: «un salvataggio senza il campo fa ancora la pulizia».

Comandi: 15 file dell'area (oggetti con incantesimi, stampa, bacchette, riposo, ricalcolo, inizializzatore): 170 test verdi; `k9Spells` e `k9ParityLib` completi verdi (2 file); test:guardie verde (63, 12 e 1 file); `audit:effects` 61 file verdi (686 test, 5 saltati); `check:delegato` con lo stesso `--allow` del secondo giro: VERDE. Browser: niente. Registro: B741-B745.

## Decisioni richieste

Nessuna. Da sapere: i numeri di Gate Attenuator e Troubadour's Cap cambiano (sopra).

## Advisor

(1) Prima del codice: una sola funzione per dadi e tipo delle rune, conseguenze su K9-E1 e fotografia, regola prima della direzione per N25. (2) A lavoro in commit: frase falsa in mappa, test dell'area, taglio a 30 mm in stampa (riga `item-stats`), test del Cineta da rivedere rosso, caso del non incantatore in stampa. (3) Secondo giro, prima di scrivere: pulizia dei salvataggi vecchi, ranghi per incantesimo, guardia sul rango base. (4) Prima del push: test degli altri lettori e report.
