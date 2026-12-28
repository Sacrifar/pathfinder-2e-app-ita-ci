# Revisione #722: seguiti dell'Apocalypse Rider, terzo giro (claude/fix-apocalypse-rider-3, punta 279739fbf)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto a 17b867e14, script di contesto sulle sostituzioni nei dati tradotti, registro dei bug, description JSON. Non ho lanciato test né `tsc -b`.

**Unione:** `git merge-tree --write-tree origin/lavoro/migliorie-6 279739fbf` è pulito.

## Punto 4: Velocità coi nomi nei testi tradotti
- **Sostituzioni:** con uno script ho estratto dal word-diff dei file toccati (`src/data/i18n`, `pets.ts`, descrizioni di classe e specializzazioni) tutte le parole cambiate. Sono **121 sostituzioni** verbo → nome (volare → volo, nuotare → nuoto, scalare → scalata, scavare → scavo), e ognuna è una Velocità:
  - «Velocità 6 m, volo 9 m»;
  - «una Velocità di volo di 12 m»;
  - «aria: volo 9 m»;
  - «alla sua piena Velocità di scavo».

  Le tre che lo script non riconosceva subito sono anch'esse Velocità, scritte in minuscolo: «una velocità di volo di 9 m», «una velocità di scavo di 3 m».
- **Nessun altro uso toccato.** Fuori dalle Velocità i dati cambiano solo in:
  - «profano» → «empio» (punto 8);
  - la «V» maiuscola di una «Velocità»;
  - la frase della taglia in «To War!» (punto 6).

  Le azioni restano verbi, per esempio «(o di Scavare, Scalare, Volare o Nuotare, se ha il tipo di movimento corrispondente)» nella stessa description di To War!.
- **La regola `velocita-col-verbo`** scatta solo in due forme:
  - un verbo seguito da un numero e da un'unità («volare 9 m»);
  - «Velocità (di) volare».

  Una frase come «può volare per 1 minuto» o «Volare a 9 m» non la fa scattare, perché nel primo caso il numero non segue subito il verbo e nel secondo c'è «a». Visto che dopo la correzione i dati passano e tutte le 121 modifiche sono Velocità, sui testi attuali non ci sono falsi positivi.

## Punto 3: quale guarigione rapida vince
- **Regola:** la guarigione rapida non si somma; vale la più alta.
- **Codice:** `recalculateResistances` aggiunge Rubare la Morte (4 + usi, solo per chi ha la Dedizione e il talento) come una voce in più di `character.fastHealing`, accanto a quelle che vengono da tutte le regole `FastHealing` attive: talenti, privilegi, oggetti, effetti accesi (One with the Spirits compresa). Poi tiene la più alta tra quelle non condizionali; le condizionali restano elencate a parte.
- **Bottone del cavaliere:** `riderFastHealing` cura del valore più alto tra Rubare la Morte e le altre voci non condizionali, e scrive quale vince («Hai una guarigione rapida più alta…»). Le voci condizionali restano fuori, perché la scheda non sa se valgono in quel momento. A parità resta prima quella della scheda, ed è indifferente.
- **Cavalcatura:** non ha altre fonti, quindi tiene il suo valore.

## Gli altri punti
1. **Scope del compagno di classe:** `toggleClassCompanionSpecialization` passa i dati del compagno (`classCompanionData`) a `toggleCompanionSpecialization`. I posti «solo cavalcatura» (Ecco, un Cavallo Pallido) contano solo per un compagno che può esserlo, come già fa `PetsPanel`.
2. **Rovina Immortale:** il promemoria della cavalcatura riprende i benefici del testo: non può essere uccisa entro 9 m, si stabilizza a 0 PF, Morente non aumenta, Condannato non arriva a 4, e cosa succede oltre i 9 m. Compare sulla carta e nelle finestre di classe.
5. **Audit dell'archetipo:** override e `.md` sono rigenerati col generatore, non a mano.
6. **To War!:** «fino a una taglia più piccolo» diventa «più piccolo della tua cavalcatura apocalittica di almeno una taglia». È la lettura giusta di «up to one size smaller than your mount»: le taglie fino a quella di un gradino sotto la cavalcatura. Vedi la nota sotto.
7. **Tratti:**
   - Cavalcatura auspicale: celestiale e sacro, immondo ed empio, oppure monitor, come nel testo («It also gains the holy trait if it's a celestial or the unholy trait if it's a fiend»), solo con la specializzazione auspicio.
   - Unicorno: Bestia, Fata, Sacro, come nella scheda di Feybound.
8. **«empio»:** la regola `empio-non-profano` cerca solo «sacro o profano» e «sei/tratto/bersaglio/creatura profano». «Patto Profano» e «sacre o profane» di Consultare gli Spiriti restano, perché l'originale dice *profane*.
9. **CSS:** gli stili in linea passano alle classi `.pet-stat-line`, `.pet-stat-wide` e `.pet-stat-note`, in `class-companion.css`. Il file è già importato da `PetsPanel`, che disegna `.pets-panel`, e i valori sono gli stessi.

## RIEPILOGO-APERTI.md: le 7 righe tolte sono giuste
Nel registro (`docs/BUG-REGISTRO.md`) i bug B201, B092, B107, B108, B109 e B122 risultano tutti «corretto», e B110 «risolto», ognuno col commit. La sezione «aperti da più di un ciclo» era vecchia: l'ultimo rigenerato risaliva a 6de20e977, prima di quelle correzioni. Ora dice «Nessun bug aperto da più di un ciclo», ed è giusto.

## Note, non rilievi
- **«up to one size smaller»:** con il punto 6 «To War!» dice «di almeno una taglia», come già Calpestio dell'eidolon, Calpestare e le altre description tradotte del repo. È la forma giusta e coerente.
- **Unicorno con Rovina Immortale:** mostrerebbe «Sacro» ed «Empio» insieme. U lo segnala come caso di regole da decidere. Succede solo con un unicorno come cavalcatura apocalittica al 20°, e non blocca questa PR.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette restano al QA.
