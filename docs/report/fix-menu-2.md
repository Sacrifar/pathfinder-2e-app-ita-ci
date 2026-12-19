# Fix: menu delle scelte che la guardia non vedeva

Ramo `claude/fix-menu-2`, sopra la #755 (non ancora unita quando il lavoro è partito).

## Esito

Due difetti corretti:

1. **Arma Verdeggiante** (talento da Druido): il menu dell'arma già posseduta mostrava «Longsword», «Longbow», «Staff».
2. **Ranger, Forza Animale**: il menu «rune da» della finestra mostrava il nome salvato nello zaino, in inglese.

Il resto dei tre gruppi è già in italiano. La guardia ora legge anche le opzioni con prerequisito, le armi dello zaino, le giunzioni del Cineta e la finestra delle scelte di retaggio e background (prima non la leggeva).

**Due difetti di funzione, non di traduzione, trovati e non corretti**: i menu di Foxfire e di Sprite's Spark ignorano il retaggio (dettagli in «Visto di passaggio»).

## Due ritocchi chiesti dal coordinatore (2026-12-13)

1. **Etichette ripetute nelle condizioni** (`src/utils/rollAtomLabel.ts`): in un gruppo «o»/«e» l'etichetta comune si scrive una volta, in IT ed EN: «Azione: Mentire o Intuire le Intenzioni», «Action: Lie or Sense Motive». Le voci dello stesso tipo si avvicinano. Se si raggruppa, le voci senza etichetta vanno per prime, per non sembrare una della serie («Finalizzatore, Azione: Mentire o Nascondersi»). Negazioni («non: …») ed elenchi senza «o»/«e» restano voce per voce. Attese aggiornate per questa decisione: Android, Bambola e Shoony in `ancestryFeatureEffects.test.ts`, per esempio «Effetto con tratto: Malattia, Veleno o Radiazioni».
2. **Harbor Guard Moonlighter**: la descrizione dice «Guardia Portuale» (tre punti, plurale compreso), come il nome del background.

Test visti rossi senza il raggruppamento (soglia disattivata a mano): 3 nuovi in `rollAtomLabel.test.ts` e l'attesa di Android, Bambola e Shoony. `harborGuardName.test.ts` non è stato eseguito sul testo vecchio, che conteneva «Guardia del Porto» tre volte.

Comandi: i test che scrivono condizioni (più `src/i18n` e `src/data/i18n`) in tre blocchi, 255 file e 5263 test verdi; `tsc -b` ed eslint sui file cambiati puliti.

Da ricontrollare nel browser, a 1440 e 375, IT ed EN:
- **Android** (riga «Costruito» nel pannello situazionale): la condizione in IT è «Effetto con tratto: Malattia, Veleno o Radiazioni», con l'etichetta una sola volta; in EN una sola volta anche l'etichetta inglese.
- **Harbor Guard Moonlighter** (scelta del background, descrizione): «Guardia Portuale», mai «Guardia del Porto».

## Censimento

### 1. Menu delle finestre di classe

- 32 file, 232 righe con `<option` (come nel brief), che il parser TypeScript conta come 228 elementi; 118 di questi non chiamano `t()`.
- Fonti lette: tabelle con `nameIt`, `t()`, `getInventoryEntryOptions`, `originOptionLabel`, nomi propri. I nomi uguali nelle due lingue sono nomi propri (materiali, armi, linee, lingue).
- Ripieghi su un identificativo grezzo: rune degli armamenti del Campione (14 su 14 con `nameIt`), incantesimi di evocazione (tutti trovati), abilità del Mastermind e del Taumaturgo (tabelle complete).
- Un solo difetto: le fonti delle rune di Forza Animale.

### 2. Scelte sugli oggetti posseduti (18)

| Scelta | Esito |
|---|---|
| Signature Weapon, Aristocratic Arms | già in italiano (`designatedLabel`) |
| Verdant Weapon, arma già posseduta | **corretta** |
| 16 icone dell'Exemplar (`existingIkon`) | le icone d'arma hanno il menu in `ExemplarModal` con `getInventoryEntryOptions`, già in italiano; per le altre icone non c'è un menu di oggetti |

### 3. Opzioni con prerequisito

I 72 insiemi e le 442 opzioni del brief sono quelli dei file JSON di talenti (55, 303) e privilegi di classe (17, 139). La lettura dei talenti fatta dall'app (`parseFeatChoices`, con le regole aggiunte a mano) ne dà 57 con 361 opzioni.

- **Talenti**: la guardia salva ogni opzione come scelta già fatta e la legge dal produttore dello schermo: 298 opzioni. Le altre 63 sono di Dragon Disciple (50: il tipo di danno non è un menu, lo scrive il riquadro «Tipo di drago», in italiano) e di Sprite's Spark (13: il menu non le offre mai). Versatile Mutation si prova con due copie.
- **Privilegi di classe**:

| Privilegio | Menu | Lingua |
|---|---|---|
| Innovazioni dell'Inventore (iniziale, svolta, rivoluzionaria) | finestra Inventore | nomi italiani |
| Complex Simplicity | finestra Inventore (`localizeTrait`) | italiano |
| Deadly Strike | finestra Inventore (`localizeTrait`) | italiano |
| Enhanced Resistance | nessuno: `classFeatureChoices` prende la prima modifica di resistenza | — |
| Elemental Instinct | finestra Barbaro (`barbarian.element.*`, nomi dei danni) | italiano |
| Font Divino, Scuola Elementale | piano di costruzione | italiano, letto dalla guardia |
| Santificazione (Champion, Cleric, Vindicator) | scheda Biografia (`t()`) | italiano |
| Vie della Perfezione (2) | finestra della scelta (`t()`) | italiano |
| Giunzione del Portale | piano del Cineta | italiano, ora letto dalla guardia |
| Adept Benefit (Wand) | nessuno: cercati `wandElement`, `wandDamage`, `implementElement` e «wand» in `classFeatureChoices` e `thaumaturgeImplement` | — |

- **Fuori dai 72**, stessi JSON di altre categorie: background Stargazer e retaggi (finestra delle scelte, ora letta dalla guardia: verde); Faith Tattoo e Shield Augmentation (scelte degli oggetti, già lette dalla guardia); Draconic Benefactor (40 opzioni): non ho trovato un menu che legga il suo insieme. Le scelte degli effetti della libreria erano già lette.

## File cambiati e comportamento

| File | Cambiamento |
|---|---|
| `src/utils/featPlanChoices.ts` | ramo `ownedWeapons`: l'arma del catalogo col nome italiano; il valore salvato non cambia |
| `src/utils/rangerFeatEffects.ts` | `getAnimalStrengthRuneSources` restituisce l'oggetto dello zaino, non il suo nome |
| `src/components/desktop/RangerModal.tsx` | il menu usa `getInventoryEntryOptions`: nome italiano, runa, «· 2» per i doppioni |
| `src/utils/choiceMenusItalian.test.ts` | opzioni con prerequisito, zaino di prova, giunzioni del Cineta, scelte di retaggio e background |
| `src/utils/choiceMenuLabels.test.ts` | testi esatti di Arma Verdeggiante |
| `src/components/desktop/RangerModal.italian.dom.test.tsx` | nuovo |
| `docs/MAPPA-APP.md` | come la guardia legge le opzioni con prerequisito e gli oggetti |
| `src/utils/rollAtomLabel.ts` (e il suo test) | etichetta comune delle condizioni scritta una volta |
| `src/utils/ancestryFeatureEffects.test.ts` | attese di Android, Bambola e Shoony |
| `src/data/i18n/backgrounds.it.json`, `harborGuardName.test.ts` | «Guardia Portuale» |

## Comandi eseguiti

- `npx vitest run` su guardie, testi esatti, finestra del Ranger ed effetti del Ranger: 4 file, 42 test (uno rosso per il mio atteso senza «+1», poi corretto).
- `npx vitest run` sui test che toccano i file cambiati, più `src/i18n` e `src/data/i18n`: 125 file, 1857 test verdi.
- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori, 60 avvisi.

## Checklist

1. Test rosso prima del fix: **sì**. 2. EN e IT: **sì**; in inglese cambiano il menu delle rune del Ranger («+1 Longsword» e «· 2» invece di «Longsword») e le condizioni raggruppate. 3. Nomi inglesi in italiano: **sì**. 4. Slug e `_id`: **sì**, cambiano solo le etichette. 5. Livello: **n.a.** 6. Righe inerti: **n.a.** 7. Dati calcolati salvati: **n.a.** 8. Desktop e mobile: **no**, non provato a schermo. 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **n.a.**, nessuna regola toccata. 12. Advisor: **sì**. 13. test:guardie: **no**, vietato dal brief. 14. Test dell'area: **sì**. 15. Tutte le strade del dato: **sì**, vedi sotto. 16. Collisioni: **n.a.**

## Test visti rossi prima del fix

- «Arma Verdeggiante: le armi dello zaino col nome italiano»: `['Longsword', 'Staff']`.
- «le fonti delle rune di Forza Animale»: rosso.
- Guardia: `talento Verdant Weapon con armi: Longsword / Longbow / Staff`.

Altri lettori controllati: `getAnimalStrengthRuneSources` è letta dalla finestra del Ranger e da un test che guarda solo le chiavi; `ownedWeapons`: il nome inglese viene da `getChoiceDisplayValue`, chiamata solo da `getChoiceOptionText`, a sua volta usata solo dal piano, dove il nuovo ramo arriva prima; il riassunto dei talenti prende l'etichetta dal piano (testato).

## Advisor

- Prima della correzione: verificare gli slug scartati dalla #755 (solo `produce-flame`, come voluto), i ripieghi su id grezzo delle finestre e le icone nella `ExemplarModal`. Seguito.
- Prima della PR: un verdetto per ogni privilegio di classe, la prova su Dragon Disciple, i chiamanti del nome inglese, il numero letto dalla guardia. Seguito.
- Prima del push dei due ritocchi: cercare in tutti i file le etichette ripetute (56 etichette su `src`, `docs`, `scripts`: nessuna altra attesa vecchia) e ricontrollare lo stato salvato. Seguito.

## Non verificato

- Niente a schermo (brief).
- Suite completa, audit, `test:guardie`, build: li fa la CI. `test:isolated` non lanciato.
- Dopo l'unione con `lavoro/migliorie-6` più recente (#751, #752) ho rilanciato solo guardie, testi esatti, finestra del Ranger e `tsc -b`: 4 file verdi, `tsc` pulito.

## Da ricontrollare nel browser

A 1440 e 375, in IT ed EN.

1. **Arma Verdeggiante.** Fixture: Druido di livello 4; zaino con Longsword, Longbow e Staff; talento di 1° livello «Verdant Weapon». Passi: nel piano scegliere «un oggetto che hai già», poi aprire il menu dell'arma. Atteso IT: «Spada Lunga», «Arco Lungo», «Bastone». Atteso EN: «Longsword», «Longbow», «Staff». Scegliere la spada lunga: il riassunto del talento la nomina nella stessa lingua.
2. **Forza Animale.** Fixture: Ranger di livello 6 con il talento «Animal Strength» (incantesimo focus Tratto Animale); zaino con due Longsword, entrambe con runa +1. Passi: finestra del Ranger, scheda «Talenti», menu delle rune. Atteso IT: «Spada Lunga +1», «Spada Lunga +1 · 2». Atteso EN: «+1 Longsword», «+1 Longsword · 2».

## Visto di passaggio

- **Sprite's Spark**: il menu non offre nessuna voce neanche col retaggio giusto, perché `getChoiceOptions` non legge `self:heritage:*`. Resta una casella vuota «Scelta»; il Colpo prende da sé il tipo dal retaggio. Se le voci venissero offerte, l'etichetta salvata sarebbe il JSON grezzo: vanno corrette insieme.
- **Foxfire**: stessa causa. Con il retaggio Frozen Wind Kitsune il menu offre Elettricità e Fuoco, mai Freddo (provato). Il calcolo del Colpo usa il retaggio e scarta la scelta che non vale.
- Alcune finestre scrivono le etichette in linea con `language === 'it' ? … : …` invece di `t()`: sono già in italiano, non toccate.
- Salvataggi vecchi con «Produce Flame» in Dragon Spit (#755): il pannello dei talenti lo scrive ancora in inglese e la domanda si riapre.
- Arma Verdeggiante salva il tipo di arma, non il singolo oggetto: un nome dato dal giocatore non compare.

## Decisioni

- L'arma di Arma Verdeggiante si scrive col nome del catalogo (il valore salvato è il tipo, non l'oggetto).
- Nelle rune di Forza Animale il nome segue lo zaino, runa compresa: distingue due armi uguali.
- Nessun nome italiano nuovo.
- Condizioni (scelte mie, la richiesta era solo scrivere l'etichetta una volta): le voci con la stessa etichetta si avvicinano, quindi l'ordine a schermo può cambiare; quelle senza etichetta vanno per prime; le negazioni non si raggruppano, comprese «Effetto senza tratto: A e Effetto senza tratto: B», perché «senza A e B» si leggerebbe «non entrambi».
