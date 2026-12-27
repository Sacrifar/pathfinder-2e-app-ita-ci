# Banco di prova delle situazioni e dell’italiano

## Esito

Ampliati entrambi gli strati sul ramo `claude/banco-buchi`, base `77637c640`. Sul campione finale di tre PG, 35.861 confronti situazionali e 70.481 letture di testi della scheda senza scarti. Nessun difetto vero dell'app trovato. Nessun commit. Nessuna modifica all'app, ai dati di gioco, alle tabelle dell'atteso o al registro delle eccezioni.

## Test visti rossi prima del fix

I test chiedono al banco di segnalare il difetto. Sul codice iniziale i controlli restavano verdi e quindi fallivano tre prove su quattro.

- `situazioni.test.ts` › scopre il danno mancante sulla magia anche se il Colpo aumenta. Il Colpo prende +1, il raggio prende zero oppure +2. Zero scarti in entrambi i casi.
- `situazioni.test.ts` › nessuna differenza vieta anche una componente sparita o aggiunta. Fuoco sostituito da freddo, zero scarti.
- `scheda.test.ts` › legge il termine interno alla descrizione, il predicato e il nome misto. Nessuno scarto per «Ottieni un bonus alle prove di Acrobatics.», «Si attiva con target:trait:giant» e «Scuola del Fighter».

Dopo l’intervento i quattro test passano. Il banco segnala il +1 assente e quello doppio, la perdita del fuoco e l'aggiunta del freddo, tutti e tre i testi difettosi. Restano verdi il +1 corretto, le stringhe italiane e il testo inglese in EN. Le altre prove accompagnano le nuove letture. In particolare una spia altera insieme CD e danno nei soli dati della finestra di una magia e ottiene due segnalazioni distinte. La stessa magia intatta non dà scarti.

## File e comportamento

### Situazioni

- `strati/situazioni.ts` riparte dalla scheda al 20° e controlla ogni condizione, stato, debilitazione, composizione offerta a sé ed effetto suggerito con le scelte iniziali. Per l'iniziativa rilegge i numeri ordinari e controlla l'abilità scelta. Una dichiarazione «nessuna» confronta l'unione delle chiavi prima e dopo, incluse componenti scomparse o comparse. Una misura esplicita assente da entrambi i lati è un errore, anche se il delta richiesto è zero.
- `strati/tiriSituazioni.ts` legge per i Colpi attacco, caratteristica usata, dadi, fisso, bonus, penalità di stato, specializzazione critica, tipi e componenti extra. Confronta riga e dati del tiro. Per le magie confronta attacco e CD della fonte con la finestra, danno calcolato e formula consegnata al tiro. Distingue dadi, facce, tipo, fisso diretto, contributo della caratteristica quando presente, cura, persistente e alternative. Per il Ladro confronta la CD di classe anche con le CD di Colpo Magistrale e delle debilitazioni. `strati/numeri.ts` consente di riusare i dati di stampa degli incantesimi nella stessa lettura.
- Si confrontano i tiri ordinari e il bonus netto con la spunta, anche per tratto singolo o condizioni alternative. Si provano il non cumulo dei bonus tipizzati, le righe doppie, i modificatori numerici applicabili di carte e aure sull'emittente e gli scarti dai selettori. Senza delta completo questi sono controlli di coerenza. Per esempio, un bonus condiviso a Colpi e magie deve arrivare una sola volta anche alle magie e un bonus contro paura deve lasciare intatti i tre TS ordinari.

### Dati da completare a cura dell'atteso

`atteso.schema.ts` accetta `delta` in `situations[]` di classe e `situational[]` di talento. La mappa `situationDeltas` di classe può specificare una prova esatta, ad esempio `{"condizione/hidden": {}}` se l'atteso certifica che nessuna misura cambia. La prova esatta ha la precedenza. Le chiavi sono quelle della misura e i valori sono variazioni intere con segno. Ogni chiave omessa deve restare identica. Una mappa vuota dichiara che tutto resta identico.

Restano da compilare in modo indipendente le variazioni per condizione e opzione, per ciascuna fonte di magia, tiro e tipo di danno e per i casi di bonus già presenti, sostituiti o soppressi. Vanno inclusi anche i campi collegati che cambiano, per esempio `classDC`, `windowDC:<fonte>:<magia>:<rango>`, `damage:<arma>`, `buffDamage:<arma>`, `spellDamage:<fonte>:<magia>:<rango>` e `contro:will:<tratto>`. Una chiave dipendente dall'equipaggiamento o dal repertorio va usata solo se comune ai copioni interessati. Per differenze esaustive diverse da PG a PG serviranno dichiarazioni per copione o selettori concordati con l'atteso. Nessun valore nuovo è stato copiato dai risultati dell'app.

### Testo italiano

`strati/scheda.ts` controlla stampa, piano, nomi, etichette scelte e descrizioni italiane di talenti e azioni, incluse quelle base e di abilità. Legge il testo dopo la resa delle annotazioni, così una macro risolta correttamente non è uno scarto. Le visite di `strati/comandi.ts` passano allo stesso controllo testi e attributi di scheda, pannelli, finestre di classe e dettagli. Restano i confronti d'identità dei nomi nelle due lingue.

Il lessico di `testoItLib`, le traduzioni e le eccezioni generali di `testoIt.eccezioni` servono per inglese, piedi, slug e sintassi grezza, anche dentro una frase. `lingua-regole.d.ts` tipizza il modulo condiviso con la QA. L'analisi di una stringa già letta è riutilizzata senza perdere la posizione di ogni occorrenza. Il nome libero del PG resta confrontato col copione. Nei titoli si controlla anche il testo successivo al nome. Nessuna nuova lista di parole o eccezioni. Il controllo linguistico non richiede altri delta.

`strati/situazioni.test.ts` e `strati/scheda.test.ts` contengono le prove sintetiche. Aggiornata solo la descrizione dei controlli in §2.6 di `docs/certificazione/progetto-banco.md`.

## Comandi eseguiti

Misura iniziale con `npm run test:cert`, un fork, `CERT_PARTI=40 CERT_PARTE=0`. I due file numeri e scheda sono verdi. Il tempo delle situazioni è la terza misura di numeri, quello di scheda esclude la costruzione.

Misura finale con `npm run test:cert`, un fork, `CERT_PARTI=20 CERT_PARTE=0`. Verdi `numeri.cert.test.ts` (44 test) e `situazioni.cert.test.ts` (18). Sul secondo Ladro `scheda.cert.test.ts` segnalava il campo interno «Psychic Archetype» che `PrintPage4` omette sulle righe di classe. Ripetuto il file dopo aver allineato la visita alle intestazioni effettivamente stampate, 13 test verdi. Una prova unitaria esige la segnalazione se la stessa stringa è visibile.

| PG | Situazioni prima → dopo | Confronti dopo | Senza atteso | Scheda prima → dopo | Testi dopo |
|---|---:|---:|---:|---:|---:|
| rogue-01 | 7,922 → 11,171 s | 8.614 | 47 | 4,751 → 5,008 s | 24.728 |
| rogue-21 | solo dopo | 7.826 | 47 | solo dopo 4,301 s | 22.445 |
| bard-04 | 6,029 → 37,572 s | 19.421 | 51 | 5,275 → 5,354 s | 23.308 |

Sui due PG con riferimento, +34,792 s per situazioni e +0,336 s per scheda. Sono misure locali singole, sensibili alla cache e all'ordine dei PG. Non stimano la durata complessiva della CI. Il costo maggiore è ricostruire i tiri del Bardo per ogni attivazione. Si riusano le statistiche di stampa, una sola finestra per fonte sulle magie prive di tiro e la classificazione dei testi ripetuti. Per contenerlo ancora, distribuire i copioni più costosi fra le parti CI in base ai tempi misurati e profilare la raccolta ripetuta dei modificatori opzionali sullo stesso PG, senza condividere dati fra attivazioni.

Vitest mirato con un fork su `strati/situazioni.test.ts`, `strati/scheda.test.ts`, `atteso.schema.test.ts`, `atteso.test.ts` e `talenti.test.ts`. Verdi 271 test in 29,91 s.

- `npx tsc --noEmit -p tsconfig.json` verde. Nella prima verifica mancavano i tipi del modulo linguistico e il tipo di personalizzazione dell'arma era troppo generico. Risolti con la dichiarazione locale e la personalizzazione letta dalla riga del Colpo.
- `npx eslint` sui nove file TypeScript modificati o nuovi e `git diff --check` verdi.
- test:guardie: esito verde in 655 s con `npm run test:guardie`. Nei tre gruppi previsti dal comando sono passati 113 file e 6.257 test, 35 saltati. Nessun altro comando pesante in contemporanea. Il controllo dei processi è avvenuto con `Get-Process` perché la lettura delle righe di comando via CIM non era disponibile.

Sul Ladro `rogue-01`, con `CERT_PARTI=57 CERT_PARTE=0`, `comandi.cert.test.ts` ha superato 34 test in 439,03 s. Comandi in 316,689 s con 6.832 operazioni, 80 viste e 1.601.624 testi. Pannelli in 54,931 s con 1.576 operazioni, 80 viste e 23.960 testi. Sono tempi assoluti, senza un giro di riferimento del DOM precedente alla modifica.

Al primo passaggio sui comandi c'erano 72 segnalazioni spurie sul titolo con il nome del PG, sul titolo del manuale e sui nomi propri con «Highhelm Mark». Risolte riusando le eccezioni generali dell'audit e separando il nome del PG dal resto del titolo. Nelle situazioni due falsi scarti sulle abilità dipendevano dalla conversione del selettore nel banco. Corretta e coperta con una prova che altera un'altra abilità. Questi scarti intermedi non sono difetti dell'app.

## Checklist

1. **Test rosso prima del fix** — Sì per le tre dimostrazioni dei due buchi. Le prove aggiuntive delle nuove funzioni sono nate insieme alle funzioni.
2. **Stringhe in entrambe le lingue** — N.a. Nessun testo UI aggiunto.
3. **Nomi inglesi nell'interfaccia italiana** — Sì sul campione. Verificati nome misto, termine in frase, atomo grezzo, macro resa, nomi propri e controllo EN.
4. **Slug e `_id`** — N.a. Nessun nuovo registro. Restano i lettori `voceDi` e `getFeatById`.
5. **Livello** — Sì per le letture da 1 a 20. Situazioni sul PG finito come previsto. Nessuna modifica al cambio di livello.
6. **Righe inerti nel pannello situazionale** — No come garanzia universale. Controllati attivazione, unicità, selettori e delta disponibili. L'effetto specifico di ogni riga richiede ancora l'atteso completo.
7. **Dati calcolati non salvati nell'inventario** — N.a. Le misure vivono solo durante la verifica.
8. **Desktop e mobile** — Sì in `happy-dom` per comandi e pannelli del Ladro. Nessun intervento sull'interfaccia.
9. **Doppia applicazione** — Sì nei casi coperti. Si provano +1 mancante e +1 doppio, cumulo dei modificatori opzionali e bonus di stato ai danni, composizione propria e carta suggerita in prove separate.
10. **Corrispondenza del report col codice** — Sì. Riportati il campione, i limiti e i tempi separati.
11. **Regola dal manuale** — Sì. Player Core pp. 400, 406 e 443 per cumulo, danni e Indebolito, p. 370 per Inno Coraggioso. Un bonus di stato dello stesso tipo conta una volta al valore più alto. La penalità alle prove di Forza riguarda anche i danni basati sulla Forza. L'Inno include l'emittente e riguarda i TS solo contro paura. Lette le descrizioni JSON complete di Enfeebled, Clumsy, Stupefied e Courageous Anthem. Nessuna correzione a una regola di gioco. Le prove riguardano il turno con effetto attivo, incluse componenti a zero e CD, senza simulare la scadenza.
12. **Advisor** — N.a. Strumento assente.
13. **Estensione ad altri oggetti** — N.a. Nessuna modifica a contenuti o meccaniche.
14. **Test dell'area** — Sì per le unità dei due strati, schema, atteso, talenti e strati interessati sul campione. Nessun test esistente riscritto.
15. **Strade dello stesso dato** — Sì per i lettori elencati sotto, con i limiti indicati.
16. **Collisioni e doppioni** — Sì per ID di gruppi, carte, opzioni e suggerimenti. Le chiavi delle magie includono fonte, incantesimo e rango, quelle delle parti anche indice e tipo. La cache linguistica conserva la classificazione e ogni visita registra il proprio percorso.

Altri lettori controllati: `readSheet`, `getStrikeRows`, `getStrikeLine`, `getWeaponDamageParts`, `buildWeaponStrikeView`, `getSpellPrintData`, `getSpellcastingStats`, `SpellsPanel`, `buildSpellRollData`, `resolveSpellDamage`, `getMasterStrikeDC`, `getRogueClassDC`, `listOptionalRollModifiers`, `stackOptionalBonus`, `getCharacterActions`, `parseDescriptionBlocks`, piano, stampa e visite del DOM.

## Da ricontrollare nel browser

Nessuna schermata modificata. Nessun CSS toccato.

## Non verificato

- Il giro di tutti i 57 PG spetta al coordinatore in CI. Nessuna suite completa, build, audit autonomo o prova nel browser reale. Ometto `check:delegato` perché comprende `tsc -b` e può usare tre fork, oltre i limiti del brief.
- Le finestre sono verificate sui dati che ricevono. Per le righe senza attacco, danno, cura o altri tiri basta una finestra per fonte. Non si simulano tutti i lanci da oggetti, le scelte alternative della stessa carta, tutte le varianti di azioni o le combinazioni di effetti. Per l'iniziativa senza delta esplicito si rilegge la scheda senza riaprire le finestre.
- I selettori dei modificatori, le regole attive e la corrispondenza fra due lettori non sono un'attestazione indipendente della regola. Un errore comune alle fonti può sfuggire senza delta. Le condizioni multiple congiunte non sono trattate come un singolo tratto. L'analisi linguistica dipende dalla copertura del lessico condiviso.

## Decisioni richieste

Nessuna per questo intervento. Il completamento delle variazioni è lavoro della sessione dell'atteso.

## Candidato strumento

Candidato strumento: campi mancanti nell'atteso → elenco per copione delle chiavi misurate senza valore dichiarato, da consegnare a chi compila le tabelle senza suggerire i valori dell'app.

## Advisor

Nessuna consultazione, strumento assente.

ESITO: situazioni allargato sì, testo IT allargato sì, falsi rossi sul campione 0, difetti veri trovati 0, guardie verdi sì

## Correttivo 1

Base revisionata `031daca65` sul ramo `claude/banco-buchi`. Il resoconto sopra riguarda la prima versione della PR. Nessuna modifica all'app, alle tabelle, alle eccezioni o alla CI.

### Test visti rossi prima del fix

Per R14 ho scollegato temporaneamente entrambe le chiamate a `v.descrizione` in `scheda.ts` (390, 403). Le tre prove «attraversa verificaScheda» hanno fallito sull'assenza del percorso in IT. Ripristinate le chiamate, 7/7 verdi, incluso EN. La prima versione della fixture non aveva abilità, quindi ho ripetuto la prova rossa con la scheda ricalcolata. In `situazioni.test.ts` 25 nuove prove rosse sulla punta, incluse le mutazioni delle sole finestre. Le prove dei nuovi helper C1, B3/C2 e B4 erano rosse per funzione assente.

### Rilievi

I numeri delle prove senza nome del file sono le righe di `src/certificazione/strati/situazioni.test.ts`. I percorsi di codice partono da `src/certificazione/` o dalla sua sottocartella `strati/`.

| Voce | Esito | Prova e percorso |
|---|---|---|
| R1 | Corretto | `situazioni.ts:223–234`, prove 25 e 254 sul Pugno con Des, anche a zero, e sulla mazza con For, per entrambe le condizioni. |
| R2 | Corretto | `tiriSituazioni.ts:194–201, 225–262, 346–362`, prove 38, 178 e 231–252. Rimozione nella sola finestra della precisione, del persistente o dell'Inno. Controllata anche la perdita dell'Inno a monte nel selettore del Colpo. |
| R3 | Corretto | `tiriSituazioni.ts:52–84`, prove 46 e 131. Duplicazione e quattro alterazioni separate di Inno di Raccolta, inclusi ID e origine. |
| R4 | Corretto | `tiriSituazioni.ts:126–129, 363–366`, prova 143. Rimosso solo `critSpecEffect` dal Pugno. L'effetto già disponibile resta tale. |
| R5 | Corretto | `tiriSituazioni.ts:187–190, 280–296`, prova 223. Preparato, dedica e innato danno 6d4 al rango 3. |
| R6 | Corretto | `tiriSituazioni.ts:216–230, 267–280`, prove 231–252. Cura, passi, alternative, persistente assente o con esito cambiato e primo tiro dal testo assente. |
| R7 | Corretto | `tiriSituazioni.ts:379–399`, prova 159. Il d4 da fuoco scompare o raddoppia nella formula, senza cambiare l'etichetta. |
| R8 | Corretto | `situazioni.ts:204–208, 220–274` e `tiriSituazioni.ts:263–265`, prova 267. Due fonti con caratteristiche diverse, Spaventato e Stupefatto. |
| R9 | Corretto con B3 | `atteso.schema.ts:225–236, 259–260, 528–544`, `situazioni.ts:297–303, 335–343, 465`, `numeri.cert.test.ts:514–516`. Prove 54 e 62 con nomi errati, effetto scomparso e due copioni disgiunti. |
| R10 | Corretto | `tiriSituazioni.ts:107–118`, prova 311. Sei selettori, due leciti sul Pugno in mischia con For. |
| R11 | Corretto con B1 | `situazioni.ts:140–159`, prova 281. Volontà contro paura e Percezione contro illusioni nella stessa dichiarazione. |
| R12 | Corretto con B1 | `situazioni.ts:159–165`, `tiriSituazioni.ts:299–324`, prova 297. Percezione extra o già presente. |
| R13 | Corretto | `tiriSituazioni.ts:144–162`, prova 322. Stato e circostanza, arma agile, arma senza tratto e magia. |
| R14 | Corretto | `strati/scheda.test.ts:11–37`, talento posseduto, azione base e azione di abilità attraverso `verificaScheda`, con ripristino in `finally`. |
| B1 | Corretto con R11 e R12 | Prove 281 e 297. Esclusi gli effetti sul bersaglio, incluso il testo di Watch Your Back, e i riferimenti a «you» e «that spell». |
| B2 | Fallimento esplicito | `tiriSituazioni.ts:90–95, 125–141, 374–375`, prova 80. In assenza di delta il cambio dei Colpi o del contributo di classe al danno segnala «caso non gestito». |
| B3 | Corretto con R9 | Prove 54, 62, 74 e 95. `situazioni.ts:103–110, 335–348` rifiuta l'assenza anche da un solo lato e usa le misure complete per «none» e per i delta sull'iniziativa. |
| B4 | Corretto sul campione | `situazioni.ts:90–101`, `numeri.cert.test.ts:584–590`, prova 110. Due cache distinte per modalità e per identità della scheda, ripristino dopo ogni PG. Tempi sotto. |
| C1 | Corretto | `atteso.schema.ts:225–228`, `situazioni.ts:71–80, 352–358`, prova 89. «none» e `{}` dichiarano entrambi l'invarianza anche per una fonte obbligatoria. |
| C2 | Corretto | `situazioni.ts:82–86, 275–285, 336–340`, prova 95 e prova «una condizione senza delta». Portata ed eccezioni descritte sotto. |

### Regole e interpretazione dei danni del Ladro

- **Maldestro e Sovraccarico.** Player Core pp. 167, 442–443. Il correttivo 1 interpretava «Dexterity-based rolls and DCs» di [Clumsy](https://2e.aonprd.com/Conditions.aspx?ID=61) e di `conditions/clumsy.json` come comprensivo dei danni del Ladro. In `class-features/thief.json` il Ladro può «add your Dexterity modifier to the damage roll instead of your Strength modifier» in mischia con un'arma o attacco senz'armi accurato. In `encumbered.json` Sovraccarico concede «Clumsy 1».
- **Riscontro R1 fuori dal campione.** Quella lettura produceva sei scarti sul Pugno del Ladro thief di 1° con Des 18 e For 10. Il banco esigeva −2 con Maldestro e −1 con Sovraccarico su `damage`, `buffDamage` e `statusDamage`. Il correttivo 2 supera questa aspettativa per decisione del coordinatore. La questione interpretativa è documentata sotto.
- **Composizione e spunte.** Player Core pp. 99, 173, 175, 370–371, 409. `bard-weapon-expertise.json` include «or an unarmed attack while one of your compositions is active». Dal livello 11 il critico dei Colpi idonei mostra l'effetto. `precise-debilitations.json` prescrive «an additional 2d6 precision damage» e `bloody-debilitation.json` usa il tipo `bleed`, persistente per definizione. In `watch-your-back.json` il soggetto «that target» vale per entrambe le variazioni. `courageous-anthem.json` limita i TS a «saves against fear effects» e `spell-effect-rallying-anthem.json` indica «a +1 status bonus to AC and saving throws».
- **Magie.** Player Core pp. 297, 335, 349, 366. Il rango dello slot determina il potenziamento. `phantom-pain.json` indica «The damage increases by 2d4 and the persistent damage by 1d4». Al rango 3 sono 6d4 iniziali e 3d4 persistenti al fallimento, compreso quello critico. `vital-beacon.json` specifica «one additional die of Hit Points each time it heals», con quattro pulsanti d10, d8, d6 e d4. In `heal.json` la versione a due azioni aumenta solo la cura del vivente. Per le CD e gli attacchi, `frightened.json` riguarda «all your checks and DCs», `stupefied.json` riguarda «Intelligence-, Wisdom-, and Charisma-based rolls and DCs».
- **Cumulo.** Player Core pp. 400 e 406. Per ogni tipo si sommano il bonus più alto e la penalità peggiore. Le penalità senza tipo si sommano tutte. Un filtro sui tratti dell'arma esclude la magia e le armi prive dei tratti richiesti.

### Portata e limiti

Ogni condizione confronta l'unione delle chiavi delle misure complete. In assenza di delta esplicito, oltre alle penalità previste tutte le altre chiavi devono restare identiche, salvo `spunta:` e `contro:`. Le opzioni possono comparire o sparire e vengono comunque confrontate con le fonti della finestra nello stesso stato. Anche `windowDC` e `windowAttack` rientrano nel confronto. Per l'iniziativa senza dichiarazione esaustiva si confrontano tutte le chiavi ordinarie prima e dopo, tranne l'iniziativa stessa verificata rispetto all'abilità selezionata. Con «none» o un delta esplicito si riaprono anche le finestre.

Alla punta revisionata nessuna tabella usa i delta delle situazioni. Le prove dei delta sono sintetiche. Ho scelto che `situationDeltas` valga per tutti i copioni della classe. Per una situazione facoltativa o una chiave propria del singolo personaggio si usa `situationDeltasByCharacter[id]`, che prevale a parità di nome. I nomi dei PG si verificano sul piano intero, la visita si esige per ogni dichiarazione applicabile al PG nella sua parte. Nessuna parte aspetta i dati di un'altra. Una misura esplicita assente anche da un solo lato dà errore, compreso il caso di zero. Per aggiunte o rimozioni strutturali occorrerà un contratto di presenza. Con B2 si segnala il limite quando cambiano i Colpi o il contributo di classe senza delta.

Altri lettori controllati: `getStrikeLine`, `getWeaponDamageParts`, `getStrikeExistingBonuses`, `getWeaponOptionalModifiers`, `buildWeaponStrikeView`, `getSpellPrintData`, `PreparedSlotGroup`, `SpellsPanel`, `InnateSpellsTab`, `getInnateRowSpell`, `getSpellTextRollFormulas`, `resolveSpellDamage`, `buildSpellRollData`, `processEffectBonuses`, `getCharacterActions`, `verificaScheda`. La verifica misura una singola attivazione, senza trascorrere turni. I produttori condivisi restano un limite per errori identici nei due lettori. La cache temporanea sulle spunte riusa solo il risultato del produttore per lo stesso oggetto PG nella stessa modalità. Ogni finestra viene costruita e confrontata, incluse le magie prive di tiro.

### Comandi e tempi

Stessa parte `CERT_PARTI=20 CERT_PARTE=0`, un fork, prima sulla punta e poi sul correttivo. `npm run test:cert` sui tre file `numeri.cert.test.ts`, `situazioni.cert.test.ts`, `scheda.cert.test.ts`. Verdi 75/75 in entrambe le misure, 210,89 s e 180,34 s complessivi. Tempi in secondi. Le prime due colonne di tempi sono i due intervalli di numeri, la scheda esclude la costruzione.

| PG | Livelli prima → dopo | Copie talenti prima → dopo | Situazioni prima → dopo | Scheda prima → dopo | Confronti situazioni prima → dopo |
|---|---:|---:|---:|---:|---:|
| rogue-01 | 10,840 → 10,794 | 0,584 → 0,580 | 9,865 → 8,429 | 6,961 → 4,494 | 8.614 → 9.646 |
| rogue-21 | 7,358 → 7,290 | 0,550 → 0,540 | 6,074 → 5,964 | 5,809 → 4,044 | 7.826 → 8.415 |
| bard-04 | 8,989 → 9,427 | 0,562 → 0,610 | 25,332 → 9,754 | 5,654 → 4,558 | 19.421 → 51.623 |

Situazioni in 41,271 → 24,147 s (−41,5%), 208 attivazioni, 35.861 → 69.684 confronti, 145 voci senza atteso in entrambi i giri. Scheda con 70.481 letture, numeri con 16.456 confronti. Nessuno scarto sui tre PG. Rilevazioni singole sensibili al carico e alle cache, soprattutto per la scheda il cui codice non è cambiato. Il coordinatore misura il giro completo e decide le parti in CI.

- Vitest mirato con un fork sui due file unitari degli strati e su `atteso.schema`, `atteso`, `talenti`, `eccezioni`. 467/467 verdi in 35,30 s.
- test:guardie: esito verde in 515 s. `npm run test:guardie` con due fork al massimo, da solo. Principale 261 s, audit inclusi nel comando 186 s, isolati 67 s. In tutto 113 file, 6.257 prove superate e 35 saltate. Processi controllati con `Get-Process` per accesso CIM negato.
- `npx eslint` sui sei file TypeScript del diff, `npx tsc --noEmit -p tsconfig.json` e `git diff --check` verdi.
- Dopo il primo giro rosso ho aggiunto due prove viste fallire su perdita dell'Inno nel raccoglitore del Colpo e duplicazione della carta con ID diverso. Anche il testo reale di Watch Your Back e l'assenza delle chiavi delle spunte coi dadi sono stati visti rossi e poi verdi. Per B3 ho distinto le due misure ordinarie nella fixture d'iniziativa e provato «none» anche attraverso `confrontaSituazioni`.

### Checklist del correttivo

1. **Test rosso prima del fix** — Sì, con i dettagli e i limiti indicati sopra. C2 riguarda anche il resoconto.
2. **Stringhe nelle due lingue** — N.a. Nessuna stringa dell'app.
3. **Italiano** — Sì, tre percorsi IT e controlli EN attraverso la scheda.
4. **Slug e ID** — N.a. Nessun nuovo rilevatore. Per le carte si verifica anche l'ID dell'istanza.
5. **Livello** — Sì per i 20 livelli dei copioni. Nessuna modifica alle progressioni.
6. **Righe inerti** — Parziale. Controlli di coerenza e fonti specifiche, mancano i delta indipendenti nelle tabelle.
7. **Inventario** — N.a. Nessuna scrittura di valori derivati.
8. **Desktop e mobile** — N.a. Nessun componente o CSS modificato.
9. **Doppia applicazione** — Sì, prove su carte, dadi extra e cumulo per tipo.
10. **Riscontro del report** — Sì, righe e contatori verificati sul diff e sull'uscita dei test.
11. **Manuale** — Sì, riferimenti e descrizioni sopra. Provata la singola attivazione.
12. **Advisor** — N.a. Strumento assente, nessuna consultazione.
13. **Estensioni a oggetti** — N.a. Nessuna modifica alle regole dell'app.
14. **Test dell'area** — Sì per gli strati e lo schema nei limiti del campione.
15. **Lettori** — Sì, elenco sopra.
16. **Collisioni** — Sì per casi di controllo, fonte, molteplicità dei dadi e cache per scheda.

### Non verificato

Come da brief, nessuna suite completa, build, esecuzione autonoma degli audit o giro intero. Nessun browser da ricontrollare. Omesso `check:delegato` perché `scripts/check-delegato.mjs:159,202` usa `tsc -b` e consente tre fork. Le verifiche richieste sono state lanciate separatamente. Nessun commit, push o cambio di ramo.

ESITO: rilievi chiusi 20 su 20 (rifiutati con prova 0, fallimenti espliciti 1), falsi rossi sul campione 0, guardie verdi sì

## Correttivo 2

Ramo `claude/banco-buchi`, base `541c6db42`. Modifiche locali al banco e alle sue prove. App, dati di gioco, tabelle dell'atteso e registro delle eccezioni invariati.

### Test visti rossi prima del fix

In `strati/situazioni.test.ts` sono fallite le dieci prove dei nove rilievi. Per N1 ho sostituito il punteggio scritto a mano, che il ricalcolo ricostruisce, con una base e un aumento di classe. Ho aggiunto la stirpe umana per avere anche la Velocità ricalcolata. Ripetendo il test mirato sono rimasti esattamente i sei scarti sul Pugno.

### Seguito sulla regola

La lettura ampia di «rolls» includerebbe il danno Des. La lettura adottata dal coordinatore limita Maldestro alle prove e CD, come «checks» nel manuale locale. Foundry usa solo `dex-based` per Maldestro. Per [Indebolito](https://2e.aonprd.com/Conditions.aspx?ID=71) il testo nomina espressamente «Strength-based damage rolls» e `enfeebled.json` aggiunge `str-damage` a `str-based`. In attesa di un chiarimento esplicito sul danno Des, il banco esige l'invarianza per Maldestro e Sovraccarico. La penalità di Indebolito sui danni con Forza resta verificata.

### Rilievi e prove

Percorsi da `src/certificazione/strati/`, salvo lo schema in `src/certificazione/`. Le righe di prova si riferiscono a `situazioni.test.ts`.

| Rilievo | Esito | File e righe | Prova vista rossa e poi verde |
|---|---|---|---|
| R2 | Corretto | `tiriSituazioni.ts:365–406` | 152–168. Il pugnale mantiene la precisione in mischia e perde i 2d6 solo nel lancio. La finestra ha chiave distinta e l'atteso passa per l'arma da lancio. |
| R3 | Corretto | `tiriSituazioni.ts:55–97` | 131–145. Alterazioni separate di valore, tipo e ID dell'aura della Stella Cava su Occultismo e di Overwatch sull'iniziativa. |
| R6 | Corretto, anche fuori piano | `tiriSituazioni.ts:289–295` | 335–364. Campione sintetico con Imposizione delle Mani, 40 PF al livello 8 e 70 al 14. Tolta la cura, sostituita con 42 PF, aggiunta senza talento o sotto livello. Confronto distinto per rango e fonte. |
| R7 | Corretto | `numeri.ts:182–196`, `tiriSituazioni.ts:416–447` | 170–188. Cerbottana da 1 perforante con 1d4 da fuoco. Dado assente, doppio o punto fisso alterato. Anche il tipo della base viene letto. |
| R11 | Corretto | `situazioni.ts:139–173` | 435–453. Inspiring Resilience, pronome isolato, alleati contro paura, PG e bersaglio nei due ordini, bonus condiviso dell'Inno. |
| R12 | Corretto | `tiriSituazioni.ts:383–393`, `situazioni.ts:167–172` | 190–207. Spunta con `all-saves` e `unarmed-attack` nel raccoglitore reale del Pugno. Rosso per la fonte aggiunta, verde se già presente. |
| R13 | Corretto | `tiriSituazioni.ts:157–182` | 209–221. Moneta Valorosa sulla spada e secondo +1 di circostanza generale. Sulla spada il totale resta +1 e +2 è respinto. Pugno e magia ricevono solo il generale. |
| N1 | Corretto secondo la decisione | `situazioni.ts:237–256,284–289` | 28–46 e 389–403. Ladro umano thief di livello 1, For 10 e Des 18, con due attivazioni separate. Sei scarti prima, zero dopo. Provata anche la penalità indebita con Des a zero e Indebolito sulla mazza. |
| N2 | Corretto con fallimento esplicito per plurale ignoto | `situazioni.ts:151–157,176–181`, `atteso.schema.ts:260–262,542–545`, `numeri.cert.test.ts:514–516` | 435–438 e 455–471. `it` escluso, `darkness` conservato, `hexes` ricondotto a `hex`, `unknowns` segnalato. ID numerico di almeno due cifre, classe coerente e appartenenza verificata sul piano intero. |

Al primo passaggio le dieci prove sono diventate verdi. Ho poi visto fallire e corretto due ulteriori prove sull'Inno con la virgola e sui tratti terminanti in s, oltre alle due asserzioni aggiunte alla prova della cerbottana. Per R12 ho spostato la simulazione a monte del filtro dell'arma e riprovato con la finestra effettiva. Le due spie già presenti per i Colpi ora intercettano il costruttore di entrambe le modalità.

### Fonti e limiti

- Player Core pp. 400 e 406–407. Per bonus dello stesso tipo prevale il maggiore. `effect-valorous-coin.json` specifica «+1 circumstance bonus to Strikes and damage rolls with the selected weapon». La prova riguarda il minuto in cui il bonus è attivo. `precise-debilitations.json` dice «an additional 2d6 precision damage from your attacks».
- `effect-the-hollow-star.json` indica «a +1 item bonus to Occultism checks». `effect-overwatch-field.json` indica «a +2 circumstance bonus to initiative rolls» e la dedica richiede iniziativa con Percezione. `inspiring-resilience.json` specifica «Allies within 30 feet of you gain a +1 circumstance bonus to their Will save against the triggering effect».
- Player Core 2 p. 97. `heal-mount.json` indica «10 Hit Points, plus 10 for each heightened rank». La cura ordinaria di `lay-on-hands.json` parte da «The target regains 6 Hit Points» e aumenta di 6 a rango. Il piano attuale non ha Campioni.
- Il parser riconosce le clausole numeriche inglesi e i plurali regolari mediante le chiavi del lessico dei tratti. Se una parola in s non è riconosciuta segnala «plurale non gestito». L'ID `bard-100` è un esempio di formato valido nello schema. Se manca nel piano, il controllo dei delta lo rifiuta con «delta senza copione» prima del confronto dei singoli PG.
- Altri lettori controllati: `getStrikeLine`, `formatDamageInline`, `getWeaponDamageParts`, `getEquippedStrikeItems`, `buildWeaponStrikeViews`, `getWeaponOptionalModifiers`, `processEffectBonuses`, `processEquipmentBonuses`, `processFeatFlatModifiers`, `buildSpellRollData`, `GlobalDiceDisplay` e i confronti di `numeri.cert.test.ts`. Un errore condiviso dai produttori consultati su entrambi i lati può sfuggire. Il confronto riguarda la singola attivazione, senza avanzare i turni.

### Comandi e tempi

- Vitest con un fork su `situazioni.test.ts`, `atteso.schema.test.ts`, `atteso.test.ts`, `talenti.test.ts`, `eccezioni.test.ts`, `sf2BonusFisso.test.ts`, `weaponChoiceEffects.test.ts`, `auraSelfBuffs.test.ts` e `GlobalDiceDisplay.tiriDalTesto.dom.test.tsx`. Verdi 611/611 in 71,54 s, compresa la prova fuori campione del Ladro in 0,334 s.
- `CERT_PARTI=20 CERT_PARTE=0 npm run test:cert`, un fork, sui file `numeri.cert.test.ts`, `situazioni.cert.test.ts` e `scheda.cert.test.ts`. Verdi rispettivamente 44, 18 e 13 prove, 75/75 in 194,85 s (204,24 s incluso il pretest). I dati generati sono rimasti invariati.

| PG | Numeri, livelli (s) | Numeri, copie (s) | Situazioni (s) | Scheda, costruzione (s) | Scheda, lettura (s) | Confronti situazioni | Scarti |
|---|---:|---:|---:|---:|---:|---:|---:|
| rogue-01 | 12,372 | 0,607 | 8,938 | 10,160 | 4,491 | 9.744 | 0 |
| rogue-21 | 8,371 | 0,647 | 6,060 | 7,602 | 4,609 | 8.462 | 0 |
| bard-04 | 10,639 | 0,611 | 10,371 | 8,641 | 4,924 | 54.815 | 0 |

In tutto 16.456 confronti numerici, 208 attivazioni in 25,369 s con 73.021 confronti situazionali e 70.481 letture della scheda. Le voci senza atteso (94 per i numeri, 145 per le situazioni) restano distinte dagli scarti. Il campione non dimostra la copertura del piano intero.

- test:guardie: esito verde. `npm run test:guardie` in 568 s (576,94 s incluso il pretest). Due fork al massimo, principale 310 s, audit inclusi 191 s, isolati 67 s. Su 113 file, 6.257 prove superate e 35 saltate. Prima dell'avvio ho verificato i processi con `Get-Process` per accesso CIM negato.
- `npx eslint` sui cinque file TypeScript modificati in 4,51 s e `npx tsc --noEmit -p tsconfig.json` in 47,06 s sullo stato finale. Entrambi verdi, come `git diff --check`.

### Checklist del correttivo 2

1. **Rosso prima del fix** — Sì, prove e due passaggi descritti sopra.
2. **EN e IT** — N.a. Nessun testo dell'interfaccia aggiunto.
3. **Italiano** — Sì, scheda nelle due lingue e prova DOM dei pulsanti in italiano.
4. **Slug e ID** — Sì, Heal Mount provato con entrambi.
5. **Livello** — Sì, talento conservato al 6°, attivo all'8° e al 14°. I tre copioni attraversano tutti i livelli.
6. **Pannello** — N.a. Nessuna nuova riga. R2 e R12 verificano le opzioni delle finestre.
7. **Inventario** — N.a. Solo letture e dati sintetici.
8. **Desktop e mobile** — N.a. Nessuna modifica ai componenti o al CSS.
9. **Doppia applicazione** — Sì, dado duplicato e secondo bonus dello stesso tipo.
10. **Riscontro del report** — Sì, righe e misure ricontrollate sul diff e sull'uscita dei test.
11. **Manuali** — Sì, riferimenti e descrizioni sopra. Nessuna simulazione del tempo trascorso.
12. **Advisor** — N.a. Strumento non disponibile, nessuna consultazione.
13. **Estensioni** — N.a. Nessuna regola dell'app estesa ad altri oggetti.
14. **Test dell'area** — Sì, nove file mirati e i tre strati sulla parte richiesta.
15. **Lettori** — Sì, elencati nella sezione sulle fonti.
16. **Collisioni** — Sì, chiavi distinte per modalità, istanza, fonte della spunta e cura della cavalcatura.

### Non verificato

Come richiesto, nessuna suite completa, build, esecuzione autonoma degli audit o giro intero del banco. Nessun intervento da ricontrollare nel browser. Ho omesso `check:delegato` perché `scripts/check-delegato.mjs:159,202` usa `tsc -b` e con `--no-tsc` rimane il limite di tre fork. Ho tenuto separati i controlli del brief. Nessun commit, push o cambio ramo.

ESITO: rilievi chiusi 9 su 9 (rifiutati con prova 0, fallimenti espliciti 1), falsi rossi sul campione 0, guardie verdi sì

## Correttivo 3

Ramo `claude/banco-buchi`, base `a4e7da6ed`. Modifiche locali a `src/certificazione/strati/` e a questo report. App, dati, tabelle dell'atteso ed eccezioni invariati.

### Test visti rossi prima del fix

Cinque prove in `situazioni.test.ts` sono fallite sulla base. Il primo giro dopo le correzioni ha superato tutte le 54 prove del file in 24,26 s.

| Rilievo | Prova e risultato prima della correzione | Modifica |
|---|---|---|
| R3 | Mutageno di Argento Vivo minore. Cambiando solo il valore o solo il tipo di `dex-attack` il banco non rilevava scarti. | `tiriSituazioni.ts` verifica ogni selettore mappato destinato ai buff. Restano separati Velocità, danno dei privilegi per arma e danno in mischia di un tipo proprio. |
| R7 | Pugnale con 1d4 da fuoco. Nessuno scarto togliendo o duplicando il dado solo in `thrown.damage`, alterandone il tipo, togliendo l'etichetta o copiando il +2 da mischia. | `tiriSituazioni.ts` confronta entrambe le formule con la rispettiva riga. Per il lancio ricalcola la riga su `asThrownWeapon`. |
| R11 e N3 | Due prove. Per «You and (your) allies» e «You and all allies in the area» mancavano i confronti su Volontà. La descrizione dell'Inno dava zero variazioni e la variante con «your damage rolls» una sola. | `situazioni.ts` riconosce il soggetto condiviso prima di dividere le clausole. Verifica attacco, danno, tre salvezze contro paura e invarianza dei tiri ordinari. |
| R15 | Bardo con cerbottana e pugnale. L'Inno produceva lo scarto spurio `inno/damage:tubo (1 → 0)`. | `numeri.ts` distingue le formule interamente fisse. `situazioni.ts` usa lo stesso insieme di tiri per copertura e delta. Resta il confronto fra riga e finestra anche per il punto fisso. |

### Regole e lettori

- R15. Il [Player Core p. 406](https://2e.aonprd.com/Rules.aspx?ID=2301) distingue l'importo fisso dal tiro e applica i bonus al risultato del tiro. Il [Colpo, p. 418](https://2e.aonprd.com/Actions.aspx?ID=2306) rinvia al danno dell'arma. La [cerbottana, p. 280](https://2e.aonprd.com/Weapons.aspx?ID=424) riporta 1 perforante e il JSON ha `die` vuoto. L'[Inno Coraggioso, p. 370](https://2e.aonprd.com/Spells.aspx?ID=1763) dura un round. La descrizione di `courageous-anthem.json` dice «You and all allies in the area gain a +1 status bonus to attack rolls, damage rolls, and saves against fear effects.» Ne deduco che il +1 ai danni richiede un tiro. La cerbottana ordinaria mantiene 1, il pugnale deve aumentare di 1. Il manuale non espone questo esempio specifico.
- R3. Player Core 2 p. 290, `effect-quicksilver-mutagen-lesser.json` riporta «You gain a +1 item bonus to Acrobatics checks, Stealth checks, Thievery checks, Reflex saves, and Dexterity-based attack rolls». Durata di un minuto.
- R7. Player Core pp. 329 e 406. In `dagger.json` si legge «It can also be thrown». In `enlarge.json` si legge «it gains a +2 status bonus to damage rolls on melee Strikes», come su [Archives of Nethys](https://2e.aonprd.com/Spells.aspx?ID=1514). La prova finale usa Ingrandire di rango 2 al posto del bonus sintetico della prima prova.
- Altri lettori controllati: `processEffectBonuses`, `recalcModifiers`, `getStrikeLine`, `getStrikeDamageSources`, `getWeaponDamageParts`, `buildWeaponStrikeViews`, `resolveWeaponStrike`, `misura`, `misuraSituazione`, `verificaSelettori` e `confrontaSituazioni`.

### Comandi e tempi

- Vitest con un fork, 297/297 in 27,60 s. File `situazioni.test.ts`, `mutagens.test.ts`, `alchemistFixes.test.ts`, `auraSelfBuffs.test.ts`, `enlargeEffect.test.ts`, `sf2BonusFisso.test.ts`, `thrownStrike.test.ts`, `weaponStrikeView.test.ts`, `weaponStrikeView.altroTipo.test.ts` e `bardComposition.test.ts`.
- `CERT_PARTI=20 CERT_PARTE=0 npm run test:cert`, un fork sui file `numeri.cert.test.ts`, `situazioni.cert.test.ts` e `scheda.cert.test.ts`. Verdi rispettivamente 44, 18 e 13 prove, 75/75 in 184,29 s. Dati generati invariati.

| PG | Numeri | Attivazioni | Confronti situazioni | Letture scheda | Scarti |
|---|---:|---:|---:|---:|---:|
| rogue-01 | 4.728 | 68 | 9.744 | 24.728 | 0 |
| rogue-21 | 5.108 | 67 | 8.462 | 22.445 | 0 |
| bard-04 | 6.620 | 73 | 54.815 | 23.308 | 0 |
| Totale | 16.456 | 208 | 73.021 | 70.481 | 0 |

Le voci senza atteso restano 94 nei numeri e 145 nelle situazioni, come nel correttivo 2. Sono conteggiate a parte. Le alterazioni mirate nelle prove fuori campione coprono i casi che questi tre copioni non esercitano.

- test:guardie: esito verde. `npm run test:guardie` in 529 s, con due fork al massimo. Gruppo principale 286 s, audit 180 s, isolati 63 s. In totale 113 file, 6.257 prove superate e 35 saltate. L'audit ha stampato anche avvisi sulla variabile `@weapon.system.damage.dice`. Prima del comando ho controllato i processi Node con `Get-Process` per accesso CIM negato.
- `npx eslint` sui quattro file TypeScript modificati, `npx tsc --noEmit -p tsconfig.json` e `git diff --check` verdi.

### Checklist del correttivo 3

1. **Rosso prima del fix** — Sì, cinque prove alle righe 147, 184, 227, 502 e 515 di `situazioni.test.ts`. Dettagli sopra.
2. **EN e IT** — N.a. Nessun nuovo testo di interfaccia.
3. **Italiano** — Sì, strato scheda nelle due lingue e prove sulle carte dei mutageni.
4. **Slug e ID** — N.a. Nessun rilevatore di talenti o oggetti aggiunto.
5. **Livello** — Sì, i tre copioni attraversano tutti i livelli. Nessuna nuova soglia.
6. **Pannello** — N.a. Nessuna nuova riga. Verificati i TS con e senza spunta.
7. **Inventario** — N.a. Nessuna scrittura sulla scheda salvata.
8. **Desktop e mobile** — N.a. Nessuna modifica visiva.
9. **Doppia applicazione** — Sì, dado duplicato nella sola modalità di lancio e prove esistenti di cumulo per tipo.
10. **Riscontro del report** — Sì, verificati diff, file, conteggi e risultati del campione.
11. **Manuali** — Sì, regole, riferimenti e descrizioni sopra. Le prove misurano il Colpo ordinario durante l'effetto.
12. **Advisor** — N.a. Strumento non disponibile, nessuna consultazione.
13. **Estensioni** — N.a. Nessuna estensione delle regole dell'app.
14. **Test dell'area** — Sì, dieci file mirati e i tre strati richiesti.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, percorso `/lancio` distinto e mutazioni isolate per fonte e per modalità.

### Non verificato e seguito

- Il confronto di R7 usa due percorsi che condividono il calcolo sottostante. Un errore identico nella riga e nella finestra può sfuggire. Il confronto dei dadi verifica quantità e tipi, non il segno di un eventuale dado sottratto.
- Per R11 sono coperte le costruzioni inglesi provate. Restano da valutare soggetti con qualifiche diverse da «in the area». Per R15 una base fissa con dadi aggiuntivi resta fra i tiri. La prova della cerbottana con 1d4 extra verifica la formula, senza combinare quel caso con l'Inno.
- Nessun giro intero del banco, suite completa, build, audit autonomo o QA nel browser. Nessuna modifica da ricontrollare a schermo. Come nel giro precedente ho omesso `check:delegato` perché usa `tsc -b` e il limite di tre fork rimane anche con `--no-tsc` (`scripts/check-delegato.mjs`, righe 159 e 202). Eseguiti separatamente tutti i controlli del brief.
- Nessuna decisione richiesta. Nessun commit, push o cambio di ramo.

ESITO: rilievi chiusi 4 su 4 (rifiutati con prova 0, fallimenti espliciti 0), falsi rossi sul campione 0, guardie verdi sì

## Correttivo 4

Ramo `claude/banco-buchi`, base `d22b4c2f0`. Modifiche locali a quattro file di `src/certificazione/strati/` e a questo report. App, dati, attesi ed eccezioni invariati.

### Test visti rossi prima del fix

Su 12 prove selezionate in `situazioni.test.ts` sono fallite le quattro relative ai rilievi. Le prove dello stesso file sono poi passate tutte e 56.

| Rilievo | Prova sulla base | Verifica del banco corretto |
|---|---|---|
| R7 | Pugnale lanciato con la sola formula cambiata in `1d4 piercing +1d4 fire`. Mancava lo scarto sul dado extra. | `tiriSituazioni.ts` confronta la riga con i gruppi e il modificatore di `parseDiceFormula`. Il tiro perde il secondo d4. Anche il −2 dopo il tipo in `1d4+1d4+2 piercing -2` viene ignorato dal tiro e lo scarto sul fisso viene rilevato. Restano i confronti su quantità, tipi ed etichette in mischia e al lancio. |
| R11 | Con «your Will saves against fear» e «your Perception checks against cold» in entrambi gli ordini il banco contava una spunta e ignorava la seconda mancante. | `situazioni.ts` riconosce il possessivo con la stessa espressione delle prove contro un tratto. Verificati anche Riflessi, Tempra, Furtività e il passaggio a un bonus dei soli alleati. |
| R15 | La misura reale della cerbottana era 1 → 1 contro l'atteso 1 → 2. Il banco accettava il +1 mancante. | Tolto `fixedOnly` da `numeri.ts` e dal filtro di `situazioni.ts`. Il test usa la scheda del Bardo con l'Inno e imposta a 2 il solo danno della cerbottana nel caso positivo. Riportare al valore di base la cerbottana o il pugnale produce uno scarto sulla sola arma interessata. Una sintassi illeggibile produce lo scarto di copertura anche sulla cerbottana. |
| C1 | Con «you and allies within 30 feet» e «you and affected allies» mancava il motivo del salto e rimaneva una richiesta di copertura sui danni. | `situazioni.ts` registra `non giudicato/<soggetto>` tra gli attesi mancanti. La clausola esclusa non genera richieste. Quella successiva sui Riflessi contro fuoco resta verificata. |

### Regola e seguito per l'app

R15 sostituisce la conclusione del correttivo 3. Player Core pp. 280, 370 e 405–406. Al danno a distanza si sommano bonus e penalità. La cerbottana ha base 1 perforante (`blowgun.json`, `dice: 1` e `die` vuoto). L'Inno dura un round. In `courageous-anthem.json` si legge «You and all allies in the area gain a +1 status bonus to attack rolls, damage rolls, and saves against fear effects.» Foundry sposta l'1 nel modificatore in `src/data/module/item/weapon/document.ts` (366), azzera il numero dei dadi e include i modificatori di danno in `src/data/module/system/damage/weapon.ts` (105 e 445). Il Colpo deve quindi passare da 1 a 2.

**Possibile difetto dell'app, fuori dal campione.** Nella prova con Bardo di livello 11, cerbottana e pugnale, attivando la carta dell'Inno il pugnale guadagna 1 e la cerbottana resta a 1. `getWeaponDamageParts` restituisce `null` per la base senza dado e il ramo di `getStrikeDamageSources` usa il solo bonus manuale. Da verificare a parte sulla carta e nella finestra del Colpo. Nessuna correzione all'app.

Altri lettori controllati: `getStrikeLine`, `buildWeaponStrikeViews`, `useDiceRoller`, `parseDiceFormula`, `misura`, `misuraSituazione`, `misuraSpunte`, `cambi`, `controllaEffetto` e `confrontaSituazioni`.

### Comandi e tempi

- Vitest mirato con un fork, 201/201 in 24,17 s. File `situazioni.test.ts`, `rollFrom3DResults.test.ts`, `weaponStrikeView.test.ts`, `weaponStrikeView.altroTipo.test.ts`, `sf2BonusFisso.test.ts`, `bardComposition.test.ts` e `thrownStrike.test.ts`.
- `CERT_PARTI=20 CERT_PARTE=0 npm run test:cert`, un fork sui file `numeri.cert.test.ts`, `situazioni.cert.test.ts` e `scheda.cert.test.ts`. Verdi rispettivamente 44, 18 e 13 prove, 75/75 in 179,55 s. Generazione dei dati invariata.

| PG | Numeri | Attivazioni | Confronti situazioni | Letture scheda | Scarti |
|---|---:|---:|---:|---:|---:|
| rogue-01 | 4.728 | 68 | 9.744 | 24.728 | 0 |
| rogue-21 | 5.108 | 67 | 8.462 | 22.445 | 0 |
| bard-04 | 6.620 | 73 | 54.815 | 23.308 | 0 |
| Totale | 16.456 | 208 | 73.021 | 70.481 | 0 |

Voci senza atteso fuori dal conteggio degli scarti, come nel correttivo 3. Sono 94 per i numeri e 145 per le situazioni. Nessuno dei tre copioni impugna la cerbottana.

- test:guardie: esito verde. `npm run test:guardie` in 534 s con massimo due fork. Gruppo principale 293 s, audit 177 s, isolati 64 s. In tutto 113 file, 6.257 prove superate e 35 saltate. Tra gli avvisi di formula dell'audit compaiono `@actor.conditions.cursebound.value` e `@weapon.system.damage.dice`. Prima del comando ho usato `Get-Process` per accesso CIM negato.
- `npx eslint` sui quattro file TypeScript modificati, `npx tsc --noEmit -p tsconfig.json` e `git diff --check` verdi.

### Checklist del correttivo 4

1. **Rosso prima del fix** — Sì, quattro prove descritte sopra. Le varianti aggiunte dopo il primo rosso (modificatore troncato, altri TS, Furtività e copertura R15) sono state eseguite sul codice corretto.
2. **EN e IT** — N.a. Nessuna stringa dell'interfaccia aggiunta.
3. **Italiano** — Sì, lo strato scheda ha verificato entrambe le lingue.
4. **Slug e ID** — N.a. Nessun nuovo rilevatore di talenti od oggetti.
5. **Livello** — Sì, i tre copioni attraversano tutti i livelli. Nessuna soglia modificata.
6. **Pannello** — N.a. Nessuna riga aggiunta. Le prove distinguono i tiri ordinari dalle spunte.
7. **Inventario** — N.a. Nessuna scrittura di valori derivati.
8. **Desktop e mobile** — N.a. Nessuna modifica visiva.
9. **Doppia applicazione** — Sì, restano le prove di duplicazione del dado e cumulo per tipo.
10. **Riscontro del report** — Sì, esiti distinti tra mutazioni, misure dell'app e campione.
11. **Manuali** — Sì, riferimenti e descrizione dell'Inno sopra. Verificato il Colpo ordinario durante l'effetto.
12. **Advisor** — N.a. Strumento non disponibile, nessuna consultazione.
13. **Estensioni** — N.a. Nessuna regola dell'app modificata.
14. **Test dell'area** — Sì, sette file mirati e i tre strati richiesti.
15. **Lettori** — Sì, elencati sopra.
16. **Collisioni** — Sì, controlli per singola arma, modalità e tratto. Una voce esplicita di C1 sostituisce quella generica quando manca l'atteso.

### Non verificato e seguiti

- Restano fuori il giro completo, la suite completa, la build, gli audit autonomi e il browser. Le guardie comprendono i propri audit e isolati. Come nei giri precedenti, omesso `check:delegato` perché usa `tsc -b` e imposta tre fork anche con `--no-tsc` (`scripts/check-delegato.mjs`, 159 e 202).
- Il controllo R7 osserva i termini interpretati dal parser. Un errore condiviso a monte dalla carta e dalla finestra può ancora sfuggire. C1 fornisce il motivo del mancato giudizio per i soggetti condivisi qualificati con «gain». Nessuna estensione ad altre costruzioni.
- Nessuna decisione richiesta, nessun commit, push o cambio di ramo.

ESITO: rilievi chiusi 4 su 4 (rifiutati con prova 0), falsi rossi sul campione 0, guardie verdi sì
