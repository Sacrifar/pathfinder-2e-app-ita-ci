# QA nel browser, blocco 6: GM senza login e contenuti personalizzati

- Commit provato: `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-gm`.
- App locale di sviluppo sulla porta 5191, nessun login, nessun Firestore vero.
- Larghezze: 1440×900 e 375×812 (scheda «Nuova»). Ogni prova parte da un profilo vuoto.
- PC delle righe = `QFA-01-guerriero-archetipi-spenti-L10`; TV = `utente-taren-voss-kineticist-L5`.
- «AB» = due schede dello stesso browser.

L'esito dice se l'app fa quello che chiede la ricetta. I difetti dell'atteso comune (testo tagliato, bersagli sotto i 44 px) non cambiano l'esito della riga: sono D5-D8 e la riga li richiama.

**Totale: 27 righe. OK 24, DIF 3 (M23, M26, M27), NP 0, Ricetta errata 0** (una imprecisione, vedi sotto).

## Tabella

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| M1 | 1440 IT, 375 IT | OK | La seconda scheda passa da 1 a 3 punti. Dopo l'eliminazione: «404 Personaggio non trovato…», nessun PG salvato, anche dopo la ricarica (ricarica provata a 375) |
| M2 | 1440 IT, 375 IT | OK | 3 punti e «Bosco» in tutte e due le schede, un solo PG |
| M3 | 1440 IT, 375 IT | OK | Prima carta Tagliente, seconda (2 azioni) «6 m · Lancio». Restano in entrambe dopo la ricarica |
| M4 | 1440 IT, 375 IT | OK | «Orco» CA 33. Dopo l'eliminazione: «L'elemento è stato eliminato in un'altra scheda…» e «Salva come nuovo». Alla fine una sola voce, «Bosco» CA 33. Vedi «Fuori lista» 1 |
| M5 | 1440 e 375, IT ed EN | OK | Entrando nel campo lo 0 è selezionato. Restano 5 e −3 in Mod., Bonus e Intelligenza; le frecce cambiano di 1; il meno si scrive |
| M6 | 1440 IT, 375 IT | OK | 2d6 con +3 tagliente e persistente a parte, per entrambe le formule |
| M7 | 1440 IT, 375 EN | OK | Due tiri: 2d8+13 tagliente (21; 19) e 2d6 persistente a parte (3; 11). Seconda formula: «La guida non può rappresentare questa formula per intero…», testo intatto. A 375 EN: D7 |
| M8 | 1440 IT, 375 IT | OK | «A $&», «A $& (copia)»; la rinomina «B $& $1» resta esatta. Avviso «Non hai aggiunto «Fossa»…»; annullando, il modulo resta. Pericolo salvato a livello 0 |
| M9 | 1440 IT, 375 IT | OK | Avviso «Non hai aggiunto «Orco»…»; annullando, il modulo resta aperto con «Orco (Livello 0)» |
| M10 | 1440 e 375, IT ed EN | OK | IT: il titolo va a capo su due righe accanto al triangolino, riquadro 64 px (66 coi bordi). EN: il titolo sta su una riga (44 px a 375, 40 a 1440). Nessun triangolino da solo. A 375: D8 |
| M11 | 375 IT | OK | Sessione finta con 17 righe: pagina a 900 px prima e dopo Esc (due volte), riquadro chiuso, fuoco sulla barra PF |
| M12 | 1440 e 375, IT ed EN | OK | «Impossibile leggere il bestiario / gli incontri / la libreria oggetti…» con «Riprova caricamento» e «Ricomincia da vuoto» (46 px). Il valore rovinato resta intatto; rimesso il dato buono, «Riprova» fa tornare «Orco». «Ricomincia da vuoto», dopo la conferma, tiene da parte la copia. A 375 EN: D7 |
| M13 | 1440 IT, 375 EN | OK | Conferma con «Talenti (1), Stirpi (1), Classi (1)». Piano e Talenti: «Definizione mancante · custom:zeta-…». Dopo l'importazione («Importati: 3 nuovi…») tutto torna senza rifare le scelte: 118/118. Senza la classe i PF a schermo scendono (30/30), ma quelli salvati restano 118 |
| M14 | 1440 IT, 375 IT | OK | 30→100 piedi, in italiano 30 m. Eliminata: «Definizione mancante · Arco» con «Riponi» e «Rimuovi» (44×44 a 375). Reimportata: +18/+13/+8, 1d8+2 |
| M15 | 1440 IT, 375 IT | OK | CA 26→29; scudo 30/30 → 10/10 → 10/30 «Danneggiato». Eliminata l'armatura: «Definizione mancante · Piastra» con «Rimuovi», CA 26 |
| M16 | 1440 IT, 375 IT | OK | 60/60 e copia riposta a 55. Senza pacchetto «60/?», dopo −5 «55/?»; reimportato 55/60 |
| M17 | 1440 IT, 375 IT | OK | Riaperto: 12 e «agile, finesse» |
| M18 | 1440 IT, 375 IT | OK | L'avviso cita solo «filo-di-Luna» e «agile-5», Salva acceso. Dopo la ricarica: «fire, filo-di-Luna, agile-5». A 375: D5 |
| M19 | 1440 IT, 375 IT | OK | La carta mostra «agile-5»; attacco +19/+14/+9, penalità invariate |
| M20 | 1440 e 375, IT ed EN | OK | Salva spento col motivo sopra i pulsanti: «Inserisci il nome del privilegio di classe.», «Inserisci il nome dell'attacco.», «Inserisci un valore intero da −99 a 99, diverso da zero.». Corretti, Salva si riaccende |
| M21 | 1440 IT, 375 IT | OK | Due avvisi («filo-di-Luna», «eco della Luna»), testi conservati. 15 m e 1,5 m tornano uguali. «acrobazai» spegne Salva: «Abilità non riconosciuta. Usa il nome italiano o inglese.». Vedi «Ricetta imprecisa». A 375: D5, D6 |
| M22 | 1440 IT, 375 IT | OK | Il secondo tipo vuoto non si salva, resta «Primo». Con un attributo e senza nome: Salva spento e «Inserisci un nome per ogni capacità e tipo compilato.» |
| M23 | 1440 IT, 375 EN | **DIF** | Bozza conservata, Salva spento, alla fine ci sono tutte e due le voci. L'avviso c'è ma nasce fuori dallo schermo: D4 |
| M24 | 1440 IT, 375 IT | OK | Da 26 e 138 a CA 29 e 145/145 in tutte e due le schede, fermi per sei passaggi |
| M25 | 1440 IT, 375 IT | OK | «Voce degli Spiriti della Luna Nuova» si legge per intero, su una riga |
| M26 | 1440 IT, 375 IT | **DIF** | Scrivendo «Toughness»: 148 PF → Fleet 138 e «Talento inattivo · Robustezza · Inattivo perché il background personalizzato manca…» → Robustezza al 3° 148 → rimessa nel background 148. Scrivendo «Robustezza» il talento non ha effetto: D1. Piano e stampa non concordano: D2 |
| M27 | 1440 IT, 375 EN | **DIF** | Il nome è uguale nell'elenco e nella finestra («Sapienza (A $& {B})», «A $& {B} Lore»), ma Ricordare Conoscenze non c'è: D3 |

Console: nessun errore dell'app. In M11 compare solo «Cloud background sync error», dovuto alla sessione finta. Scorrimento orizzontale: nessuno.

## Differenze

### D1 (media) — M26: il talento del background scritto in italiano non ha effetto

1. PC → Pacchetto → nuovo background «Zeta», «Talento del background (nome o id)» = `Robustezza` → Salva (nessun avviso).
2. Nel piano scegli il background «Zeta».

- **Atteso**: Robustezza attiva, da 138 a 148 PF al livello 10.
- **Osservato**: il piano scrive «Talento libero · Robustezza», ma i PF restano 138/138, anche dopo aver cambiato livello e ricaricato. Con `Toughness` o con l'id Foundry sono 148/148. Visto a 1440 (due profili) e a 375, in italiano.
- **Schermata**: `E-it-1440it-fine.png` contro `E-en-1440it-fine.png`.
- **Punto probabile**: `resolveBackgroundFeatId` in `src/data/customPackLoaded.ts:119` confronta solo `f.name`, non `nameIt`. Se non trova niente restituisce il testo scritto, che diventa il `featId` (`"Robustezza"`). Il modulo non avvisa del nome non riconosciuto (`src/components/desktop/CustomPackModal.tsx:275`).

### D2 (media) — M26: la stampa non riporta il talento dato dal background

1. Come D1, ma con `Toughness`. 2. Apri la stampa (`/sheet/:id/print`).

- **Atteso**: piano e stampa concordano.
- **Osservato**: il piano mostra «Talento libero · Robustezza»; nella stampa Robustezza non compare, anche se i PF sono 148. Compare solo quando è sospesa, barrata. Succede anche coi background ufficiali: con Accolito manca «Studente del Canone». Visto da 1440 e da 375, in italiano.
- **Schermata**: `S2-attivo.png`, `S2-sospeso-zona.png`, `S1-ufficiale.png`.
- **Punto probabile**: `freeFeatEntries` in `src/utils/printLevels.ts:102` accetta le voci con `grantedBy` o senza posto; quella propria del background non ha `grantedBy` ed è esclusa da `isFeatWithoutSlot` (`src/utils/featSlotRows.ts:54`). Il commento alla riga 46 dello stesso file dice che i talenti del background dovrebbero esserci.

### D3 (media) — M27: Ricordare Conoscenze manca per tutte le Sapienze

1. PC con una Sapienza qualsiasi → tocca la Sapienza nelle abilità.

- **Atteso**: Ricordare Conoscenze, col nome della Sapienza scritto uguale.
- **Osservato**: «Azioni di abilità (0) · Nessuna azione di abilità disponibile per questa abilità.» (EN «Skill Actions (0) · No skill actions available for this skill.»). Uguale con «Sapienza (Scrittura)» di Accolito; con Arcano l'azione c'è. La sostituzione del nome nel testo dell'azione quindi non si può provare da qui.
- **Fonte della regola**: Player Core, tabella delle abilità: Lore ha Recall Knowledge.
- **Schermata**: `M27-1440it-azioni.png`, `M27-375en-azioni.png`.
- **Punto probabile**: `RECALL_KNOWLEDGE_SKILLS` in `src/components/desktop/SkillActionsModal.tsx:22` non comprende le Sapienze («… Lore»); il controllo è alla riga 422. Nell'elenco manca anche Medicina: non l'ho aperta nel browser.

### D4 (bassa) — M23: l'avviso di conflitto nasce fuori dallo schermo

1. AB: apri la stessa voce nelle due schede, scrivi nella Descrizione della prima, salva la seconda.

- **Atteso**: avviso visibile.
- **Osservato**: nella prima scheda Salva si spegne senza che si veda il perché. L'avviso è in fondo al modulo: a 1440×900 comincia a 935 px, a 375×812 a 1228 px. Scorrendo si legge per intero.
- **Schermata**: `M23-1440it-conflitto.png` (avviso non visibile), `M23-375en-conflitto-avviso.png` (dopo lo scorrimento).
- **Punto probabile**: il messaggio sta nel modulo che scorre, fuori dalla barra fissa `cpm-editor-actions` (`src/components/desktop/CustomPackModal.tsx:321`).

### D5 (cosmetica) — 375: la barra Annulla/Salva del pacchetto resta staccata dal fondo

- **Osservato**: negli editor di talenti, compagni e classi la barra sta tra 683 e 744 px su 812. Sotto restano 68 px in cui il modulo continua a scorrere e si vede. IT ed EN.
- **Schermata**: `M18-375it-avviso.png`, `F1-375it-pets.png`.
- **Punto probabile**: il `padding-bottom` da 5rem in `src/styles/mobile-character-sheet.css:385`, insieme a `position: sticky; bottom: -0.75rem` in `src/styles/custom-pack-modal.css:44`.

### D6 (cosmetica) — Compagni: «Salva» attaccato al bordo destro

- **Osservato**: a 375 il pulsante va da 312 a 375 px, sul bordo dello schermo; negli altri editor finisce a 359. A 1440 tocca il bordo della finestra (1149 su 1150). IT ed EN.
- **Schermata**: `F1-375it-pets.png`.
- **Punto probabile**: spaziatura di `cpm-editor-actions` nell'editor dei compagni (`src/components/desktop/CustomPetEditor.tsx:395`).

### D7 (cosmetica) — 375 EN: testi tagliati nel pannello GM

- **Osservato**: la linguetta «Encounters» è tagliata ai due bordi (88 px di testo in 77). Nell'editor dei mostri, in modalità guidata, si legge «Remove e» invece di «Remove extra» (83 in 59).
- **Schermata**: `M12-375en-encounters.png`, `M7t-375en-g1.png`.
- **Punto probabile**: `.gm-tab-btn` in `src/styles/gm-session.css:367`; il pulsante in `src/components/desktop/GMMonsterEditor.tsx:513`.

### D8 (cosmetica) — 375: due bersagli sotto i 44 px

- **Osservato**: il link «Apri il browser dei contenuti» nei Promemoria del GM è alto 36 px (IT ed EN); la casella «NPC» dell'editor dei mostri 43 px (EN).
- **Punto probabile**: il link `gmCheat.ui.browseLink`; `.gm-npc-field` in `src/components/desktop/GMMonsterEditor.tsx:662`.

## Ricetta imprecisa

- **M21**: nei Compagni non c'è un campo «portata» (`src/components/desktop/CustomPetEditor.tsx`). Ho provato 15 m e 1,5 m sulle velocità Terreno e Nuoto, e 1,5 m sulla gittata di un'arma.

## Fuori lista

1. M4, 1440 e 375 IT: la conferma chiede «Eliminare «Mostro senza nome»?» mentre l'elenco mostra «Orco» (`handleDeleteMonster`, `src/pages/GMMonstersPage.tsx:237`).
2. Stampa: la nota del talento sospeso è tagliata («…non concede più questo tale…»). Schermata `S2-sospeso-zona.png`.

## Non verificato

- M11: la sessione è finta (moduli sostituiti nel server di sviluppo), non passa da Firestore.
- M1: ricarica dopo l'eliminazione provata solo a 375.
- D7: «Remove extra» non misurato in italiano a 375.
- D5: misurato solo negli editor di talenti, compagni e classi.
- Telefono vero, Safari e Firefox: provato solo Chromium.
