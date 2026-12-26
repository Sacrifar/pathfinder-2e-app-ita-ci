# Revisione PR #753: seguiti delle rune

## Ricontrollo alla punta bd9c18999 (commit del costrutto)

**Esito: approvabile dopo 2 basse** (B1 qui sotto, ancora aperta, più B2) **e 1 cosmetica**. 0 bloccanti, 0 alte, 0 medie.

### Verificato
- **Dadi del Colpo.** `inventorConstruct.ts:266` dà 1 dado al prototipo, 2 da avanzato (anche incredibile) e 3 da paragon. È la regola di Guns & Gears:
  - avanzato «from one die to two dice» (riga 2221 del .txt);
  - paragon «dice to three dice» (riga 2201);
  - l'incredibile non cambia i dadi.
  - Gli stessi `dice` costruiscono Schianto, Lama o Aculeo, Lanciatore e torretta, e ora passano a `runePersistentModifiers`. Il tiro di Empia sul costrutto è quindi 1d8, 2d8 o 3d8.
  - Runic Keystone: «A weapon property rune grants whatever properties it would normally grant to a weapon to your innovation's unarmed attacks». L'attivazione rientra.
- **Nessun doppio conteggio con la #747.** Il persistente della runa e l'attivazione restano due chiavi diverse dello stesso `runePersistentModifiers`. Con la Misericordiosa sul costrutto sparisce anche l'attivazione.
- **Stampa dei compagni.** `printCompanions.ts:377` scrive già `runeStrikeModifiers`, quindi Empia compare anche lì. Le note non si stampano, come per le armi del personaggio.
- **Campo CA.** `PetAttackRolls` aggiunge il blocco dell'esito (`buildCheckRollDegree`) solo con note. Senza rune con note il tiro resta quello di prima. Lo copre il test `InventorModal.runaCritico.dom.test.tsx`.

### B2 (bassa): sul costrutto la Misericordiosa dice «Affascinato da te», ma chi impugna è il costrutto
- **Dove:** `weaponRunes.ts`, `merciful.outcomeNotes`, letta dal costrutto tramite `runeOutcomeNotes([held.rune.id])` (`inventorConstruct.ts:320`).
- **Regola:** la description dice «Fascinated with the weapon's wielder». Con la Chiave di Volta Runica l'arma sono gli attacchi senz'armi del costrutto, quindi il bersaglio resta affascinato dal costrutto, non dall'inventore.
- **Scenario:** il costrutto con la Misericordiosa fa un critico. La nota dice «Il bersaglio è Affascinato da te» e porta il giocatore ad applicare l'Affascinato verso il personaggio sbagliato. Pesa al tavolo perché Affascinato dà -2 alle prove e i Colpi o le azioni ostili verso il bersaglio lo interrompono. Il caso è raro: Misericordiosa su un costrutto con la Chiave di Volta.
- **Inciso sulla specializzazione:** sul costrutto anche la seconda parte («con la specializzazione critica scegli tu quale dei due usare») è quasi sempre vuota, perché il compagno costrutto non ha la specializzazione critica. Non è sbagliata, però: la frase dice «se».
- **Fix consigliato:** un testo per il costrutto, ad esempio un campo `constructText` / `constructTextIt` su `OutcomeNote`, oppure `runeOutcomeNotes(ids, { wielder: 'construct' })`, con «Il bersaglio è Affascinato dal costrutto per 1 minuto (effetto mentale)» e l'inglese «Fascinated with your construct». Le altre note delle rune («Se è un non morto…», «Abbagliato», «Confuso») non nominano chi impugna e vanno bene così.

### C1 (cosmetica)
`InventorModal.tsx:597`: `outcomeNotes={constructStats.runeStrikeNotes}attack={…}` senza spazio tra due attributi. Il JSX lo accetta, ma va riformattato.

### B1 ancora aperta
Sulla punta il Randello con Straziante dice ancora «fino a 4,5 m lontano da te», senza la linea retta.

---

## Prima revisione (punta c6a39c85d)

Ramo `claude/fix-rune-seguiti`, punta `c6a39c85d` (la più recente al momento della lettura), diff contro `origin/lavoro/migliorie-6`: 13 file, +446 −23. Report del delegato: `docs/report/fix-rune-seguiti.md`.

**Esito: approvabile dopo 1 bassa** (0 bloccanti, 0 alte, 0 medie, 1 bassa, 0 cosmetiche).

Il costrutto (note e tiro di Empia per la Chiave di Volta Runica) **non è ancora sulla punta**: `inventorConstruct.ts:313` chiama `runePersistentModifiers` senza `weaponDice`, quindi lì l'attivazione non c'è. Quando S lo spinge va riletto quel commit.

## Rilievi

### B1 (bassa): la Straziante sul Randello perde «in linea retta, nella direzione che scegli»
- **Dove:** `src/data/weaponCriticalSpecialization.ts`, `GRIEVOUS_CRIT_SPEC.club`. EN: «You knock the target up to 15 feet away from you (forced movement)»; IT: «Spingi il bersaglio fino a 4,5 m lontano da te».
- **Regola:**
  - Player Core, Club: «You knock the target up to 10 feet in a straight line away from you, in a direction of your choice».
  - GM Core, Grievous: «Club You can knock the target up to 15 feet away».
  - La Straziante cambia solo la distanza: la linea retta e la scelta della direzione restano. Il testo di base dell'app le aveva («fino a 3 m in linea retta lontano da te»); quello sostituito le perde.
- **Scenario:** Randello con Straziante e specializzazione critica, colpo critico. La carta e la stampa dicono di spingere fino a 4,5 m senza vincolo di direzione. Al tavolo si può leggere come movimento libero, il che è più forte della regola. Il caso è raro.
- **Fix consigliato:**
  - EN: «You knock the target up to 15 feet in a straight line away from you, in a direction of your choice (forced movement).»
  - IT: «Spingi il bersaglio fino a 4,5 m in linea retta lontano da te, nella direzione che scegli (movimento forzato).»
  - Più una riga nel test dei 16 gruppi.

## Verificato

### 1. Armi da fuoco (Guns & Gears)
- Guns & Gears (Remastered), «Firearms Critical Specialization»: «The target must succeed at a Fortitude save against your class DC or be stunned 1». Il testo EN e IT corrisponde, con «Stordito» come in `conditionNameTranslations`.
- Nessun doppione:
  - `getWeaponCritSpec` è l'unica fonte del testo;
  - nessun modulo del Pistolero o di altre classi scrive un suo «stunned 1» per le armi da fuoco (grep su `src/utils`; gli altri «Stordito 1» sono il Tiro Incantato e l'Arciere Mistico, cose diverse);
  - il gruppo alternativo (Spike Launcher, che usa quello dell'arco) passa da `getAlternateCritSpecGroup` prima della tabella.
  - Prima `grantedCritSpec` risultava falso per le armi da fuoco perché la tabella non aveva la voce: aggiungerla accende la specializzazione critica per chi ce l'ha davvero, come prevede la regola.

### 2. Straziante, gruppo per gruppo (GM Core, «Grievous», confrontata con la Player Core di base)
| gruppo | testo della PR | esito |
|---|---|---|
| Ascia | terza creatura, stesse restrizioni | corretto |
| Arco | Atletica CD 20 | corretto |
| Rissa | penalità di circostanza -4 al TS | corretto |
| Randello | 15 ft | **B1**: manca «in linea retta / direzione a scelta» |
| Balestra | 1d8 di base più l'inchiodamento dell'arco, CD 10 | corretto (la CD 20 vale solo per l'arco con Straziante) |
| Dardo | 2d6 | corretto |
| Armi da fuoco | -4 al TS | corretto |
| Mazzafrusto | 5 ft, non lontano da te | corretto |
| Martello | anche 5 ft lontano | corretto |
| Coltello | -5 ft alla Velocità finché sanguina | corretto |
| Piccone | 4 per dado | corretto |
| Arma ad asta | fino a 10 ft | corretto |
| Scudo | fino a 10 ft | corretto |
| Fionda | -10 ft per 1 round se fallisce | corretto |
| Lancia | Maldestro per 2 round | corretto |
| Spada | Impreparato fino alla fine del tuo prossimo turno | corretto |
| Bomba | nessun beneficio, resta il testo di base | corretto |

- Il testo della Straziante si sceglie dalle rune risolte (`strikeData.ts:452`), quindi vale anche con l'Armamento Benedetto, e solo quando la specializzazione critica c'è. È la condizione di GM Core: «and gains the critical specialization effect».
- La stampa usa la stessa riga.
- «Impreparato» per la spada di base corrisponde a `off-guard` in `translations.ts:4470`.

### 3. Empia
- Description di Foundry e GM Core: «Unholy Bloodshed», reazione, una volta al giorno, innesco «critically succeed … against a holy creature», «1d8 per weapon damage die of the etched weapon». Il nome italiano «Spargimento di Sangue Empio» è quello di `equipment.it.json`.
- I dadi sono `baseDice + striking`, la stessa somma usata dagli altri effetti «per dado» nello stesso file (`weaponOptionalModifiers.ts:266-312`). Comprende:
  - i dadi propri dell'arma;
  - i dadi extra delle munizioni (`ammoExtraDice`);
  - quelli delle rune di colpo potente, maggiore e mitico (`getStrikingDice`).
- La stampa ricalcola con la stessa formula. I test coprono 1d8, 2d8 e 3d8.
- È un tiro «solo su colpo critico» e non si moltiplica: il persistente non si raddoppia.
- Nessun doppio conteggio con la #747:
  - Empia non ha `persistentDamage`;
  - l'attivazione ha la sua chiave `rune:unholy:activation`;
  - il costrutto chiama senza `weaponDice`, quindi non riceve nulla.
  - Con la Misericordiosa il tiro sparisce: `dealtByWeapon` filtra `persistentRoll`, come chiede «Any persistent damage the weapon would deal is negated».
- Nessun altro posto disegnava già lo Spargimento (grep).

### 4. Cenerina «a ogni colpo»
- La description dice «A creature hit by an attack from an ashen weapon … Confused for 1 round unless it succeeds at a DC 25 Will save». Quindi sul successo e sul critico: corretto.
- La Superiore usa CD 35 e dura 1 minuto con un fallimento critico, anche questo corretto.
- Vitalizzante: Infiacchito 1 fino alla fine del tuo prossimo turno. Superiore: Infiacchito 1 e Stupefatto 1 finché c'è il persistente. Tremolante: Abbagliato 1 round, effetto visivo. Misericordiosa: Affascinato 1 minuto, mentale, con la scelta rispetto alla specializzazione critica. Tutto corrisponde alle description di Foundry.
- I nomi delle condizioni sono quelli di `translations.ts`; «Offuscamento» (Blur) e «visualizzazione» (envision) seguono il glossario.

### 5. Nomi: «Misericordiosa» contro «Empio» e «Sacro»
- `equipment.it.json` e `weaponRunes.ts` già oggi hanno generi misti:
  - al femminile, sottinteso «runa»: Infuocata, Gelida, Affilata, Tremolante, Vitalizzante, Cenerina, Incisiva, Straziante, Demolitrice;
  - al maschile: Corrosivo, Tonante, Assiomatico, Anarchico, Trasformativo, Cercatore, Autorizzato, Subacqueo, oltre a Sacro ed Empio.
- «Misericordiosa» si allinea alla maggioranza femminile. Sacro ed Empio restano al maschile perché sono anche i nomi dei tratti (holy = sacro, unholy = empio; glossario, «Termini Remaster»): coerente.
- Il glossario (righe 155 e 392) prende i nomi delle rune dal catalogo e, nei Colpi dei mostri, li accorda con l'arma («Spadone Gelido», «Martello da Guerra Sacro»). Il genere del nome di catalogo quindi non decide da solo.
- Nessuna voce del glossario né dei nomi approvati fissava «Misericordioso».
- Resta un cambio di un nome già mostrato: è una decisione di nome. Per la regola dei nomi italiani tocca al coordinatore o all'utente confermarlo; non è un difetto.

## Fuori da questa PR (preesistenti, segnalati dal delegato e confermati)
- Sacro ed Empio: descrizione di catalogo di una riga sola, senza attivazioni né Infiacchito 2. La «Guarigione Sacra» non ha un tasto.
- L'attivazione della Incisiva è solo testo.
- I maschili Corrosivo, Tonante, Assiomatico e simili contro la maggioranza femminile: se si vuole uniformare serve una decisione sui nomi.

## Non verificato
- Nessuna prova nel browser e nessuna suite: per mandato sono stati letti solo diff, codice, test, dati e manuali.
- Archives of Nethys non è stato letto: Player Core, GM Core e Guns & Gears in .txt e le description di Foundry coincidono, quindi non c'era da decidere tra fonti diverse.
