# Revisione PR #693 — `claude/fix-sacred-form-arma` (1ebbd06bf)

Merge-base con `origin/lavoro/migliorie-6`: 84dc22865. La base di oggi (11489d0c2, con la #692) non è ancora unita nel branch. 21 file, di cui 4 fixture QA e un report.

## Verdetto
**Approvata: 0 alte, 0 medie, 0 basse.**

## Rilievi
Nessuno.

## Controllato

### Regole (description di Sacred Form ed effetto, Player Core 2 p. 250)
- **Armamento generico.**
  - Attacco +21 (+28 all'8°), danni 3d6 contundenti +8 (+15) più 1d6 spirituale.
  - Il proprio modificatore d'attacco non vale: il testo lo concede solo «with this favored weapon» (`ownIfHigher: false`).
  - Il tipo contundente arriva dalla #691.
- **Arma preferita.**
  - Prende dado, tipo e tratti dell'arma, con 3 dadi.
  - Un'arma semplice d4 o d6 sale di una taglia (`category === 'simple'`). Il pugno di Irori è un attacco senz'armi, non un'arma semplice, e tiene il suo dado: lettura letterale e corretta.
  - Lo spirituale resta 1d6, come scritto.
  - Attacco a distanza (arco, e Colpo da lancio per le armi con thrown): +6, +12 all'8°. La description dell'effetto Foundry non lo riporta, quella dell'incantesimo sì.
  - Il proprio modificatore d'attacco vale se più alto. Lo calcola `getWeaponAttackBonus` sulla copia impugnata o indossata, con rune e personalizzazioni; senza copia, sulla sola competenza.
- **Taglia.** «of the same size as you»: si toglie `size: med` di Foundry e si usa la taglia del PG. All'8° la forma è Grande solo se il PG è Medio o più piccolo. In quel caso la portata è 10 piedi, 15 con un'arma preferita con portata; altrimenti il tratto reach del generico si toglie.
- **Mani.**
  - Sacred Form: «You have hands in this battle form».
  - Elemental Form: le mani valgono per ogni elemento.
  - Fey Form: il redcap ha le mani («Unless you choose elananx or unicorn»).
- **Element Embodied senza mani: confermato.**
  - Il testo (description e Impossible Magic) non nomina mai le mani.
  - Vale la regola generale delle forme di battaglia (Player Core: «Unless otherwise noted… prevents you from casting spells, speaking, and using most manipulate actions that require hands»).
  - Il nuovo `battleFormHands.test.ts` prova la lista chiusa delle famiglie con le mani su tutte le varianti.
- **Avvertenze sul lancio.**
  - Plant Form, arboreo: «You can speak in this form», quindi «non puoi lanciare incantesimi (puoi però parlare)».
  - Rampaging Form: può lanciare *ignition* del corpo infuocato, quindi l'eccezione per il trucchetto concesso dalla forma.
  - Le due frasi corrispondono al testo.

### Builder-mode e salvataggio
- `character.sacredFormWeapon` (slug dell'arma) viene scritto da `setSacredFormWeapon`, in modo immutabile; il valore vuoto toglie il campo, cioè torna all'armamento generico.
- Se la divinità cambia o non concede più l'arma, la scelta viene ignorata e non cancellata: tornando alla divinità ritorna.
- Nessuna lista di campi filtra il `Character` nel salvataggio, nell'esportazione o nella sincronizzazione (grep su campi analoghi come `manualBattleForm` e `qiSpellDamageType`): il campo viaggia col PG.
- Gli interruttori dei dadi condizionati si azzerano cambiando arma (`switchKey` contiene la scelta).

### Lettura dal loader
- `getDeityById(deityId).favoredWeapons`, più la seconda divinità del Sincretismo, ma non per il Chierico di Chiostro (testato).
- L'arma si cerca per `baseItem` e slug del nome in `getWeapons()`, solo se ha un dado.
- Il test su tutte le divinità chiude la lista delle armi non offerte: `alchemical-bomb`, `blowgun`, `claw`, `fangs`, `jaws`, `nails`, `shuriken-drone`. Non hanno un dado d'arma (attacchi naturali che dipendono dalla stirpe, bomba, danno fisso 1). È un limite dichiarato nel commento del modulo, non un rilievo: per quelle divinità resta l'armamento generico.
- Le letture avvengono dentro funzioni, nessuna a livello di modulo.

### Sovrapposizione con la #691 (`errataSystem.ts`)
- `git merge-tree` del branch con `origin/claude/fix-creature-pisco-barbazu` e con `origin/lavoro/migliorie-6`: entrambi puliti.
- In semantica la #691 aggiunge `Spell Effect: Sacred Form` a `BATTLE_FORM_FIXES` (tipo contundente), la #693 la mette nella nuova tabella `BATTLE_FORM_BODY_FIXES` (mani, taglia, `ownIfHigher`). `fixKnownBattleForm` applica le due tabelle sulla stessa copia, e i campi toccati sono diversi.
  - Il test della #691 su Sacred Form (`3d6+8+1d6` contundente al 6°, `3d6+15+1d6` all'8°) resta vero: la #693 non tocca il danno del generico, e il PG di prova è Medio.
  - I test della #693 sul generico non fissano il tipo, quindi la #691 non li rompe.
  - Anche Elemental Form ha una correzione in entrambe (versatile P del metallo nella #691, mani nella #693): campi diversi.
  - La #693 non aggiunge regole, quindi il conteggio di 108 della #691 non cambia.
- **Non verificato:** i test sullo stato unito non sono stati lanciati (revisione in sola lettura, senza checkout).

### Testi IT/EN
- Le 6 chiavi nuove sono presenti in entrambi i dizionari: «Armamento Sacro (generico)», «{arma} (arma preferita)», «da lancio» e le due avvertenze.
- Il nome dell'arma è `nameIt` del loader.

### Altro
- Tiro per colpire: la riga delle carte del fallimento critico è «mischia» o «distanza» per l'arma preferita e «senz'armi» per il pugno e per il generico.

## Da ricontrollare nel browser
- Linguetta Forma con le fixture SF1-SF4, a 1440 e 375, in IT e EN:
  - selettore dell'armamento;
  - nome dell'arma e «(da lancio)»;
  - dadi e +6 a distanza;
  - avvertenza delle mani;
  - Element Embodied senza mani;
  - Plant Form arboreo («puoi però parlare»).
- Un'arma preferita con deadly o fatal (stocco, piccone): il tratto si vede sul Colpo. La linguetta Forma non ha un tiro del critico, quindi il dado in più si aggiunge a mano, come per gli altri Colpi della forma.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e `git diff` dal merge-base; lettura del diff del codice (533 righe, senza test e fixture).
- `git merge-tree` con la #691 e con `lavoro/migliorie-6`: entrambi puliti.
- `git show` delle description di Sacred Form (incantesimo ed effetto, con le regole Foundry) e dei testi di Element Embodied, Elemental Form, Plant Form, Rampaging Form e Fey Form.
- Manuali: grep su Impossible Magic (Element Embodied, nessuna menzione delle mani) e Player Core (regola generale delle forme).
- `git grep` di `sacredFormWeapon` e dei campi analoghi, alla ricerca di liste di campi salvati.
- Lettura dei titoli dei test (`battleFormSacredWeapon.test.ts`, `battleFormHands.test.ts`).
- Nessun test lanciato.
