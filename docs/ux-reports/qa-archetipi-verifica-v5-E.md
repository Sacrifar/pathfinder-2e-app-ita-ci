# QA archetipi v5 – sessione E (punti 3, 4, 7 + regressioni) – SOLO REPORT

Data: 2026-11-09. Dev server proprio su :5252, Chromium 1366x768 (Playwright da scratchpad), IT di default, EN dove indicato.
Seed: personaggi creati con `make()` (classe/livello/caratteristiche/skill increase di base, a volte 1-2 talenti seed dichiarati sotto); tutte le scelte di talenti/metodologie/muse/ordini/dedizioni fatte con clic reali sulla UI.
Console: 0 errori (pageerror / console.error) su tutte le schede e i modali visitati.

## Riepilogo

| Gravità | N |
|---|---|
| HIGH | 0 |
| MEDIUM | 1 |
| LOW | 7 |

Punti del brief: 3 OK, 4 OK, 7 OK (tranne "Un Terreno" non raggiungibile in UI, vedi sotto). Regressioni toggle OK. Werecreature OK.

## Punto 3 – FeatBrowser (OK)

Fighter L10 (slot Talento di classe/generale):
- **Concentrazione Furiosa** (Furious Focus, prereq Vicious Swing): riga `prereq-unmet`, tooltip `Prerequisiti mancanti: Colpo Vizioso` (nome IT del talento), dettaglio `⛔ Prerequisiti mancanti: Colpo Vizioso`, Seleziona disabilitato. EN: `Missing prerequisites: Vicious Swing`.
- **Scorribanda** (Skitter, Dex +3 + Fleet): tooltip/dettaglio `Prerequisiti mancanti: Rapido` (solo il talento mancante, Dex +3 soddisfatta). Seleziona disabilitato.
- **Red Mantis Assassin Dedication**: con Guerriero manca solo `La tua divinità è Achaekek.` (sciabola a denti di sega soddisfatta, corretto); con **Mago** il tooltip/dettaglio dice `Prerequisiti mancanti: addestrato in sciabola a denti di sega; La tua divinità è Achaekek.` (EN: `trained in sawtooth sabres; deity is Achaekek`). Bloccato.
- **Avviso "richiede ancora 2 talenti"**: con Dedizione Barbaro presa e slot successivo, le Dedizioni di altri archetipi mostrano `⚠ Dedizione irregolare (regola dei due talenti). Puoi prenderla comunque. Barbaro richiede ancora 2 talento/i.` (nome archetipo localizzato, non "barbarian"); EN: `Barbarian still needs 2 more feat(s).` Non bloccante.
- **Hellknight Dedication** (prereq narrativo `trained by a Hellknight Order`): selezionabile, avviso `⚠ Non verificabile in automatico, controlla tu: trained by a Hellknight Order` (testo originale EN anche in UI IT: atteso). Presa a mano: slot ok, scelta "Addestramento abilità" figlia ok.
- **Dedizione Detective Palatino a mano** (Guerriero): selezionabile, avviso `⚠ Non verificabile in automatico, controlla tu: Metodologia Esoterica (Investigatore)` (EN: `Esoterica Methodology`). Presa: riga figlia `Egida Mistica` ok.
- **Eagle Knight Dedication**: bloccata finché non si è addestrati in Diplomazia e Società (character L6 → bloccata; L10 → selezionabile). Testo prerequisito resta EN `trained in Diplomacy and Society` (LOW-1).

### Bug punto 3
- **LOW-1** Testi prerequisito non riconosciuti non tradotti nell'elenco "Prerequisiti:" in IT: `member of the Red Mantis assassins`, `trained in Diplomacy and Society`, `trained by a Hellknight Order` (quest'ultimo atteso, testo originale). Il primo e il secondo sono prerequisiti "veri" (bloccano) ma il testo è EN.
- **LOW-2** Grammatica avviso: `richiede ancora 2 talento/i` (IT) – plurale lasciato come "talento/i".
- **LOW-3** Nel dettaglio della Dedizione Palatino, sezione "Talenti concessi" mostra `Mystic Aegis` + etichetta grezza `ITEM` (EN, non tradotti; nel planner la riga è `Egida Mistica`). Stesso blocco in EN mostra `ITEM`.
- **LOW-4** Nomi archetipo incoerenti in IT: titolo `Dedizione del Cavaliere Infernale` vs descrizione `archetipo Cavaliere dell'Inferno`. Descrizioni Eagle Knight con termini EN residui (`Make An Impression`).

## Punto 4 – Investigatore L1-L5 e muse/ordini (OK)

Investigatore L5 (INT), metodologia scelta nel planner (card "Metodologia — Scelta"), IT:
- **Empirismo**: riga **Talento libero = È Strano** (That's Odd); lo slot **Talento di classe L1 resta libero** (`Non selezionato`), riga azione `Metodologia Empirismo` e **Ispezione Rapida** (Expeditious Inspection). `character.feats`: That's Odd con `grantedBy=specialization:method_empiricism`. Figlio `Empirismo — Addestramento abilità` da scegliere.
- **Scienze Alchemiche**: Talento libero `Artigianato Alchemico`, riga `Tintura Rapida` (Quick Tincture), `Metodologia Scienze Alchemiche`. Slot classe L1 libero.
- **Medicina Forense**: liberi `Acume Forense` + `Medicina da Battaglia`, riga `Metodologia Medicina Forense` (nessuna azione extra: atteso). Slot classe L1 libero.
- **Interrogatorio**: libero `Nessun Motivo di Allarme`, righe `Metodologia Interrogatorio` e `Domanda Mirata` (Pointed Question). Slot classe L1 libero.
- **Esoterica** (solo Palatine): libero `Identificazione Rapida`, figli `Esoterica — Addestramento abilità / Divino — Trucchetto / Occulto — Trucchetto`, e **al L2 `Talento di classe = 🔒 Dedizione del Detective Palatino`** (concessa e bloccata) + riga `Egida Mistica`.
- EN: `Methodology — Choice`, `Empiricism Methodology`, `That's Odd` (Free Feat), `Expeditious Inspection`, `Clue In`, `Pursue a Lead`: corretti.
- L1-L5 Empirismo: L2 Talento di classe/abilità liberi, L3 `Keen Recollection` + `Skillful Lessons`, L5 `Weapon Expertise`: slot coerenti, nessun orfano.
- **Bardo, musa Maestro (L3)**: `Talento libero = Composizione Persistente` (grantedBy `specialization:muse_maestro`); il Bardo non ha slot classe a L1 (atteso: la musa è il talento del L1) e lo slot classe L2 resta libero. Nella scheda: talento visibile in Talenti.
- **Druido, ordine Foglia (L3)**: `Talento libero = Famiglio Leshy` (grantedBy `specialization:order_leaf`); Druido senza slot classe a L1 (atteso), slot classe L2 libero. Focus pool max 1 (incantesimo d'ordine) presente.

### Bug punto 4
- **LOW-5** Le descrizioni delle opzioni (metodologie Empirismo/Alchemiche/Forense/Interrogatorio, muse, ordini, innovazioni Inventore) sono in EN nel modale di scelta in UI IT (solo `Esoterica` è IT). Solo descrizione, nomi OK.

## Punto 7 – Stringhe (OK, 1 voce non raggiungibile)

- Innovazioni Inventore in IT: `Innovazione Armatura / Costrutto / Arma / Mortaio Leggero` ✓ (descrizioni EN → LOW-5).
- `Competenza` (non `proficiency`): `+5 Competenza – Tutte le abilità` in tutte le schede ✓.
- `solo se`: `(Dedizione del Detective Palatino; solo se: Effetto con tratto: Mentale)`, `(Ricordo Acuto; solo se: Solo con azione: Ricordare Conoscenza, Non addestrato)`, `+2d6 Colpo Strategico (solo se: Escogitare uno Stratagemma)` ✓.
- `Escogitare uno Stratagemma` presente nel pannello Armi, nella scheda Azioni e come riga del planner ✓ (InvestigatorModal non aperto, vedi non verificato).
- `Conoscenza Aggiuntiva` prompt: `Conoscenza Aggiuntiva — Sottocategoria di Conoscenza (es. Guerra, Navigazione)` ✓. `Conoscenza (Politica)` riga abilità `+15` presente con Eagle Knight ✓; background Esploratore: `Esploratore — Conoscenza a tua scelta (es. Guerra)` → `Conoscenza (Foresta)` ✓.
- Tradizioni Eldritch Archer: `Dedizione dell'Arciere Arcano — Tradizione magica`: Arcano/Divino/Occulto/Primordiale ✓.
- **`Un Terreno`**: non l'ho incontrato in nessun percorso UI (con background Esploratore il prompt è libero, mostra `Conoscenza (Foresta)`); coperto solo dal test unitario. Non verificato in UI.

### Bug punto 7
- **MEDIUM-1** Eagle Knight Dedication concede la riga `Conoscenza (Politica)` già nelle abilità (+15) ma ANCHE il slot figlio `Conoscenza Aggiuntiva — Sottocategoria…` con campo testo **vuoto** e segnato `INCOMPLETO` in modo permanente: l'utente non sa cosa mettere (ridondante o rischio di duplicare la Conoscenza). Per regola (già addestrato in Politica → un'altra Conoscenza a scelta) potrebbe essere voluto: serve decisione (precompilare/avvisare quando Politica non è ancora presente).
  - Passi: Guerriero L10 → slot classe L2 → `Dedizione del Cavaliere Aquila` → Seleziona → planner L2: `Talento libero Conoscenza Aggiuntiva` + figlio vuoto [INC]; scheda: `Conoscenza (Politica) A +15`.
- **LOW-6** Muse/ordini ecc.: vedi LOW-5 (descrizioni EN).

## Regressioni toggle situazionali e Werecreature

- **Barbaro (Istinto Furia, L5, Raging Athlete/Bashing Charge/Acute Scent)**: panel con gruppi `Carica Contundente` (+1 circostanza Atletica) e `Furia` (⇄ gestito altrove): toggle ON/OFF corretti, badge contatore corretto. Toggle Furia ON → `activeRage` impostato (danni +3, PF temp 6, 10 round), velocità Scalata/Nuoto 30→35 mostrate; OFF → `activeRage` rimosso. Nota fuori scope: `acPenalty: 0` e CA invariata in furia (la regola Remaster prevede −1 CA in furia? Da verificare sui manuali; comportamento preesistente, non toccato da questi lotti).
- **Guerriero (Dueling Parry, Dual-Handed Assault)**: `Parata da Duello` ON → CA 20→22, OFF → 20 ✓; `Assalto a Due Mani` toggle ON/OFF ✓.
- **Stregone (Entreat with Forebears)**: gruppo `Forebear` +1 circostanza (Inganno, Diplomazia, Intimidire, Percezione, TS) ON/OFF ✓.
- **Werecreature** (Guerriero L10, Dedizione della Creatura Mutaforma → `Tigre Mannara`, poi `Crescita Terribile` a L10): lista scelte `Pipistrello/Orso/Cinghiale/Coccodrillo/Alce/Ratto/Squalo Mannaro, Tigre Mannara, Lupo Mannaro` (nomi corretti). Pannello situazionale: `Forma animale` e `Forma ibrida` solo Velocità; **`Crescita Terribile` UNA sola volta** con `Taglia: Grande` + `+2 Stato – Danni dei Colpi in mischia` ✓.

### Osservazioni
- **LOW-7** Con `Crescita Terribile` ON il gruppo diventa `ATTIVO` e mostra `Taglia: Grande`, ma l'header continua a mostrare `TAGLIA Medio`. Se l'effetto taglia deve essere applicato (regola "effetti situazionali: devono funzionare davvero") la TAGLIA non cambia; il +2 danni non l'ho potuto verificare sulle armi (vedi non verificato).

## NON verificato
- Danno arma con `Crescita Terribile` ON (+2 mischia): il tentativo di aggiungere un'arma via UI è fallito nello script (selettore del modale arma), da rifare a mano.
- `Escogitare uno Stratagemma` dentro InvestigatorModal (aperto solo il pannello Armi / Azioni / planner).
- `Un Terreno` (vedi sopra).
- Leshy Familiar: il talento è presente ma non ho verificato la comparsa del famiglio; Lingering Composition: non verificati gli effetti (focus pool Bardo).
- Tradizione "arcane" nello `spellcasting` del Druido seed: probabile artefatto del seed (`make()` non passa dal selettore classe), non riportato come bug.
- Viewport mobile non testato (brief: solo desktop 1366x768).
- Punti 1, 2, 5, 6 del brief (altri agenti).
