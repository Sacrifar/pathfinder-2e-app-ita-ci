# Revisione PR #752: buff ai servitori (parte 2)

- **Ramo:** `claude/feat-servitori-buff-2`.
- **Diff:** `origin/claude/feat-servitori-buff...origin/claude/feat-servitori-buff-2`, solo il lavoro sopra la #751 e al netto delle unioni della base: 16 file, +357 −38.
- **Report del delegato:** `docs/report/feat-servitori-buff-2.md`.
- **Gravità:** secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.
- **Esclusi dal conteggio:** B1, B2 e C1 della #751, ancora da applicare.

## Esito

**Approvabile dopo una correzione bassa: 0 bloccanti, 0 alte, 0 medie, 1 bassa.**

## Rilievo

### B1 (bassa): sul servitore, la carta di un effetto che dà solo resistenze non dice quale resistenza

- **Dove:**
  - la decisione 4 del report;
  - `getMinionCards`, perché `flatModifiers` legge solo `FlatModifier`;
  - `MinionEffects.tsx`, perché la carta mostra solo nome e spunte.
- **Scenario.** Un alleato offre Resistere all'Energia (fuoco, grado 4: resistenza 10) oppure Diluvio, e il giocatore lo accetta per il compagno.
  - Sulla carta del compagno compare «Resistere all'Energia · da A».
  - La carta non dice né il tipo né il valore, e la riga delle resistenze del compagno non cambia.
  - Al tavolo, quando il compagno subisce danni da fuoco, il giocatore deve ricordarsi a memoria che tipo di resistenza aveva scelto l'alleato e quanto vale.
  - Per il PG, invece, la stessa offerta entra nelle sue resistenze.
- **Perché è bassa:** non cambia nessun numero mostrato in modo sbagliato, ma manca un'informazione al tavolo in un caso possibile. Lo stesso vale per gli effetti di sola resistenza messi a mano con «+ Effetto» (PR 1).
- **Fix consigliato:** sulla carta, una riga breve con le regole `Resistance` dell'effetto, risolte col grado e la scelta, per esempio «Resistenza fuoco 10». In alternativa, sommarle alle resistenze mostrate del servitore.

## I punti chiesti

### 1. Offerte

- **Il PG non viene toccato.**
  - `acceptMinionAllyOffer` chiama `acceptAllyOffer` su una vista (`{ ...character, activeEffects: effetti del servitore }`). Dal risultato copia solo l'effetto trovato con `findAllyEffect`, passando da `addMinionEffect`.
  - Così quello che `activateEffect` fa sulla vista (PF temporanei, limite delle composizioni) resta nella vista.
  - Il pannello situazionale del PG continua a elencare l'offerta, perché il PG non ha la carta.
- **Ritiro.**
  - `reconcileCharacterWithOffers` ora entra anche quando solo un servitore ha effetti di alleati (`hasMinionAllyEffects`). Applica poi `reconcileAllyEffects` a ogni servitore, tramite `mapMinionStates`.
  - Un offerente aggiornato che non elenca più la chiave → la carta del servitore sparisce.
  - Un offerente non aggiornato → la carta resta come «non confermata».
  - Un rinnovo → la carta tiene i round.
  - Le spunte della carta ritirata se ne vanno con lei: `mapMinionStates` filtra `ticks` per gli id spariti. È giusto, così un'offerta ripresa non torna spuntata.
- **Filtro di immunità (privo di mente, nessuna lingua).**
  - L'elenco «Dagli alleati» prova l'accettazione e scarta le offerte la cui carta risulterebbe bloccata (`blocked`).
  - L'id coincide: `allyEffectId` = `ally:${uid}:${key}`, che è anche l'id dell'istanza creata da `acceptAllyEntry`.
  - Per le carte degli alleati i tratti vengono da `getAllyBuffEntry(fromAlly.key).traits`.
- **Nessuno scambio con la sessione.**
  - L'accettazione è locale e finisce in `minionStates`, che viaggia col personaggio: il documento del personaggio non ha `hasOnly`.
  - Il diff non contiene nessuna chiamata Firestore nuova; `firestore.rules` non è toccato.
- **Ruolo nella sessione:** come nel pannello situazionale, le offerte compaiono solo per il personaggio collegato (`none`/`self`).
- **Carta dell'alleato e dono del PG insieme:**
  - `ownEffects` ora ignora le carte degli alleati, quindi possono comparire entrambe;
  - i bonus dello stesso tipo prendono il migliore (`combineSelectedBuffs`), quindi non c'è doppio conteggio;
  - `addMinionEffect` non sostituisce più la carta messa a mano con quella dell'alleato.

### 2. Stampa

- **Gli stessi numeri di carta e tiro.** `printCompanions.ts` usa le stesse viste e gli stessi `getMinionNumbers` della scheda:
  - `companionView`;
  - `familiarView`, più `familiarSkillsView`;
  - `constructView`, anche per gli stati muro, anti-magia e situazione della runa;
  - `statblockView`, con il +1 dei resti intatti come bonus già incluso.
- **La riga «Effetti e condizioni»** elenca solo le condizioni non immuni e le carte che contano davvero (almeno un modificatore attivo o spuntato).
- **Cosa vede K9:** nulla. `k9InvariantsLib` non copre i compagni, e nessun audit confronta stampa e carta dei servitori. La coerenza la provano solo i casi nuovi di `printCompanions.test.ts`.
  - **Candidato audit:** un invariante K9 «stampa = carta» per compagno, famiglio, costrutto ed evocazione, con una condizione e un effetto.

### 3. Abile (Skilled)

- **La regola è giusta.** Player Core, abilità del famiglio: «Choose a skill other than Acrobatics or Stealth. Your familiar's modifier for that skill is equal to your level plus your spellcasting attribute modifier».
  - `familiarEffects.ts:116` calcola `familiarSkillLevel(master) + masterSpellModifier(master)`, ed è codice che c'era già.
  - Sulla fixture D-strega L5 con Int 12: 5 + 1 = **+6**, come dice la ricetta.
- **Nessun doppio conteggio.** `familiarSkillsView` aggiunge al valore calcolato solo `n.skill(nome, caratteristica)`, e nei dati salvati non finisce nulla.
  - Con Spaventato 1 si ha +5.
  - La riga «altre abilità» riceve lo stesso modificatore per conto suo: sono righe diverse, ed è corretto.

### 4. Testi, telefono, righe inerti

- **IT/EN:** nessuna chiave nuova. Si riusano `minion.title`, `situational.fromAllies`, `situational.allyOfferLine` (con `nameIt` e `rangeIt` della voce) e `character.unnamed`. In stampa i nomi passano da `minionCardName` e `minionConditionName`.
- **Telefono:** le righe «Dagli alleati» sono `.minion-effects-tick`, alte 44 px sotto i 768. L'etichetta intera si tocca.
- **Nessuna riga inerta nel pannello situazionale:**
  - l'elenco sotto il servitore mostra solo le offerte accettabili per lui;
  - la casella «Dagli alleati» accetta davvero l'offerta.
  - Unico limite: il caso «solo resistenze» di B1.

## Non verificato

- Non ho lanciato test né suite e non ho aperto il browser.
- Restano al QA:
  - le ricette 1-4 con due personaggi in sessione;
  - la 5-6 per stampa e Abile;
  - l'altezza della carta stampata con la riga in più (`companionBlockMm`).
