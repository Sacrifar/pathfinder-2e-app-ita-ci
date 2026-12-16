# Oggetti con incantesimi, lotto 5: consumabili e talismani

## Esito

Fatto. Branch `claude/fix-oggetti-consumabili` da `origin/lavoro/migliorie-6` (`cd7aa28f4`), PR in bozza verso `lavoro/migliorie-6`. Controlli finali al via del coordinatore, sulla base `2f4321006` (con la #713): `tsc -b` pulito, `check:delegato` verde, `test:guardie` verde (audit e isolati compresi).

- Censimento: 31 voci «cast» e 42 «effect», **59 registrate e 14 escluse** col motivo. `pending/consumables.json` e `pending/talismans.json` hanno `max: 0`.
  - Consumabili: 45 registrati, 14 esclusi.
  - Talismani: 14 registrati, nessun escluso.
- Talismani: stato «applicato», un solo cuore incantato o talismano per oggetto, il talismano usato si consuma.
- I tre punti del «Visto di passaggio» della #706: fatti.
- Aggiunto su richiesta del coordinatore: Frammenti Elementali e bulbi si evocano dal selettore, che consuma l'oggetto solo quando la creatura viene aggiunta.
- Secondo giro (dopo `f1315e362`): anche le pergamene di evocazione; bacchette e bastoni controllati (vedi «Pergamene, bacchette e bastoni»).

### Le 14 esclusioni

| Oggetto (nome nei dati) | Motivo |
|---|---|
| Frozen Lava (8: base, Barrowsiege, Blackpeak, Droskar's Crag, Ka, Mhar Massif, Pale Mountain, Sakalayo) | dadi e CD sono dell'oggetto, non di un rango di Palla di Fuoco: il tiro è nelle attivazioni |
| Achaekek's Kiss | veleno: dice solo cosa fa Riposo Pacifico lanciato da altri |
| Anathema Fulu | accompagna un Esilio che lanci tu |
| Bargainer's Instrument | rituale di 1 ora e poi gara di Intrattenimento |
| Void Fragment | dono con effetti passivi |
| Blooming Lotus Seed Pod | Incubo è nominato solo come immunità |
| Rose of Loves Lost | oggetto maledetto che funziona solo se la maledizione è ignota |

Incantesimi nominati ma senza riga propria (`notRows`): Rigenerare della Brace della Fenice (vale una volta sola), Purificare Afflizione della Pesca Celestiale, Mente Nascosta della pozione, Atterraggio Dolce di Piuma di Tempesta e di Snapleaf.

## File e comportamento

- `data/itemSpells/consumables.ts`, `talismans.ts`, i due `pending/*.json`: registro, note IT/EN.
- **Consumabili**: la riga degli Innati ha «Usa e consuma» e toglie un esemplare; l'ultimo lascia l'inventario (`InnateSpellsTab.tsx`). Le righe che evocano fanno eccezione (si usano dal selettore: Gemma, Frammenti, bulbi, pergamene). Seme Antico e Brace della Fenice sono doni: restano, con i loro usi.
- **Gemma Elementale**: niente tasto sulla riga; si usa da Compagni › Aggiungi evocazione, che offre i quattro elementali viventi e consuma la gemma (`summonItemSources.ts`).
- **Talismani** (`utils/spellheartAffix.ts`, `gear/SpellheartAffixSelect.tsx`, `gear/SpellGrantingConfig.tsx`): si applicano dai dettagli dell'oggetto, agli ospiti detti dal loro `usage`. La riga degli Innati c'è solo se applicato e con l'ospite indossato o impugnato. Quelli con incantesimo si consumano da quella riga, gli altri con «Usa il talismano».
- `needsAffixed`: il Soffio di Drago dello Scudetto compare solo con i tre talismani del drago applicati. Senza gli altri due lo Scudetto si consuma con «Usa il talismano».
- **Oggetto con un solo incantesimo** (tutte le categorie): nei dettagli non c'è più il menu «Incantesimo». Scegliendo «-- seleziona --» la riga spariva; una scelta già svuotata nei salvataggi ora vale come non fatta (`SpellGrantingConfig.tsx`, `itemGrantedSpellList.ts`, `recalcSpells.ts`).
- **Frammenti Elementali** di due elementi: due righe di Forma Elementale e due di Evoca Elementale, con l'elemento nel nome. Lo stesso vale per il Tatuaggio Zanna e Artiglio (`itemGrantedSpellList.ts`).
- **Frammenti Elementali e Spirit Bulb che evocano**: la riga di Evoca Elementale (o Evoca Pianta o Fungo) non ha più «Usa e consuma» ma «si usa da Compagni › Aggiungi evocazione». Lì ognuno è una «Fonte» col suo nome (ed elemento), con le creature dell'incantesimo a quel rango; «Evoca» aggiunge la creatura e toglie quell'esemplare. Non contano più come incantesimo libero tra gli «Incantesimi» del selettore, da dove si evocava senza consumare nulla (`itemGrantedSpellList.ts`, `summonSources.ts`, `summonPickerLogic.ts`, `SummonPickerModal.tsx`). La creatura resta quella dell'incantesimo (stesse regole di prima).
- **Pietra runica sciolta**: niente scheda «Opzioni incantesimo».
- **Artiglio di Wyrm**: l'evocazione offre solo draghi metallici. Superiore (rango 7): ottone, rame e bronzo giovani, anche incantatori. Base (rango 5): nessuna creatura, con la spiegazione. Il Maggiore lancia solo l'incantesimo incarnato: niente da evocare. Il Fuso del Wyrm non ha restrizioni nel testo: invariato.
- Guardia del censimento: se l'etichetta di un link nomina un incantesimo che non esiste, vale il nome del link (Pietre di Scambio, «{Dimension Door}» su Translocate).
- Fixture `CT1-mago-consumabili-talismani-L16`; istantanea del danno: solo righe aggiunte (66); `MAPPA-APP.md` e il README delle fixture aggiornati.

### Pergamene, bacchette e bastoni (dopo `f1315e362`)

- **Pergamene di evocazione**: stessa strada dei Frammenti. La riga dice «si usa da Compagni › Aggiungi evocazione»; il selettore la offre come «Fonte» col nome dell'incantesimo («Pergamena di Incantesimo di 1° rango (Evoca Animale)»), non più tra gli «Incantesimi». La vede solo chi può leggerla (incantesimo nella propria lista, o successo di Ingannare un Oggetto Magico). «Evoca» fa quello che faceva «Lancia e consuma»: ne toglie una, azzera il successo di Ingannare per la copia dopo; se nel frattempo non c'è più, nessuna creatura.
- **Modifica agli incantesimi armata**: «Evoca» da un consumabile, dalla Gemma o da una pergamena la consuma, come il tasto della riga. Nel giro precedente Frammenti, bulbi e Gemma l'avevano persa: corretto.
- **Scheda Compagni** (era un difetto grave, anche del giro già in revisione): compariva solo con compagni, talenti o incantesimi di evocazione, mai per un oggetto. Chi evocava solo da un oggetto (guerriero con i Frammenti, mago con la pergamena) veniva mandato a una linguetta che non c'era, e il consumabile non si poteva più usare. Ora `hasCompanionSource` conta anche gli oggetti che quel personaggio può usare (`sheetTabs.ts`, `hasItemSummonSource`).
- **Bacchette**: l'oggetto resta. «Lancia» e poi la creatura, o al contrario: il selettore la offre anche a 0/1. **Sovraccarico**: registrata la prova la bacchetta usciva dalle righe e la creatura di quel lancio non si poteva più aggiungere; ora il selettore la offre fino al riposo.
- **Bastoni**: «Evoca…» sulla riga non dipende dalle cariche (si può lanciare e poi scegliere). Non c'è se il bastone non è preparato o chi lo ha non può lanciare (`no-caster`, `not-on-list`, `rank-too-high`, `trick-*`, `external-no-trick`).
- **Chi non può lanciare non evoca**: vale per bacchette (anche la Bacchetta della Marionetta di Cenere) e cuori incantati (Sigillo del Domatore, Artiglio di Wyrm), la cui riga era già spenta ma che il selettore offriva comunque.
- **Dalla revisione (B1)**: il controllo guarda la riga di quella copia, quindi di due bacchette con una sola ingannata resta quella. La seconda copia di un cuore incantato non ha una riga sua e segue quella dell'oggetto.
- **Oggetto sparito mentre la creatura si carica**: il selettore dice «L'oggetto non è più disponibile.» (The item is no longer available.) invece di «Impossibile caricare la creatura.».
- **Pergamena come «Fonte»**: tiene le note dell'incantesimo (divinità, tradizione) e, per Evoca Elementale, il menu «Elemento» (`SummonPickerModal.tsx`).

Regola (GM Core, p. 263 e voce «talisman»): un talismano funziona solo applicato ad armatura, scudo o arma secondo il suo Usage; serve indossare o impugnare l'ospite; attivato si consuma; con più di un talismano su un oggetto si disattivano tutti.

Frasi delle description implementate:

- Wyrm Claw: «When you summon dragons using the claw, you must choose metallic dragons».
- Elemental Gem: «shatter the gem, casting a 5th-rank Summon Elemental» (il colore decide l'elementale).
- Dragonclaw Scutcheon: il Soffio di Drago richiede anche il cammeo e il trofeo dello stesso drago.
- Peacemaker: si attiva appena dopo aver riposto l'arma a cui è applicato.

## Comandi eseguiti (con risultato)

- Test dell'area (oggetti con incantesimo, forme, evocazioni, linguette Innati e Forma, opzioni dell'oggetto, fixture QA): 99 file, 4079 verdi, 31 saltati.
- Altri test che nominano gli oggetti o le funzioni toccate, più `src/i18n/`: 94 file, 1304 verdi, 3 rossi.
  - `flatCheckTermScan` (mio: «prova piatta» nella nota del Tè del Tempo del Sogno): corretto, verde.
  - `innateSlugResolution` › «Extraplanar Supplication» (2 test): falso rosso per dati generati vecchi nel mio worktree. Rigenerati: 4 verdi su 4.
- `qaFixtures.test.ts` con la fixture nuova: 2930 verdi, 31 saltati. `strikeDamageCaratterizzazione.test.ts`: 4 verdi.
- Dopo le correzioni dell'advisor: area più stampa, ricalcolo, pannello incantesimi, riposo e `src/i18n/`: 162 file, 4647 verdi, 31 saltati, 1 rosso (mio test nuovo con il cammeo sull'ospite sbagliato), corretto e rilanciato; scansioni singole delle guardie (cicli di import, chiusura di avvio, testi italiani, nomi duplicati, idempotenza del ricalcolo) più quel file: 16 file, 157 verdi.
- `npx tsc -b`: pulito. `eslint` sui file toccati: pulito.
- Dopo il consumo dal selettore: area oggetti, evocazioni, linguette, fixture QA, `src/i18n/`, cicli di import, chiusura di avvio, istantanea del danno e `innateSlugResolution`: 120 file, 4324 verdi, 32 saltati, 2 rossi (il vecchio test dei due Frammenti tra gli incantesimi, riscritto sulla regola nuova; un mio confronto sull'apostrofo in HTML), corretti e rilanciati con il file dei consumabili: 54 su 54. `tsc -b` pulito; `eslint` sui file toccati: nessun errore (un avviso di fast refresh in `SummonPickerModal.tsx`, su un export che c'era già).
- Secondo giro: area oggetti, evocazioni, Compagni, incantesimi, bastoni, Ingannare, modifiche armate, stampa, fixture QA, `src/i18n/`, cicli di import e istantanea: 175 file, 4944 verdi, 32 saltati. `tsc -b` pulito; `eslint`: lo stesso avviso di prima, nessun errore.
- Dopo la linguetta Compagni e i quattro punti: la stessa area più linguette della scheda, mobile e ricalcolo: 204 file, 5553 verdi, 32 saltati. `tsc -b` pulito; `eslint`: lo stesso avviso.
- Dopo B1 e il messaggio: evocazioni, oggetti, incantesimi, `src/i18n/`, cicli di import e linguette: 95 file, 1211 verdi. `tsc -b` pulito; `eslint`: lo stesso avviso.
- Controlli finali (base `2f4321006` unita senza conflitti, dati rigenerati con `generate:pf2e-data`): `tsc -b` pulito; `check:delegato --base origin/lavoro/migliorie-6` verde; `test:guardie` (senza `--skip-audit`) al primo giro con 2 rossi, dovuti a questo lotto: `featLevelReaders.audit` (una `getActiveFeats` di troppo in `summonSources.ts`: il filtro di livello è già in `hasFearsomeFamiliar`) e `rawFeatsReads.audit` (riga superata per `SummonPickerModal.tsx`). Corretti senza cambiare comportamento; rilanciati per intero `tsc -b`, `check:delegato` e `test:guardie`: principale 94 file, 5405 verdi, 32 saltati; audit 14 file, 195 verdi, 3 saltati; isolati 3 file, 14 verdi.
- `gameDataModuleScan` come file singolo (config isolata): 2 verdi.
- Suite completa, il resto di `test:isolated`, build: non lanciati.

## Checklist

1. Test rosso prima del fix: sì per le correzioni principali; dichiarati sotto quelli nati col codice.
2. Stringhe in entrambe le lingue: sì (`note`/`noteIt` per ogni oggetto, chiavi nuove in `en.ts` e `it.ts`).
3. Nomi inglesi nell'interfaccia italiana: nessuno nei testi nuovi; provati a schermo sulla fixture.
4. Slug e `_id`: registro per `_id` dell'oggetto; l'inventario salva l'id dell'oggetto.
5. Livello: i ranghi sono quelli dell'oggetto, non dipendono dal livello del personaggio.
6. Pannello situazionale: non toccato.
7. Dati calcolati non salvati: si salvano solo `affixedTo`, la quantità e gli usi.
8. Desktop e mobile: stessi componenti; ricette a 1440 e 375.
9. Doppia applicazione: le righe degli oggetti non entrano in `knownSpells`; una fonte di evocazione con `spellSlug` toglie l'incantesimo libero.
10. Il report dice quello che fa il codice: conteggi presi dai vecchi `pending/*.json`, testi letti dal rendering della fixture.
11. Regole: description di ogni oggetto; GM Core per i talismani.
12. Advisor: sì, prima di dichiarare finito; i rilievi sono corretti (vedi sotto).
13. Estensione a molti oggetti: la guardia legge rango e frequenza dalla description; le eccezioni sono scritte una per una (`noRankInText`, `notRows`, `excluded`). Non c'è un test per ciascuno dei 59.
14. Test dell'area: sì. Riscritte sulla regola nuova: il nome del Frammento (`BattleFormTab.itemSources.dom.test.tsx`, fixture OF1), il testo «ha già un cuore incantato o un talismano», l'oggetto finto di `define.test.ts` (l'Amuleto Amnemonico ora è registrato).
15. Strade dello stesso dato: Innati, stampa, evocazioni, linguetta Forma, dettagli dell'inventario.
16. Collisioni: righe dei due Frammenti distinte per nome; chiavi di consumo per esemplare.

## Test visti rossi prima del fix

- `TalismanAffix.dom.test.tsx`: 6 su 6 prima dell'interfaccia (compresa la pietra runica sciolta).
- `itemSpells.talismans.test.ts`: scritti dopo il codice, poi visti rossi spegnendo il riconoscimento dei talismani (16 su 17).
- `itemSpellConsumed.dom.test.tsx` e Gemma Elementale in `itemSpells.consumables.test.ts`: rossi prima.
- `itemSpells.consumables.test.ts` › «Frammenti Elementali di due elementi»: 2 rossi.
- `summonSources.test.ts` › Artiglio di Wyrm: 1 rosso.
- `TalismanAffix.dom.test.tsx` › Scudetto senza gli altri due e «niente menu Incantesimo»; `itemSpells.consumables.test.ts` › scelta svuotata: 3 rossi.
- `itemSpells.consumables.test.ts` › «consumabili che evocano: si usano dal selettore»: 3 rossi prima della correzione (il quarto, sulle pergamene, fissa il comportamento di prima ed è verde da subito).
- `summonItemUse.test.tsx`: 6 rossi prima della correzione (4 pergamene e modifica armata, bacchetta e bastone per chi non può lanciare); il settimo, i due ordini della bacchetta, verde da subito. Tolto da `itemSpells.consumables.test.ts` il test che fissava le pergamene «come prima».
- Poi, nello stesso file: linguetta Compagni (1 rosso), bacchetta sovraccaricata, note ed elemento della pergamena, Sigillo per chi non è incantatore, bastone non preparato (4 rossi).
- Cambiato il personaggio di alcuni test esistenti, non le asserzioni: i cuori incantati ora stanno su un Druido e la Bacchetta della Marionetta di Cenere su un Mago (`summonSources.test.ts`, `SummonSources.test.tsx`). Prima usavano un personaggio senza classe, che quegli oggetti non può lanciarli.
- Dopo la revisione: 2 rossi (le due bacchette, il messaggio). Il test dei due Sigilli era già verde: impedisce che il confronto per copia lasci passare il secondo.
- Mai visti rossi (nati dopo le registrazioni o col codice): il Frammento nel selettore in `SummonSources.test.tsx`, i test di righe e ranghi dei consumabili, il `check` della fixture CT1, lo Scudetto con tutti e tre, l'Artiglio di Wyrm base in `SummonSources.test.tsx`.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

A 1440 e 375. Fixture **CT1-mago-consumabili-talismani-L16**. Ogni riga parte dalla fixture appena caricata, salvo dove detto.

1. Italiano, Incantesimi › Incantesimi innati, gruppo «Concessi da oggetti»: 9 righe (nome · oggetto · usi · tasto):
   - Invisibilità · Fascia Evanescente · 1/1 · «Usa e consuma»;
   - Artiglio Lacerante · Artiglio di Wyrm (Superiore) · ∞ · «Lancia» (9d6 + 9 sanguinamento persistente);
   - Evoca Drago (7) · Artiglio di Wyrm (Superiore) · 1/1 · «Lancia»;
   - Invisibilità · Pozione di Invisibilità · 2/2 · «Usa e consuma»;
   - Evoca Elementale (5) · Gemma Elementale · 1/1 · «si usa da Compagni › Aggiungi evocazione»;
   - Forma Elementale · Frammento Elementale (Acqua) · «si usa dalla linguetta Forma», ed Evoca Elementale (5) · «si usa da Compagni › Aggiungi evocazione»;
   - le stesse due righe per Frammento Elementale (Fuoco).
   A 375 nessun nome è tagliato e i tasti lunghi non si sovrappongono ai numeri.
2. In inglese le stesse 9 righe: «Use and consume», «used from Pets › Add summon», «used from the Form tab», «Elemental Fragment (Water)» / «(Fire)».
3. «Usa e consuma» sulla Pozione: la riga va a 1/1 e in Equipaggiamento la pozione è una sola. Di nuovo: riga e pozione spariscono.
4. Equipaggiamento › Fascia Evanescente: scheda «Talismano», «Applicato a:» con Niente e Armatura di Cuoio; stato «Applicato: il suo incantesimo è nella linguetta Innati; lanciato, il talismano si consuma.» Nessun menu «Incantesimo».
5. Equipaggiamento › Polvere Spettrale: «Armatura di Cuoio (ha già un cuore incantato o un talismano)» e «Un talismano si attiva solo applicato a un oggetto.»
6. Innati › «Usa e consuma» sulla Fascia: la Fascia sparisce dall'inventario. Equipaggiamento › Polvere Spettrale › applica ad Armatura di Cuoio (ora senza avviso). In Innati compare Invisibilità (4) · Polvere Spettrale · 1/1.
7. Equipaggiamento › Cristallo di Potenza: «Pugnale (non indossata né impugnata)», «Spada Lunga (ha già un cuore incantato o un talismano)», stato «Applicato, ma si attiva solo indossando o impugnando quell'oggetto.», nessun tasto. Impugna il Pugnale: compare «Usa il talismano»; premilo: il Cristallo sparisce dall'inventario.
8. Equipaggiamento › Tremolante (la pietra runica sciolta): nessuna scheda «Opzioni incantesimo».
9. Compagni › «+ Aggiungi evocazione» › Fonte «Artiglio di Wyrm (Superiore)»: 6 creature, Drago d'Ottone (livello 7), di Rame (8), di Bronzo (9), ciascuno anche «Incantatore»; nota «Un Evoca Drago di rango 7: l'artiglio permette solo draghi metallici…».
10. Stessa finestra, Fonte «Gemma Elementale»: 4 creature di livello 5 (Cascata, Frana, Incendio, Turbine Vivente). Scegli Frana Vivente ed «Evoca»: l'evocazione compare e la gemma non è più in Equipaggiamento né in Innati.
11. Linguetta Forma: nel menu degli oggetti ci sono «Frammento Elementale (Acqua)» e «Frammento Elementale (Fuoco)». Assumi la forma con quello di Fuoco: sparisce solo quello; le righe di Acqua restano.
12. Stampa, pagina degli incantesimi, IT ed EN: le righe degli oggetti stanno ciascuna su una linea.
13. Dopo la ricetta 7 (il Pugnale è impugnato e libero): Equipaggiamento › aggiungi dal catalogo «Artiglio di Wyrm» (il base) e applicalo al Pugnale. Compagni › «+ Aggiungi evocazione» › Fonte «Artiglio di Wyrm»: nessuna creatura, «Nessuna creatura disponibile con queste scelte.» e la nota «L'artiglio permette solo draghi metallici, e al rango 5 si arriva al livello 5…» (EN «No creature available for these choices.», «…there is nothing to summon (ask your GM).»).
14. Equipaggiamento: aggiungi «Scudo d'Acciaio» ed equipaggialo; aggiungi «Scudetto Artiglio di Drago» e applicalo allo scudo. Stato «Applicato: attivalo da qui o al tavolo; attivato, si consuma.» con «Usa il talismano»; in Innati nessun Soffio di Drago. Premi il tasto: lo Scudetto sparisce.
15. Equipaggiamento › Pozione di Invisibilità: la scheda «Opzioni incantesimo» ha «Incantesimo concesso» e la nota «1 azione: la bevi.», senza menu a tendina.
16. Compagni › «+ Aggiungi evocazione» › Fonte: «Artiglio di Wyrm (Superiore)», «Gemma Elementale», «Frammento Elementale (Acqua)», «Frammento Elementale (Fuoco)». Scegli quello di Fuoco: «Creature: 17 · livello massimo 5» (da Wisp del Fuoco, livello 0, a Soldato Munsahir, 5; c'è Incendio Vivente), nota «L'oggetto lancia l'incantesimo una volta; la creatura va sostenuta. Evocando, l'oggetto si consuma.» Scegli Incendio Vivente, poi «Annulla»: il Frammento c'è ancora. Riapri, evoca Incendio Vivente: la scheda dell'evocazione compare come Evoca Elementale di rango 5; il Frammento di Fuoco sparisce da Equipaggiamento, Innati e linguetta Forma; quello di Acqua resta. In EN: «Elemental Fragment (Fire)» e «The item casts the spell once; the creature must be sustained. Summoning uses up the item.»
17. CT1 (Mago, può leggerla): Equipaggiamento › aggiungi dal catalogo «Pergamena di Incantesimo di 1° rango», quantità 2, e scegli «Evoca Animale». Innati: riga «Evoca Animale · Pergamena di Incantesimo di 1° rango», 2/2, «si usa da Compagni › Aggiungi evocazione». Compagni › «+ Aggiungi evocazione» › Fonte «Pergamena di Incantesimo di 1° rango (Evoca Animale)»: solo animali, livello massimo -1. «Annulla»: restano 2. Riapri ed evoca: la creatura compare, la riga va a 1/1 e in Equipaggiamento resta una pergamena. Evoca di nuovo: riga, pergamena e Fonte spariscono. In EN «Scroll of 1st-rank Spell (Summon Animal)».
18. Fixture **BP3-ladro-ingannare-oggetti-L5** (non incantatore): aggiungi la stessa pergamena, quantità 2. **Non c'è la linguetta Compagni.** La riga ha «Ingannare un Oggetto Magico: Arcano +11 contro CD 15», «Lancia e consuma» spento e «Ingannare». Premi «Ingannare», poi «Successo»: la riga mostra il rimando e compare la linguetta Compagni; lì «+ Aggiungi evocazione» offre la pergamena. Evoca: resta una pergamena, di nuovo col tasto spento e «Ingannare» (la linguetta resta, c'è la creatura).
19. CT1: aggiungi la «Bacchetta Magica (Incantesimo di 1° Rango)» con «Evoca Animale». Riga 1/1 «Lancia»: premi (0/1), poi Compagni › «+ Aggiungi evocazione»: tra gli «Incantesimi» c'è Evoca Animale. Torna in Innati: «Sovraccarica», poi «Successo: rotta». La riga sparisce, ma in Compagni Evoca Animale c'è ancora. Dopo il riposo lungo non c'è più. Con BP3 e la stessa bacchetta, senza successo di Ingannare: nessuna linguetta Compagni.
20. CT1: aggiungi il «Bastone Animale» e impugnalo. Non preparato: la riga di Evoca Animale non ha «Evoca…». «Prepara»: compare «Evoca…»; resta anche a 0 cariche.
21. CT1: aggiungi una «Pergamena di Incantesimo di 2° rango» con «Evoca Elementale». Compagni › «+ Aggiungi evocazione» › quella Fonte: c'è il menu «Elemento» (parte da «Qualsiasi») e filtra l'elenco. Con il «Frammento Elementale (Fuoco)» come Fonte il menu non c'è.
22. Fixture BP3 o un guerriero: con i soli Frammenti Elementali (scegli l'elemento) la linguetta Compagni **c'è** e da lì si evoca. A 375 la linguetta è raggiungibile.

23. BP3: aggiungi due «Bacchetta della Marionetta di Cenere» e, su una sola riga, «Ingannare» poi «Successo». In Compagni › «+ Aggiungi evocazione» c'è una sola Fonte con quel nome.

I testi delle ricette 1, 2, 4, 5, 6, 7, 9, 16 e 17-19 (righe, tasti, presenza della linguetta e delle fonti) vengono dal rendering delle fixture in un test provvisorio; i passaggi dopo un clic e le ricette 20-23 vengono dai test.

## Non verificato

- Nessuna prova nel browser.
- Dei 59 oggetti la guardia controlla rango e frequenza; bersagli, CD nelle note ed effetti secondari li ho solo letti.
- L'attività «Fissare un talismano» (10 minuti) non è cronometrata: si sceglie l'ospite e basta.
- L'app non controlla il grado di abilità richiesto da alcuni talismani (è scritto nella nota).
- Le munizioni magiche (Pallottola della Fata, Dardo Disintegrante, …) si segnano dalla riga quando si tira: il Colpo non scala le munizioni.

- Un inventario salvato senza `instanceId` con due Frammenti di elementi diversi: il selettore ripiega sull'id del catalogo e potrebbe togliere quello sbagliato (lo stesso ripiego di `itemKey` sulla riga). Provati solo esemplari con `instanceId`.

## Visto di passaggio (fuori ambito, non corretto)

- Oggetti che restano (bacchette, bastoni, oggetti con usi al giorno come Sacco di Gatti o La Stella Cava, ma anche slot e incantesimi innati): l'uso si segna dalla riga, e dal selettore si può evocare senza segnarlo. È il modo in cui l'app tratta ogni evocazione («Lancia» spende, il selettore aggiunge la creatura). Far spendere al selettore sarebbe una regola nuova per tutti, con il sovraccarico delle bacchette da disegnare: da decidere.
- Una Bacchetta della Marionetta di Cenere rotta non ha righe, quindi il controllo «chi non può lanciare non evoca» non la ferma (di una sola copia). Una Freccia Vipera tolta mentre la creatura si carica: la creatura si aggiunge lo stesso, come prima.
- `spellGrantingItems.ts` (circa riga 158, Gate Attenuator): la descrizione italiana dice «Vento di Gusto» per Gust of Wind, che nell'app è «Raffica di Vento».
## Decisioni (opzione consigliata, da confermare)

1. Ospiti dei talismani presi dal `usage`; le bombe mai; un `usage` non riconosciuto vale armatura, scudo o arma. Il Pacificatore funziona con l'arma riposta. Il talismano che si tiene in mano non si applica.
2. Talismani con incantesimo: si consumano dalla riga degli Innati; gli altri con «Usa il talismano» nei dettagli.
3. Attivazione con due incantesimi insieme: una riga sola (il secondo nella nota).
4. Seme Antico e Brace della Fenice non si consumano: sono doni che durano.
5. Munizioni: la riga si usa quando la munizione parte, colpisca o no.
6. Gemma Elementale: si consuma evocando dal selettore.
7. Frammenti e Tatuaggio a scelta: l'elemento o l'animale è nel nome della riga.
8. Artiglio di Wyrm base: non offre creature (nessun drago metallico fino al livello 5); la nota dice di decidere col GM. Con quell'artiglio l'app non permette quindi di evocare nulla: la fonte toglie anche l'Evoca Drago libero.
9. Testi nuovi, nessun termine di gioco nuovo: «Talismano» (Talisman), «Usa il talismano» (Use talisman), «Usa e consuma» (Use and consume), «si usa da Compagni › Aggiungi evocazione» (used from Pets › Add summon), gli stati del talismano, le note degli oggetti e delle evocazioni.
10. Frammenti e bulbi: il consumo passa dal selettore, come per la Gemma (non «evoca dopo aver consumato»). Testo nuovo: «L'oggetto lancia l'incantesimo una volta; la creatura va sostenuta. Evocando, l'oggetto si consuma.» (The item casts the spell once; the creature must be sustained. Summoning uses up the item.)
11. Bacchette e bastoni: la spesa resta sulla riga (l'oggetto non sparisce). Si perdono due ordini: lancio ingannato, «Fine turno», e poi la creatura (bacchetta e bastone); il bastone non si evoca più prima di prepararlo.
12. Nella «Fonte» la pergamena porta il nome dell'incantesimo tra parentesi.
13. Bacchetta sovraccaricata e rotta o distrutta: resta tra le evocazioni fino al riposo (il lancio c'è stato; vale anche dopo la seconda sovraccarica, che non lancia).
14. Confermata dal coordinatore: cuori incantati (Sigillo del Domatore, Artiglio di Wyrm) e Bacchetta della Marionetta di Cenere non evocano più per chi non può lanciarli; per questo ho cambiato il personaggio di alcuni test esistenti.
15. La linguetta Compagni segue quello che si può lanciare: compare dopo un successo di Ingannare e, se non si è evocato nulla, sparisce a «Fine turno».

## Unione con la #707 (armi e difese) e la #708 (innati)

La base `d31de5b83` è unita nel branch.

- Conflitti in `itemGrantedSpellList.ts`, `InnateSpellsTab.tsx`, `spellGrantingItems.ts`, `qaFixtures.ts`, `MAPPA-APP.md`: tenute tutte e due le parti (`inUse`, `pair`, `noRolls`, `focusRankSpellIds` con consumabili, talismani e Frammenti). La mia variabile `copies` è diventata `stack`, perché la #707 ne usa un'altra con quel nome.
- Un errore di tipo dall'unione: `spellheartPassives.ts` non prevedeva gli ospiti scudo e «altro» aggiunti per i talismani; ora lì non danno benefici.
- Istantanea del danno: rispetto alla base solo righe aggiunte, CT1 e le quattro fixture `I3a`…`I3d` della #708, che nel file della base non c'erano.
- Sull'albero unito: `tsc -b` pulito; area più stampa, ricalcolo, `src/i18n/`, cicli di import e istantanea: 175 file, 4817 verdi dopo la rigenerazione dell'istantanea, 32 saltati.

## Unione con la #710 (investiti)

La base `68b4d7653` è unita nel branch. Conflitti in `itemGrantedSpellList.ts` (import), `InnateSpellsTab.tsx` (colonne e tasto della riga) e `types/character.ts` (commento di `affixedTo`): tenute tutte e due le parti (`rankPool` e riga costante con consumabili e rimando al selettore). Sull'albero unito: `tsc -b` pulito; area, stampa, ricalcolo, riposo, pietre eoniche e investiti: 190 file, 5236 verdi, 32 saltati.

## Unione con gli artefatti

La base `71febcc7f` è unita nel branch. Un solo conflitto, in `MAPPA-APP.md` (la stessa riga): tenuti tutti e due i testi. Dati rigenerati, `tsc -b` pulito; oggetti, evocazioni, incantesimi, bastoni, fixture QA, `src/i18n/`, istantanea e cicli di import: 109 file, 4365 verdi, 32 saltati.

## Unione con il quarto giro degli innati

La base `2f7fe7c47` è unita nel branch. Conflitti in `qaFixtures.ts` e `strikeDamage.json` (elenchi: tenute tutte e due le parti). La fixture CT1 aveva lo stesso numero di I4d (930): ora è 932 e il file è rigenerato. Dati rigenerati, `tsc -b` pulito; area più innati, riposo, fixture e istantanea: 144 file, un rosso (il numero doppio), corretto; fixture e istantanea rilanciate: 3043 verdi, 32 saltati.

## Sovrapposizioni

Con la sessione U (#707, armi e difese): `itemSpells/define.ts` (+test), `itemSpells.census.test.ts`, `spellGrantingItems.ts`, `summonItemSources.ts`, `itemGrantedSpellList.ts`, `i18n/en.ts` e `it.ts`, `qaFixtures.ts`, `strikeDamage.json`, `types/character.ts`, la riga di `MAPPA-APP.md`. Solo aggiunte o righe vicine.

Elenco per `--allow`: `src/data/itemSpells/**`, `src/data/itemSpells.census.test.ts`, `src/data/spellGrantingItems.ts`, `src/data/summonItemSources.ts`, `src/types/character.ts`, `src/utils/itemGrantedSpellList.ts`, `src/utils/itemSpells.*.test.ts`, `src/utils/spellheartAffix.ts`, `src/utils/spellheartPassives.ts`, `src/utils/recalcSpells.ts`, `src/utils/summonSources.ts`, `src/utils/summonSources.test.ts`, `src/utils/sheetTabs.ts`, `src/utils/rawFeatsReads.audit.test.ts`, `src/components/desktop/SummonPickerModal.tsx`, `src/components/desktop/summonPickerLogic.ts`, `src/components/desktop/PetsPanel.tsx`, `src/utils/summonItemUse.test.tsx`, `src/components/desktop/SummonSources.test.tsx`, `src/components/desktop/gear/**`, `src/components/desktop/spells/**`, `src/components/desktop/BattleFormTab.itemSources.dom.test.tsx`, `src/i18n/en.ts`, `src/i18n/it.ts`, `src/utils/__fixtures__/**`, `src/utils/__snapshots__/strikeDamage.json`, `scripts/qa/fixtures/**`, `docs/MAPPA-APP.md`, `docs/report/fix-oggetti-consumabili.md`.

## Altri lettori controllati

`getItemGrantedSpellEntries`: `spellListData` (Innati e stampa), `InnateSpellsTab`, `printSpellPage`, `spellsTabVisibility`, `effectSuggestions`, `itemBattleForms`, `itemEffectUse`, `summonSources`. `affixedTo`: `spellheartAffix` (menu e stato), `itemGrantedSpellList` (riga e consumo), `summonSources`. `spellGrant.selectedChoice`: `SpellGrantingConfig`, `itemGrantedSpellList`, `recalcSpells`, `spellPanelStats` (solo l'elemento: invariato). Fonti di evocazione: `PetsPanel`, `SummonPickerModal`.

## Advisor

Sei consultazioni.

1. All'inizio, sul disegno del lotto (talismani sullo stesso `affixedTo` dei cuori, consumo dalla riga).
2. Prima della PR: trovato lo Scudetto che non si poteva consumare e il menu «Incantesimo» che faceva sparire la riga (corretti, con test); chiesti il test e la ricetta dell'Artiglio base, e le scansioni delle guardie come file singoli. Il consumo della Gemma dal selettore era già coperto (`consumeSummonSourceItem` sulla fonte della gemma; il selettore lo chiama per ogni fonte).
3. Prima di correggere Frammenti e bulbi: consumo dal selettore (non dal percorso degli incantesimi, che unisce le fonti per incantesimo e rango); attenzione all'esemplare consumato, all'evocazione gratuita rimasta, ai nomi dei due Frammenti; test su tutti i consumabili che evocano. Seguito.
4. Prima di consegnare: nessun blocco; chiesti stato della PR, descrizione aggiornata, pergamene in testa al messaggio e la riga sugli inventari senza `instanceId`.
5. Prima del secondo giro: pergamene con il controllo e la spesa della riga; bacchette e bastoni non spostare la spesa, ma scrivere i due ordini come test e chiudere solo l'accesso. Seguito.
6. Prima di mandare la punta: chiesti il test della bacchetta sovraccaricata (rosso, corretto) e le ricette lette dal rendering (da lì è emersa la linguetta Compagni mancante), più quattro rilievi minori, corretti.

## Candidato strumento

Candidato strumento: un oggetto che si consuma può farlo da una strada e sparire dall'altra. Per i consumabili che evocano ora c'è il test che li scorre tutti (`itemSpells.consumables.test.ts`); restano fuori i consumabili con una forma di battaglia → lo stesso test per loro. E un controllo che ogni rimando di una riga («si usa da…») porti a una linguetta che c'è: la linguetta Compagni mancante non l'avrebbe vista nessun test.
