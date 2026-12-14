# Lotto 2S: caselle delle scelte dei background (N15)

## Esito

- **Corrette:** BE-04, BE-05 (12 voci; `once-possessed` è un falso positivo), BE-11 e BE-21.
- Branch `claude/fix-2s-caselle` da `origin/lavoro/migliorie-6` (600f84b09).

## Chiavi: prima → dopo (audit di background ed eredità)

| Difetto | Chiavi note prima → dopo |
|---|---|
| BE-04 | 26 → 0 |
| BE-05 | 13 → 0 (12 corrette; `once-possessed` passa in `EXCEPTIONS`) |
| BE-11 | 4 → 0 |
| BE-21 | 8 → 0 |

`KNOWN_BUGS` è ora vuoto. `KNOWN_CASES` invariato (le sue tre righe sono di altre chiavi). Eccezioni nuove in `EXCEPTIONS`: `once-possessed` (1 chiave) e 12 nomi di armi.

**Once Possessed, perché è voluto.** Description: «You are trained in the Intimidation skill and a special Lore skill focused on all fiends […] This Fiend Lore skill can be used whenever…»: una Conoscenza fissa, senza alternativa. La scheda dà già Fiend Lore. L'audit la segnalava per le parole «a special Lore skill».

**12 nomi di armi uguali nelle due lingue** (Bola, Boomerang, Chakram, Chakri, Daikyu, Flingflenser, Gakgung, Jezail, Kestros, Mikazuki, Shuriken, Sukgung): in `equipment.it.json` la resa italiana è identica.

## Che cosa fa ora la scheda

| Background | Casella | Senza scelta | Frase della description | Prova |
|---|---|---|---|---|
| Concordance Researcher | 4 caselle sui 6 piani, senza doppioni | nessuna | «You're trained in four of the following: Plane of Air Lore, …» | Rage of Elements |
| Elementally Infused | lista dei 6 piani | nessuna | «Choose one elemental plane […] You are trained in the corresponding Lore skill» | description |
| Hammered by Fate | Daemon / Demon / Devil | nessuna | «are trained in one of the following Lore skills […]: Daemon Lore, Demon Lore, or Devil Lore» | description |
| Keys to Destiny | 9 mestieri | nessuna | «trained in one of the following Lore skills associated with a profession […]» | description |
| Savior of Air | Signori Elementali + 6 piani | nessuna | «either Elemental Lords Lore or a Lore skill related either to one of the Elemental Planes (such as Plane of Air Lore)» | description |
| Night Watch | testo libero, Legal Lore per prima | nessuna | «either Legal Lore or the Lore skill for your home settlement» | Book of the Dead |
| Sandswept Survivor | testo libero | nessuna | «a Lore skill related to a specific type of undead, such as Mummy Lore or Zombie Lore» | description |
| 8 di Rival Academies | testo libero, la Conoscenza nominata per prima | la Conoscenza nominata, come prima | «the Labor Lore skill or a Lore skill associated with your school» | Rival Academies |
| Waste Walker | testo libero, Mana Wastes Lore per prima | Mana Wastes Lore, come prima | «Mana Wastes Lore (or another similar Lore skill associated with the wastes where you grew up)» | Guns & Gears |
| Student of Archery | arma a distanza (81 tipi base) | niente | vedi sotto | description |
| 8 di Curtain Call | «Tratto di persona» (8 voci) | solo le Conoscenze di prima | «If you have the Underdog persona trait, you also become trained in the Scouting Lore skill» | description e «Persona Trait» (campaign-effects) |

**Student of Archery:** «For the purposes of proficiency, if your choice is a martial weapon, you treat it as a simple weapon; if it's an advanced weapon, you treat it as a martial weapon. With this weapon, you ignore the penalty for making ranged attacks within your second range increment, and at 5th level, whenever you get a critical hit with this weapon, you get its critical specialization effect.» La scheda: competenza, specializzazione critica dal 5° livello, nessuna penalità fino al secondo incremento (`getRangePenaltyRules`, letta dalla finestra del tiro).

**Errori nei dati, corretti con l'errata (si vede sui numeri).** Le due `MartialProficiency` dicevano «arma scelta **o** qualunque arma marziale» (e «o qualunque avanzata»), e la seconda diceva `sameAs: advanced`. Prima del fix: **un personaggio con questo background, anche senza scelta, trattava tutte le armi marziali come semplici** (un Mago risultava addestrato nella spada lunga), e un'arma avanzata scelta non guadagnava niente. Ora quella familiarità automatica sparisce: vale solo l'arma scelta.

**Conoscenza rimasta da un altro background:** non può passare alle caselle a testo libero. Il selettore dei background passa solo l'id e `applyBackgroundSelection` azzera `backgroundLoreChoice` (provato da Scout a Working Student, Night Watch e Sandswept Survivor). Nella storia del selettore (19805bd50, rimosso con e97019a3f) il valore passato era la Conoscenza nominata o niente per i background non «liberi» (letto nel diff, non provato sul codice vecchio). `prepareStoredCharacter` conserva `weapon`, `persona` e `lore2` (provato). Il selettore non ha tendine di Conoscenza: mostra il testo del background e rimanda al Piano.

**Schede salvate.** Nessuna scelta e nessun talento si cancella. Chi non ha scelto resta com'era, con la casella vuota; unica eccezione i numeri sbagliati di Student of Archery qui sopra. Cambiando background le scelte nuove spariscono con lui (`backgroundChoices` e `backgroundLoreChoice`, come prima). Concordance: la prima Conoscenza sta in `backgroundLoreChoice`, le altre in `backgroundChoices.lore2..lore4`.

## File e comportamento, con l'effetto sugli altri background

| File | Cambio | Perché; che cosa cambia per gli altri |
|---|---|---|
| `utils/backgroundPickedSkills.ts` (fuori elenco) | tabella delle 16 scelte di Conoscenza, scelta dell'arma, tratto di persona | è il lettore unico delle Conoscenze dei background (1F). Le tabelle vanno per nome: gli altri background non cambiano |
| `utils/ancestryBackgroundEffects.ts` | `backgroundRuleLores` e `backgroundExtraLore` | senza i due campi il comportamento è quello di prima (provato: Erborista ignora ancora una scelta estranea) |
| `utils/recalcAbilitiesSkills.ts` | passa i due lettori | nessun altro effetto |
| `utils/featurePlanChoices.ts` | caselle `background-lore[-2..4]`, `background-weapon`, `background-persona` | per i 16 della tabella la casella vecchia non si apre; per gli altri è invariata |
| `utils/activeRules.ts` (fuori elenco, condiviso) | `isWeaponChoiceSet`: `storedChoiceSelections` accetta lo slug di una lista di armi costruita dall'app | prima la scelta veniva scartata e non arrivava alle regole. Tocca **solo Student of Archery** (nessuna eredità): `storedChoiceSelectionsOrigins.test.ts` lo controlla e verifica su tutte le altre che ogni voce offerta si legga uguale e un valore estraneo sia scartato |
| `data/errataSystem.ts` (fuori elenco) | `fixStudentOfArcheryDefinition` in `fixKnownBackgroundRules` | agisce solo sulle regole con slug `…student-of-archery-weapon` |
| `utils/weaponRange.ts` (fuori elenco, **non annunciato** nel mio messaggio) | gittata ignorata fino al 2° incremento con l'arma scelta | legge `getBackgroundWeaponPick`, definita solo per quel background |
| `utils/featChoiceParsing.ts` (fuori elenco, non annunciato) | `weaponOptions` esportata | nessun cambio di comportamento |
| `utils/featChoiceLabels.ts` (fuori elenco, non annunciato) | etichette inglesi dei tratti di persona; la voce inglese esplicita ora vince anche per le chiavi `PF2E.Trait*` | le uniche voci `PF2E.Trait*` di quel dizionario sono le 8 nuove (grep) |
| `data/translations.ts` | 9 rese dei tratti di persona; «Elemental Lords» → «Signori Elementali» (nome già in `backgrounds.it.json`) | «Conoscenza (Signori Elementali)» vale ovunque compaia quella Conoscenza |
| `data/i18n/backgrounds.it.json` | 5 descrizioni di Curtain Call usano il nome della casella (le altre 3 già lo usavano) | solo testo |
| `docs/GLOSSARIO-IT.md` | i 9 termini approvati dall'utente | |
| `docs/MAPPA-APP.md` (§1.1) | i tre percorsi nuovi | |

Nomi italiani: approvati dall'utente (messaggio del coordinatore). «Daemon» resta invariato (glossario).

## Modifiche sotto `src/audit`

| File | Cambio |
|---|---|
| `backgroundHeritage.known.ts` | tolte BE-04, BE-05, BE-11, BE-21 (`KNOWN_BUGS` vuoto); due eccezioni nuove (Once Possessed, 12 nomi di armi); via gli aiutanti non più usati |
| `backgroundHeritageChecks.ts` | due stati nuovi per le competenze sull'arma **scelta**: Mago con un'arma marziale in mano e scelta, Guerriero con un'avanzata. Valgono solo se una `MartialProficiency` legge `rulesSelections` di un ChoiceSet della fonte (oggi Student of Archery). Senza, le due regole risultavano senza effetto: la scheda di prova non portava l'arma scelta |
| `ruleCoverage.json` | le 8 note «triage 251» (`backgrounds/{Always Chosen Last, Amateur Director, Art Tutor, Bully or Baiter?, Sideshow Scion, Supportive Sponsor, Town Troublemaker, Wandering Libertine}\|pack:campaign-effects`) ora dicono che la regola apre la casella; chiavi invariate. La decisione precedente («non serve fuori dalla campagna») è superata da BE-21 (coordinatore: aggiornarle) |

Nessuna fotografia riscritta. `testoIt*.known.ts` non toccati.

## Comandi eseguiti (con risultato)

| Comando | Risultato |
|---|---|
| `AUDIT_FULL=1 vitest --config vitest.audit.config.ts backgroundHeritage` (due parti), 1° giro | parte 1 verde; parte 2 rossa con 12 nomi di armi uguali in italiano (eccezione) e le due `MartialProficiency` senza effetto sulla scheda di prova (scenari nuovi) |
| idem, 2° giro (con gli scenari e i nomi approvati) | le due parti rosse **solo** per «Leader» uguale nelle due lingue (8 chiavi, ora in `EXCEPTIONS`); nessuna chiave nota «non più trovata». Ripetuto più sotto (3° giro) |
| 46 file di test dell'area (grep su moduli, tabelle e background toccati, compreso `situationalNoChange`) | 46/46, 761/761, sul codice dopo il commit di BE-21 (dopo è cambiata solo un'eccezione dell'audit e sono nate le prove della riga sotto) |
| `studentOfArchery.test.ts` e `backgroundTextLores.test.ts` con le prove aggiunte dopo il parere (riga del Colpo, cambio di background, caricamento) | 31/31 |
| test:guardie: esito | **verde**, circa 3,5 min: 63 file e 3.709 test (11 saltati), 12 file e 159 test di audit, giro isolato 2/2 |
| `npm run audit:effects` | **verde**: 64 file, 693 test (5 saltati), 456 s; compreso il giro normale di background ed eredità |
| `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`) | **VERDE** (21 file in area, `tsc -b` 0 errori, eslint 0 su 16 file, fixture QA, 15 file di test dei file cambiati) |
| `npm run lint` | 0 errori, 62 avvisi (il tetto) |
| `AUDIT_FULL=1 … backgroundHeritage`, 3° giro, **sullo stato finale** | **verde**, 2 file, 322 s |

`test:guardie` e `audit:effects` sono girati prima delle ultime prove aggiunte e di `MAPPA-APP.md`; dopo di loro il codice dell'app non è cambiato.

Il primo `check:delegato` (rosso solo per la riga `test:guardie` mancante in questo report) è partito mentre sul PC c'erano 2 processi node di un'altra sessione: il mio comando non li ha aspettati.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì |
| 2 | Stringhe in due lingue | sì: etichette EN e IT dei tratti di persona; nessuna chiave nuova in `it.ts`/`en.ts` |
| 3 | Niente inglese nell'interfaccia italiana | sì: etichette provate in italiano; 12 nomi di armi come nel dizionario |
| 4 | Slug e `_id` | n.a.: le tabelle vanno per nome di background, la scelta dell'arma è lo slug del tipo base |
| 5 | Livello | specializzazione critica provata al 4° e al 5°; la Conoscenza del tratto resta cambiando livello |
| 6 | Righe inerti nel pannello | n.a.: nessuna riga del pannello |
| 7 | Dati calcolati non salvati | si salvano solo le scelte; le abilità si ricalcolano e spariscono cambiando background |
| 8 | Desktop e telefono | stesse caselle del Piano; non verificato nel browser |
| 9 | Doppia applicazione | la gittata prende il massimo, non la somma; la Conoscenza uguale a una già posseduta si fonde |
| 10 | Report = codice | sì |
| 11 | Regola con frase | tabella sopra |
| 12 | Advisor | sì |
| 13 | Estensione ad altri oggetti | vedi la tabella dei file |
| 14 | Test dell'area | 46 file, 761/761 |
| 15 | Tutte le strade | «Altri lettori controllati» |
| 16 | Collisioni | id di casella distinti; `backgroundChoices` usa i flag `weapon`, `persona`, `lore2..lore4`, che nessun ChoiceSet di quei background ha con altro significato |

## Altri lettori controllati

`storedChoiceSelections` (regole attive, abilità, Conoscenze: il cambio riguarda un solo ChoiceSet); `getWeaponProficiencyIndexForWeapon` e `hasGrantedCriticalSpecialization` (leggono le regole del background: nei test); `getRangePenaltyRules`; `resolveLoreSkills` (solo il ricalcolo); `loreOptions` del caricatore **non** cambia (Sfoglia, `knownLore`, `existingLores`, `backgroundItemFeats`).

## Test visti rossi prima del fix

- `backgroundTextLores.test.ts`: 17 rossi su 20 (tutti i blocchi BE-04 e BE-05; verdi dall'inizio le tre guardie: scelta estranea su elenco chiuso, Once Possessed, Erborista).
- `studentOfArchery.test.ts`: 5 su 5 rossi prima di ogni modifica; la prova della gittata aggiunta dopo, rossa prima della sua riga in `weaponRange.ts`; la prova dell'arma avanzata rimasta rossa finché non ho corretto `sameAs`.
- `backgroundPersonaTrait.test.ts` › «la descrizione italiana usa il nome della casella»: 5 rossi prima di cambiare le descrizioni. Le altre prove del file sono nate insieme al codice: non le ho lanciate sul codice di partenza (la casella non esisteva); l'unica vista rossa è «nessuna chiave Foundry a schermo» (etichette «Persona-Flirt»).
- `storedChoiceSelectionsOrigins.test.ts`: guardia nata dopo il fix, verde.

## Da ricontrollare nel browser

A 1440 e 375, nel Piano:

1. Concordance Researcher: quattro caselle «Conoscenza …», ciascuna senza i piani già presi; le quattro Conoscenze compaiono tra le abilità.
2. Hammered by Fate: casella con tre voci, vuota; scelto Diavoli compare «Conoscenza (Diavoli)».
3. Working Student: casella a testo libero; vuota resta Conoscenza (Lavoro), scrivendone un'altra la sostituisce. Controllare che il testo scritto a mano si salvi.
4. Studente di Tiro con l'Arco, Mago: casella dell'arma (81 voci); con l'arco lungo il Colpo risulta addestrato, la spada lunga no; nella finestra del tiro il 2° incremento non ha penalità.
5. Art Tutor: casella «Tratto di persona»; Studioso aggiunge Conoscenza (Accademia).

Voci LL di `lingua-layout-noti.json`: nessuna attesa risolta (non ho lanciato `qa:*`).

## Non verificato

- `testoIt` completo non lanciato (solo ciò che sta in `test:guardie` e `audit:effects`).
- Niente nel browser; CI di GitHub non lanciata; suite completa, `test:isolated` e build non lanciati (li fa il coordinatore).
- **Elementally Infused dà anche un trucchetto secondo il piano** («You also gain a cantrip according to your chosen plane»): la scheda non lo assegna, nemmeno ora (nessuna fonte innata per questo background). Non è tra le chiavi del lotto: da fare a parte, leggendo il piano scelto qui.
- Hammered by Fate e Keys to Destiny: le azioni concesse non sono cambiate.
- Rival Academies: la scelta di una Conoscenza di scuola per i background del Player Core («you can replace the given Lore skill») non è offerta.
- La pagina Sfoglia mostra ancora solo ciò che c'è nei dati.

## Decisioni richieste

Nessuna.

## Candidato strumento

- Candidato strumento: `MartialProficiency` con `or` tra l'arma scelta e un'intera categoria (dato sbagliato che regalava competenze) → un audit sui dati che segnali le `definition` con `or` tra `rulesSelections` e `item:category:`.

## Advisor

- Prima di scrivere codice: controllare il «or» delle `MartialProficiency`; tabella delle Conoscenze separata da `loreOptions` (altrimenti le schede vecchie le ricevevano); Once Possessed falso positivo; casella del tratto legata alla regola nei dati.
- A lavoro committato: chieste la prova sul valore rimasto da un altro background, la prova sulla riga del Colpo, quella sul caricamento, `MAPPA-APP.md` e le righe oneste su audit e `testoIt`.
