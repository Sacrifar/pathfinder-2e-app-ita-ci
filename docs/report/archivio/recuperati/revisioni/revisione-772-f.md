# Revisione 772-f: PR #772, punta 30be9684d

Ricontrollo dei due punti della «Discussione con Gemini» in [revisione-772-e.md](revisione-772-e.md) (punta 33b542959). Diff `33b542959..30be9684d` senza docs: `recalcAbilitiesSkills.ts` (+20/−8), `concessioniCoppie.test.ts`, `giaAddestratoPianoScheda.test.ts`.

## Esito

**0 alte, 0 medie, 0 basse, 0 cosmetiche.** Tutti e due i punti di 772-e sono chiusi. Il nuovo criterio di riuso non ha dato differenze in nessuna prova; le guardie nuove del test delle coppie sono state viste rosse con un guasto temporaneo.

## Che cosa cambia

`recalcAbilitiesSkills.ts:248-252, 482-493`: per ogni talento la mappa condivisa tiene ora un elenco di schede. Una scheda già calcolata si riusa solo se la build chiesta ha **gli stessi talenti, nello stesso ordine e come stessi oggetti** (`sameFeats`). Prima bastava la chiave, cioè il talento.

## Il criterio è giusto? (ragionamento sul codice)

Due build per lo stesso talento con gli stessi talenti potrebbero differire solo negli altri campi che `characterWithoutEntry` (`:209-234`) ricava:

- livello: è sempre quello del talento giudicato;
- incrementi, Custom, trucchi dello spadaccino, implementi: sono filtrati sotto il livello del talento;
- caratteristiche: vengono da chi chiede.

**Caso Magical Knowledge:** filtra gli incrementi un livello più in alto (`increasesBelow = level + 1`). Chiesta dalla build di un altro talento dello stesso livello, la sua build avrebbe incrementi diversi. Però Magical Knowledge non è curato (`judgingGroup` undefined), quindi dalla scheda intera la sua build tiene l'altro talento e da quella build no. I talenti sono diversi, quindi il riuso non scatta.

**Il caso B817** (talento non curato dello stesso livello) dà anch'esso talenti diversi, ed è proprio quello che il rimedio separa.

**Unico campo non filtrato: le caratteristiche.** Erano condivise allo stesso modo anche prima, e il grado di un'abilità non ne dipende. La prova senza condivisione qui sotto lo conferma: 0 differenze.

Il confronto usa l'identità degli oggetti. Un oggetto ricostruito (`normalizeFeatEntries`, copie ricreate) non si riusa: costa solo tempo, non dà mai un risultato sbagliato. Il costo misurato è qui sotto.

## Prove (copia temporanea alla punta, `maxForks=2`, un comando alla volta)

Nella copia ho aggiunto due interruttori di prova, che nel repo non ci sono:

- `NOSHARE`: `sheetWithout` ricalcola sempre, quindi nessuna condivisione, né nel piano né dentro il singolo ricalcolo;
- `OLDKEY`: rimette il riuso per sola chiave di 33b542959.

| Prova | Schede | Con OLDKEY (vecchio) | Punta nuova |
| --- | --- | --- | --- |
| G mirata: per ognuna delle 79 concessioni curate fino al 8°: Skill Training o Additional Lore sulla stessa abilità allo stesso livello, poi Skill Training e una concessione con scelta 2-4 livelli dopo; varianti Guerriero, Doppia Classe (Ladro/Chierico/Bardo), Goblin; ognuna anche abbassata al livello minimo e rialzata | 79 × 3 stati, semi 11/23/97 | **48 differenze** nel piano (anche a memoria calda), quindi la prova è sensibile | **0** (scheda, piano freddo e caldo, etichette «non attiva») |
| F a caso: 4-6 talenti fra curati e non curati (Skill Training, Additional Lore, Untrained Improvisation, Assurance), sempre un curato e un non curato allo stesso livello, un terzo in Doppia Classe, stirpi Goblin, Umano, Elfo, livello 10 → 4 → 10 | 200 × 3 stati | 0 (troppo pochi casi B817: serve la stessa abilità) | 0 |
| H, scheda di Gemini: Goblin Guerriero 5, Skill Training (Occultismo) e Harrower (Acrobazia) al 2°, Bouncy Goblin (Furtività) al 5°; poi con Skill Training al 4° | 2 | manca la casella di Bouncy Goblin; lo Skill Training del 4° offre Acrobazia | casella `grantPick_0=Stealth`, etichetta «Stealth», Acrobazia non offerta; fredda, calda e senza condivisione uguali |

**Test del delegato:**
- `concessioniCoppie.test.ts` e `giaAddestratoPianoScheda.test.ts`: verdi (108/108).
- Con OLDKEY falliscono 3 test: i due di Goblin e quello a tre talenti, con 78 rilievi. Quindi lo spy su `newSkillBaselines` funziona e i test vedono la regressione.

**Costo** (piano a memoria vuota, media di 3, nuova contro vecchio OLDKEY):

| Scheda | Ricalcolo | Piano |
| --- | --- | --- |
| 6 Dedizioni curate | 19 / 13 ms | 50 / 44 ms |
| 10 Dedizioni curate | 34 / 18 ms | 129 / 79 ms |
| 10 curate + 10 Skill Training | 20 / 30 ms | 209 / 188 ms |
| 20 curate | 43 / 26 ms | 285 / 175 ms |
| 20 curate + 10 Skill Training | 46 / 35 ms | 434 / 370 ms |

Su schede estreme la punta nuova è fino a 1,6 volte più lenta. Resta sotto il mezzo secondo a memoria vuota, quindi non è un rilievo.

Senza nessuna condivisione, la scheda da 30 talenti non è finita in 18 minuti: il riuso serve, e funziona.

## Guardie di `concessioniCoppie.test.ts`

- **Copia orfana (punto 2a di 772-e):** ora i talenti si tolgono con `clearFeatSlotType`, come il tasto «Svuota» dell'app, che usa `planGrantedFeatRemoval` e passa la copia all'altro talento.
  - Il test Lama del Leone + Artiglio del Crepuscolo chiede che la copia passi, che la scelta resti salvata e che non valga più.
  - È lo stesso caso che avevo costruito a mano in 772-e.
- **Solo «non addestrata» (punto 2b):**
  - `check` ora chiede che svuotare la casella abbassi il grado.
  - In più, per le sei concessioni che promuovono, chiede il grado esatto promesso (`PROMISED`).
  - `promoted` impedisce che il test passi a vuoto: lanciato da solo (`-t promuovono`) è verde e copre tutte e sei.
  - Guasto temporaneo nella copia: la scelta di Hellknight Preferment dà «addestrato» invece di «esperto». Il test diventa rosso con «Hellknight Preferment: «Fishing Lore» is trained, not a pick among the trained skills», e il vecchio controllo l'avrebbe lasciato passare.
- **Nessun caso nascosto trovato.** Il test a tre talenti prova solo la forma «Skill Training + concessione che legge la stessa abilità con `already`/`upgrade`»; le altre forme (`whenAll`, `whenAny`, opzioni di scelta, Doppia Classe, livello cambiato) le copre solo la mia prova G, con 0 differenze. È un limite di copertura, non un errore: non lo conto come rilievo.

## Regole

Il fix non cambia regole, solo come si riusa un calcolo. Le regole di «già addestrato» (giudicato sulla scheda senza il talento, al suo livello) e delle Dedizioni sono quelle verificate in 772-d e 772-e.

## Confronto con il report del delegato (letto alla fine)

- **Causa e rimedio:** coincidono con il codice.
- **Ipotesi:**
  - la 2 (memoria del piano) è esclusa a ragione: la mia prova H dà fredda = calda;
  - la 3 è stata scartata.
- **B817:** la riga nel registro è giusta, regressione di `0805695d2`; ho verificato che `newSkillBaselines` entra in `featPlanChoices.ts` con quel commit.
- **Numeri del costo:** in linea con i miei (con 10 Skill Training: 396 ms contro i miei 434).
  - Il report dice «invariato» senza talenti non curati. Io misuro 175 → 285 ms con 20 curate, quindi un po' più lento, ma comunque accettabile e dentro la variazione che il report stesso dà (203-258).
- **Guasti temporanei del delegato:** Sesto Pilastro e copia che non passa. Sono coerenti con il mio guasto su Hellknight Preferment.

## Non verificato

- Nel browser non ho provato niente: il piano dei livelli è verificato solo dalle funzioni.
- Suite completa, `tsc -b` e lint non li ho lanciati (vanno in CI).
- La copia temporanea è stata rimossa.
