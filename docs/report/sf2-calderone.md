# sf2 calderone: riga del batch del Calderone nella scheda della Strega

## Esito
Fatto. Branch `lavoro/sf2-calderone` (da `lavoro/seguiti-finali-2`, base con sf2-gradi-ael gia' unita), niente push. `getCauldronTemporaryItemCount` non e' stata riscritta: resta su 1 / 2 / 3 (numero di preparazioni). La riga nel tab Talenti del WitchModal mostra quel numero e, con «Double, Double», anche le copie e il totale. Nessun caso rimandato: 2/3 e Double, Double sono provati.

## 1. Cosa dicono i manuali (verificato)
- JSON `Cauldron` (`zUtdBd3IbM7UX0AD`, livello 1) e Player Core (`PF 2e - Player Core.txt`, righe 14469-14477): a ogni preparazione quotidiana 1 olio o pozione temporanei; 2 con maestria nella CD degli incantesimi, 3 con maestria leggendaria. Regola Foundry `CraftingAbility` slug `cauldron`: `maxSlots = ternary(eq(rank,4),3, ternary(eq(rank,3),2,1))`.
- «Double, Double» (`wwnhnV3balaVdMu5`, liv. 10, prerequisito Cauldron; Player Core righe 14666-14676 (la riga 14285 e' solo la tabella dei talenti): «For each temporary oil or potion you brew during your daily preparations, you brew two copies of it. This allows you to brew two temporary oils or potions each day, four if you have master proficiency in spell DC, or six if you have legendary proficiency»: ogni oggetto temporaneo si prepara in due copie, quindi due al giorno, quattro da maestro, sei da leggendario. Regola: `ActiveEffectLike` su `system.crafting.entries.cauldron.batchSize` = 2, letta da `craftingSlots.getCraftingEntryValue(…, 'cauldron', 'batchSize', 1)`.

## 2. Cosa ho cambiato
- `src/components/desktop/WitchModal.tsx`: nel tab **Talenti** («Altri talenti»), sotto la descrizione di Cauldron, una riga `.feat-description.cauldron-batch` mostrata solo con `getCauldronTemporaryItemCount(character) > 0` (0 senza il talento effettivo: voce sopra il livello della scheda o slot d'archetipo con Archetipo Gratuito spento = nessuna riga). Le copie: `getCraftingEntryValue(character, 'cauldron', 'batchSize', 1)`; se > 1 la riga aggiunge la coda delle copie (con N = 1 «, in 2 copie (totale 2)», con N > 1 «, in 2 copie ciascuno (totale 2N)»); se 1 nessuna menzione. Non e' nel pannello situazionale e non duplica nulla altrove.
- Stringhe (`src/i18n/en.ts`, `src/i18n/it.ts`), dopo la revisione: `witch.cauldronBatchOne` / `witch.cauldronBatchMany` (`{n}`; singolare e plurale separati), `witch.cauldronCopiesOne` (N = 1, senza «each»/«ciascuno») e `witch.cauldronCopies` (N > 1), con `{c}`, `{t}`. «durante i preparativi giornalieri» come in GLOSSARIO-IT (riga 134), e `witch.cauldronDescription` allineata. Testi veri, IT: «Calderone: 2 oggetti temporanei (oli o pozioni) durante i preparativi giornalieri, in 2 copie ciascuno (totale 4)»; N = 1: «Calderone: 1 oggetto temporaneo (olio o pozione) durante i preparativi giornalieri, in 2 copie (totale 2)». EN: «Cauldron: 2 temporary items (oils or potions) during daily preparations, in 2 copies each (total 4)»; N = 1: «Cauldron: 1 temporary item (oil or potion) during daily preparations, in 2 copies (total 2)». (Formulazione scelta da me, come da delega; italiano non ufficiale.)
- `src/styles/witch-modal.css`: `.feat-item` e' una griglia a due colonne con `.feat-description` fissata a `grid-row: 2`; un secondo `feat-description` si sarebbe sovrapposto alla descrizione. Regola nuova `.feat-item .feat-description.cauldron-batch { grid-row: 3; font-weight: 600 }`.

## 3. Test (`src/components/desktop/WitchModal.cauldron.dom.test.tsx`, 33, DOM happy-dom)
Il personaggio e' una Strega vera (`initializeSpellcastingForClass` + `recalculateCharacter`, come in `gradiAel.test.ts`), perche' il grado della CD segue il livello. **La lingua e' fissata** (`pf2e-language` in `localStorage` nel `beforeEach`, tolta nell'`afterEach`) e ogni caso gira in inglese e in italiano (`describe.each`) con il **testo esatto** (`toBe`), segnaposto compresi (nessun `{` o `}` rimasto).
- Strega con Cauldron a livello 1: riga «… 1 oggetto temporaneo …»; 14° → 1, 15° e 18° → 2, 19° e 20° → 3 (singolare per 1, plurale per 2 e 3), nessuna coda di copie.
- Con Double, Double (14° / 15° / 19°): 1 / 2 / 3 oggetti e la coda esatta («, in 2 copie (totale 2)» con N = 1; «, in 2 copie ciascuno (totale 4 / 6)» con N > 1).
- **Forma slug** (quella che lascia `migrateFeatIds`): Cauldron `cauldron` e Double, Double `double,-double` (lo slug vero del loader, con la virgola del nome) danno la stessa riga dei `_id`; solo Cauldron con lo slug: nessuna copia. Un test fissa i due slug.
- Double, Double preso a un livello sopra quello della scheda (Strega 9°, voce a livello 10): la voce resta in `feats`, la riga dice 1 e non nomina le copie.
- Senza Cauldron: nessuna riga; Cauldron sopra il livello della scheda: nessuna riga; slot d'archetipo: nascosta con Archetipo Gratuito spento, visibile da acceso.

## 3b. Traduzione: Castigazione Divina (Divine Castigation)
- **Chi vince**: la descrizione per `_id` di `src/data/i18n/feats.it.json` (riga 4151, `142QRyK2aPIrJu48`: tratto sacro/empio su Danno/Guarigione, danni spirituali) e' corretta e vince quando il file e' caricato (`getContentDescriptionIt`: prima il bulk per `_id`, poi la voce scritta a mano per nome; `pf2e-loader.ts:269`). La voce scritta a mano `src/data/translations.ts:1024` («Ottieni l'incantesimo focus Lancia Divina») era sbagliata ed e' il **ripiego** usato quando il bulk non c'e' ancora: `getItTranslation('feat', nome)` in `browseData.ts:109` (Esplora i talenti, `x.descriptionIt || tr.descriptionIt`). Era un difetto latente.
- **Correzione**: `translations.ts:1024` ora ha la stessa descrizione del bulk in testo semplice (Danno e Guarigione come nomi italiani degli incantesimi, vedi `spells.it.json`). Il nome «Castigazione Divina» era giusto.
- **Altra voce sbagliata?** Nessun'altra voce scritta a mano porta quella frase (grep su `translations.ts`: una sola occorrenza di «Lancia Divina», quella; nessun talento che conceda l'incantesimo focus Lancia Divina e' associato a quel testo). Quindi non c'e' una voce «di Lancia Divina» da rimettere a posto: la frase era solo un errore.
- **Test** (`src/data/divineCastigation.it.test.ts`, 3): nome, ripiego scritto a mano, `getItTranslation` e talento caricato (`getFeats`) parlano di sacro/empio su Danno/Guarigione con danni spirituali e non di Lancia Divina; nessun altro talento scritto a mano porta la frase sbagliata.

## Verifiche (3 fork)
Base unita (`git merge lavoro/seguiti-finali-2`), `npm ci` e `generate:pf2e-data` rieseguiti. `WitchModal.cauldron.dom.test.tsx` 33 verdi; `tsc -b` e `check:delegato`: esito sotto «Comandi». Suite completa non lanciata. Modale vero non provato nel browser.

## Comandi eseguiti (con risultato)
Secondo giro (correttivo di revisione + traduzione): `npx tsc -b` 0 errori; `npx vitest run` (3 fork) `WitchModal.cauldron.dom.test.tsx` 33 + `divineCastigation.it.test.ts` 3 + `craftingSlots.test.ts` 14 + `nomiDuplicati.test.ts` 17 = 67 verdi; `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<8 file>"` VERDE (eslint 0 su 6 file, chiavi i18n allineate). Primo giro: `gradiAel.test.ts` e il resto verdi, `check:delegato` VERDE.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/witch-modal.css`, subito dopo le tre regole `.feat-item` del tab Talenti (`witch-modal.css` e' il file del solo WitchModal), senza `!important` e senza stile in linea. Selettore a tre classi per battere `.feat-item .feat-description` senza dipendere dall'ordine dei file.
- Elementi toccati: `.feat-item .feat-description.cauldron-batch` (WitchModal, tab Talenti, «Altri talenti», solo con Cauldron effettivo).
- Non misurato sul modale vero (nessun browser autorizzato dal brief, nessun personaggio seminato): le misure sono di una pagina locale che riproduce la griglia e le regole, larghezza 400 px.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.feat-description` (descrizione) | riga 2 | riga 2, 400×17 | riga 2 | non misurato |
| `.cauldron-batch` (nuova) | sovrapposta alla descrizione (stessa riga 2, senza la regola) | riga 3, 400×16, sotto la descrizione | sovrapposta | non misurato |
| `.badge` | colonna 2, riga 1 | invariato | invariato | non misurato |

Nessun `@media` coinvolto (stessa griglia a 1440 e 375), ma 375 non e' misurato. Con Double, Double la riga e' piu' lunga (due frasi in una): a 375 va a capo.

## Da ricontrollare nel browser
- Scheda di una Strega con Cauldron → Gestione Strega → tab Talenti → «Altri talenti»: la riga «Calderone: …» sta sotto la descrizione, non la copre, la spunta resta in alto a destra; a 1440 e a 375 px (la frase italiana va a capo senza uscire dalla card). Provare anche una Strega 15°+ con Double, Double (riga lunga con «copie ciascuno (totale …)»).

## Advisor
1 consultazione (prima del primo report): ha fatto trovare la sovrapposizione CSS, il caso Double, Double (ora risolto, scelta (a) del coordinatore con copie visibili) e i test esistenti da lanciare.

Lezione nuova: nessuna. Candidato strumento: nessuno.
