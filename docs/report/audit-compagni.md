# Audit automatico: compagni, famigli, eidolon, forme di battaglia, evocazioni

## Esito

Fatto. Branch `claude/audit-compagni` (base `lavoro/migliorie-6`). Nessun file dell'app modificato: solo `src/audit/compagni*` e questo report.

File di test: `src/audit/compagni.audit.test.ts` (8 test) e `compagniCarte.audit.test.ts` (15 prove: 14 gruppi di carte finte e la Diplomazia attesa dell'eidolon), verdi insieme in 70-92 s (2 fork). Oltre i 20 s: **non** va in `test:guardie`, gira con `npm run audit:effects`.

**72 righe** in `src/audit/compagni.known.ts`: 16 alte, 26 medie, 30 basse (gravità proposte). Il cricchetto confronta la chiave (una per causa) **e il numero dei casi** (`KNOWN_CASES`): è rosso per una chiave nuova, per più casi sotto una chiave nota, per meno casi (corretto in parte) e per una riga che non si verifica più.

Non tutte le righe sono regole violate. **Aspettative di questo audit, da decidere** (cose che mancano sulla carta o doppio sistema): `famiglio:carta:*` (4), `eidolon:carta:*` (2), `compagno:compagno-di-classe-assente-dalla-scheda-compagni` e `compagno:modale-senza-scelta-della-specializzazione`. Le altre confrontano un numero, un elenco o un testo con la regola o con la traduzione attesa.

## Cosa controlla, su quali dati

| Strato | Oracolo (indipendente dal codice controllato) | Conteggi | Difetti |
|---|---|---|---|
| Nulla cambia il PG | confronto della scheda ricalcolata con e senza | 324 schede (6 PG-tipo × 6 livelli: famiglio, compagno, eidolon, evocazione, 4 compagni di classe, costrutto); 765 attivazioni di forma su Guerriero, Druido e un PG in armatura pesante; 30 Forme Selvatiche dal percorso del Druido; 12 casi dell'interruttore manuale | 0 |
| Famigli | numeri della scheda del padrone + Player Core pp. 212-213 e 259; testo Foundry dei talenti; pacchetto `familiar-abilities` (101 voci) | 36 schede, 28 casi di limite giornaliero, catalogo, carta | 23 |
| Eidolon | 15 privilegi `*-eidolon.json`; gradi e specializzazione trascritti da Impossible Magic; testo dei talenti di evoluzione | 180 combinazioni tipo × chiave × livello, 41 talenti `evolution` classificati (54 prove), 6 carte | 6 |
| Compagni animali e cavalcature | tabella trascritta dal Player Core pp. 206-212 (`compagniAnimaliOracle.ts`); livello Foundry dei talenti di stadio (slug e `_id`, al livello e al livello − 1) | 1.536 blocchi (16 tipi × livello × stadio × specializzazione), 58 prove di talento, 24 confronti tra le due strade | 4 |
| Forme di battaglia | testo dell'incantesimo rango per rango; «la più alta tra la tua e quella della forma», +2 di Forma Indomita | 74 effetti, 810 confronti col testo (CA 687, PF temp. 678, attacco 681, danni 665, abilità 649, dadi 423, Velocità 71, distanza 13); 1.353 casi «il più alto» (2.336 Colpi col proprio più alto, 2.500 con la forma); 150 schede Forma in italiano | 16 |
| Evocazioni | tabella rango → livello del Player Core; testo dei 14 incantesimi `summon`; JSON grezzo del bestiario | 15 regole, 30 creature di Evoca Animale (CA, PF, TS, Percezione, Colpi, carta) | 0 |
| Testo italiano | nomi e descrizioni dei dati di compagni, famiglio, eidolon; schede Forma ed evocazione rese in italiano | vedi sopra | 24 |

Numeri tornati tutti giusti: i 180 casi di eidolon, i 1.536 blocchi di compagno animale, la regola «il più alto» sui Colpi e sulle abilità delle forme, le evocazioni, e nessun compagno, evocazione o forma che alteri il PG (uscendo dalla forma la scheda torna identica).

Le sole differenze ammesse durante una forma sono dichiarate in `FORM_ALLOWED` (stato della forma, PF temporanei); per la Forma Selvatica `WILD_SHAPE_ALLOWED` ammette anche `buffs` e `resistances` (bonus dei talenti di forma, solo mentre è attiva). La penalità d'armatura tolta alle prove e alla Velocità è **asserita in positivo**.

**Eccezioni col motivo**: `TEXT_EXCEPTIONS` (danni di Element Embodied: Secrets of Magic p. 101 dice «you use the listed damage», un valore per Colpo, che l'app usa; il +15 unico sta solo nel testo Foundry), `NOT_FROM_BESTIARY` (Phantasmal Minion), azioni `no-numbers` in `EVOLUTION_FEATS`.

## Difetti trovati

### Alte (16)
- **Carta del famiglio con numeri sbagliati a quasi tutti i livelli** (6 righe: CA, Tempra, Riflessi, Volontà, Percezione, Furtività). Esempio: Campione di 20°, CA 16 invece di 47. Causa in `utils/petStats.ts`: `(punteggio || 10 - 10) / 2` divide il punteggio invece di calcolare il modificatore, il bonus dell'armatura è sempre 0, la competenza è `2 + livello/2`.
- **Mancano quasi tutte le abilità del famiglio**: 94 voci del pacchetto Foundry non offerte (Volatore, Robusto, Movimento Rapido, Scurovisione, Parlare, abilità del padrone…); elenco chiuso in `MISSING_FAMILIAR_ABILITIES`.
- **Limite delle abilità del famiglio** (4 righe): `getFamiliarAbilityLimit`, che è ciò che usa la scheda Compagni (non ho trovato altri calcoli), resta a 2. Famiglio Potenziato dovrebbe dare 4, Famiglio Incredibile 6, la Strega ne ha una in più al 1°, 6°, 12° e 18°.
- **Forme di battaglia** (5 righe): Angelica dal 9° rango danni +12 invece di +20; Daemonica (Meladaemon) +10 invece di +12; Diabolica, un Colpo +22 invece di +20 e danni +10 invece di +12; Element Embodied Atletica/Acrobazia +23 invece di +36.

### Medie (26)
- Famiglio (11): la carta non mostra Acrobazia né visione crepuscolare; i PF persi non si possono segnare; 6 abilità **inventate** (Babble, Mage Hand, Labrador, Draw from Hat, Embarrassing Secret, Quick Cache); Olfatto e Abile non cambiano niente.
- Eidolon (3): nessun modificatore di abilità sulla carta (l'eidolon condivide le competenze dell'evocatore); Phase Out senza interruttore; Weighty Impact non aggiunge il tratto al Colpo.
- Compagni (4): Compagno Reincarnato e Specialized Spirit Companion non danno la specializzazione; il compagno scelto nei modali di Ranger, Druido, Campione e Comandante **non compare nella scheda Compagni** («No pets or companions yet»); nel modale non si sceglie la specializzazione, quindi danni e abilità non coincidono con la scheda Compagni.
- Forme (8): PF temporanei di Angelica (Tennin) mancanti; Daemonica 15 PF temporanei invece di 20 e un dado 1d8 invece di 1d6; Abrikandilu, detriti scagliati senza gittata e con danni +6; Velocità sbagliate di Demoniaca, Diabolica (Vordine) e Dinosauro (Deinonychus 25 invece di 40, Stegosauro 25 invece di 30).

### Basse (30)
- Famiglio: la carta non dice che le altre abilità valgono il livello.
- Eidolon: la carta non dice il tipo; Shrink Down non gestito; la taglia Piccola non si può scegliere (7 tipi).
- Forme: Abrikandilu, il Colpo a distanza compare tra quelli in mischia (stessa causa della gittata); Monstrosity Form (Kaiju) non attivabile (rango 20 nei dati).
- Testo: 17 Colpi di forma in inglese; 6 parole inglesi o slug (`Demon`, `Devil`, `cold-iron`, `critical-hits`, `visual`, «Piercing Hymn»); descrizione inglese con piedi e libbre sulla carta italiana dell'evocazione.

### Verifica sui manuali delle differenze delle forme
Controllate sul manuale: Demon, Devil e Daemon Form (Impossible Magic: danni, attacco, Velocità, PF temporanei, dado di Meladaemon), Angel Form al 9° (Secrets of Magic, danni +20), Element Embodied (Secrets of Magic p. 101: Acrobazia/Atletica +36), Dinosaur Form (Player Core, Deinonychus 40 e Stegosauro 30). Non cercati sul manuale: i PF temporanei di Angel Form (Tennin), la gittata dei detriti di Abrikandilu oltre a quanto scritto in Demon Form, Monstrosity Form (Kaiju).
Negli effetti Foundry (`spell-effects`) che ho aperto (Dinosaur Deinonychus e Stegosauro, Demon, Daemon, Devil, Element Embodied Aria) i valori sbagliati sono già nel JSON: per quelli il fix passa da `errataSystem` (il JSON non si edita). Gli altri effetti non li ho aperti.

## Prova che l'audit funziona (B373)

In `utils/inventorArmor.ts` ho tolto temporaneamente la riga `if (isInBattleForm(character)) return { …checkPenalty: 0, speedPenalty: 0, noisy: false }` (il fix di **B373**). Il primo test è diventato rosso con quattro chiavi nuove:
- `pg:forma-non-ignora-penalita-armatura` (510 casi);
- `pg:forma-penalita-armatura-resta-sulle-abilita` (255 casi);
- `pg:forma-velocita-del-pg-sbagliata` (328 casi);
- `pg:interruttore-non-ignora-penalita-armatura` (12 casi).

Riga ripristinata con Edit; `git status` senza file dell'app.

## Bug del registro che avrebbe visto

| Bug | Visto? |
|---|---|
| B373 (forma e penalità d'armatura) | sì, provato |
| B174 (stadio «Giovane» sugli altri compagni) | in parte: le prove sui talenti di stadio, unicorno compreso; la taglia dell'unicorno non è nell'oracolo, il tipo di danno in italiano non è controllato |
| B072, B105, B177 (testo dell'eidolon in inglese o terminologia) | in parte: solo testo italiano assente e piedi |
| B485 (evocazioni in inglese) | solo i piedi, su 30 creature |
| B060, B158, B162, B314, B486, B487, B505, B509, B510 | no (condizioni sulla CD, visibilità della scheda, PF persistiti, etichette generiche, finestra dei dadi, import) |

## File e comportamento

`src/audit/compagni.audit.test.ts` (cricchetto), `compagni.known.ts` (difetti e abilità mancanti), `compagniLib.ts` (PG-tipo, resa dei componenti), `compagniPgLib.ts`, `compagniFamiglioLib.ts`, `compagniEidolonLib.ts`, `compagniAnimaliLib.ts`, `compagniAnimaliOracle.ts`, `compagniFormeLib.ts`, `compagniEvocazioniLib.ts`, `compagniCarteLib.ts` (predicati «la carta lo dice?») con `compagniCarte.audit.test.ts`. Grezzo in `audit-out/compagni.json`. Il test «testo italiano» usa i rilievi degli altri strati: va lanciato il file intero (con `-t` su un altro strato viene saltato).

## Comandi eseguiti

- `npx vitest --run --config vitest.audit.config.ts src/audit/compagni.audit.test.ts` (2 fork), insieme a `compagniCarte.audit.test.ts`: 23/23 verdi.
- Stessa config su `featSlugOnly`, `featSlugConstants`, `featSlugUnknown`, `classIdText`, `featSlugClassFeature` (scansioni dei sorgenti): 24/24 verdi.
- `npx tsc -b` ed `npx eslint src/audit/compagni*.ts`: puliti (`tsc -b` è tra i controlli pesanti della regola comune: l'ho lanciato in locale, da solo).
- `test:guardie`: **non eseguito per intero**. Sul PC giravano di continuo i vitest di altre sessioni: un'attesa di 29 minuti non ha mai trovato il PC libero (al controllo finale 3 giri avviati da pochi minuti in altri worktree). Lanciate invece, da sole, le guardie che scansionano i sorgenti e possono includere i miei file: `importCycles`, `storageWritesScan`, `testResetModulesScan`, `rawFeatsReads.audit`, `archetypeFixtureScan`, `italianLiteralPropsScan`, `localizedEntityTextScan`, `startupClosure` (67/67 verdi, 31 s), più le 5 scansioni della config audit qui sopra.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/audit/compagni*,docs/report/audit-compagni.md"`: VERDE (area, residui, tipi, lint, fixture QA).

## Checklist

1. Test rosso prima del fix: n.a., nessun fix; la prova di rosso è B373 reintrodotto.
2. Stringhe nelle due lingue: n.a., nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: n.a. per il codice consegnato; quelli trovati sono righe `testo:`.
4. Slug e `_id`: sì, nei talenti di stadio dei compagni e in Famiglio Potenziato; le evoluzioni dell'eidolon e Famiglio Incredibile solo con lo slug.
5. Livello: sì per i talenti di stadio (livello e livello − 1); non per gli altri.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a., nessuna UI; l'audit rende i componenti in markup statico.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, i conteggi vengono da `audit-out/compagni.json`.
11. Regola dal manuale: sì, fonti per strato nella tabella e nelle intestazioni dei file.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: no, solo il mio file, le scansioni dei sorgenti e le fixture QA (limite del brief); `test:guardie` non intero (vedi sotto).
15. Tutte le strade dello stesso dato: sì per il compagno animale (due strade confrontate).
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

Nessun fix all'app. Rosso provocato: `compagni.audit.test.ts › niente cambia le statistiche del PG` con B373 reintrodotto.

Correzioni dopo la revisione di #337 (controlli di carta troppo larghi: bastava una parola, o un numero in un punto qualsiasi). Tutti i predicati stanno in `compagniCarteLib.ts` e chiedono il **valore atteso** accanto alla sua etichetta. `compagniCarte.audit.test.ts` li prova con carte finte: le 14 prove sono state viste **tutte rosse** con la logica di prima (14/14), poi verdi.

| Predicato | Cosa chiede ora |
|---|---|
| famiglio: sensi | «Senses/Sensi» e visione crepuscolare |
| famiglio: Acrobazia | «Acrobatics» col modificatore atteso (livello + 3, o + caratteristica degli incantesimi) |
| famiglio: altre abilità | «Other skills / Altre abilità» col livello del padrone |
| famiglio: PF correnti | corrente sul massimo (`/ 35`) e un pulsante o campo |
| famiglio: Olfatto scelto | olfatto tra i sensi con 30 ft / 9 m |
| famiglio: Abile scelto | un'abilità col modificatore livello + caratteristica (prima bastava un cambiamento qualsiasi della carta); un'abilità numerica nuova senza valore atteso è un rilievo `famiglio:effetto-senza-valore-atteso:*` |
| compagno: sensi, supporto, Atletica, Velocità | «Scent (imprecise, 30 ft)»; supporto del lupo col suo −5 piedi; «Athletics +8»; «Speed 40 ft» |
| compagno di classe nella scheda Compagni | il Colpo col suo bonus (prima bastava la parola «Wolf») |
| eidolon: abilità e CA | «Diplomacy +N», dove N è la sola competenza dell'evocatore (grado + livello) + Carisma dell'eidolon, senza i bonus d'oggetto o di stato del PG; «AC N» atteso (prima: un'abilità qualsiasi, il numero ovunque) |
| evocazione: CA e PF | «AC N», «HP N» (prima: il numero ovunque) |

Secondo giro (ricontrollo di #337), due prove viste rosse prima della correzione: `eidolon: la Diplomazia attesa viene dalla sola competenza, un +1 d'oggetto del PG non la sposta` (la logica di prima si aspettava 16 invece di 15) e le carte del supporto con «–5 feet» e «-5 feet», ora accettate.

Invariato `eidolon:carta:senza-tipo`: il valore è il nome del tipo, cercato solo nell'intestazione. Le righe note e i loro conteggi non sono cambiati. Limite: una correzione dell'app scritta in un'altra forma (valore prima dell'etichetta, altre parole; per Abile, una scelta dell'abilità che il test non fa) lascia la riga, e allora va adeguato il predicato.

## Da ricontrollare nel browser

- Scheda Compagni con un famiglio (PG con armatura): confrontare CA e TS con quelli del PG.
- Ranger con compagno scelto nel modale: la scheda Compagni dice «nessun compagno».
- Scheda Forma: Forma Diabolica (Levaloch, Vordine) e Dinosauro (Deinonychus).

## Non verificato

- **Costrutto dell'Inventore**: controllato solo che non cambi il PG; i suoi numeri (Guns & Gears) no. Beast Lord, famiglio alchemico, compagni del Custom Pack: no. Famiglio leshy e glifo: solo quanto passa dal catalogo e dal limite.
- Compagni animali **unicorno, elefante, rinoceronte, triceratopo, tirannosauro**: fuori dalla tabella del Player Core; nemmeno gli stadi Indomitable e Megafauna e la compagnia dell'Animal Trainer hanno numeri attesi (solo i talenti di stadio).
- Limite delle abilità del famiglio da Familiar Master, Familiar Sage, Compagno Reincarnato e altre fonti.
- Forme: 15 varianti che il testo attuale dell'incantesimo non nomina (versioni legacy, elencate in `forma:conteggi`); forme da talento e da campagna non confrontate col testo; taglia, portata, sensi, resistenze e dadi extra non confrontati; le frasi che il parser non riconosce sono saltate.
- Evocazioni: campione di sole creature di Evoca Animale; evocazioni da oggetto e Famiglio Spaventoso no.
- Talenti di evoluzione «senza numeri»: la classificazione è fatta a mano dal testo (`EVOLUTION_FEATS`).
- Nessuna prova nel browser, né desktop né mobile.
- `npm run audit:effects` completo, suite e build: non eseguiti (brief). L'effetto dell'audit sugli altri file in un giro completo (`isolate: false`) non è provato: `renderUi` azzera la lingua registrata dopo ogni resa.

## Advisor

Due consultazioni.
1. Prima di scrivere codice: oracolo indipendente per blocco, primo strato metamorfico «nulla cambia il PG», B373 come bug di prova, padroni realistici da `buildReference` (quelli vuoti avrebbero nascosto il difetto del famiglio), commit a strati.
2. A lavoro committato: cinque correzioni, tutte fatte. La riga sulla taglia dell'eidolon non guardava l'app; lo stato dei compagni di classe ora passa dalle funzioni del builder; il cricchetto confronta anche i casi (con la sola chiave un caso nuovo restava verde); aggiunti Forma Selvatica e interruttore manuale; la lingua dell'interfaccia si azzera dopo ogni resa. In più: Element Embodied riletto sul manuale (una riga «alta» era un falso positivo), «senza tipo» cercato solo nell'intestazione, frase sugli effetti Foundry limitata a quelli aperti.

## Candidato strumento

- Effetti Foundry delle forme diversi dal testo dello stesso incantesimo: lo stesso confronto «testo contro regole» si può estendere agli altri effetti con numeri per rango.
- Due sistemi che salvano lo stesso oggetto (compagno di classe e `pets`): un controllo «stesso dato, due campi del `Character`» li vedrebbe prima.
