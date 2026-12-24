# Revisione #715: Apocalypse Rider e pulizie (claude/fix-apocalypse-rider)

## Ricontrollo del delta 5997aecf4 → 864613de9

**Esito: 0 alte, 0 medie, 0 basse. Approvabile. La M1 è risolta.**

Revisione in sola lettura: diff dei due pezzi, `--remerge-diff` dell'unione b21ed53ee, description JSON e Player Core. Non ho lanciato test né `tsc -b`.

### (1) Il «Special» della Dedizione (5997aecf4 → fe3fe389d)
- **Testo:** «If you already have an animal companion with the mount special ability … one of your companion's unarmed attacks increases one die size».
- **Il menu** (`CompanionApocalypseAttack`):
  - compare solo sulla cavalcatura apocalittica (`getApocalypseMountPerks`);
  - offre gli attacchi del tipo che possono crescere: `nextDamageDie` va da d4 a d12 e un d12 resta fuori;
  - parte da «nessuno», perché la scheda non sa se la cavalcatura c'era già. Il suggerimento lo spiega in EN e IT.
- **Il dado:** sale in `computeAnimalCompanionCombat` (`boostedAttack`), solo se il compagno è ancora la cavalcatura apocalittica (`companionStats`). Vale anche con i dadi in più delle specializzazioni.
- **Salvataggio:** segue la strada di `auspiceTrait`, cioè `AnimalCompanionData`, `ClassCompanionState`, `classCompanionData`, la patch di `updateClassCompanion` e la migrazione dei doppioni. Il «nessuno» salva `undefined`.
- **«Altri compagni» del Custom Pack** (`fixedRanks`): non contano più come cavalcatura. È giusto, perché la Dedizione chiede «any mature animal companion».
- **Tiro dei danni:** i compagni non lo hanno, quindi il dado in più si vede solo nella formula scritta. Il tiro dei danni dei compagni è un lotto a parte, già assegnato a S.

### (2) Unione con 2f4321006 e correzione della M1 (fe3fe389d → 864613de9)
- **Unione (`--remerge-diff` di b21ed53ee):** tutti i conflitti sono risolti tenendo le due parti. Nella patch di `updateClassCompanion` ci sono sia `apocalypseAttack` sia `soulConsumed`; nell'import di `companionStats` sia `getApocalypseMountPerks` sia `hasSoulVesselMount`. Gli elenchi delle fixture e l'istantanea sono uniti.
- **Velocità:** il volo di Terrore Notturno si riallinea al terreno *dopo* il Corridore e dopo `statusSpeedBonus` (anima consumata). Il +3 m del buio, bonus di circostanza, si aggiunge per ultimo e si somma ai bonus di stato. Corrisponde al testo e alla Decisione 5.
- **Soul Vessel Mount solo sulla cavalcatura apocalittica:** `hasSoulVesselMount(character, scope)` richiede `apocalypseMount`. Il tasto (`SoulVesselControl`) e i bonus (`companionStats`) passano entrambi il compagno, e non restano altri lettori. Il test DOM nuovo verifica che il lupo non abbia il tasto.
- **Interruttori di Terrore Notturno** (`CompanionNightTerrorSwitches`):
  - **«Di notte o senza luce solare»:** dà +3 m al volo, a chi vola per Terrore Notturno e a chi volava già (il testo non distingue). La parte «i fallimenti critici diventano fallimenti» è nel testo dell'interruttore, perché il compagno non ha un tiro di Manovrare in Volo;
  - **«Manovrare in Volo» (+2 ad Acrobazia):** c'è solo se la cavalcatura volava già (`nightTerrorManeuver`), come dice il testo. Il modificatore porta la nota «per Manovrare in Volo» sulla carta e nel pannello del compagno di classe;
  - **dove si salvano:** come gli altri dati del compagno, anche per i compagni di classe e nella migrazione.

  Sono effetti attivabili, come chiede la regola del progetto: la mia nota «Da assegnare» qui sotto è chiusa.

### I test della #714 con la Dedizione
- Soul Vessel Mount ha come prerequisito «Apocalypse Rider Dedication» (description JSON), quindi i PG di prova senza Dedizione erano personaggi impossibili. Con il filtro sulla cavalcatura, senza la Dedizione il tasto sparisce, com'è giusto.
- **Le asserzioni non sono allentate:** in `soulVesselMount.test.ts` e `SoulVesselControl.dom.test.tsx` cambiano solo gli elenchi dei talenti e la firma di `hasSoulVesselMount` (con `{ companionType: 'horse' }`). I valori esatti restano: PF 10 + 36, Velocità +20, attacco +8, PF dopo il riposo e così via.
- **Test aggiunto:** il caso del lupo senza tasto.

### Ricetta I4b della #714
- I numeri di `fix-innati-4.md` (riga 6) sono superati: con la Dedizione il cavallo ora è incredibile (agile).
- U riporta i nuovi attesi nel suo report: PF 10/188, Zoccolo +25; dopo «Consuma l'anima» 46/188, 18 m, +33.
- Il QA deve usare questi numeri, non quelli della #714. Conviene correggere anche la riga 6 di `fix-innati-4.md`, oppure dirlo nel brief del QA.

### Da assegnare (preesistente, non di questa PR)
- **Aggettivo di «daemon» nei testi italiani:** convivono «daimonico» (25 volte: Forma Daimonica e Patto Daimonico, decisi nel glossario) e «daemonico» (9 volte, comprese la description della Dedizione e il menu nuovo «Energie daemoniche», che la riprende).
- Il menu segue la description, quindi non è un rilievo di questa PR. Serve però una sola forma in tutti i testi; la consigliata è «daimonico», quella del glossario.

### Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette AR1-AR4 e I4b restano al QA.

---

## Revisione della punta 5997aecf4

**Esito: 0 alte, 1 media, 0 basse. Da correggere: l'unione con la base attuale.**

Revisione in sola lettura: diff rispetto a 71febcc7f (la base da cui parte U), `git merge-tree` con la base attuale, description JSON e Player Core. Non ho lanciato test né `tsc -b`.

## M1 (media): conflitti con la base attuale, con due incroci di regola da risolvere nell'unione

La base è avanzata con la #714 (2f7fe7c47), che ha portato Soul Vessel Mount sulla cavalcatura. `git merge-tree origin/lavoro/migliorie-6 5997aecf4` dà conflitti in 6 file: `pets.ts`, `companionStage.ts`, `companionStats.ts`, `qaFixtures.ts`, `strikeDamage.json` e `MAPPA-APP.md`. Gli ultimi tre sono elenchi e righe aggiunte da tutte e due le parti, quindi si tengono entrambe. I primi tre invece toccano lo stesso dato e chiedono due scelte:

1. **Velocità in `computeAnimalCompanionCombat`.**
   - **I due lati:** la base aggiunge `statusSpeedBonus`, il +20 di stato dell'anima consumata, senza sommarlo al Corridore (`racerLand`). La PR aggiunge il volo di Terrore Notturno, pari alla Velocità sul terreno.
   - **Come unirli:** il volo va riallineato al terreno *dopo* il bonus dell'anima consumata, cioè `nightTerrorFlight` con `max(fly, land)` dopo la riga di `statusSpeedBonus`.
   - **Perché:** è lo stesso criterio della Decisione 5 della PR (il Corridore sul terreno alza anche il volo).
   - **Test che manca:** Terrore Notturno più l'anima consumata, con il volo che sale insieme al terreno.
2. **Soul Vessel Mount solo sulla cavalcatura apocalittica.**
   - **Il testo:** nel talento il soggetto è «your apocalypse mount».
   - **Il problema:** nella #714 il tasto compariva su ogni compagno animale, perché la scheda non sapeva quale fosse la cavalcatura (decisione dichiarata di V). Con questa PR lo sa: `getApocalypseMountPerks(character, scope).apocalypseMount`.
   - **Cosa fare nell'unione:** `hasSoulVesselMount` e i suoi lettori (`companionStats`, il tasto del consumo, `mythicProficiencyBonus` sui Colpi senz'armi, il bonus alla Velocità) devono usare quel filtro. Altrimenti il lupo di AR1 (Fenrir) prende anima e competenza mitica.
   - **Test che manca:** il lupo di un personaggio con la Dedizione e Soul Vessel Mount, che non deve avere il tasto né la competenza mitica.

Le due scelte sono la conseguenza diretta della regola e della Decisione 5, quindi non vanno chieste all'utente. Senza l'unione, però, la PR non si può unire.

## Apocalypse Rider, confrontato col testo

Description JSON della Dedizione (12°), di «Behold, a Pale Horse» (14°, `maxTakable` 3) e di «Night Terror» (16°).

- **Dedizione:**
  - dà il passo `incredible` (agile o selvaggio) solo dal livello del talento (`featsUpToLevel`);
  - la voce «Cavalcatura Apocalittica» riporta l'azione gratuita «Stride or Strike», in EN e IT.
- **Solo cavalcature** (`canBeMount`): ci sono cavallo, drago da sella e unicorno, più elefante, rinoceronte e triceratopo attraverso `mountSpecial`. Ho controllato sul Player Core: fra i tipi presenti nell'app, «Special mount» ce l'hanno solo il cavallo e il drago da sella. Il dromeosauro no, e il codice infatti lo esclude. I tipi del Custom Pack e quelli sconosciuti passano, scelta dichiarata.
- **Megafauna e Addestratore:** sono esclusi, coerenti con gli altri talenti da cavaliere.
- **Behold, a Pale Horse:** conta come talento di specializzazione, con il tetto `MAX_COMPANION_SPECIALIZATIONS` (3), che corrisponde a «can't have more than three specializations».
- **Night Terror:**
  - dà un volo pari alla Velocità sul terreno solo a chi non vola già, e non lo somma a un volo esistente;
  - con il Corridore sul terreno il volo resta uguale al terreno; con il Corridore sul volo sale solo il volo;
  - il bonus notturno e il +2 a Manovrare in Volo sono solo testo, sulla voce «Terrore Notturno» (vedi «Da assegnare»).
- **Piano di livello:** la scelta agile o selvaggio compare solo per un compagno di classe che c'è ed è una cavalcatura, e una volta sola (il primo fra il talento di classe e la Dedizione).
- **Migrazione e audit:** la Dedizione è fra gli id «incredibile» di `classCompanionMigration` (Decisione 7: non ha effetto su chi non è una cavalcatura), e le due voci sono nella tabella `compagniAnimaliLib`.
- **`animalCompanion.ts`:** la finestra di classe passa `companionType`. `megafauna` e `trainedAnimal` restano indefiniti, come prima, quindi per gli altri talenti non cambia nulla.

## Pulizie
- **`isValidArmorPropertyRune` e `getAvailableArmorPropertyRunes`:** nessun lettore in `src` né in `scripts`, e nessuna riesportazione.
- **`SpellGrantingConfig`:** il blocco tolto non faceva nulla. `shouldResetDailyUses` resta esportata e ha ancora il suo lettore vero in `recalcModifiers.ts` (riga 612).
- **«-0» nelle penalità:** `0 - Math.abs(x)` dà `0` e non `-0`, con il test.

## Da assegnare (non rilievi di questa PR)
- **Night Terror, effetti situazionali solo testo:**
  - di notte o senza luce solare, +3 m al volo;
  - con un volo già presente, +2 a Manovrare in Volo.

  La regola del progetto li vuole attivabili e non solo testo, ma la carta del compagno oggi non ha interruttori situazionali. È una funzione mancante, da assegnare subito come le altre.
- **Il «Special» della Dedizione** (il dado dell'attacco sale): arriva a parte da U.
- **Immortal Ruin:** i tratti della cavalcatura non sono sulla carta (visto da U).

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io; `check:delegato` e `test:guardie` aspettano il via.
- **Browser:** le 9 ricette restano al QA.
