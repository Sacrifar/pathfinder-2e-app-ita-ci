# Accordi di genere nei testi italiani (seguito della #619)

## Esito
Fatto, comprese le due basse sugli Eidolon («Seconda parte»; il titolo di questa pagina e le sezioni sopra di essa parlano degli accordi). Branch `claude/fix-accordi-genere`. La #619 è stata unita nella base mentre lavoravo, quindi il branch parte da `lavoro/migliorie-6` con la #619 dentro (b2736b4be, poi unita anche 290153f8e) e non da 8479a9954: nessun conflitto sulle righe in comune. Commit: accordi 4add3297d, Eidolon e9b3f2ddb. PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/622

Altri lettori controllati (accordi): le copie degli stessi paragrafi in altri file (`n6a-03`, gemella di `n6b-03`, era già giusta), test e `scripts/` che citavano le frasi vecchie, rami italiani dei ternari nei componenti.

Candidato strumento: il glossario non legge i rami italiani dei ternari di lingua; ora li leggono solo le tre regole di accordo, le altre regole andrebbero estese lì.

## File e comportamento (solo testi italiani)

### I tre casi del brief
- `creatures-descriptions/n5b-01`: «una simile congrega».
- `feats.it.json` (`dIIqejy4JAVuF0I8`): «a una potente magia fatata».
- `n3a-02`, `n5a-01`: «delle sanguinarie baobhan sith» (femminile, come tutte le capacità e il resto delle due descrizioni).

### Trovati con la ricerca
- Creature: `n1c-04` («Le progenie del peccato … create … Piene … le proprie simili», femminile come ovunque), `n2b-02` («un carapace organico»), `n6b-03` (succubi al femminile in tutta la descrizione, come la copia gemella `n6a-03`).
- `equipment.it.json`: «uno spadone», «Questo boccale», «della scimitarra», «un'incastonatura», «una singola runa», «una … Palla di Fumo Superiore», «Un'elegante filigrana», «un'infestazione», «una qualsiasi afflizione».
- `equipment-combat.it.json`: «Questa imperiosa mazza», «un costrutto di fiamme».
- `feats.it.json`: «della CD di classe», «alla tua CD» (su Riflessi, su Tempra, di Percezione), «una Conoscenza», «una percezione tellurica», «un lampo di tempesta», «un miasma».
- `translations.ts` (6 descrizioni brevi): CD e CA al femminile.
- A schermo nei componenti: `AnimistModal` («un'invocazione»), `GunslingerArchetypeModal` («nella CD del Pistolero»).

### Scansione
- `glossario-vietati.json`: regole `accordo-determinante-maschile`, `accordo-determinante-femminile`, `cd-ca-femminili`, a liste chiuse di determinanti e nomi.
- `glossarioVietati.test.ts`: campioni vietati e ammessi, più la lettura dei rami italiani dei ternari di lingua (la scansione dei componenti li saltava, per questo non vedeva i due modali). Whitelist invariata.
- Limite: il testo dei collegamenti `@UUID[…]{…}` non è letto («un … {Palla di Fumo}» è corretto ma resta senza guardia); i nomi fuori dalle liste non sono coperti.

## Dubbi lasciati come sono
- «succubo»: i testi delle capacità (`creatures-bestiary-texts` lotto-1 e lotto-2) usano il maschile «il succubo / i succubi» in modo coerente al loro interno; talenti, incantesimi e descrizioni dicono «la succube».
- «amalgama»: «un'amalgama» (6 volte) contro «un orribile amalgama».
- `equipment.it.json`: «una geode»; «una Cavaliere di Ozem» (`equipment-combat`).
- «Il tuo Guarigione o Danno» (`feats.it.json`), «al tuo Predizione Inquietante», «al tuo Imitazione dello Sguardo Pietrificante»: il genere segue un «talento/incantesimo» sottinteso.
- «di una bestia morto nell'ultimo minuto» (`feats.it.json` riga 5988).
- Nomi di oggetto: «Appoggi per le Mani Cornuti».

## Visto e non corretto (non è un accordo di genere)
- `translations.ts`: «salvezzo» al posto di «salvezza» (8 descrizioni) e «tiro salvezza Reflex» (riga 969).
- `spells.it.json`: «ma quello rifiutà» → «rifiutò».
- `AnimistModal`: «Alla fine livello 1».
- `feats.it.json`: «un lampo di tempesta», l'oggetto si chiama «Lampo della Tempesta».

## Comandi eseguiti
- `glossarioVietati.test.ts` (`maxForks=2`) con le regole e prima delle correzioni: rosso, 30 testi dei dati e 2 dei componenti, tutti errori veri.
- Dopo le correzioni: `glossarioVietati`, `caratteriSospetti`, `feyTerminology.it` 57/57; `creatureDescriptionsShared` 13/13.
- Ricerca delle frasi vecchie in test e `scripts/`: solo i campioni vietati del test del glossario.
- test:guardie (con anche la seconda parte): tutto verde in 650 s (principale 4584 e 30 saltati, audit 160, isolati 7).
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b` 0 errori, ESLint pulito, fixture QA, 9 file di test cambiati).

## Checklist
1. Test rosso prima del fix: sì, la scansione segnalava i testi.
2. Stringhe in entrambe le lingue: sì; la prima parte cambia solo testi italiani, gli Eidolon sono corretti in IT e in EN.
3. Nomi inglesi nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a. per il layout (stessi componenti, testo quasi uguale).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, riletto con `git diff --word-diff`.
11. Regola dal manuale: n.a., è grammatica.
12. Advisor: sì, prima delle correzioni.
13. Estensione ad altri oggetti: sì, ogni caso è elencato sopra e coperto dalla scansione (salvo il collegamento della Palla di Fumo).
14. Test di tutta l'area: sì, cercate le frasi vecchie nei test.
15. Tutte le strade dello stesso dato: sì, cercate le copie dei paragrafi corretti.
16. Collisioni e doppioni: nessuna chiave cambiata.

## Test visti rossi prima del fix
- `glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist» e «accordi di genere nei rami italiani dei ternari di lingua».
- `eidolonTrascendenzaACapo.test.ts`: tutti e 5 i test (seconda parte).

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Lingua IT, 1440 e 375:
- fixture `Q18c-ranger-pistola-pugnale-L8`, finestra dell'archetipo Pistolero, elenco dei talenti: «Diventi addestrato nella CD del Pistolero»;
- fixture `Q15-animista-forest-heart-L16`, finestra dell'Animista, linguetta della pratica: «Guadagni un'invocazione al livello 1»;
- area GM, catalogo delle creature: cerca la creatura (nome inglese del dato), apri la sua scheda e leggi la descrizione:
  - Baobhan Sith: «delle sanguinarie baobhan sith»;
  - Sinswarm: «Piene d'odio perfino verso le proprie simili»;
  - Hadrinnex: «in un carapace organico malleabile»;
  - Skull Fairy: «I membri di una simile congrega»;
  - Fungus Tyrant: le succubi sempre al femminile.

## Non verificato
Suite completa, audit degli effetti, build, resa nel browser. La ricerca non copre tutti gli accordi: aggettivi dopo il nome e participi sono stati guardati a campione (quasi sempre concordano con un altro nome).

## Seconda parte: Eidolon (QA n264, fuori lista C e D)

Chiesta dal coordinatore, commit separato.

- **C** (Demone e Non Morto, IT e EN): «Trascendenza (17°)» / «Transcendence (17th)» ha la sua riga dopo il «Fallimento critico». In italiano un a capo in `classSpecializationDescriptionsIt.ts`; in inglese lo mette il pulitore (`englishSpecDescription`, `classSpecializations.ts`). Controllati tutti gli Eidolon: solo questi due avevano il difetto (la Pianta ha i gradi dentro la Trascendenza, dopo il titolo).
- **D** (Non Morto, EN): tolto «(Ad)» con l'errata `CLASS_FEATURE_DESCRIPTION_FIXES` (`errataSystem.ts`), che vale per la specializzazione e per il privilegio di classe. La `description` ora dice «three times your level and wake up», come il testo italiano.
- Test: `eidolonTrascendenzaACapo.test.ts`, visto rosso 5/5 prima del fix. In `eidolonElementaleBlocchi.test.ts` l'elenco delle righe del Demone in inglese ha in più «Transcendence»: il comportamento atteso è cambiato con questo fix.
- Eseguiti: i 15 file di test dell'area (Eidolon, finestra dell'Evocatore, specializzazioni, privilegi di classe, glossario, distanze): 1095 verdi, 1 saltato.
- Altri lettori controllati: finestra dell'Evocatore e scelta della specializzazione (leggono `ClassSpecialization`), privilegio di classe (`classFeatures.ts`, solo per D). Il testo del privilegio di classe italiano (`classFeatureDescriptionsIt/summoner.ts`) ha già la Trascendenza in un paragrafo suo.
- Da ricontrollare nel browser, 1440 e 375:
  - fixture `W-evocatore-eidolon-demone-L5`, finestra dell'Evocatore (Panoramica e linguetta Eidolon): in IT «Trascendenza (17°)», in EN «Transcendence (17th)», cominciano una riga nuova dopo il «Fallimento critico» / «Critical Failure»;
  - stessa fixture, scelta della specializzazione (Eidolon) nel builder, apri il testo del Non Morto: stessa riga nuova, e in EN «three times your level and wake up» senza «(Ad)».
- Non verificato: altri punti che mostrino il testo grezzo del privilegio di classe «Demon/Undead Eidolon» passando dal pulitore invece che dal testo ricco (cercati i lettori per nome: nessuno che nomini gli Eidolon).

## Advisor
Due consultazioni. Prima delle correzioni: guardia a liste chiuse e non statistica; non toccare gli accordi con un altro nome della frase né «salvezzo»; elenco dei dubbi. Prima della PR: push col nome del branch, resto dei test dell'area Eidolon, completamento del report.
