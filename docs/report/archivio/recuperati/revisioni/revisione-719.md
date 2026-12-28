# Revisione #719: seguiti dell'Apocalypse Rider (claude/fix-apocalypse-rider-2)

## Ricontrollo del delta 6c9748cb8 → e063c5a09

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura. `git merge-tree --write-tree origin/lavoro/migliorie-6 e063c5a09` è pulito. Non ho lanciato test né `tsc -b`.

### Conteggio unico sul personaggio (Decisione 5): giusto, sul testo
- **Il testo** descrive una sola reazione con un solo valore per tutti e due: «you and your apocalypse mount gain fast healing 5 … If you use this reaction again within that minute, you and your mount's fast healing increases by 1, but the duration isn't increased».
- **Perché non due conteggi:** non c'è un caso in cui il valore del cavaliere e quello della cavalcatura differiscano. Due conteggi potrebbero divergere (un «Usata di nuovo» premuto su un solo lato), e sarebbe un errore. Un solo `character.stealDeathUses` lo rende impossibile.
- **Ciascuno guarisce col proprio bottone:** il cavaliere nel pannello Difesa (`healRiderFromStealDeath`), la cavalcatura sulla carta o nella finestra (`healMountFromStealDeath`). È giusto, perché la guarigione rapida si applica all'inizio del turno di ciascuno. La distanza di 3 m resta al giocatore.
- **Cura del cavaliere:** passa da `applyHpChange(…, 'healing')`, quindi a 0 PF toglie Morente e Privo di Sensi e aumenta Ferito, come qualunque guarigione. Il valore non entra in `character.fastHealing`, quindi non si somma ad altre fonti né sopravvive al minuto.
- **Comando del cavaliere:** compare con la Dedizione e Rubare la Morte (`hasStealDeathRider`, al livello del talento), anche senza la carta del compagno. La reazione appartiene al cavaliere, quindi va bene.
- **Fine:** «Il minuto è finito» e il riposo (`endSoulSurgesOnRest` ora azzera `stealDeathUses` sul personaggio, senza condizioni) chiudono tutti e due i lati insieme.

### Migrazione del campo vecchio: non serve
- **Mai salvato:** il campo sul compagno (`AnimalCompanionData` / `ClassCompanionState.stealDeathUses`) è nato in 6c9748cb8, che non è né in `lavoro/migliorie-6` né in `main`. Nessuna scheda salvata, né in locale né nel cloud, può averlo.
- **Tolto ovunque:** dai tipi, da `classCompanionData`, da `updateClassCompanion` e da `classCompanionMigration`. Non resta nessun lettore nel codice.

### Mappa
Le righe 669-670 di `docs/MAPPA-APP.md` ora dicono «cavalcatura apocalittica». La nota del primo giro è chiusa.

### Non verificato
- **Controlli:** test e guardie non li ho lanciati io.
- **Browser:** il bottone nel pannello Difesa alle due larghezze resta al QA.

---

## Revisione della punta 6c9748cb8

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto a 2e6f0c988 e description JSON dei due talenti. Non ho lanciato test né `tsc -b`.

**Unione:** il ramo parte dalla base attuale; `git merge-tree --write-tree origin/lavoro/migliorie-6 6c9748cb8` è pulito.

## 1. Rovina Immortale (Immortal Ruin), confrontata col testo
- **Testo:** «You gain the daemon, fiend, and unholy traits, and so does your apocalypse mount».
- **Codice:** la cavalcatura riceve `addedTraits = ['daemon', 'fiend', 'unholy']`, cioè una riga «Tratti» sulla carta e nella finestra di classe.
  - Vale solo dal 20° e solo per la cavalcatura apocalittica. Senza la Dedizione, su un compagno che non può essere cavalcatura e sul megafauna non vale.
  - Vale anche sul destriero di classe.
  - I test lo provano.
- **In italiano:** «Daemon, Immondo, Empio». «Daemon» è lasciato in originale come gli altri tratti delle creature; la differenza «daimonico/daemonico» resta quella preesistente già segnalata nella #715.
- **Fuori ambito, segnalato nel report:** i tratti del personaggio e gli altri benefici (la cavalcatura non può essere uccisa entro 9 m, si stabilizza). Va bene così.

## 2. Rubare la Morte (Steal Death), confrontata col testo
- **Testo:** «For the next minute, you and your apocalypse mount gain fast healing 5 as long as you are within 10 feet of each other. If you use this reaction again within that minute, you and your mount's fast healing increases by 1, but the duration isn't increased».
- **Codice:** guarigione rapida 4 + usi (5 al primo uso, +1 a ogni riuso, senza tetto) ed è giusto. Anche le altre scelte corrispondono al testo:
  - **Durata:** «Usata di nuovo» non allunga il minuto. Finisce con «Il minuto è finito» o col riposo (`endSoulSurgesOnRest` ora azzera anche `stealDeathUses`, sia per i compagni in `pets[]` sia per i campi di classe).
  - **Cura:** usare la reazione non cura. Cura il bottone di inizio turno, fino al massimo, perché la guarigione rapida si applica all'inizio del turno.
  - **Distanza:** i 3 m sono scritti nel testo e lasciati al giocatore. Per il tavolo va bene.
  - **Requisiti:** il comando c'è solo dal 16°, con la Dedizione e solo sulla cavalcatura.
- **Stato aggiornato:** `uses()` rilegge lo stato salvato, non la carta passata, quindi due clic di fila non perdono un uso. Anche `stealDeathUses` passa da `classCompanionData` e da `updateClassCompanion`.
- **Fuori ambito, segnalato:** la guarigione rapida del cavaliere sulla scheda del personaggio. È il seguito più utile da assegnare.

## 3. Le due viste del compagno non divergono
- **Componente unico:** `CompanionMountControls.tsx`, montato sia da `CompanionView` (linguetta Compagni) sia da `ClassCompanionPanel` (finestre di Ranger, Druido, Campione, Comandante):
  - `CompanionMountChoices` (dado in più della Dedizione, interruttori di Terrore Notturno);
  - `CompanionMountEvents` (anima consumata, Rubare la Morte).
- **Stessi dati in tutte e due le viste:** `maneuver` viene in entrambe da `nightTerrorManeuver` delle statistiche, e la scelta va nel campo giusto (`handleCompanionChoice` per i compagni salvati, `updateClassCompanion` per quelli di classe). Anche la riga dei tratti è in tutte e due, da `addedTraits`.
- **Scritture:** `patchMount` / `healMount` sostituiscono `patchPet` senza cambiare il comportamento dell'anima consumata (`consumeSoul` = segna e poi cura, come prima).

## 4. «volo 12 m»
`pets.speed.*` ora sono nomi (volo, nuoto, scalata, scavo), come nel famiglio. Ho controllato i tre lettori: la riga della Velocità in `PetsPanel` e in `ClassCompanionPanel`, e l'etichetta in `CompanionSpecializations`. Usano tutti la chiave come nome, quindi nessuno costruisce una frase col verbo. Nell'editor su misura ora ci sono «Terreno», «Scalata» e «Scavo».

## 5. «cavalcatura apocalittica» e la guardia
- **Pattern:** `\bcavalcatur[ae]\s+dell['’]\s*apocalisse\b` (senza distinguere le maiuscole).
- **Falsi positivi:** ho cercato tutte le frasi con «dell'Apocalisse» nei testi italiani (`src/i18n`, `src/data/i18n`). Restano «Cavaliere/i dell'Apocalisse», «Seme dell'Apocalisse», «Archivio dell'Apocalisse» e «Soffio dell'Apocalisse», e nessuna corrisponde al pattern. Il test prova anche «Cavaliere dell'Apocalisse» e «un cavaliere dell'apocalisse in sella», che non vengono segnalati.
- **Testi dell'app:** nessuna occorrenza rimasta.
- **Nota, non un rilievo:** in `docs/MAPPA-APP.md`, righe 669-670 (non toccate dal ramo), restano due etichette «Cavalcatura dell'Apocalisse». È un documento interno che la guardia non legge; si possono allineare al prossimo giro sui documenti.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** i comandi nelle finestre di classe non li ha mai visti a schermo nessuno (lo dice anche il report). Le ricette con le fixture AR5 e AR6 restano al QA.
