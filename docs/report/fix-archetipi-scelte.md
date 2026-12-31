# Benefici dell'ordine del Cavaliere Infernale ed eidolon della Dedizione dell'Evocatore

## Esito

Fatti entrambi i punti e corretto il rilievo M1 della revisione. Branch `claude/fix-archetipi-scelte` (da `origin/lavoro/migliorie-6`, riallineato con merge dopo l'unione della #677). Commit: `0349bfc3e` (Cavaliere Infernale), `358d0fe03` (Evocatore), `122c413d7` e successivo (correzioni emerse dal browser e dalla revisione), `ad87b4a8e` (M1), `766c08265` (incantesimi di dominio senza la classe Chierico), più questo report.

### Revisione #679, M1 (rimedio a)

- Dedizione ai Cinque concede la voce `domain-initiate` (`grantedBy: dedication-to-the-five`) con il dominio scelto sul beneficio: nessun secondo menu; Dominio Avanzato vede talento e dominio; la voce segue il livello e sparisce cambiando ordine.
- Il menu del beneficio non offre un dominio già preso con un altro Iniziato al Dominio (il Chierico).
- La ricostruzione a mano di Dedizione ai Cinque nel registro degli incantesimi d'archetipo è tolta: la voce concessa basta.

### Revisione #679, M2 (rimedio come per i Cinque)

- I talenti che danno Iniziato al Dominio con un dominio ristretto ora creano **una voce concessa per ogni copia del talento**, col dominio del talento e senza menu (`DOMAIN_INITIATE_FEATS` e `ensureDomainInitiateGrants` in `utils/archetypeDomainFeats.ts`). Il GrantItem generico è scartato solo per Domain Initiate (`errataSystem`): Patto Empio tiene le sue azioni.
- **Elenco allargato**: oltre a Usurpazione Diabolica e Liberty's Promise (nominati nella revisione) e a Dedizione ai Cinque, la stessa cosa valeva per Seeker of Truths e Patto Empio; Listener's Boon non aveva GrantItem e quindi non dava il talento (come M1).
- Il menu di ognuno non offre un dominio già preso con un altro Iniziato al Dominio. Una scheda salvata con la vecchia voce (dominio qualsiasi, anche scritta col `_id`) viene corretta al ricalcolo.
- Chierico: il sistema dei domini conta già quegli incantesimi, quindi il registro d'archetipo non li conta una seconda volta. **Il filtro vale per qualunque concessione d'archetipo il cui incantesimo il Chierico ha già dai domini**, non solo per i talenti sopra.
- Archdiabolic Usurpation e Liberty's Devotion: con Dominio Avanzato sullo stesso dominio restano 2 incantesimi e 2 Punti.
- Patto Empio entra nel registro degli incantesimi d'archetipo (divino, Carisma) e ha la sua scelta del dominio.
- Il riepilogo dei domini in «Gestione Chierico» elenca la scelta di tutti questi talenti (prima solo i Cinque).
- **Difetto nato da M1, corretto**: con la voce concessa dai Cinque, Dogma di Base → Iniziato al Dominio non creava più la sua copia.
- Fixture `Q23a-guerriero-gradi-ael-L14` rigenerata: ha Listener's Boon, quindi ora anche la voce di Iniziato al Dominio.

| Talento (slug) | Frase della description | Domini | Test (`domainInitiateGrants.test.ts`) |
|---|---|---|---|
| diabolic-usurpation | «You gain the cleric's Domain Initiate feat but must select fire, trickery, or tyranny» | fire, trickery, tyranny | tabella dei talenti, menu, scheda salvata, livello, due copie |
| liberty's-promise | «You gain the cleric's Domain Initiate feat but must select freedom, truth, or zeal» | freedom, truth, zeal | tabella, coppia con Liberty's Devotion |
| seeker-of-truths | «You gain the cleric's Domain Initiate feat but must select knowledge, secrecy, or truth» | quello dell'incantesimo scelto | tabella, conto dei Punti |
| unholy-pact | «You gain the cleric's Domain Initiate feat but must select fire, trickery, or tyranny» | fire, trickery, tyranny | tabella, «toglie solo la concessione…» |
| listener's-boon | «You gain the Domain Initiate feat for the domain of fire, knowledge, protection, or travel» | fire, knowledge, protection, travel | tabella, incantesimo dalla sua riga |
| archdiabolic-usurpation / liberty's-devotion | domini avanzati dei talenti base | del talento base | «+ … nessun Punto in più» |

### Trovato verificando M1 e corretto

Senza la classe Chierico, Iniziato al Dominio (Dedizione del Chierico → Dogma di Base) e Dominio Avanzato erano sceglibili ma non davano né incantesimo né Punto Focalizzazione: il sistema dei domini girava solo per il Chierico. Ora `getArchetypeFeatFocusGrants` conta i suoi incantesimi anche per gli altri (divini, Saggezza). **È un cambio per ogni personaggio non Chierico con quei talenti, non solo per il Cavaliere.** `clericDomainSystem` non è toccato. Nella finestra del Chierico il riepilogo dei domini mostra anche quello preso con Dedizione ai Cinque.

## File e comportamento

### 1. Cavaliere Infernale

- `Addestramento dell'Ordine` concede il beneficio inferiore dell'ordine scelto sulla Dedizione, `Addestramento dell'Ordine Avanzato` quello superiore, `Addestramento Incrociato dell'Ordine` quello inferiore di un secondo ordine (scelta nel piano, il proprio è escluso). Sono 14 talenti (`data/hellknightOrders.ts`, `utils/hellknightOrderBenefits.ts`, agganciato in `characterRecalculator`). Cambiando ordine la voce concessa è sostituita; sotto il livello resta salvata e non conta.
- Effetti sulla scheda: Localizzare, Evoca Immondo (solo diavoli) e Resistere all'Energia innati; spunte nel pannello situazionale per Passo del Pioniere (+3 m) e Resistenza Virtuosa (fuoco, massimo tra 5 e il livello); Dedizione ai Cinque con scelta del dominio, incantesimo di focalizzazione e PF temporanei al lancio; Benedizione dei Cinque con rango e dadi di Guarigione sotto il testo dell'azione.
- Prerequisiti «order of the X» validi anche con l'addestramento incrociato.
- Descrizioni italiane: in Benedizione dei Cinque «l'Artiglio Divino» al posto di «The Godclaw» (nome già approvato nel glossario); in Dedizione ai Cinque il dominio «potenza» come nel menu (diceva «potere»).

### 2. Dedizione dell'Evocatore

- Scelta del tipo di eidolon (15) e, per il drago, della tradizione; abilità addestrate dell'eidolon (con abilità sostitutiva se già addestrata), tradizione per prerequisiti e incantesimi d'archetipo (`utils/summonerDedication.ts`, `featChoiceParsing`, `featSkillGrants`).
- Eidolon dell'archetipo: +3/+2 (+4 al 5°), addestrato, Percezione e TS del padrone, abilità iniziale solo col talento, Eidolon da Combattimento Esperto; linguetta Compagni; azioni Manifestare l'Eidolon e Condividere i Sensi, senza Agire Insieme.
- Niente privilegi della classe sulla sua carta: Titani Gemelli, Risolutezza Condivisa, Devozione Incrollabile, Potenzia Eidolon, Impeto Evolutivo, «Agire Insieme usato», trascendenza. Rinforza Eidolon solo col talento.
- Tolti il «residuo dichiarato» e l'eccezione `summoner-dedication` da `src/audit/archetype-testmatrix.audit.test.ts`.

### Nomi italiani nuovi (proposta consigliata, da confermare)

- «Tipo di eidolon» (`featChoice.eidolonType`)
- «Ordine dell'addestramento incrociato» (`featChoice.hellknightCrossOrder`)
- «Dedizione ai Cinque: {amount} PF temporanei per 1 round» (`spells.dedicationFiveTempHp`)
- «Questa fonte può evocare solo creature con il tratto {trait}.» (`summonPicker.note.requiredTrait`)

## Comandi eseguiti (con risultato)

- Test collegati ai file toccati (214 file, `maxForks=2`): verdi, salvo `src/utils/sf2Qa1eTestiIt.test.ts`, rosso già sulla base (commento «Dedicazione:» in `src/utils/reanimator.ts` riga 4, commit `e2517321b`): non corretto, fuori area.
- Dopo le correzioni dal browser: 20 file dell'eidolon e dei cicli di import 349/349; 31 file collegati ai testi cambiati 1697 verdi, 1 saltato; `hellknightOrderBenefits.test.ts` 31/31.
- `src/audit/archetype-testmatrix.audit.test.ts` da solo: 12/12.
- `npx tsc -b` e eslint sui file cambiati: puliti.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (tsc 0 errori, eslint 0 problemi, 60 file di test verdi, fixture QA verde).
- test:guardie: esito VERDE in 511 s (principale 88 file, audit 12, isolati 3), dopo il merge di `origin/lavoro/migliorie-6` a `90ec8c8e4` (che corregge il rosso di `sf2Qa1eTestiIt`), prima di M1.
- test:guardie dopo M1, M2 e il merge della base (`b17971a88`, senza `--skip-audit`): VERDE, codice di uscita 0 (principale 89 file, 4910 test e 30 saltati; audit 12 file, 160 test; isolati 3 file, 14 test).
- Merge di `origin/lavoro/migliorie-6` a `abcf9c1b5`: un solo conflitto in `archetypeSpellFeats.ts` (i malefici dell'archetipo Strega e il blocco dei domini, tenuti entrambi). Sulla punta unita: 99 file di test dell'area verdi, `archetype-testmatrix.audit.test.ts` 12/12, `check:delegato` VERDE.
- Dopo M1 e la correzione dei domini: 110 file di domini, concessioni, incantesimi di focalizzazione e cicli di import, 1824/1824; `archetype-testmatrix.audit.test.ts` 12/12; `check:delegato --base origin/lavoro/migliorie-6` sul commit `766c08265`: VERDE (tsc 0 errori, eslint 0 problemi su 45 file, 60 file di test verdi, fixture QA verde).
- M2: 185 file di test dell'area (`maxForks=2`), verdi salvo i 4 casi a tempo scaduto citati in «Non verificato»; `archetype-testmatrix.audit.test.ts` 12/12; `gameDataModuleScan` (config isolata) 2/2; `check:delegato --base origin/lavoro/migliorie-6` sul commit `dffe328fc`: VERDE (tsc 0 errori, eslint 0 problemi su 48 file, 63 file di test verdi, fixture QA verde).

## Checklist

1. Test rosso prima del fix: sì, con le eccezioni dichiarate sotto.
2. Stringhe in entrambe le lingue: sì, le chiavi nuove stanno in `en.ts` e `it.ts`; provate le due lingue nel browser.
3. Nomi inglesi nell'interfaccia italiana: sì nelle schermate provate; trovato e corretto «The Godclaw».
4. Slug e `_id`: sì, provati entrambi per ordine concesso e Dedizione dell'Evocatore.
5. Livello: sì, sotto e sopra la soglia e ritorno.
6. Righe inerti nel pannello situazionale: sì, le due spunte nuove cambiano Velocità e resistenza e non esistono altrove.
7. Dati calcolati non salvati nell'inventario: sì, l'inventario non è toccato; i talenti concessi sono voci `source: 'bonus'` come gli altri concessi, i PF temporanei sono stato di gioco.
8. Desktop e mobile: sì, 1440 e 375, nessuno scorrimento orizzontale nelle schermate misurate.
9. Doppia applicazione: sì, il GrantItem di Domain Initiate è scartato nei talenti con dominio ristretto (la voce concessa è una per copia del talento); un incantesimo di dominio e un Punto una volta sola anche per Chierico e Classe Doppia; la Dedizione non agisce se la classe è già Evocatore; due ricalcoli danno gli stessi talenti.
10. Il report dice quello che fa il codice: sì, limiti in «Non verificato».
11. Regola dal manuale: sì, sotto in «Regole usate».
12. Advisor: sì, vedi «Advisor».
13. Una riga per ogni talento esteso: sì, tabella sotto.
14. Test di tutta l'area: sì, vedi «Comandi eseguiti».
15. Tutte le strade dello stesso dato: sì, riga «Altri lettori controllati».
16. Collisioni e doppioni: parziale, concessioni doppie e doppio ordine provati; non provato lo stesso incantesimo innato da due fonti diverse.

## Regole usate

- Cavaliere Infernale: Lost Omens Hellfire Dispatches (`PF2e_LO 22 Hellfire Dispatches.txt`), benefici a p. 28; frasi prese dalle `description` JSON nella tabella.
- Evocatore: Impossible Magic p. 90-91. Summoner Dedication: «Due to your tenuous link, you can't gain or use tandem actions.» Initial Eidolon Ability: «Your eidolon gains the initial ability for an eidolon of their type.» Expert Combat Eidolon: «If you have weapon specialization, your eidolon also gains weapon specialization.»
- Aumenti di attributo dell'eidolon dell'archetipo: restano e si aggiungono al +3/+4 («At levels 5, 10, 15, and 20, your eidolon also gets four attribute boosts»).
- Condividere i Sensi resta: la Dedizione dà un eidolon secondo le regole dell'eidolon, che lo includono; esclude solo le azioni in tandem e Agire Insieme.

- Domini senza la classe Chierico (Player Core): Dogma di Base «You gain a 1st- or 2nd-level cleric feat»; riserva «Equals the number of focus spells you have (maximum 3)».

| Talento (slug) | Frase della description | Comportamento | Test (`hellknightOrderBenefits.test.ts`) |
|---|---|---|---|
| shackles-of-law | «Make a melee Strike. If it hits and deals damage, you can attempt an Athletics check» | azione, testo | «ordine chain…», «le azioni dei benefici…» |
| sturdy-bindings | «When you roll a critical failure on a check to grapple a target, you get a failure instead.» | concesso; regola di grado dei dati; la parte su Fuggire resta testo | «ordine chain…» |
| locate-lawbreakers | «You gain Locate as an innate spell… once per day.» | innato 1/giorno, 5° rango al 14° per l'Ordine del Cancello | «Locate Lawbreakers…» |
| devil-allies | «you can summon only creatures that have the devil trait» | innato di 6° che sale; selettore filtrato | «Devil Allies…» (due test) |
| dedication-to-the-five | «must select duty, might, perfection, or protection as your domain» | scelta, focalizzazione, PF temporanei = doppio del rango | blocco «Dedizione ai Cinque» |
| blessing-of-the-five | «heightened to a rank one lower than half your level rounded up» | riga con rango e dadi sotto l'azione (nessun tasto di tiro) | «Blessing of the Five…» (due test) |
| trailblazing-stride | «+10-foot circumstance bonus to your Speeds for the rest of your turn» | spunta; il terreno difficile resta testo | «Trailblazing Stride…» |
| reveal-beasts | «If you succeed at a check to Recall Knowledge to identify an animal…» | concesso, testo (la regola dei dati non è legata a Ricordare) | «ordine nail…» |
| righteous-resistance | «twice per day, except you can target only yourself» | innato 2/giorno e spunta fuoco | «Righteous Resistance…» (due test) |
| spiritual-disruption | «Make a melee Strike. This counts as two attacks» | azione, testo | «ordine pyre…» |
| disillusionment | «If you roll a success on a saving throw against an illusion or dream effect…» | concesso; regole di grado dei dati | «ordine rack…» |
| silence-heresy | «unable to speak in a voice louder than a whisper for 1 round» | azione, testo | «ordine rack…» |
| fear-no-law,-fear-no-one | «each ally within… reduces the value of their Frightened condition by 1» | azione, testo | «ordine scourge…» |
| seek-injustice | «For 1 minute, you can see through up to 5 feet of stone, wood» | azione giornaliera, testo | «ordine scourge…» |

## Test visti rossi prima del fix

- `src/utils/hellknightOrderBenefits.test.ts` › l'intero file prima di creare il modulo (rosso perché il modulo mancava: i singoli casi sono nati insieme al codice).
- `src/utils/hellknightOrderBenefits.test.ts` › «Blessing of the Five in italiano nomina «l'Artiglio Divino»…».
- `src/utils/summonerDedication.test.ts` › scelta, abilità, prerequisiti, eidolon (file scritto prima del codice).
- `src/utils/summonerDedication.test.ts` › «non ha i privilegi di classe…».
- M1, `src/utils/hellknightOrderBenefits.test.ts` › blocco «Dedizione ai Cinque concede il talento Iniziato al Dominio»: 6 casi rossi (voce concessa e prerequisito, Punti non doppi, Chierico di classe, livello giù e su, nessun secondo menu, dominio già preso).
- Domini senza Chierico, `src/utils/archetypeSpellFeats.test.ts` › «Iniziato al Dominio / Dominio Avanzato senza la classe Chierico»: 2 casi rossi (il terzo, sul Chierico, è di controllo); `hellknightOrderBenefits.test.ts` › «con la Dedizione del Chierico e Dominio Avanzato…»: rosso.
- M2, `src/utils/domainInitiateGrants.test.ts`: 13 casi rossi su 15 prima del fix; poi il caso della scheda salvata col `_id` (rosso: restavano «sun» e «tyranny»).
- M2, `src/components/desktop/ClericModal.domains.dom.test.tsx`: 4 casi rossi su 5 (verde solo Dedizione ai Cinque).
- Di controllo, mai rossi: PF temporanei del Chierico e della Classe Doppia.
- Nati insieme al codice e mai rossi da soli: le voci aggiunte ai cricchetti `featLevelReaders` e `grantedFeatLevels` (registrazioni, non correzioni).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Personaggi costruiti a mano in `localStorage` (non c'è una fixture nel repo).

1. Guerriero 14, Dedizione del Cavaliere Infernale (Ordine del Cancello), Addestramento dell'Ordine 8°, Avanzato 12°, Incrociato 14° (Chiodo). Atteso: Individuare i Fuorilegge, Alleati Diavoli, Passo del Pioniere nel piano; Incantesimi innati «Localizzare (5)» ed «Evoca Immondo (7)»; selettore «Evoca» con la nota sul tratto Diavolo; spunta Passo del Pioniere, Velocità 10,5 m da accesa.
2. Stesso personaggio, ordine Artiglio Divino e incrociato Pira. Atteso: dominio Potenza, 1 Punto Focalizzazione; lanciando Slancio Atletico avviso «14 PF temporanei»; Azioni, Benedizione dei Cinque con «rango 6: 6d8»; spunta Resistenza Virtuosa «Fuoco 14».
3. Guerriero 12, Dedizione dell'Evocatore (Drago, Occulto), Capacità Iniziale. Atteso: Intimidire e Occultismo addestrati; Compagni, aggiungi Eidolon: CA 28, Soffio del Drago, nessun «Titani Gemelli», in «Effetti attivi» solo «Eidolon manifestato»; Azioni senza Agire Insieme.

4. Come il 2 più Dedizione del Chierico (4°) e Dominio Avanzato (10°). Atteso: nel piano «Iniziato al Dominio» senza un menu proprio; Dominio Avanzato offre solo «Potenza»; scelto, Incantesimi di focalizzazione «Slancio Atletico» e «Potenza Duratura», 2 Punti, Divino.
5. Chierico (Chierico Chiuso) 14 con l'Artiglio Divino, dominio Potenza. Atteso: l'Iniziato al Dominio gratuito non offre «Potenza»; scelta «Aria», 2 incantesimi e 2 Punti; Meccaniche di classe, Domini 2/2 con «Potenza» e «Aria».

6. Guerriero 14 senza Cavaliere: Dedizione del Chierico (2°), Dogma di Base (4°) e Dominio Avanzato (10°). Scegliere dal menu di Dogma di Base «Iniziato al Dominio», poi il dominio Fuoco, poi Fuoco in Dominio Avanzato (percorso fatto tutto dall'interfaccia, a 375 in inglese). Atteso: «Raggio di Fuoco» e «Barriera di Fiamme», 2 Punti, Divino, Saggezza.

Provati i casi 4, 5 e 6 a 1440 e a 375, in italiano e in inglese: stessi talenti, incantesimi e Punti; `scrollWidth` uguale alla larghezza della finestra (375 o 1440) nelle schermate misurate e nessun elemento fuori nelle finestre di scelta del dominio e di «Gestione Chierico». Nel riepilogo di «Gestione Chierico» la riga del Cavaliere porta il titolo della scelta («Dominio della divinità» / «Deity's Domain»), lo stesso del piano, non il nome del talento.

Provato in questa sessione: i tre percorsi a 1440 in italiano (compresa la linguetta «Archetipo Evocatore»: CD 24, +14, «Solo la mia tradizione» = Occulto); a 375 e in inglese le schermate principali (piano, carta dell'eidolon, spunte).

### M2

Fixture a mano in `localStorage`, livello 14 salvo dove detto.

7. Guerriero con Rompipatti Infernale (2°) e Usurpazione Diabolica (4°) salvata con una vecchia voce di Iniziato al Dominio «Sole». Atteso: il Sole sparisce; dal menu del talento (solo Fuoco, Inganno, Tirannia) scegliendo Tirannia: «Tocco dell'Obbedienza», 1 Punto, Divino, nessun menu su Iniziato al Dominio; al 3° tutto sparisce, al 14° torna.
8. Chierico Chiuso con gli stessi due talenti. Atteso: unico menu di Iniziato al Dominio quello della dottrina; 1 incantesimo, 1 Punto; «Gestione Chierico», Domini: «Dominio della divinità: Tirannia».
9. Guerriero con Dedizione dell'Aspirante Vincolato all'Inferno (2°) e Patto Empio (4°). Atteso: menu Fuoco, Inganno, Tirannia; con Inganno «Spostamento Improvviso», 1 Punto, Divino, Carisma.
10. Guerriero 16 con Dedizione ai Cinque (Potenza), Dedizione del Chierico, Dogma di Base → Iniziato al Dominio (Fuoco), Dominio Avanzato (Potenza). Atteso: 3 incantesimi, 3 Punti; al 7° solo «Raggio di Fuoco» e 1 Punto; al 16° tornano tre.
11. Chierico con Iniziato al Dominio della dottrina «Potenza» e Dedizione ai Cinque. Atteso: il menu dei Cinque offre Dovere, Perfezione, Protezione; riepilogo con Protezione e Potenza.

Provati: 7 a 1440 italiano (livello compreso) e 375 inglese; 8 a 1440 e 375, italiano e inglese; 9 a 375 inglese; 10 a 1440 e 375 italiano; 11 a 1440 e 375, italiano e inglese (menu dei Cinque a 1440 italiano). Nessuno scorrimento orizzontale nelle schermate misurate. Con Seeker of Truths il riepilogo del Chierico mostra la scelta com'è sul talento («Incantesimo di focalizzazione: Parola di Verità»).

## Non verificato

- Suite completa, `test:isolated` intera (solo `gameDataModuleScan` e i 3 file delle guardie, verdi), audit degli effetti completo, build.
- Nel browser dopo il merge della base: nulla (le prove sono precedenti).
- M2 nel browser: due copie di Usurpazione, Liberty's Promise, Listener's Boon, Liberty's Devotion e Archdiabolic Usurpation (coperti dai test); Patto Empio in italiano e a 1440.
- Nel giro dei test dell'area, 4 casi di `DesktopCharacterLayout.dualClass.dom.test.tsx` rossi per «Timeout calling fetch» a macchina carica; da solo il file è 5/5.
- Selettore delle evocazioni e Punti Focalizzazione a 375; selettore «Evoca» in inglese.
- Nel browser, un eidolon dell'archetipo con il talento Rinforza Eidolon (interruttore coperto solo dal test; non controllato che il trucchetto compaia tra gli incantesimi).
- Lo stesso incantesimo innato da due fonti (per esempio Evoca Immondo anche da un altro talento).
- La parte «Escape» di Sturdy Bindings e il terreno difficile di Passo del Pioniere sono solo testo.
- Un Dominio Avanzato preso da un non Chierico mostra, come per il Chierico, solo i domini già posseduti; non provato con Iniziato al Dominio Ampliato (usa i domini alternativi della divinità).
- I talenti dell'Ordine del Piccone e del Torrente presenti nei dati ma assenti dai manuali sono fuori.
- Nel pannello di aggiunta dell'eidolon il tipo è solo preselezionato, come per la classe.

## Follow-up (preesistenti, non corretti)

- Il tasto in Compagni dice «Aggiungi famiglio» (EN «Add Pet») anche quando si può aggiungere un eidolon.
- La scelta del dominio dei talenti d'archetipo si chiama «Dominio della divinità» / «Deity's Domain» anche dove il dominio non viene da una divinità (Usurpazione Diabolica, Patto Empio).

## Altri lettori controllati

`classSpellExtras`, `getShareEidolonMagicSpells`, `characterActions`, `SummonerModal`, `EidolonOptions`, `eidolonFeats`, `specializationSkills`, `PetsPanel`, `PetAddModal`, `eidolonSkills`, `dedicationSpellcasting`, `prereqValidator`, `sheetTabs`, `summonRules`, `summonSources`, `InnateSpellsTab`, `SpellsPanel`. Per i domini: `clericDomainSystem` (`getSelectedDomains`, `getDomainSpells`), `focusCalculator`, `classSpellExtras`, `featPlanChoices`, `PlanChoiceSummary`, `ClericModal`.

## Advisor

Consultato due volte durante l'implementazione e una prima della PR. Dopo l'ultima: provata la linguetta degli incantesimi d'archetipo, riletta la regola degli aumenti di attributo (nessuna modifica), controllato che i `@Damage` nei testi non hanno un tasto di tiro in nessun punto, corretto «potere» in «potenza». Su M1, una volta dopo il verde: da lì la correzione dei domini senza Chierico, il test dal titolo non corrispondente, le asserzioni sui PF temporanei e il controllo di «Meccaniche di classe». Su M2, prima di scrivere (tabella unica, voce per copia, solo il GrantItem di Domain Initiate) e prima della chiusura (voce vecchia col `_id`, finestra del Chierico nel browser, titolo di un test).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: controllo nel browser dopo una modifica con il dev server di un worktree acceso (il watch ignora `.claude/**`, già scritto in `docs/lezioni/dev-server-browser.md`) → avviso «riavvia il server prima di provare».
