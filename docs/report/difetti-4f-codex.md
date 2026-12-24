# Risorse che si spendono e tornano, correttivo 4f1

## Esito

Fatti gli otto punti, ramo `claude/correzione-4f1`, base `daf3bdc2a`. Nessun push, nessuna PR.

| Commit | Gruppo |
|---|---|
| `f162daee4` | Riposo lungo, oggetti alchemici del giorno, Curare Ferite, Ferito (punti 1-4) |
| `2ed177279` | Ammaliatore: livello di ogni incantesimo e Captivating Intensity (punti 5-6) |
| `397c02adc`, `56f5006c6` | Contatori di Mago, Stregone, Oracolo e Fiale Versatili (punti 7-8) |

## File e comportamento

1. **Riposo.** `restUses.ts` (nuovo) ridà gli usi tenuti come spunta o come ora: Consume Thrall, schiavi evocati, tatuaggio runico e scambio di Living Lexicon, Soffio della Furia, Strain Mind, epiteti, cariche di Staff Nexus. `RestModal` riempie tutte le righe del pannello Risorse, anche quelle a scontro.
2. **Oggetti alchemici.** Il riposo toglie quelli di Alchimia Avanzata e Rapida. Quelli comprati restano, anche se è lo stesso elisir.
3. **Curare Ferite.** L'attesa finisce col riposo. Con Continual Recovery non c'è attesa (`getTreatWoundsCooldown`).
4. **Ferito.** Finisce se la notte porta ai PF pieni; altrimenti resta.
5. **Ammaliatore, livelli.** Ogni casella di Basic, Expert e Master Captivator Spellcasting dà l'incantesimo dal suo `minLevel`, che è già nei dati. Sotto quel livello la risposta resta salvata.
6. **Captivating Intensity.** Un uso in più per gli innati occulti di ogni talento con cartella `captivator`, tranne i due ranghi più alti aperti dal livello.
7. **Usi nuovi** e 8. **giù e su.** Una sola funzione, `applyClassResources` in `classResources.ts` (nuovo), con la formula di `updateFocusPool`, ora condivisa (`projectUses`). «Carica risorse classe» usa la stessa regola per le Fiale Versatili. Scroll Adept ha il numero giusto dal primo ricalcolo: il blocco incantesimi creato durante il ricalcolo prende subito il grado della classe.

**Campi nuovi.** `Character.dormantResources`: gli usi lasciati a un altro massimo. Dichiarato in `src/certificazione/contratti/stato.ts`, unica modifica ai contratti. `CustomResource.fromFeats`: quanti usi vengono da un talento in più. Le schede senza i campi si aprono come prima, `migrateCharacter` scarta le voci rovinate.

**Codice tolto.** `getCaptivatorInnateSpells`, mai usata; le tre copie della ricostruzione delle risorse in `wizardBond`, `sorcererEvolutions` e `oracleExtras`.

**Effetto in più, voluto.** Chi cambia classe perde anche le righe della classe di prima (Drain Bonded Item su un Guerriero): la funzione comune toglie la riga quando la fonte esce dal piano, e il ricordo doveva comunque sparire.

Altri lettori controllati: `ResourcesPanel`, `RestModal`, `WizardModal`, `spendDrainBondedItem`, `alchemistVials`, `applyBardStudiousCapacity`, `processClassSpellExtras` (ricalcolo, `updateSpellSlotsForLevel`, vista della seconda classe), `prepareStoredCharacter`, `clearPreviousClassState`; per gli innati `InnateSpellsTab` e `restInnateUses`, che leggono il massimo già corretto.

## Regole

- Ferito: Player Core p. 447, finisce con Curare Ferite o ai PF pieni più 10 minuti di riposo.
- Curare Ferite: Player Core p. 242, immunità di 1 ora che comprende i 10 minuti della cura; Continual Recovery la porta a 10 minuti.
- Alchimia Avanzata: Player Core 2 p. 58, fino alle preparazioni successive.
- Ammaliatore: Impossible Magic pp. 92-93 e descrizioni JSON, ranghi da 1 a 9 ai livelli 4, 6, 8, 10, 12, 14, 16, 18, 20.
- Dalle descrizioni JSON: Superior Bond un uso in più; Scroll Adept 2 pergamene, 3 da maestro, 4 da leggendario; Greater Vital Evolution e Divine Effusion due volte al giorno; gli altri una.

## Scelte da confermare

- **Ferito (punto 4)**: scelta del coordinatore, scritta qui perché `docs/DECISIONI-UTENTE.md` non ha una sezione per le sue scelte.
- **Superior Bond tolto e ripreso.** Vale «un talento tolto e poi ripreso è nuovo»: da 0/2 a 0/1, poi 1/2. La riserva di focalizzazione e il contratto K5 («ripresa») vogliono invece 0/2 quando la risorsa sopravvive senza il talento. K5 oggi non costruisce Maghi: provato a parte dà un solo rilievo, `ripresa risorse/wizard-drain-bonded-item usi regalati`. Per allinearsi a K5 si toglie `fromFeats` e si cambia un test.
- **«Reset giornaliero»** e **«Reset incontro»** dimenticano anche le spese nascoste della loro frequenza.

## Comandi eseguiti

`check:delegato` senza `--audit` contro `claude/correzione-4d9`: verde (tsc 0 errori, ESLint 0 problemi su 22 file, `qaFixtures`, 28 file di test vicini ai file cambiati). Dopo sono cambiati solo report e mappa.

I lanci miei un processo e un fork per volta. test:guardie: non lanciato, vietato dal brief. Suite completa, giro intero e CI: non lanciati, vietati dal brief.

- Riposo: tutti i `RestModal*`, `longRest`, `restEndsEffects`, `treatWounds`, `conditionModifiers`, Alchimista, Runesmith, Negromante, Psichico, Exemplar.
- Ammaliatore: `captivator*`, `innateLevelChanges`, `generalActiveFeats`. Sequenze casuali con 600 casi e un altro seme.
- Contatori: `classResources`, `ResourcesPanel*`, `wizard*`, `sorcerer*`, `oracle*`, `bard*`, `resourceLevelChanges`, `stateRoundTrip`, `dormantSlots`, `recalcIdempotent`, `focusPoolLevelChange`. Sequenze casuali coi pulsanti veri, 250 casi per classe e un altro seme.
- Larghi: `qaFixtures`, `rawFeatsReads.audit`, `eccezioni`, `recalc*`, Creazione, seconda classe, cambio di classe.
- K5: 15 casi minimi di `stato.cert.test.ts` verdi, escluso il giro sui PG. In più, con un file temporaneo poi tolto, Mago, Stregone e Oracolo di 20° con tre semi: verdi, salvo il rilievo su Superior Bond.

## Test visti rossi prima del fix

- `RestModal.usiDiClasse.dom.test.tsx`: 21 rossi su 27; gli altri 6 sono di non regressione.
- `captivatorSpellLevels.test.ts`: 14 rossi su 22.
- `classResources.test.ts`: 38 rossi su 66. Otto lo erano per un errore della prova (la riapertura riscrive gli `_id` in slug), corretto prima del fix; gli altri 30 per il difetto o perché il ricordo non esisteva ancora (cambio di classe, file rovinato). Aggiunti dopo e già verdi i 4 casi della fonte sospesa.
- Scroll Adept al primo ricalcolo: visto con una prova a parte, 2/2 al 15° e al 19°. Le righe nel test sono arrivate insieme al fix.
- `ResourcesPanel.usiRicordati.dom.test.tsx`: rimessa la vecchia formula del pulsante, 6 rossi su 6 fra quelli delle Fiale. Le sequenze di Mago, Stregone e Oracolo sono nate dopo il fix.
- Ordine dei ricordi: rosso in K5 («salti dormantResources»), poi corretto in `56f5006c6`.

## Checklist

1. Sì, con i limiti scritti sopra.
2. N.a., nessun testo nuovo a schermo.
3. N.a., nomi invariati.
4. Sì, ogni talento con slug e `_id`.
5. Sì, sotto e sopra la soglia, giù al 1° e ritorno, con riapertura.
6. N.a., nessuna spunta.
7. Sì, i campi nuovi sono spese del giocatore, non valori derivati; `fromFeats` si riscrive a ogni ricalcolo.
8. Logica condivisa da desktop e telefono. Nessuna verifica visiva.
9. Sì, un secondo salvataggio non cambia gli usi (controllato a ogni passo delle sequenze).
10. Sì, conteggi presi dai lanci.
11. Sì, vedi «Regole».
12. Sì: K5 sulle tre classi ha trovato l'ordine dei ricordi; le sequenze casuali non hanno trovato altro.
13. Sì, l'uso in più vale per tutti i talenti Captivator perché così dice la descrizione.
14. Sì, elenco in «Comandi eseguiti». Nessun atteso esistente cambiato.
15. Sì, lettori elencati sopra.
16. Sì, una riga per `id`, posizione conservata.

## Da ricontrollare nel browser

- Mago di 14° con Superior Bond: spendere un Drain, scendere al 10°, risalire. Atteso 1/2.
- Alchimista: caricare le Fiale, spenderne due, alzare l'Intelligenza, premere «Carica risorse classe». Atteso un uso in più e due ancora spesi.

## Non verificato

- Nessun controllo nel browser vero.
- Le schede salvate mentre c'era il difetto tengono i numeri sbagliati fino al primo riposo: 1/3 può essere un difetto o due usi spesi, e la scheda non lo dice.

## Trovato e non corretto (fuori dagli otto punti)

- Forestall Curse dell'Oracolo (14°, una volta al giorno): `initializeForestallCurseResource` aggiunge la riga e non la toglie mai. Lo speso non torna, quindi non è il difetto del punto 8, ma la riga resta sotto il 14°, dopo aver tolto il talento e dopo un cambio di classe; ripreso il talento, è ancora speso. Letto nel codice, non provato.
- «Reset giornaliero» non cancella la spesa nascosta di Studious Capacity del Bardo (`dormantStudiousCapacity`); il riposo sì.
- `necromancerData.inevitableReturnUsed` si azzera solo dal pulsante del modale.
- I servitori con Ferito non lo perdono col riposo.
- La casella di 1° rango di Basic Captivator Spellcasting offre anche i trucchetti (già annotato in un test esistente).
