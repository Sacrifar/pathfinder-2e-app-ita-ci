# Lotto N2: i nomi approvati nell'app

Branch `claude/lotto-n2-nomi` da `origin/lavoro/migliorie-6` (24846f5e9). Implementazione dei termini approvati dall'utente il 2026-11-25 (tutti i 222 del gruppo (c) di `docs/report/lotto-n1-proposte.md`, con due modifiche del coordinatore: **thrall = «Schiavo»**, **Hex Spells = «Incantesimi Malefici»**), del gruppo (a) con la regola «Nome (Classe)» / «(Livello N)» e del gruppo (b) invariato.

## Dove sono scritti i nomi
| Categoria | File | Voci scritte |
|---|---|---|
| Privilegi di classe | `src/data/classFeatureNamesIt.ts` | 293: 153 derivati (gruppo a), 16 già approvati in T2 (nome del privilegio, il prerequisito resta la frase minuscola), 124 nuovi (gruppo c); `The Cunning` = «L'Astuto» (+ 25 rese già presenti nell'app, vedi sotto) |
| Azioni | `src/data/translations.ts` `actionNameTranslations` | 22 (21 derivate dal talento omonimo + Scout «Perlustrare»); anche «Invocare la Focalizzazione Infernale» |
| Background | `src/data/translations.ts` `backgroundTranslations` | 1 (Demon Slayer → «Uccisore di Demoni») |
| Divinità | `src/data/deities.ts` `DEITY_NAME_IT` (la mappa dei nomi italiani delle divinità: non sta in `translations.ts`) | 73 |
| Tratti | `src/utils/traitLabel.ts` `TRAIT_IT` (le chiavi `traits.*` di `it.ts` sono solo gli override e non servono) | 36 (12 derivati + 24 nuovi) |
Totale 425 voci nuove. Famiglie con un solo schema: Maledizioni dell'Oracolo (14), Lezioni della Strega (20), Credo (7), Vocazioni (5), Peccati (7), qualificatori «(Classe)» (≈ 60), epiteti delle divinità (73).

## I 8 privilegi derivati da un oggetto omonimo (verificati uno per uno)
Letti i due file di ogni coppia (`class-features/<nome>.json` e `equipment/<nome>.json`):
- **Stesso oggetto** (7): Bands of Imprisonment, Fetching Bangles, Horn of Plenty, Pelt of the Beast, Skybearer's Belt, Thousand-League Sandals, Victor's Wreath: sono gli **ikon dell'Esemplare**; l'oggetto equipaggiamento ha come description `@Embed[…classfeatures.Item…]`, cioè incorpora il privilegio: sono la stessa cosa e il nome italiano dell'oggetto vale anche per il privilegio.
- **Dubbio** (1): **The Cunning** (tag `exemplar-root-epithet`): è l'**epiteto radice dell'Esemplare** («Perché gareggiare con una lepre…»), non l'oggetto; non ha un oggetto in `equipment/`; la resa «Scaltrezza» veniva da un altro nome. **Deciso dal coordinatore: «L'Astuto»** (coerente con «L'Abile», «Il Fiero», «Il Radioso»; è anche il `nameIt` già usato in `exemplarEpithets.ts`). Scritto in `classFeatureNamesIt.ts`; tetto dei privilegi in inglese 45 → 44.

## «Focus Infernale»
«Invoke Infernal Focus» (azione dell'archetipo Hellbound Aspirant, tratto concentrazione): «You regain 1 Focus Point and then increase the value of your doomed condition by 1»: non è un incantesimo di focalizzazione né un oggetto/componente, è il recupero di un **Punto Focalizzazione**. Allineato a «Punti e Riserva di Focalizzazione»: **«Invocare la Focalizzazione Infernale»** (nel talento omonimo di `featTranslations` e nell'azione di `actionNameTranslations`).

## Fix necessario (checklist 15): prerequisiti e nomi dei privilegi
Mettere i 16 nomi del T2 in `classFeatureNamesIt` ha fatto vincere il nome del privilegio («Incantesimi Ki», «Il cui Grido è Tuono») sulla frase minuscola approvata nei prerequisiti («incantesimi ki», «il cui grido è tuono…»): sei test T2/L4 rossi. Corretto in `spellText.ts`/`prerequisitePhrasesIt.ts`: nuovo `hasFixedPrerequisitePhrase(testo)` (vero per le frasi fisse L3/L4 e la tabella T2): `localizePrerequisite` e `namedPrerequisiteIt` lasciano la precedenza alla resa fissa. I test T2/L4 sono tornati verdi senza modificarli.

## Guardia: lista chiusa dei nomi in inglese
`src/data/nomiInglesi.test.ts` (18 test): per ogni categoria i nomi distinti ancora uguali all'inglese o senza resa **non possono crescere** (tetto = valore misurato dopo N2), più l'elenco chiuso esplicito delle categorie piccole (azioni: Adopt Persona, Alley-Oop, Jumping Jenny; armature: Gi, Niyaháat, O-Yoroi, Sankeit; scudi: Klar; background: Curandero, Detective; classi: Magus, Ranger) e i nomi N1 che restano in inglese (affiliazioni, Magnum Opus, The Cunning, Set, Sun Wukong, Teki Stronggut, Lady Razor, The Godclaw). Restano solo nomi propri o identici in italiano: i tetti sono la lista chiusa delle categorie grandi (divinità 408, armi 70, tratti 59, privilegi 45, ascendenze 30, talenti 18, equipaggiamento 16, retaggi 13, incantesimi 10).

## Conteggi prima e dopo (nomi distinti uguali all'inglese o senza resa)
| Categoria | Prima (censimento #278) | Dopo N2 |
|---|---|---|
| Privilegi di classe | 337 | **19** (dopo la revisione di #284: 44 meno The Cunning 45→44 e 25 rese già presenti nell'app) |
| Divinità | 481 | **407** (tutti nomi propri; The Godclaw = «L'Artiglio Divino») |
| Tratti | 94 | **59** |
| Azioni | 25 | **3** |
| Background | 3 | 2 |
| Talenti | 18 | 18 |
| Incantesimi | 10 | 10 |
| Armi | 70 | 70 |
| Armature | 4 | 4 |
| Scudi | 1 | 1 |
| Equipaggiamento | 16 | 16 |
| Ascendenze | 30 | 30 |
| Retaggi | 13 | 13 |
| Classi | 2 | 2 |
| Condizioni, effetti della libreria | 0 | 0 |
Differenza: −292 privilegi, −73 divinità, −35 tratti (il 36º, «ikon», è identico), −22 azioni, −1 background. Quelli che restano sono nomi propri, nomi identici in italiano o i casi (b) approvati.

## Checklist 1-16 (rilettura)
- **15 Tutte le strade dello stesso dato**: i nomi arrivano a schermo da `getClassFeatureNameIt` (privilegi nella scheda e nei modali di classe), da `nameIt` dei caricatori (azioni, background: Sfoglia e scheda), da `DEITY_NAME_IT` (selezione della divinità, scheda, pannello GM: il campo `nameIt` della divinità), da `TRAIT_IT` (carte e filtri dei tratti) e dai prerequisiti (`localizePrerequisite`: fix sopra). Test di coerenza: 102 file pertinenti (1.608 test) verdi.
- **16 Collisioni e doppioni**: nessuna chiave dei testi creatura toccata; nessuna chiave duplicata negli oggetti (tsc); il caso di collisione trovato (nome del privilegio contro frase del prerequisito) è corretto e coperto dai test T2/L4.
- Le altre voci non riguardano.

## Test visti rossi prima del fix
Con i 16 nomi nel dizionario dei privilegi: 7 test rossi (`prerequisitesL4It`, `prerequisitesT2It`: «Incantesimi del Custode» invece di «incantesimi del Custode», ecc.); dopo il fix `hasFixedPrerequisitePhrase`, verdi. `nomiInglesi.test.ts` è rosso su qualunque nome nuovo senza resa (tetto).

## Descrizioni con nome N2 (guardia D1 di #283)
Dopo il merge della base la guardia `descrizioniInglesiConNomeIt.test.ts` segnala **293 privilegi** (292 più The Cunning dopo «L'Astuto») con il nome italiano nuovo e la description ancora inglese (oggetti e azioni: 0). Nessuna è stata tradotta qui: 210 hanno più di 400 caratteri (Stirpi, Eidolon, Scuole, Lezioni, Maledizioni: pagine intere), 57 tra 150 e 400, solo 25 sotto i 150 (dottrine e credo del Chierico, Lezioni brevi), e tradurle richiede di toccare ~15 file di `classFeatureDescriptionsIt/` con i controlli di parità per file. Tutte e 293 sono in `ANCORA_IN_INGLESE_PRIVILEGI` con il commento «nome lotto N2, descrizione da tradurre». Proposta: lotto **D2** per tradurle (iniziare dalle 25 più corte); la lista può solo accorciarsi.

## Correzioni dopo la revisione di #284
- **Media 1, nomi dei moduli** (decisione dell'utente: vincono i nomi nuovi): allineati 26 nameIt nei moduli: `witchLessons.ts` (Malizia, Gregge, Voti, Patti, Regina Gelata), `exemplarIkons.ts` (Spezzatitani, Margine del Tumulo, Cintura del Portatore del Cielo, Braccialetti Attraenti, Macchia Appariscente, Sguardo Tagliente come l'Acciaio, Mani del Selvaggio, Pelle Dura come il Corno; anche `icons/names.ts`), `exemplarEpithets.ts` (L'Abile, Di Versi Ininterrotti, Ladro di Luce Lunare, Saccheggiatore…), `animistApparitions.ts` (7 nomi; tolto lo spazio iniziale di «Festaiolo»; «Testone» → «Testimone di Antiche Battaglie»; la 8ª, «Appostato nell'Oscurità Divoratrice», è comparsa con il controllo di parità), `wizardArcaneThesis.ts` (Fusione di Incantesimi, Sostituzione di Incantesimo) e il titolo in `WizardThesisPanels.tsx`. Vecchie rese cercate con grep in `src` e `docs`: restano solo nei report storici dei QA e nelle etichette `@UUID{…}` di `classFeatureDescriptionsIt/wizard.ts` («Fusione degli Incantesimi», «Sostituzione degli Incantesimi»), file del lotto D2 che qui non si tocca: **da allineare in D2**. Guardia nuova: `src/data/nomiModaliParita.test.ts` (parità tra i nameIt dei moduli e `classFeatureNamesIt`). Una sola fonte (i moduli che leggono da `classFeatureNamesIt`) non è stata fatta: i moduli hanno chiavi e id propri e il cambio tocca molti punti; il test di parità la sostituisce.
- **Media 2**: Blight = «Morbo» (come `classSpecializations.ts` e `oracleMystery.ts`).
- **Media 3**: verifica automatica dei 44 privilegi rimasti in inglese contro tutte le rese dell'app (moduli compresi, scansione di `src` per `name`/`nameIt` e chiavi di mappe). **25 nuovi nel gruppo (a)** con la resa già presente: Warpriest = Guerriero Sacro, Outwit = Superare in Astuzia, Precision = Precisione, Ancestors = Antenati, Cosmos = Cosmo, Tempest = Tempesta, Gymnast = Ginnasta, Rascal = Furfante, Fencer = Schermitore, Battledancer = Ballerino di Battaglia, Angel / Demon / Elemental Eidolon = Eidolon Angelo / Demone / Elementale, Desecration = Dissacrazione, Unfurling Brocade = Vestito Srotolante, Aloof Firmament = Firmamento Aloof, Zoophonia = Zoofonia, Custodian of Groves and Gardens = Custode di Boschi e Giardini, Liturgist = Liturgista, Shaman = Sciamano, Faith's Flamekeeper = Custode della Fiamma della Fede, Paradox of Opposites = Paradosso degli Opposti, The Brave = Il Coraggioso, The Mournful = Il Dolente, The Resentment = Il Risentimento. Le 25 descrizioni inglesi sono in `ANCORA_IN_INGLESE_PRIVILEGI` («nome lotto N2…»): in totale **318** voci per D2 (293 + 25).
  - Restano **19**: nomi propri o identici (Baba Yaga, Cobyslarni, Uzunjati, Eidolon, Enigma, Maestro, Medium, Panache, Regalia), gruppo (b) approvato invariato (Cascade Bearers, Emerald Boughs, Rain-Scribes, Tempest-Sun Mages, Magnum Opus; i moduli delle scuole del Mago hanno però già una resa, vedi sotto) e **da portare all'utente (5, senza resa in tutta l'app): Alertness, Desynchronized Motions, Energetic Meltdown, Strained Metabolism, Patron Theme.**
  - Nota per il coordinatore: `wizardArcaneSchool.ts` rende già Cascade Bearers = Portatori della Cascata, Emerald Boughs = Rami di Smeraldo, Rain-Scribes = Scrivani della Pioggia, Tempest-Sun Mages = Maghi del Sole-Tempesta, mentre il gruppo (b) approvato li lascia invariati: due fonti diverse per la stessa cosa, da decidere.
- **Basse**: glossario con The Cunning = «L'Astuto»; The Godclaw = «L'Artiglio Divino» (divinità) e Talons of the Godclaw = «Artigli del Dio Artiglio» (correzione successiva dell'utente; «Artiglio Divino» resta per la divinità e l'ordine; la description del talento Dedication to the Five parla della divinità e dice «Artiglio Divino»); «Eidolon Non Morto»; spazio in `spellText.ts`; tetti `nomiInglesi.test.ts` (privilegi 19, divinità 407) e titolo del terzo test.

## Ultimi punti decisi dall'utente (2026-11-25, commit a parte)
- Alertness = «Vigilanza», Desynchronized Motions = «Movimenti Desincronizzati», Energetic Meltdown = «Collasso Energetico», Strained Metabolism = «Metabolismo Sotto Sforzo», Patron Theme = «Tema del Patrono» (in `classFeatureNamesIt.ts`).
- Rami del Mago tradotti ovunque come nel modale: Portatori della Cascata, Rami di Smeraldo, Scrivani della Pioggia, Maghi del Sole-Tempesta, anche nei prerequisiti («affiliazione ai Portatori della Cascata», «ai Rami di Smeraldo», «agli Scrivani della Pioggia», «ai Maghi del Sole-Tempesta»; `prerequisitePhrasesIt.ts`). I test L3/T1 che li volevano invariati sono aggiornati con il motivo; Uzunjati resta.
- Privilegi ancora in inglese: **10** (tetto abbassato da 19), tutti nomi propri o identici in italiano più Magnum Opus (latino): Baba Yaga, Cobyslarni, Eidolon, Enigma, Maestro, Magnum Opus, Medium, Panache, Regalia, Uzunjati. Nessun nome «da portare all'utente».
- Descrizioni inglesi da tradurre per D2: **327** (318 + 9).

## Seconda revisione di #284
- **B1** (`classFeatureDescriptionsIt/wizard.ts`, etichette «{Fusione degli Incantesimi}» e «{Sostituzione degli Incantesimi}»): non toccata, è area di D2 e la fa D2. Stessa cosa per `classFeatureDescriptionsIt/necromancer.ts` («fascinazione sinistra» nel testo, la resa del nome ora è «Macabra»): da allineare in D2.
- **B2**: `exemplarIkons.ts` (immanenceIt) «mani del selvaggio».
- **B3**: la guardia `nomiModaliParita.test.ts` copre ora anche `oracleMystery`, `witchPatron` (patroni e lezioni), `summonerEidolon` e le opzioni di `classSpecializations` (le voci senza `nameIt` non contano: ricadono sul nome del privilegio).
- **Tre differenze vecchie, allineate alla resa più diffusa (conteggio delle occorrenze in `src`, esclusi i dati Foundry, i test e le fixture)**:
  - *Bloodline*: «Stirpe» (`classFeatureNamesIt` «Bloodline» e 18 «Stirpe: X», `sorcerer.bloodline` in `it.ts`, descrizione del privilegio) contro «Sangue» (solo l'opzione del Mago in `classSpecializations.ts`, che per giunta è l'omonimo di «Blood» del Necromante): scelta «Stirpe».
  - *Grim Fascination*: «Fascinazione Macabra» (`it.ts` ×3, `classSpecializations.ts`, `prerequisitePhrasesIt.ts`, riferimento Necromante) contro «Sinistra» (`classFeatureNamesIt` e la descrizione): scelta «Macabra»; `classFeatureNamesIt` corretto, la descrizione resta a D2.
  - *Warrior of Legend*: «Guerriero Leggendario» (`classFeatureNamesIt`, `Warrior of Legend Dedication` in `feats.it.json`, descrizione del privilegio, `it.ts` ×1) contro «Guerriero della Leggenda» (`it.ts` ×4 e `fighterWarriorOfLegend.ts`): 6 contro 5, scelta «Guerriero Leggendario»; allineati i 5 punti. Restano il titolo di due test e i nomi dei personaggi QA, che non sono testo dell'app.
  - Anche «Eidolon Non Morto» (maiuscola) in `classSpecializations.ts` e `summonerEidolon.ts`.
- **Correzione dell'utente**: Talons of the Godclaw = «Artigli del Dio Artiglio» (divinità e glossario); il resto di Godclaw resta «Artiglio Divino». Il talento Dedication to the Five parla della divinità: resta «Artiglio Divino».

## Punti emersi da D2
- `witchPatron.ts`: tutti i 17 nomi «Familiare di…» → «Famiglio di…» (glossario) e «Lezione dell'Impermanenza della Forza»; i nomi delle lezioni coincidono con `classFeatureNamesIt` dove esistono (guardia di parità). Nel testo delle descrizioni (`descriptionIt`) restano 17 «familiare» in minuscolo: non erano nel perimetro, da allineare con un controllo a parte.
- Elemental Eidolon: «Scoppio Elementale» e «Vortice Elementale» in `eidolonTemplates.ts` e `classSpecializationDescriptionsIt.ts` (prima «Esplosione» e «Maelstrom Elementale»).
- Wardens of the Wild = «Guardiani della Natura Selvaggia»: nel glossario; nei file di questo lotto il nome non compare (solo la descrizione di D2).

## Verifiche
`tsc -b` e eslint puliti; 102 file pertinenti, 1.608 test verdi; `test:guardie`: vedi il messaggio finale. Non verificato nel browser: Sfoglia (privilegi, divinità, tratti), scheda e modali delle classi con i nuovi nomi, selezione della divinità, 1440 e 375 px.
