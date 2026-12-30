# fix-oggetti-investiti: oggetti investiti che lanciano incantesimi (lotto 2)

## Esito

Fatto. I due elenchi «da fare» degli investiti sono vuoti: `pending/invested.json` ha `max 0` in `cast` e in `effect`.

| elenco | all'inizio | registrati | esclusi col motivo |
|---|---|---|---|
| cast | 172 | 162 | 10 |
| effect | 76 | 59 | 17 |

Ogni voce registrata ha incantesimi, rango, frequenza, `invested: true` e nota in inglese e in italiano (l'attivazione come la legge il giocatore al tavolo). Le righe compaiono in Incantesimi › Innati solo con l'oggetto investito, come le altre di `itemSpells/` (lotto 1).

Commit sul branch `claude/fix-oggetti-investiti` (base `cad54a4fd`): `6cb2918ca` (pilota), `a0f8a7b9c` (A-H), `da71dc4de` (H-Z e rango a metà livello), `a66f1af0b` (elenco «effect»), più il commit di questo report.

## File e comportamento

- `src/data/itemSpells/invested.ts`: le 221 voci (`ITEMS` per l'elenco «cast», `EFFECTS` per «gli effetti di»), gli esclusi, `notRows`, `noRankInText` (110), `checkedByHand` (42). Aiutanti per le famiglie di oggetti uguali (pietre dell'eone risonanti, balteo del coraggio, custodie delle pergamene, tatuaggi della fede, maschere di Razmiri, simboli del conflitto, emblemi unificanti, pietre del guardaroba, inchiostri del bosco selvaggio, mantelli dell'illuminazione).
- `src/data/itemSpells/pending/invested.json`: riscritto dalla guardia (`ITEM_SPELLS_PENDING_WRITE=1`), `max 0` e `max 0`.
- `src/data/itemSpells/invested.test.ts` (nuovo): 9 test sulle righe reali della scheda (vedi sotto).
- **Codice nuovo** (piccolo, additivo), per la Maschera di Razmiri: Purificare Afflizione «di rango pari a metà del tuo livello» accanto a Scoppio Solare di rango fisso.
  - `define.ts`: `CastSpellDef.halfLevel?: boolean`; `buildCastItem` ne ricava `halfLevelSpellIds`.
  - `spellGrantingItems.ts`: `ItemSpellChoice.halfLevelSpellIds?: string[]`.
  - `utils/itemGrantedSpellList.ts`: il rango a metà livello (minimo quello registrato) vale per tutta la scelta con `rankFromHalfLevel`, come prima, oppure solo per gli incantesimi in `halfLevelSpellIds`. Chi non usa il campo nuovo non cambia (La Tiranna ha `rankFromHalfLevel` e nessun `spellRanks`).
- `src/data/itemSpells.census.test.ts` (nel pilota): il test «registrati a mano» salta le voci dei file per categoria, che hanno il loro controllo con `checkedByHand`. Segnalato al coordinatore durante il lavoro.

### Altri lettori controllati

- Linguetta Forma (`utils/itemBattleForms.ts`, guardia `spellGrantingItemsForms.census`): le forme registrate qui (Forma Umanoide della Pelle di Serpente del Predicatore Yiggita, Forma di Vapore del Volto Amarantino e dell'Armatura Fungina) passano la guardia; il Collare della Discrezione no, ed è escluso (Decisione 5).
- Effetti suggeriti (`effectSuggestions.test.ts`), schede QA (`qaFixtures.test.ts`), stampa e riposo (test dell'area): verdi.
- `needsSpellcasting` (righe chiuse a chi non lancia incantesimi): solo Tatuaggio della Fede, custodie delle pergamene e Convertitori Telecinetici, dove il testo dice «Cast a Spell» o chiede di saper lanciare incantesimi.

## Comandi eseguiti (con risultato)

- Guardia del censimento con `ITEM_SPELLS_PENDING_WRITE=1` più `src/data/itemSpells`: 31 verdi, elenchi a 0.
- Area degli oggetti con incantesimi (21 file che leggono `getItemGrantedSpellEntries`, `SPELL_GRANTING_ITEMS`, `getSpellGrantingItem` o `itemSpells/`, più `effectSuggestions`): 23 file, 291 verdi e 1 rosso (guardia delle forme, Collare), poi corretto; con `qaFixtures`, forme e battle form: 8 file, 2894 verdi, 30 saltati.
- Dopo le ultime modifiche: `itemSpells`, censimento, `itemGrantedSpellList`, `spellGrantingItems`: 6 file, 54 verdi.
- `npx tsc -b`: pulito. `eslint` su `src/data/itemSpells`, `itemGrantedSpellList.ts`, `spellGrantingItems.ts`: nessuna segnalazione.
- Tutti con `--poolOptions.forks.maxForks=2`.
- **Controlli sull'unione con la base** (via del coordinatore dopo la revisione di `4889a16e7`): unita `origin/lavoro/migliorie-6` con la #702 e la #704 (merge `527dc3456`, nessun conflitto).
  - `tsc -b`: pulito.
  - `check:delegato --base origin/lavoro/migliorie-6`: verde (8 file, tutti nell'area; `eslint` 0 problemi su 6; fixture QA verdi; 5 file di test verdi). Lanciato con `--no-tsc` perché `tsc -b` era appena passato.
  - test:guardie: esito verde con l'audit, in 539 s (principale 93 file, 5189 verdi e 30 saltati; audit 13 file, 185 verdi; isolati 3 file, 14 verdi). Nessun file rigenerato da modificare.
- Suite completa, `test:isolated`, `audit:effects`, build: non lanciati (CI o coordinatore).

## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in entrambe le lingue: ogni voce ha `note` e `noteIt`; nessuna chiave i18n nuova.
3. Nomi inglesi nell'interfaccia italiana: no; i nomi delle attivazioni vengono dalle descrizioni italiane di `equipment.it.json` quando ci sono, altrimenti «Attivazione»/«Reazione». Distanze in metri, tiri salvezza «su».
4. Slug e `_id`: oggetti e incantesimi per `_id` Foundry, col nome in commento.
5. Livello: ranghi fissi dell'oggetto; i trucchetti a rango 0 (salgono col livello); la Maschera di Razmiri segue il livello e torna su quando il livello risale (test).
6. Pannello situazionale: non toccato.
7. Dati calcolati non salvati: si salvano solo gli usi, come prima.
8. Desktop e mobile: nessun componente toccato; ricette a 1440 e 375.
9. Doppia applicazione: le righe sono `listOnly`, non entrano in `knownSpells`.
10. Il report dice quello che fa il codice: sì, limiti sotto.
11. Regole: description completa di ogni oggetto letta (dump in scratchpad); GM Core «se il rango non è scritto, il più basso» (lo applica già la guardia); investitura (GM Core) per tutte le voci.
12. Advisor: consultato sul disegno e prima della consegna (vedi sotto).
13. Estensione a molti oggetti: la guardia controlla rango e frequenza di ogni voce contro la description; le eccezioni sono in `checkedByHand` col motivo.
14. Test dell'area: sì.
15. Strade dello stesso dato: Innati, stampa, riposo, linguetta Forma, effetti suggeriti.
16. Collisioni: stesso incantesimo due volte sullo stesso oggetto non c'è; le scelte con un uso solo hanno `useKey` comune.

## Test visti rossi prima del fix

- `invested.test.ts` del pilota: 5 rossi su 5 con le voci tolte.
- Rango a metà livello: il test della Maschera di Razmiri rosso col ramo `halfLevelSpellIds` tolto per un momento da `itemGrantedSpellList.ts` (1 rosso su 8), verde col ramo.
- Elenco «effect»: il test di Terzo Occhio e Anello dei Congegni Maniacali rosso con `EFFECTS` tolto per un momento dagli oggetti registrati (1 rosso su 9).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375, in italiano e in inglese. Schede da `scripts/qa/fixtures`. Gli oggetti si aggiungono dal catalogo dell'Equipaggiamento e si investono.

1. **OF3-mago-cuori-incantati-L12**: aggiungi e investi la Maschera di Razmiri (Argento). Incantesimi › Innati: Purificare Afflizione di rango 6, usi 3/3; la nota dice «Invoca la Misericordia di Razmir…» (in inglese «Call Upon Razmir's Mercy…»). Porta il livello a 13: rango 6; a 16: rango 8; torna a 12: rango 6.
2. OF3: aggiungi e investi il Simbolo del Conflitto (Maggiore). Sei righe (Flagello, Benedire, Ira Divina, Purificare Afflizione, Evoca Celestiale, Evoca Immondo) di rango 6. «Lancia» su una: tutte e sei vanno a 0/1. Riposo: tornano 1/1.
3. OF3: aggiungi il Terzo Occhio senza investirlo: nessuna riga. Investilo: una riga sola, Vista Verace di rango 8, 1/1; nessuna riga di Individuazione del Magico.
4. OF3: aggiungi e investi l'Anello dei Congegni Maniacali (Superiore): Bufera Ululante e Palla di Fuoco di rango 7; lanciandone una vanno a 0/1 tutte e due. La nota: «Trappola della Palla di Fuoco (10 minuti)…».
5. OF3: aggiungi e investi il Trovastrada: Luce a volontà (nessun contatore). Il Mantello dell'Illuminazione (Superiore): Luce a volontà, la nota dice «Luce di rango 7».
6. OF3: aggiungi la Collana di Palle di Fuoco III e investila: nessuna riga.
7. OF3: aggiungi e investi l'Anello del Ventriloquo (Superiore): Ventriloquio senza contatore, con «CD incantesimo 27» sulla riga; l'Anello del Ventriloquo normale: 1/1 e «CD incantesimo 19».
8. **O3S1-guerriero-armi-L8** (non incantatore): aggiungi e investi il Tatuaggio della Fede: le righe Danno e Guarigione ci sono, ma chiuse dietro l'accesso (come le bacchette per chi non lancia incantesimi: serve Usare Oggetti Magici); «Lancia» non spende l'uso. Aggiungi e investi il Mantello delle Buone Maniere (Superiore): Eroismo di rango 6, 1/1, lanciabile.
9. In inglese: la nota inglese della Maschera di Razmiri (ricetta 1) e «Spell DC 27» sulla riga dell'Anello del Ventriloquo (Superiore).
10. Stampa (OF3 con la Maschera di Razmiri e il Simbolo del Conflitto investiti), pagina degli incantesimi: Purificare Afflizione conta 3 usi, le righe del Simbolo 1 uso ciascuna.

## Non verificato

- Nessuna prova nel browser.
- Pietre dell'eone: il potere risonante vale solo con la pietra in un Trovastrada investito; la scheda non sa in che alloggio sta la pietra, la riga compare con la pietra investita e la nota lo dice.
- Frequenze che la scheda non ha («una volta al minuto», «una volta per round», «una volta ogni 30 minuti», «9 ranghi al giorno» dell'Anello della Deviazione degli Incantesimi): a volontà, col limite nella nota.
- «Una volta sola» (Anello dei Desideri Recalcitranti, Sussurro della Prima Menzogna): una riga giornaliera, che col riposo torna disponibile; il limite vero è solo nella nota. `consumed` non va bene: toglierebbe l'oggetto intero, e il Sussurro tiene il +3 a Inganno e il controbilanciamento anche a fiala vuota.
- I trucchetti con un rango stampato (Luce di rango 4 e 7 dei mantelli, Luce Avvolgente, Luce del Trovastrada, Individuazione del Magico della Scaltrezza del Mercante) seguono il livello come ogni trucchetto, non il rango stampato, che resta nella nota.
- Le varianti del Trovastrada (Colibrì, Evanescente, del Soccorso, Elementali, Splendente) non hanno la riga Luce del Trovastrada base, anche se il testo dice che ne hanno le funzioni.
- La Veste degli Occhi, il Terzo Occhio e gli altri effetti costanti (Vedere l'Invisibile, Individuazione del Magico) non danno nessun effetto sulla scheda: né riga né modificatore.

## Visto di passaggio

- `equipment.it.json`: Hummingbird Wayfinder è «Orientatore del Colibrì», mentre Wayfinder è «Trovastrada» ovunque.
- `equipment.it.json`: l'attivazione del Terzo Occhio è «Vista Vera», l'incantesimo Truesight è «Vista Verace»; nella nota ho usato «Attivazione» per non mostrare i due nomi diversi.
- Fungal Armor, Highhelm Stronghold Plate, Prismatic Plate: senza descrizione italiana.
- Diabolical Mantle (incantesimo della Protezione del Pozzo) non ha nome italiano: la nota italiana dice «il contratto lancia l'incantesimo» senza nominarlo. Termine da proporre.
- Monolith Mantle: Carapace Litico è una forma da battaglia con statistiche sue, non un incantesimo; non è nella linguetta Forma.
- Crown of Intellect, description Foundry: «When you invest the cloak» (refuso della fonte).

## Sovrapposizioni

- `define.ts`, `spellGrantingItems.ts`, `utils/itemGrantedSpellList.ts`: aggiunte di un campo opzionale ciascuno. T lavora negli stessi moduli per gli «altri»: possibile conflitto testuale, non di comportamento.
- `itemSpells.census.test.ts`: la riga del pilota che salta le voci dei file per categoria (detto al coordinatore).
- Niente di `pending/*.json` fuori da `invested.json`.

## Decisioni (opzione consigliata, da confermare)

1. Frequenze che la scheda non ha (al minuto, per round, ogni 30 minuti, budget di ranghi): a volontà con la nota, in `checkedByHand`; nessuna frequenza nuova.
2. Trucchetti a rango 0 anche quando l'oggetto stampa un rango: è la regola della guardia (`activationText.ts`); il rango stampato resta nella nota.
3. Codice nuovo `halfLevel` per singolo incantesimo (Maschera di Razmiri), invece di mettere tutta la maschera a metà livello (Scoppio Solare è di rango 8 fisso).
4. Collana di Palle di Fuoco I-VII: escluse. Ogni perla è un oggetto lanciato e consumato, con danni propri (da 4d6 a 18d6) che non sono un rango di Palla di Fuoco: una riga tirerebbe i dadi sbagliati.
5. Collare della Discrezione e Bardatura dello Zefiro: esclusi, l'effetto va sul compagno animale (stessa scelta della guardia delle forme).
6. Effetti costanti (Veste Funebre, Borsa del Pathfinder, Ghette Immacolate, Guscio Dimenticato, Nocche Sanguinose, Stivali Elfici Superiori): esclusi se l'oggetto non ha altro da lanciare, altrimenti in `notRows` (Veste degli Occhi, Terzo Occhio).
7. Anello dei Congegni Maniacali: le righe sono gli incantesimi nella runa (Palla di Fuoco; nel Superiore anche Bufera Ululante, uso condiviso); il rituale Trappola Runica in `notRows`.
8. «Una volta sola» come riga giornaliera con la nota (vedi Non verificato).
9. Calderone Orrendo registrato: una riga giornaliera di Restaurazione per chi cucina, coi pasti nella nota.
10. Maledizioni lanciate su chi indossa l'oggetto: escluse (Stivali della Danza, Fazzoletto del Travestimento Sgradevole); gli oggetti maledetti che il giocatore attiva di sua volontà: registrati.
11. Una scelta tra più incantesimi con un solo uso (Simbolo del Conflitto, Guanti di Zuhra, Zaino dell'Esploratore, Cuore Infrangibile…): una riga per incantesimo con `useKey` comune.
12. Termini usati nelle note: Trample = Calpestare (glossario); «Invoca/Invocare la Misericordia di Razmir» dalle descrizioni italiane delle maschere.

## Advisor

Consultato sul disegno (frequenze mancanti, esclusi come «mai», non come parcheggio) e prima della consegna. Seguito:
- `halfLevelSpellIds` ha un solo lettore (`itemGrantedSpellList.ts`): grep di `rankFromHalfLevel` e `halfLevelSpellIds` fuori dai test, nessun altro calcolo del rango.
- «Una volta sola» resta giornaliera (vedi Non verificato); il motivo della Collana ora è solo quello dei dadi.
- Ricette 7-10 riscritte su quello che il codice mostra; il Tatuaggio della Fede sul guerriero ha le righe chiuse dietro l'accesso (prima la ricetta diceva «nessuna riga»), ora nel test.
- Termini delle note confrontati col glossario: Calpestare, Privo di mente, Rifocalizzare, Congedare, Sostenere, Passo, guarigione rapida, controbilanciamento, forma da battaglia, «effetto di metamorfosi» come nelle descrizioni italiane.

## Lezione nuova / Candidato hook / Candidato strumento

Nessuna lezione nuova. Candidato strumento: il dump delle description per elenco (nome, `_id`, livello, testo con le attivazioni separate, incantesimi citati con `_id` e nome italiano) è servito per tutto il lotto; uno script in `scripts/` lo darebbe ai lotti 3-6 senza riscriverlo.
