# Audit «tabelle scritte a mano» e «ordine del ricalcolo» (gruppi G6 e G7 del confronto audit ↔ bug)

Branch `claude/audit-tabelle-ricalcolo`, partito da `lavoro/migliorie-6` a `526f535df`; poi unita la base aggiornata (con K10 e K14; un solo conflitto, in `scripts/obsidian/fonti.mjs`). Il codice dell'app non cambia: rispetto alla base, sotto `src/` cambiano solo file nuovi in `src/audit/`.

## Righe del confronto

| Riga | Difetto | Coperta? | Come |
|---|---|---|---|
| A7 | materiali senza prezzo indicati «(Standard)» (corretto) | **sì** | ogni materiale senza prezzo, in tutte le finestre, deve mostrare il testo «prezzo non indicato» (scritto nel test, non preso dal dizionario) e nessuna cifra in mo |
| C6 | materiali senza prezzo calcolati a 0 (aperto) | **sì**, riga nota | in ogni finestra si sceglie il materiale insieme a una runa a pagamento: «Compra» non deve costare solo la runa. Oggi succede per 6 materiali |
| C7 | finestra del Mutaforma senza il +10 di Animal Fleetness (aperto) | **sì**, riga nota | finestra montata contro la Velocità che il testo del talento vuole (la scheda col talento deve dare la stessa): 9 tipi × forme ibrida e animale × con e senza il talento |
| C14 | basi delle rune di proprietà diverse dal catalogo (aperto) | **sì**, righe note; **solo le basi** (i gradi no) | tabelle di armi, armature e scudi contro le rune del catalogo |
| (aggiunta) | livello e prezzo delle rune di proprietà diversi dal catalogo | **sì**, 13 righe note | rune offerte di armi e armature contro il catalogo; scudi: guardia «nessuna runa di proprietà offerta» |
| (aggiunta) | rune in vendita che il catalogo non ha | **sì**, 1 riga nota (Glamered) e 8 eccezioni motivate | ogni runa offerta delle tre tabelle contro i nomi del catalogo |
| A20 | la sedia leggeva il Nuoto del ricalcolo precedente (corretto) | **sì**, per gli oggetti che leggono una Velocità | 13 oggetti, tutti (nessun campione), con il cambio della Velocità letta; gli altri 6 solo primo contro secondo ricalcolo |

## G6: tabelle scritte a mano (`tabelleMano.audit.test.ts`)

**Materiali.** Le opzioni si leggono dalle tre finestre montate: arma (Spada Lunga), scudo (Scudo d'Acciaio) e un'armatura per ogni gruppo, compreso il legno. Con prezzo: «Compra» con una runa aggiunge anche il prezzo del materiale, e l'etichetta mostra le monete. Senza prezzo: **6 materiali** (Pietra della Rocca, Legno di Pesco, Siccatite, Sorellapietra, Acciaio Sovrano, Vetro del Trono), con `price: 0` dichiarato come segnaposto in `weaponMaterials.ts`. L'etichetta è giusta; **con una runa a pagamento «Compra» li applica gratis**, in tutte le 9 finestre provate (C6, media). «Compra» col solo materiale (senza rune) non è controllato dall'audit; «Aggiungi gratis» è gratis per scelta.

**Rune.** 197 voci nelle tre tabelle, 161 abbinate per nome inglese («Greater X» = «X (Greater)») alle rune del catalogo: 176 con `usage` `etched-onto…`, più 6 voci trovate solo per nome perché il file ha un altro `usage` (Bloodbane e Bloodbane (Greater), Kin-Warding, Rock-Braced, Serrating, Sinister Knight). Si confrontano le **basi** (senza grado; l'apostrofo tipografico vale come quello dritto): **55 basi diverse** (per esempio Fiammante/Infuocata, Impattante/Incisiva, Spaventoso/Terrificante, Spegnefuoco/Estinzione, cioè le quattro di `fix-qa-e1-7.md`). Fra le 55 ci sono anche differenze di solo genere (Affilato/Affilata). Quale dei due termini tenere va deciso: la gravità «bassa» vale per tutte. Le **36 voci senza abbinamento** sono elencate col motivo: 27 non più in vendita (`unsupported`, `RUNE_SENZA_CATALOGO`) e 9 in vendita (`RUNE_OFFERTE_SENZA_CATALOGO`, vedi sotto). Il loro nome italiano non è controllato. L'abbinamento delle basi è **solo per nome inglese**: armi e armature si abbinano a rune della propria categoria (o alle voci con `usage` anomalo di cui sopra); le 3 voci degli scudi con un omonimo (Fortification, Animated, Returning, **non offerte**) si abbinano a rune da armatura e da arma, e per loro il confronto vale solo per la traduzione. **Fuori:** gradi e rune fondamentali («Colpitore», rune mitiche), cioè C9, C12 e C13.

**Livello e prezzo.** Per le rune **offerte** (armi e scudi: la stessa funzione delle finestre, `selectableEquipmentEntries`; armature: tutte le voci, perché la loro finestra le elenca senza filtro) livello e prezzo devono essere quelli del catalogo: 166 confrontate (89 di armi, 77 di armature), **13 righe diverse**, ognuna con i due valori nella chiave. Controllate sul **GM Core**: in tutti i casi **è giusto il catalogo**, quindi sono difetti dell'app e non ci sono eccezioni.

| Runa | App → catalogo e GM Core | Gravità |
|---|---|---|
| Grievous | liv. 10 → 9; 900 → 700 mo | prezzo media, livello bassa |
| Corrosive, Flaming, Frost, Shock, Thundering superiori | liv. 14 → 15; 4.000 → 6.500 mo | prezzo media, livello bassa |
| Greater Fortification (armatura) | liv. 19 → 18 (il prezzo, 24.000 mo, è giusto) | bassa |

Le 8 «Resistente a…», che l'app divide per energia, si confrontano con la runa unica del catalogo (Energy-Resistant: liv. 8, 420 mo; superiore: liv. 12, 1.650 mo, gli stessi numeri del GM Core): coincidono tutte. Di Glamered, che non è nel catalogo, livello e prezzo non si confrontano. Nemmeno le rune fondamentali si confrontano.

**Rune in vendita che il catalogo non ha.** Ogni runa in vendita senza una runa del catalogo con lo stesso nome inglese è rossa, salvo le righe di `RUNE_OFFERTE_SENZA_CATALOGO`: o «eccezione:» col motivo, o difetto «da correggere (gravità):». Oggi sono 9:

- **8 eccezioni**, le «Resistente a…»: l'app divide per energia la runa unica Energy-Resistant (l'audit controlla anche che quella esista ancora);
- **1 difetto (bassa), Glamered**: è in vendita fra le rune da armatura, ma non è nel catalogo e nel testo del GM Core la ricerca di «glamer»/«glamor» non trova niente. Ha **livello (5), prezzo (140 mo) e tratti di Raiment**, che è nel catalogo e nel GM Core ed è in vendita anche lei: **sembra il doppione col nome di prima del Remaster** (è una deduzione dai numeri e dall'effetto, il manuale non cita il nome vecchio).

**Altre come Glamered: nessuna.** Per chi la corregge: `ArmorOptionsModal.tsx` non filtra le voci `unsupported`, quindi segnarla così **non basta** a toglierla dalla finestra (e in quel caso va cambiata anche la regola «armature: tutte offerte» dell'audit); le schede già salvate possono averla.

Sei rune si trovano nel catalogo **solo per nome**, in file con `usage: held-in-one-hand` (Bloodbane, Bloodbane (Greater), Kin-Warding, Rock-Braced, Serrating, Sinister Knight). Lette le descrizioni: parlano dell'arma o dell'armatura che porta la runa. Ora sono un elenco dichiarato (`RUNE_TROVATE_PER_NOME`): senza, un oggetto qualunque con lo stesso nome avrebbe fatto passare per esistente una runa nuova. Per ognuna l'elenco dice su che cosa si incide (armi: i due Bloodbane, Kin-Warding, Serrating; armature: Rock-Braced, Sinister Knight), letto dalla descrizione e controllato contro la tabella: per queste sei il file non lo dice, e la guardia «categoria giusta» altrimenti le saltava. Un altro test chiede che nel catalogo usato per il confronto (rune incise e trovate per nome) ogni nome ci sia una volta sola. I sei file vengono da libri precedenti al Remaster (`remaster: false`); sono nel catalogo, quindi non contano come Glamered. Quante altre rune in vendita vengano da libri precedenti al Remaster non è stato contato.

**Rune per lo scudo: esito sui manuali.** Il GM Core dice che uno scudo **non può avere rune di proprietà**, né rune da arma o da armatura: solo la runa di rinforzo (sezioni «Runes» e «Shield Rune»). L'app è **già conforme**: tutte le 15 voci di `SHIELD_PROPERTY_RUNES` sono `unsupported`, quindi la finestra non ne offre nessuna (restano solo per le schede salvate). L'audit ne fa una guardia: diventa rosso se una torna in vendita, o se una runa offerta per armi o armature si incide, nel catalogo, su un'altra categoria. Fuori ambito: le rune da arma su borchie o punte dello scudo, che sono armi.

**Correzione di una mia affermazione.** La prima consegna diceva che per gli scudi erano **offerte 3 rune** (Fortification, Animated, Returning): **era sbagliato**. L'avevo dedotto dai conteggi (15 voci, 12 dichiarate «non più offerte» perché senza omonimo) senza leggere il campo `unsupported` delle altre 3. Anche le due «differenze di prezzo» sugli scudi erano confronti di voci non offerte con rune da arma.

**Mutaforma.** Umano senza altro, Dedizione col tipo scelto, forma impostata con `changeShape` come fa la finestra. Si leggono il riepilogo della forma («Trasformazione») e la carta del tipo scelto («Tipo», solo forma ibrida); una riga assente vale 0. **La scheda è ancorata al testo del talento**: con Animal Fleetness deve essere quella senza il talento più 10 piedi, in forma animale, su ogni Velocità concessa dalla forma (in forma ibrida, uguale a quella senza). Quali Velocità concede ogni forma è scritto a mano nel test: terra in 8 tipi (pipistrello compreso, squalo no), nuoto per coccodrillo e squalo, volo per il pipistrello; la scheda senza il talento deve avere esattamente quelle. La finestra si confronta con la Velocità attesa, non con la scheda: se la scheda perdesse il +10, sarebbe rossa la scheda e le righe note della finestra resterebbero. Senza Animal Fleetness, e nelle carte dei tipi, finestra e scheda coincidono. In forma animale **con Animal Fleetness** il riepilogo non aggiunge il +10: terra in 8 tipi, nuoto in 2 (coccodrillo, squalo), volo in 1 (pipistrello) (C7, media).

## G7: ordine del ricalcolo (`ordineRicalcolo.audit.test.ts`)

Oggetti con una regola che legge `@actor.…` (livello escluso): 19. **13 leggono una Velocità** (11 quella di terra; le 2 sedie quella di nuoto) e sono provati tutti, con l'oggetto in uso (le armature come armatura portata) e i suoi interruttori accesi. Per ognuno:

- la scheda mai calcolata e quella ricalcolata di nuovo sono uguali (scheda intera, esclusi i campi di data);
- in ogni passaggio fra gli stati della Velocità letta, **aggiungendo e togliendo** la fonte, un solo ricalcolo dà una scheda ferma con le stesse Velocità (attive e condizionali) di quella costruita da zero;
- il controllo non è vuoto: l'oggetto cambia le Velocità, e cambiando la Velocità letta cambiano i movimenti derivati.

Fonti: Fleet su un elfo per la terra (30 → 35; con un umano i Guanti del Subacqueo maggiori, «almeno 30», non si muoverebbero). Per le sedie («la minore fra 20 piedi e il Nuoto») serve una terra sotto 20 e un Nuoto sotto 20: nei dati non c'è una stirpe adatta, quindi l'audit usa una **stirpe finta** (copia di Merfolk con terra 5 e senza la sua regola del Nuoto) e i talenti Sea Legs (10) e Trained Swimmer (15).

**Esito: nessun difetto.** Elenco noto vuoto.

**Gli altri 6** leggono altro (Backfire Mantle ×2 l'identificativo del personaggio; Crown of Witchcraft ×2, Hexing Jar e Pact of the Herald and Host un flag scritto da una scelta): per loro si prova **solo** che il primo e il secondo ricalcolo danno la stessa scheda (verde), senza la scelta che scrive il flag. Il cambio del valore letto **non è provato** (`LETTURE_SENZA_VELOCITA`). **Fuori:** talenti, privilegi ed effetti che leggono statistiche (il brief chiede gli oggetti).

## (d) Altre tabelle di `src/data` che ripetono dati del catalogo (solo elenco)

| Tabella | Che cosa ripete | Misurato? |
|---|---|---|
| `weaponRunes.ts`, `armorRunes.ts`, `shieldRunes.ts` (rune fondamentali) | livello e prezzo di potenziamento, colpitore, resilienza, rinforzo | no (le rune di proprietà sono ora in G6) |
| `weaponMaterials.ts` | livello, prezzo e rarità dei materiali | no |
| `spellGrantingItems.ts`, `spellGrantingItemsFixed.ts`, `summonItemSources.ts` | quali oggetti concedono quali incantesimi o evocazioni | no |
| `classSpecializations.ts` | nomi e descrizioni di privilegi di classe presenti nei dati | no |

## Cricchetto

`tabelleRicalcolo.known.ts`: motivi «da correggere (alta|media|bassa): …» per i difetti aperti, e **`KNOWN_CASES`** confrontato con `!==`: finestre per ogni materiale gratis (9), voci di tabella per ogni base diversa, tipi per ogni riga di Velocità, 1 per ogni livello o prezzo di runa (`RUNE_NUMERI_DIVERSI`: i valori stanno nella chiave, quindi un valore che cambia è una riga nuova), 1 per ogni difetto di `RUNE_OFFERTE_SENZA_CATALOGO`. Una riga nuova è rossa, una corretta diventa vecchia. Gli elenchi senza difetto (materiali senza prezzo, voci senza abbinamento, eccezioni delle rune in vendita, rune trovate solo per nome, letture non provate) sono a cricchetto nei due versi.

## Esportazione Obsidian

`tabelleRicalcolo.known.ts` è registrato in `scripts/obsidian/fonti.mjs` (adattatore `tables`): una nota per elenco e motivo, **6 note** oggi (3 medie per 71 casi, 3 basse per 103; 174 casi). Zone: materiali, prezzi, livelli e rune in vendita senza catalogo in «Equipaggiamento e oggetti»; basi dei nomi in «Testo italiano a schermo»; Mutaforma in «Talenti e archetipi»; un eventuale ricalcolo instabile in «Builder, livelli, ricalcolo, abilità». Sullo stato unito con la base: `obsidianEsporta.audit.test.ts` verde (38 test, pool di default); `npm run obsidian:esporta -- --vault <cartella temporanea>`: 398 file, 0 avvisi.

Conflitto risolto nell'unione: le zone sono quelle della base più `talenti`; la mia chiave `ricalcolo` è diventata `builder`, che ha la stessa etichetta; in `AUDITS` restano le voci di entrambe, in ordine di PR.

## Test visti rossi prima del fix

Non c'è una correzione dell'app. Prove di rosso:

- **C6, C7, C14** (difetti aperti): prima corsa con gli elenchi vuoti → rossi i test «si compra a 0», «Velocità della finestra» e «basi diverse». Poi tre prove permanenti «un caso in più sotto una riga nota è rosso» (una finestra, una voce di tabella, un tipo); queste non sono state viste fallire senza il meccanismo.
- **A7** reintrodotto nell'app (poi annullato): in `ArmorOptionsModal.tsx` l'etichetta senza prezzo rimessa a «(Standard)» → rosso il test A7, 42 righe «armatura …: «… (Standard)»».
- **A20** reintrodotto nell'app (poi annullato): in `recalcMovementSenses.ts` le sedie leggono le Velocità del ricalcolo precedente → rossi «un ricalcolo basta» (Land-delver's e Supramarine Chair: «il secondo ricalcolo cambia speed.land», «dopo un ricalcolo la scheda non è ferma») e il conteggio dei casi (12 per sedia).
- **Livello, prezzo e scudi** (seconda consegna), due modifiche temporanee all'app poi annullate: Flaming a 501 mo in `weaponRunes.ts` → rosso con «armi|flaming: prezzo 501, catalogo 500»; tolto `unsupported` a Fortification in `shieldRunes.ts` → rosso la guardia con «scudi|fortification». Le 13 righe note sono state scritte insieme al controllo (dai numeri dello script e del GM Core) e alla prima corsa coincidevano esattamente.
- **Livello**, modifica temporanea poi annullata: Flaming a livello 9 in `weaponRunes.ts` → rosso con «armi|flaming: livello 9, catalogo 8» (rosso anche il test del prezzo perturbato, che si aspetta una sola riga).
- **Runa in vendita senza catalogo**, modifica temporanea poi annullata: in `armorRunes.ts` Raiment rinominata «Raiment di prova» → rosso con «runa in vendita che il catalogo non ha: armature|raiment» (rossi anche i test delle basi e delle voci non abbinate, che leggono lo stesso nome). Una prova permanente sulle tabelle vere alterate: una runa inventata in vendita e `armi|anarchic` rimessa in vendita sono rosse.
- **Rune solo per nome**, prova permanente sulle tabelle vere alterate: una voce in più chiamata «Longsword» esce fra le non dichiarate (e solo lei); Bloodbane spostata fra le armature è rossa per la categoria. Il test dei nomi doppi non è stato visto rosso.
- **C7, scheda ancorata al testo**, modifica temporanea poi annullata: in `recalcMovementSenses.ts` fra le Velocità di terra forzate si teneva la più bassa invece della più alta, così il +10 spariva → rosso con 8 righe («werewolf, forma animale, land: scheda 30, dal testo 40» e le altre 7 con la terra). Il confronto fra finestra e atteso e i conteggi dei casi noti sono rimasti verdi. La stessa corsa ha mostrato che il test «un tipo in più» sceglieva ancora il caso guardando la scheda: corretto. Il rosso è stato visto solo sulla terra: per nuoto e volo non c'è una prova di rosso (passano dalla stessa funzione). Una prova permanente su una lettura alterata (lupo senza il +10) controlla le due cose: la scheda è rossa, i conteggi della finestra non cambiano.
- Tutte le modifiche temporanee sono state annullate: la differenza di `src/` fuori da `src/audit/` rispetto alla base è vuota.
- Il test della libreria (`tabelleManoLib.audit.test.ts`) è nato verde, comprese le righe aggiunte dopo.
- Controlli di sanità che hanno preso errori miei durante la scrittura: catalogo delle rune vuoto (il loader non conserva `usage`); 3 oggetti con la regola non attiva nella scheda di prova (armature messe come oggetti vari); Velocità letta che non cambiava niente (umano).

## Durata e numeri

I tre file nuovi: **57 test, circa 45 s** nell'ultima corsa, insieme (`maxForks=2`), sotto i 3 minuti: niente `AUDIT_FULL`. Girano con `audit:effects`; **non** sono in `test:guardie`. Elenchi: 6 materiali gratis, 55 basi diverse, 36 voci non abbinate (27 non in vendita; 9 in vendita: 8 eccezioni e 1 difetto), 6 rune trovate solo per nome, 13 righe di livello o prezzo, 3 righe di Velocità, 0 oggetti col ricalcolo instabile (su 19), 6 letture di cui non si prova il cambio.

## Limiti

- Materiali: un solo oggetto per arma e scudo e uno per gruppo di armatura; i materiali del Custom Pack sono esclusi.
- «Compra» si prova con la prima runa a pagamento trovata nella finestra.
- Rune di armatura: l'audit le considera tutte offerte perché oggi la finestra le elenca senza filtro (e nessuna voce è `unsupported`). Se la finestra cominciasse a filtrare, la regola dell'audit va cambiata insieme.
- Mutaforma: solo un umano senza altro. Gli altri modificatori di Velocità (Fleet, armatura, condizioni) non sono provati; il riepilogo della finestra non li può contenere.
- Il controllo del ricalcolo guarda le Velocità nel confronto con la scheda da zero; la scheda intera solo fra primo e secondo ricalcolo.
- I tre file sono stati lanciati insieme fra loro, non insieme a tutta la suite degli audit (che gira con `isolate: false`): la stirpe finta e la lingua si tolgono in `afterAll`, le finestre si smontano in `finally`.

## Anche in questo branch

`docs/report/audit-campi-regole.md` attribuiva a B739 il `force` delle sedie: nel registro quello è B740, e B739 è la Velocità `force` della forma del Mutaforma trattata come «la più alta». Corretta la frase (le prove di rosso restano valide per i difetti descritti).

## Checklist

1. Test rosso prima del fix: sì per le righe coperte (vedi sopra), con le eccezioni dichiarate.
2. Stringhe in entrambe le lingue: non applicabile, nessun testo dell'app.
3. Nomi inglesi nell'interfaccia italiana: non applicabile (le finestre si leggono in italiano).
4. Slug e `_id`: i talenti di prova si prendono per nome e si salvano con il `_id`; non applicabile oltre.
5. Livello: schede al livello 20; nessuna soglia di livello in prova.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati nell'inventario: non applicabile.
8. Desktop e mobile: non applicabile (finestre desktop; l'app non cambia).
9. Doppia applicazione: non applicabile.
10. Il report dice quello che fa il codice: sì, numeri dalle corse degli audit, dagli elenchi e dall'esportazione. La prima consegna sbagliava sulle rune degli scudi: corretto sopra.
11. Regola dal manuale: nessuna regola dell'app cambiata. Livelli e prezzi delle 7 rune e il divieto di rune di proprietà sugli scudi controllati sul GM Core. Per le sedie e i Guanti vale la formula della regola nei dati. Animal Fleetness: la descrizione nel file del talento e il manuale Howl of the Wild dicono la stessa cosa. Raiment è nel GM Core (liv. 5, 140 mo); per Glamered la ricerca nel testo non trova niente.
12. Advisor: consultato prima di cominciare e a lavoro committato.
13. Estensione ad altri oggetti: non applicabile.
14. Test di tutta l'area: lanciati i tre file nuovi e `test:guardie`.
15. Tutte le strade dello stesso dato: per i materiali le tre finestre; per il Mutaforma riepilogo e carta.
16. Collisioni e doppioni: i casi contano finestre, voci e tipi.

## Verifiche

Tutte sullo stato unito con la base:

- `tabelleMano.audit.test.ts`, `tabelleManoLib.audit.test.ts`, `ordineRicalcolo.audit.test.ts`: 57 test verdi.
- `obsidianEsporta.audit.test.ts`: 38 verdi (pool di default); esportazione di prova in una cartella temporanea: 398 file, 0 avvisi.
- **test:guardie: esito** verde (principale 63 file, 3694 passati e 11 saltati; audit 10 file, 132; isolati 1 file, 2; 212 s). Dopo le correzioni della revisione (solo i file di questo audit, non compresi in `test:guardie`, e il report) non è stato rilanciato; le altre voci di questa sezione sì.
- `check:delegato` senza `--audit`, base `origin/lavoro/migliorie-6`: **VERDE** (area, residui, sezioni del report, `tsc -b` 0 errori, eslint 0 problemi su 5 file, fixture QA). Non esegue i test degli audit, lanciati a parte.
- Suite completa, `test:isolated` completo, build, `audit:effects` completo, comandi browser: non lanciati.

## Da ricontrollare nel browser

Niente: l'app non cambia. Se si correggono i difetti: finestra delle opzioni di un'arma con «Siccatite» più una runa di potenziamento («Compra») e con la runa Grievous (livello 9, 700 mo); finestra del Mutaforma in forma animale con Animal Fleetness; se si toglie Glamered, la finestra delle rune di armatura e una scheda salvata che l'ha.
