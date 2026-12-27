# Architettura dei buff degli alleati nella sessione remota (fase 7, analisi)

Analisi del 2026-11-15, sola lettura del codice (nessuna modifica fuori da questo file). Riferimenti `file:riga` sul branch `lavoro/fase6-gm-dashboard`. Censimento di partenza: [C1](C1-talenti-privilegi.md) (496 fonti, 321 persistenti), [C2](C2-incantesimi-impulsi.md) (333 incantesimi, 247 persistenti; 34 impulsi, 26 persistenti), C3 (oggetti) in arrivo.

## 0. Sintesi

1. **Le regole Firestore non vanno cambiate per il primo giro.** Ogni giocatore ha già un documento `gmSessions/{code}/members/{uid}` che aggiorna da solo (`firestore.rules:50`: controlla solo `uid` e `updatedAt`, nessuna lista di campi) e che tutti i membri leggono (`firestore.rules:48`). Un campo nuovo `offers` nello stesso documento viaggia gratis con la pubblicazione delle statistiche già esistente (`publishSessionCharacter`, `gmSession.ts:662`) e con i listener già attivi (`watchMembers`, `gmSession.ts:185`). Un irrigidimento (tetto di dimensione) è un lotto finale facoltativo, solo additivo.
2. **Il ricevente applica un effetto già noto all'app, non regole ricevute.** Si trasmette solo una chiave di catalogo + parametri (grado, scelte). L'effetto ricevuto diventa un `ActiveEffect` come quelli della libreria effetti (`character.ts:560`), che il ricalcolo legge già senza modifiche (`activeRules.ts:352-355`, `recalcEffects.ts:17`). Così funziona anche offline una volta accettato, e un client ostile non può iniettare regole.
3. **Quello che manca è soprattutto lato chi concede.** Oggi l'app non sa dire «la mia aura/composizione/incantesimo è acceso»: le aure del Campione sono solo «ho il talento», `championData.auraActive` non è letto da nessuno, `activeCompositions` non ha nessun chiamante UI, gli incantesimi lanciati non hanno durata. Servono: derivazione automatica per le aure sempre attive, uno stato esplicito per composizioni/incantesimi con durata, e il catalogo.
4. **Resa**: sezione blu «Dagli alleati» nel pannello situazionale; la spunta accetta l'offerta e la trasforma in un effetto attivo (elencato negli effetti attivi con la dicitura «da <alleato>»). Mai solo testo, mai sempre attivo.
5. **8 lotti piccoli** (§5), con 8 decisioni aperte e la mia raccomandazione (§6).

---

## 1. La sessione remota oggi

### 1.1 Documenti Firestore e chi li scrive/legge (`firestore.rules`)

| Documento | Scrive | Legge | Note |
|---|---|---|---|
| `gmSessions/{code}` (`Session`, `gmSession.ts:19`) | GM (`firestore.rules:42`); in sessione senza GM ogni membro, solo `monsters/currentTurn/round/...` (`:44`) | chiunque sia autenticato, per codice esatto (`:39`) | tavolo di iniziativa, turno corrente, round |
| `members/{uid}` (`Member`, `gmSession.ts:20`) | solo il giocatore stesso: create con timestamp (`:49`), update con `uid` e `updatedAt == request.time` (`:50`); delete solo GM (`:52`) | membri e GM (`:48`) + il giocatore stesso | contiene le statistiche pubblicate |
| `members/{uid}/gifts/{id}` | GM / membro verso altro membro (monete) | destinatario e GM | consegna oggetti/monete; pattern «coda di consegna» (`SessionQueue.tsx:56-106`) |
| `rolls`, `order/manual`, `rollSecrets`, `gmRolls`, `gmState/*` | vedi file | membri o solo GM | non coinvolti |

Il documento del membro **non ha lista di campi ammessi**: qualunque campo aggiunto dal client dell'utente stesso passa. Questo è l'aggancio.

### 1.2 Cosa pubblica ogni giocatore e quanto spesso

- `Member extends SessionCharacterStats` (`gmSession.ts:20`; `gmSessionCharacter.ts:7-18`): nome, livello, `dex`, `perception`, `ac`, `classDC[]`, `fortitudeDC/reflexDC/willDC`, più `uid, rollerName, characterId, connected, lastSeen`.
- **Pubblicazione delle statistiche**: `SessionQueue.tsx:36-55`. Parte all'apertura, poi a ogni `pf2e-characters-changed`, `pf2e-characters-synced`, evento `storage`, con debounce di 200 ms, e chiama `publishSessionCharacter` (`gmSession.ts:662-670`), che fa un `updateDoc` sul proprio documento. Legge il personaggio da `getCharacter(member.characterId)` (localStorage), quindi pubblica anche con la scheda chiusa purché `SessionQueue` sia montato (è globale).
- **Presenza**: `heartbeatSession` ogni 30 s (`SessionQueue.tsx:31`, `gmSession.ts:656`) scrive `connected: true` + `updatedAt`. Il GM considera online chi ha `connected` e `lastSeen` (= `updatedAt`) entro 90 s (`GMSessionManager.tsx:273,471`). `lastSeen` è calcolato in `watchMembers` da `updatedAt.toMillis()` (`gmSession.ts:186`).
- **Cosa legge ogni giocatore degli altri oggi**: tavolo/iniziativa e tiri (`SheetInitiativePanel.tsx:121`, `MobileInitiativePanel.tsx:30`), l'elenco membri (`watchMembers`, stesso file e `GearSellSection.tsx:39`) per le monete. **Nessun effetto o stato di buff viene letto da altri giocatori.** `firebaseSync.ts` riguarda solo il salvataggio personale su `users/{uid}/characters`, non la sessione.
- **Round e turno**: `session.currentTurn` e `session.round` arrivano a tutti via `watchSession` (`gmSession.ts:166`). `useTurnEffects.ts:36-72` li usa per far scalare gli effetti a durata del proprio personaggio una volta, a fine del proprio turno (chiave in localStorage contro i doppioni tra schede); `tickTurnEffects` (`turnEffects.ts`) gestisce condizioni, buff con durata, ira, composizioni (`tickCompositions`, `activeCompositions.ts:63`).
- **Offline**: le scritture restano in coda nel SDK (commento `gmSession.ts:560-563`); chi legge da cache vede dati vecchi (`metadata.fromCache` è usato solo per `members/{uid}` proprio, `gmSession.ts:535`).

### 1.3 Costo/limiti da tenere presenti

- Ogni aggiornamento di un membro (stat o heartbeat) arriva a tutti gli ascoltatori di `members`: con N giocatori, N aggiornamenti ogni 30 s + modifiche. Aggiungere `offers` non cambia la frequenza, solo la dimensione (target < 2 KB, tetto 16 offerte, ben sotto 1 MiB).
- `publishSessionCharacter` oggi ripubblica a ogni modifica anche se le statistiche sono identiche; ok, il debounce di 200 ms basta (limite pratico ~1 scrittura/s per documento).

---

## 2. Effetti e pannello situazionale lato personaggio

### 2.1 Tre meccanismi, tre punti di innesto

1. **`situationalToggles`** (`situationalToggles.ts`): opzioni di tiro tipo `self:effect:rage`. `getEffectiveToggles` = stati derivati (rabbia, posture, scudo, armatura: `:88-128`) ∪ `character.activeToggles` (spunte manuali, `:130-134`); `setSituationToggle` (`:156`). Classificazione degli atomi: `toggle | gear | condition | roll` (`:72-85`). Il pannello (`SituationalEffectsPanel.tsx`) mostra: gruppi di toggle (`:174`), «non risolti» con spunta di conferma manuale (`:220`), modificatori opzionali sul tiro armati con `setArmedModifier` (`:246`). Il pannello è usato in desktop (`DesktopCharacterLayout.tsx:598,792`) e in mobile (`MobileCharacterSheet.tsx`).
2. **Libreria effetti / `activeEffects`**: `ActiveEffect { id, effectId, rank?, choices? }` (`character.ts:560-569`, campo `:963`). `activateEffect/deactivateEffect` (`effectActivation.ts`), `createActiveEffect` (`effectInstances.ts:162`), `instantiateEffect` (`:140`, sostituisce `@item.level` e le scelte). `getActiveRules` li legge come sorgente `kind: 'effect'` (`activeRules.ts:352-355`); `processEffectBonuses` (`recalcEffects.ts:17-46`) trasforma le `FlatModifier` che passano sul foglio in `Buff` con sorgente `effect:<nome>` ricostruiti da zero a ogni ricalcolo; resistenze/velocità/sensi li prendono dalla stessa pipeline. Le regole ammesse sono `Resistance, Weakness, Immunity, FastHealing, FlatModifier, BaseSpeed, Sense, TempHP` (`effectInstances.ts:17`). `getSuggestedEffects` (`effectSuggestions.ts:132`) elenca già gli effetti della libreria la cui **fonte il personaggio possiede** (incantesimo, oggetto, talento): è la base naturale per l'elenco «cosa posso offrire».
3. **Buff manuali con durata** (`Buff.duration`, scalata da `tickBuffs`, `turnEffects.ts:~48`) e **modificatori opzionali** (es. `bardComposition.ts:36-60`: Inno Coraggioso come +1 stato opzionale su colpo/danni, deduplicato contro il bonus di stato già presente).

### 2.2 Dove si innesta «effetto ricevuto da un alleato»

- **Innesto principale (consigliato)**: un `ActiveEffect` con un marcatore `fromAlly?: { uid, name, key }` (campo nuovo, opzionale, retrocompatibile: `migrateCharacter` filtra già gli `activeEffects` malformati, `character.ts:2250`). Non cambia né `getActiveRules` né `processEffectBonuses`: i bonus compaiono nel ricalcolo, con la normale regola «più alto per tipo» già gestita dal motore (da coprire con un test, vedi lotto L4).
- **Limite**: la libreria ha 117 voci; per i buff concessi ad alleati servono molte più (C2: solo 27 dei 174 incantesimi con effetto Foundry collegato sono già in libreria). Quindi serve un **catalogo** (`allyBuffCatalog`, voce = chiave stabile + riferimento a una voce della libreria **oppure** regole `FlatModifier` scritte a mano in forma Foundry, registrate come definizioni di effetto aggiuntive accanto alla libreria: `getEffectById` dovrà consultare anche il catalogo). La logica di catalogo rispetta la regola del progetto «dati a mano accanto al loader, mai in `src/data/pf2e`».
- **Cosa NON innestare**: i toggle di `activeToggles` per i buff ricevuti. Sono booleani senza fonte né parametri e servirebbero predicati su ogni regola; il modello `ActiveEffect` è già quello giusto (fonte, grado, scelte).

---

## 3. Come capire che la fonte di un giocatore è «attiva» oggi

| Categoria | Stato oggi | Cosa c'è | Cosa manca |
|---|---|---|---|
| **A. Aure sempre attive** (Campione: aure di talento, auree di privilegio, bandiere del Comandante, Aura cinetica) | nessuno stato | `getActiveAuras` (`championAuraSystem.ts:244`): vero se il personaggio ha il talento (nessun on/off). `championData.auraActive` (`character.ts:1197`) è dichiarato ma **non letto né scritto** da nessuno. Comandante: `CommanderModal.tsx:447` mostra solo testo | derivazione «possiedo X al livello Y» → offerta; un interruttore «sospendi l'aura» (K.O., incosciente) |
| **B. Composizioni / posture sostenute** (Bardo, Cinetista, Guardiano) | un solo flag di sé | `self:effect:bard-composition` (`bardComposition.ts:17`) è un toggle booleano **senza dire quale composizione**; `activeCompositions` (`character.ts:966`, `activeCompositions.ts`) ha add/remove/tick e `tickTurnEffects` lo scala, ma **nessun componente lo scrive** | scelta di quale composizione/impulso/postura è in corso (e per i sostenuti: finché non si smette) |
| **C. Incantesimi/abilità con durata e bersaglio alleato** | nessuno | l'unico modo oggi di segnare «ho questo effetto» è accenderlo sulla propria scheda dalla libreria (`EffectLibraryPicker`), senza durata in round né concetto di concedere ad altri | un'azione «offri agli alleati» con grado/scelte e durata in round (tick a fine del proprio turno, già disponibile in `useTurnEffects`) |
| **D. Reazioni/effetti brevi** (cura, passo concesso, contromisure) | non applicabile | — | escluse (§6, D5): sono colonna «persistente = no» nel censimento |
| **Ira, posture, forme** | sì (per sé) | `hasActiveRageState`, `activeMonkStance`, `activeFighterStance`, ecc. (`situationalToggles.ts:88-107`) | solo se qualche stato di sé concede qualcosa agli alleati: ricondurre a categoria A/B caso per caso |

Conclusione: la rilevazione automatica è possibile solo per A; B e C richiedono uno stato esplicito scelto dal giocatore che concede. Questo è coerente con la regola dell'utente (effetti attivabili, mai sempre attivi, dipendenti dal bersaglio manuali).

---

## 4. Progetto proposto

### 4.1 Cosa pubblica chi concede

Campo opzionale nuovo `offers` sul proprio `members/{uid}` (parte di `SessionCharacterStats`, calcolato da una funzione pura `getAllyOffers(character)` in `gmSessionCharacter.ts`):

```ts
interface PublishedOffer {
  key: string;          // chiave di catalogo stabile, es. "spell:courageous-anthem" | "aura:champion:aura-of-courage"
  kind: 'aura' | 'composition' | 'spell' | 'ability';
  rank?: number;        // grado/livello per effetti scalabili
  choices?: Record<string,string>; // scelte ChoiceSet (es. tipo di energia)
  range?: string;       // testo: "emanazione 18 m", "tutti gli alleati" (nessun modello di posizioni)
  rounds?: number;      // round rimasti, se ha durata (aggiornato al tick del proprio turno)
  sustained?: boolean;
}
```

- Niente nomi tradotti né regole nel documento: il ricevente risolve nome (EN/IT) e regole dal catalogo, nella propria lingua. Il nome dell'alleato è già `characterName` del membro.
- **Aure A**: derivate dal possesso (feat/privilegio al livello raggiunto) meno quelle sospese (`character.suspendedAuras?: string[]`, lotto L6).
- **Composizioni B / incantesimi C**: da `character.allyOffers?: {key, rank?, choices?, roundsRemaining?}[]`, scritto da un'azione esplicita. Per B si può riusare `activeCompositions` (già con tick e ora senza UI); per C una struttura nuova con lo stesso tick in `turnEffects.ts`.
- L'elenco offribile per C si propone dal possesso della fonte (`getSuggestedEffects` + catalogo), non da tutto il catalogo.
- Pubblicazione: stessa via di oggi (`SessionQueue.tsx:44` → `publishSessionCharacter`), un solo campo in più. Se `offers` è vuoto si scrive `[]` (così le offerte ritirate spariscono).

### 4.2 Come lo riceve chi è in sessione

- Un solo ascoltatore condiviso (`allyOffersStore`, sopra `watchMembers`) per sessione attiva non-GM: evita un secondo snapshot per ogni pannello (oggi `watchMembers` è sottoscritto in 4-5 punti).
- Filtra: solo altri membri (non se stesso, non il GM), `connected` e `lastSeen` entro 90 s (stessa soglia di `GMSessionManager.tsx:273`), offerte con chiave presente nel catalogo, grado limitato al massimo, al più 16 offerte per membro. Quanto non è convalidato si scarta in silenzio.
- Se il giocatore è offline / dati da cache scaduti: la sezione blu mostra niente di nuovo (gli effetti già accettati restano).
- Il GM non vede e non riceve nulla di questo: non è un giocatore.

### 4.3 Resa in blu e attivazione

- Sezione «Dagli alleati» nel `SituationalEffectsPanel` (stesse classi `situational-group`, colore blu via variabile CSS, vedi `docs/CSS-MAPPA.md`), una riga per offerta: `[ ] Inno Coraggioso — da Mario (emanazione 18 m): +1 stato a colpo, danni, TS contro paura`.
- **Spuntare = «sono nel raggio, lo accetto»**: l'offerta diventa un `ActiveEffect` con `fromAlly`; sparisce dalla sezione blu (quindi **non è duplicata**: da quel momento vive negli effetti attivi, con dicitura «da Mario» in blu; `ActiveConditions.tsx` lista già gli effetti attivi e il loro pulsante di rimozione).
- La riga non appare se il ricevente ha già accettato la stessa `(uid, key)`; le offerte del giocatore stesso non compaiono mai (non sono «ricevute»).
- Nel pannello situazionale resta quindi solo ciò che lì si attiva davvero, in accordo con la decisione utente del 2026-11-13.
- Mobile: stesso componente, nessun lavoro in più oltre al CSS mobile (regole in `docs/CSS-MAPPA.md` e `docs/LEZIONI-AGENTI.md`, voce CSS mobile).

### 4.4 Scadenze e round

- Ogni offerta con durata porta `rounds` (round rimasti), scalati sulla scheda di chi concede a fine del suo turno (stesso meccanismo di `tickTurnEffects`); gli altri vedono il valore aggiornato dal documento.
- L'effetto accettato scala per conto suo se ha `roundsRemaining` (campo nuovo opzionale di `ActiveEffect`, scalato in `tickTurnEffects` come `tickBuffs`) — rete di sicurezza.
- **Verità = ritiro dell'offerta**: a ogni snapshot, un effetto `fromAlly` la cui offerta non è più nel documento del suo concedente (che risulta fresco/online) viene tolto dal ricevente. Se il concedente è offline o i dati sono vecchi l'effetto resta con la marcatura «non confermato».

### 4.5 Sicurezza e regole Firestore

- **Primo giro: nessuna modifica alle regole** (§0.1). L'unico rischio è un client ostile che pubblichi offerte false su sé stesso: il ricevente accetta solo chiavi del proprio catalogo e gradi entro il massimo; nessuna regola arriva dalla rete; l'accettazione resta un gesto manuale del ricevente. Nel peggiore dei casi un giocatore dà a un compagno un buff «da catalogo» che il compagno può rimuovere.
- **Irrigidimento facoltativo (lotto L8, solo additivo)**: nella regola di update dei membri aggiungere `(!('offers' in request.resource.data) || (request.resource.data.offers is list && request.resource.data.offers.size() <= 16))`. Un client vecchio che non scrive `offers` continua a passare; un client nuovo con regole vecchie funziona (il campo passa comunque). Il deploy delle sole regole è sempre consentito (decisione utente 2026-11-15: fase 6 solo regole Firestore). Non cambia le regole di nessun altro documento e non tocca `gifts`/`rolls`.
- Compatibilità con l'app online: `offers` è `undefined` per chi non l'ha → i vecchi client ignorano il campo; le versioni nuove trattano `undefined` come `[]`.

### 4.6 Offline

- Chi concede: le scritture restano in coda e partono al ritorno della rete; nel frattempo i compagni vedono l'ultima versione (poi scartata dal filtro di freschezza dopo 90 s).
- Chi riceve: gli effetti già accettati sono locali, funzionano senza rete e senza sessione; senza sessione la sezione blu non c'è.
- Uscita dalla sessione (`leaveSession`, `gmSession.ts:511`): gli effetti `fromAlly` restano finché il giocatore non li rimuove (nessun ritiro automatico se non conferma da una sessione attiva); proposta: alla disconnessione si marcano «non confermato».

### 4.9 Avviso di tattica segnalata (`tacticSignal`)

Campo opzionale sul proprio `members/{uid}`: `{ tactic: <id Foundry>, n: <numero d'invio> }`, scritto da `sendTacticSignal` (`gmSession.ts`) quando il Comandante preme «Avvisa gli alleati» su una tattica che dà una reazione (`utils/tacticSignal.ts`, `SIGNAL_TACTIC_IDS`). È un evento, non uno stato della scheda. Si legge con lo stesso ascolto delle offerte (`allyOffersStore`): il primo segnale visto di ogni membro fa da punto di partenza, poi ogni `n` nuovo è un avviso (`TacticSignalNotices`, montato da `SessionQueue`). Nessuna modifica a `firestore.rules`.

---

## 5. Lotti di implementazione (2-3 punti, stessa area di file)

Ordine consigliato. Ogni lotto dice il file principale e la **prova attesa**.

**L1 — Modello e catalogo puri** (`src/utils/allyOffers.ts`, `src/data/allyBuffCatalog.ts`, test)
1. Tipi `PublishedOffer`, `ReceivedOffer`, `AllyBuffEntry` (chiave, nome EN/IT, riferimento a libreria o regole scritte a mano, portata, `rounds`).
2. Catalogo minimo di 6 voci reali con effetto in libreria: Inno Coraggioso, Eroismo (concedibile), una Aura del Campione, Aura of Life, ecc. (da scegliere dalle colonne «[LIB]» di C2).
3. `getAllyOffers(character)` per la sola categoria A derivata dal possesso.
*Prova*: Campione con il talento X al livello giusto → offerta `aura:champion:…`; senza il talento o sotto livello → `[]`; test con `isolate:false` senza stato di modulo.

**L2 — Pubblicazione** (`gmSessionCharacter.ts`, `gmSession.ts`, `SessionQueue.tsx`)
1. `offers?: PublishedOffer[]` in `SessionCharacterStats`; `getSessionCharacterStats` lo calcola con `getAllyOffers`.
2. Troncamento (16 voci, stringhe ≤ 80 caratteri) e `[]` quando vuoto.
3. Test del payload di `publishSessionCharacter` con SDK finto.
*Prova*: personaggio con un'aura → il payload di `updateDoc` contiene `offers: [{key, kind:'aura', …}]`; senza → `offers: []`; nessuna modifica a `firestore.rules`.

**L3 — Ricezione e convalida** (`src/services/allyOffersStore.ts` + hook, test)
1. Store condiviso su `watchMembers` (solo non-GM, con sessione attiva), esclusi se stesso e il GM.
2. Convalida/filtri: freschezza 90 s, chiave in catalogo, grado ≤ massimo, tetto 16.
3. Mappatura a `ReceivedOffer` con nome del concedente.
*Prova*: members finti (uno fresco con 2 offerte, uno scaduto, uno con chiave sconosciuta, uno con grado 99) → solo le offerte valide del membro fresco; l'offerta propria non compare.

**L4 — Accettazione ed effetto** (`character.ts`, `effectActivation.ts`/`effectInstances.ts`, `turnEffects.ts`, test)
1. `ActiveEffect.fromAlly?` e `roundsRemaining?` (opzionali; `migrateCharacter` li conserva).
2. `acceptAllyOffer(character, offer)` → `activateEffect` con `createActiveEffect` + marcatore; non accettare due volte la stessa `(uid,key)`.
3. `reconcileAllyEffects(character, offers, fresh)` per ritiro e «non confermato»; `tickTurnEffects` scala `roundsRemaining`.
*Prova*: accettare «Inno Coraggioso da Mario» → dopo `recalculateCharacter` +1 stato al colpo (sorgente `effect:Courageous Anthem`); già Eroismo +1 stato → ancora +1 (non +2: stesso tipo); ritirata l'offerta con concedente fresco → il bonus sparisce; concedente scaduto → resta con marcatura.

**L5 — Sezione blu nel pannello + stringhe** (`SituationalEffectsPanel.tsx`, `en.ts`/`it.ts`, `situational-effects.css`, mobile)
1. Sezione «Dagli alleati» con spunta; nascosta se non ci sono offerte valide.
2. Dicitura «da <alleato>» negli effetti attivi (`ActiveConditions.tsx`).
3. Stringhe EN/IT, CSS (variabile colore blu), mobile.
*Prova*: test `renderToStaticMarkup` con offerte finte → riga presente con nome e spunta; con offerta già accettata → assente; QA browser a due sessioni (lista chiusa ≤ 4 percorsi) per colore, mobile e accettazione.

**L6 — Controlli di chi concede** (UI nuova piccola + `turnEffects.ts`)
1. Interruttore «sospendi aura» (`character.suspendedAuras`) per le aure A.
2. Azione «Offri agli alleati» (B/C) dal pannello effetti: scelta fonte dall'elenco `getSuggestedEffects`, grado, scelte, durata; riuso di `activeCompositions` per le composizioni.
3. Tick dei round delle proprie offerte a fine turno.
*Prova*: aura sospesa → `offers` senza quella voce; offerta con `rounds: 3` → dopo 3 `tickTurnEffects` sparisce; l'offerta non compare mai in modo automatico per B/C.

**L7 — Estensione del catalogo a blocchi** (ripetibile; area `allyBuffCatalog.ts`, test per voce)
Partire dalle voci «persistente = sì» con effetto in libreria (27 incantesimi di C2 + le voci C1 con effetto collegato), poi le scritte a mano a blocchi per classe (Campione, Bardo, Cinetista, Comandante, Guardiano). Un blocco = 5-10 voci con una prova per voce (offerta → effetto accettato → numeri attesi dopo il ricalcolo). Regola: ogni voce nuova legge l'intera descrizione JSON prima (vedi AGENTS.md).

**L8 — Irrigidimento regole (facoltativo)** (`firestore.rules`)
Tetto `offers.size() <= 16` additivo (§4.5), provato con l'emulatore o per ispezione; deploy delle sole regole.

---

## 6. Decisioni aperte e raccomandazione

| # | Decisione | Opzioni | Raccomandazione |
|---|---|---|---|
| D1 | Dove compare il blu | (a) sezione nel pannello situazionale; (b) solo nella lista effetti attivi | (a): è dove il giocatore attiva le cose; dopo l'accettazione la riga passa agli effetti attivi (nessun duplicato) |
| D2 | Accettare = copia o collegamento vivo | copia come `ActiveEffect` con marcatore / il ricalcolo legge la sessione | **Copia**: il ricalcolo resta puro e funziona offline |
| D3 | Ritiro dell'offerta | rimozione automatica / solo marcatura | Rimozione se il concedente è fresco e non la elenca più; altrimenti «non confermato» (nessuna rimozione per un guasto di rete) |
| D4 | Portata | modello di posizioni / testo + conferma | **Solo testo**: l'app non ha posizioni; la spunta è la conferma «sono nel raggio» |
| D5 | Effetti istantanei e a bersaglio singolo | includerli / escluderli | **Escluderli nel primo giro** (colonna «persistente = no»: 175 in C1, 86+7 in C2). I bersaglio-singolo (tocco, 1 creatura) restano manuali come oggi; eventuale seguito: il concedente indica i destinatari (`to: uid[]`) |
| D6 | Aure senza interruttore | sempre offerte / spente finché non accese | **Offerte per default** (sono sempre attive per regola), con «sospendi» (L6); l'accettazione resta un gesto del ricevente |
| D7 | Voci legacy (pre-remaster) | fonti separate / unificate | **Chiavi separate** (testo diverso, come nota C2) |
| D8 | Terminologia italiana | «Dagli alleati», «da <nome>», «offri agli alleati», «non confermato», «sospendi aura» | Adottare questi; da registrare in GLOSSARIO-IT |

Altre scelte prese (non servono conferme): il GM non vede né riceve offerte; nessuna regola viaggia in rete; effetti di famiglio/compagno/evocato/eidolon esclusi (come nel censimento); stessa soglia di freschezza di 90 s già usata dal GM.

## 7. Cosa non è verificato

- Non ho provato niente nel browser né con due sessioni reali: la velocità reale degli snapshot e la dimensione degli `offers` con molti giocatori vanno misurate nel lotto L2/L5.
- La copertura del catalogo (quante delle ~600 fonti persistenti sono realizzabili con le regole ammesse da `EFFECT_RULE_KEYS`) non è stimata voce per voce: le fonti che alterano Strike, dadi di danno o reazioni potrebbero non essere esprimibili come `FlatModifier` e finire nel solo promemoria testuale (che per regola utente non è ammesso nel pannello): da quantificare nel primo blocco di L7.
- Non ho letto C3 (non ancora disponibile).
