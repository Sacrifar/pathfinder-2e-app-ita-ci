# Nomi italiani ufficiali, lotto 4: incantesimi e rituali

Decisione dell'utente: «Allinea tutto». Il nome della wiki italiana del Remaster vince anche su quelli approvati prima. Tratti e termini del personaggio: [nomi-lotto3b.md](nomi-lotto3b.md).

## Esito

Fatto, sul ramo `claude/nomi-lotto4`. 255 incantesimi, trucchetti, focalizzati e rituali hanno il nome nuovo dovunque compaiono: 963 testi in 132 file di dati, circa 600 punti del codice, i test che li citavano. Nessun nome di oggetto è cambiato (lotto 5); i nomi delle creature e delle loro capacità restano.

## File e comportamento

- **Dati** (`src/data/i18n/`): `spells.it.json`, `equipment`, `equipment-combat`, `feats`, `actions`, privilegi, divinità, critici, testi di creature ed evocazioni. Ogni voce è stata confrontata col testo inglese, mai sostituita alla cieca; articoli, preposizioni e accordi sono stati rifatti («lo Charme», «gli effetti di Visione del Vero»).
- **Codice**: `translations.ts`, `itemSpells/*`, `spellGrantingItems*`, `battleForms.ts`, `effectNamesIt.ts`, `classFeatureDescriptionsIt/*`, `heritageDescriptionsIt*`, `classSpecialization*`, `eidolonTemplates.ts`, `weaponRunes.ts`, `armorRunes.ts`, `allyBuffCatalog.ts`, `witchLessons.ts`, `animistApparitions.ts`, i moduli di druido, chierico, campione e ranger, i prerequisiti, le righe delle creature e `it.ts`.
- **Punti che leggono nomi italiani**:
  - `spellHealingLabel.ts` (e `GlobalDiceDisplay`): l'etichetta del tiro evitava «Guarigione: Guarigione». Ora l'incantesimo si chiama Guarire, l'eccezione non serve più ed è tolta: si legge «Guarigione: Guarire».
  - `gmCheatCounteract.ts`: la ricerca del GM trova Dispel Magic sia con «dissolvi magie» sia col vecchio «dissolvi magia».
  - `ClericModal.tsx`: nella Sorgente Divina l'opzione Harmful è «Dannosa», come nelle altre due etichette (prima «Danno», che era il nome dell'incantesimo).
  - `audit/k10Lib.ts`, `k10Matrix.ts`: cercano «Guarire».
- **Rimandi chiusi**: Bane = «Anatema» (il talento «Anatema Eterno» era già giusto), Ancestral Memories = «Ricordi Ancestrali».
- **Schede salvate**: la scheda tiene gli incantesimi per id o slug inglese in ogni posto (repertorio, slot, focalizzati, innati, bacchette, pergamene, bastoni) e le ricerche per nome usano il nome inglese. Nessun nome salvato dipende dall'italiano, quindi `formerItalianItemNames.ts` non ha voci nuove. Due tracce di solo testo, senza migrazione: un bonus preimpostato già aggiunto alla scheda resta scritto «Benedire», e il bonus vale; una pergamena personalizzata creata in italiano (`buildScrollFormValues` in `customItems.ts`) tiene il nome e la descrizione di allora («Pergamena di Dissolvi Magia»), perché è un oggetto che l'utente può modificare e nessun codice cerca l'incantesimo da quel nome. Il meccanismo per id è provato in `nomiIncantesimiPrecedenti.test.ts`; la pergamena è letta nel codice, non provata con una scheda vera.
- **Ordine e ricerca**: l'elenco degli incantesimi trova il nome italiano nuovo e quello inglese (provato). I menu ordinati per nome italiano cambiano ordine da soli («Forma Volante» passa in fondo); i valori salvati sono gli stessi. Chi scrive il nome vecchio («Guarigione») non trova più la voce.

## Guardie

- `glossario-vietati.json`: `incantesimi-nomi-precedenti` (89 forme, anche in minuscolo) e `incantesimi-nomi-precedenti-maiuscole` (102 forme che in minuscolo sono parole comuni). Leggono anche le etichette dei collegamenti e, da ora, i moduli e i componenti.
- `src/data/nomiIncantesimiPrecedenti.test.ts`: le parole sole («Guarigione», «Danno», «Volo»…) non possono stare in corsivo come nome di incantesimo.
- Cinque eccezioni motivate nella whitelist: quattro «incantesimo Status» e il potere «Legame Planare» del Forgiatore di Anime (Planar Bond, non Planar Tether).

- `testoIt.eccezioni.ts`: l'audit a schermo prendeva l'incantesimo «Status (2)» per il bonus di status; eccezione col motivo.

## Correttivo (2026-12-23)

La revisione ha trovato 31 punti, quasi tutti citazioni tradotte a mano («l'armatura lancia ingannare») che la sostituzione per forma esatta non vedeva. Corretti 335 testi dei dati (467 punti in 43 file) e una trentina di scritte nel codice.

- **Rilievi**: 1-30 corretti, 31 dichiarato sopra (pergamena personalizzata). Il 29 usa il nome: l'inglese parla del «mind reading» della sfera, cioè dell'incantesimo che la sfera lancia.
- **Note fuori dal lotto**: corrette. Due scelte:
  - *Scrying*: nella prosa è «scrutamento» («individuazione, rivelazione e scrutamento»); il **tratto** resta «Scrutare», deciso nel lotto 3b e difeso dalla guardia `tratti-nomi-precedenti`.
  - *Dragon Spit*: testo e menu dicono «Raggio di Gelo», l'incantesimo che il talento dà davvero. Col ritocco la regola vale per tutti i link a Ray of Frost (sotto).
- **Sonda dall'inglese** (50.434 testi, 13.267 citazioni di incantesimi): 3.793 righe da guardare prima, 3.459 dopo. Lette le citazioni forti (corsivo, link, vicino a «cast», «spell», «effects of») e, fra le 2.385 più deboli (parole comuni come fly, light, harm), le 310 in contesto di citazione; le altre no. Quindici nomi inglesi vecchi che la tabella degli alias non conosce («true seeing», «planar ally», «phantom steed»…) sono stati cercati a parte: cinque testi corretti.
- **Sonda sugli accordi** (264.717 testi e righe, 20.770 nomi): 54 casi, 20 veri e corretti, gli altri falsi («di nuovo…», «la tua aura… è attiva»). Per 45 nomi il genere non si ricava dal testo e la sonda non giudica.
- **Lasciati**: parole comuni (luce, nebbia, paura, «volare» verbo), danni da spargimento di acido, capacità di creature con lo stesso nome, azioni omonime (Comandare Animali, Individuare il Magico), aure magiche generiche, il testo di un incantesimo che descrive se stesso («muro prismatico», «scambio mentale»). Nei testi delle creature Cone of Cold, Acid Arrow e Ray of Frost restano «Tormenta Urlante», «Stretta Acida» e «Congelamento», come li mostra la scheda del mostro.
- **Guardia**: `incantesimi-citazioni-precedenti` (52 forme trovate, 118 volte, nei testi di 93905ed09; 0 ora) e `incantesimi-accordo` (13 participi al maschile prima, 0 ora). Restano fuori le forme che sono anche frasi comuni o nomi di altro: «libertà di movimento», «forma gassosa», «forma aerea», «armatura magica», «artigli di drago».

### Ritocco (2026-12-23)

- Dieci testi corretti: otto nomi di incantesimo in minuscolo («come con Camminare sull'Acqua», «un Colpo di Fiamma erompe»…), «pelle di pietra» → «Resilienza della Montagna» in Shatter Glass, «Servitore Invisibile» → «Servitore Fantasmatico» nel Palanquin of Night.
- **Ray of Frost** si legge «Raggio di Gelo» in ogni link di talenti e oggetti (anche Rampaging Form e i Bastoni Boreali superiore e maggiore), «Congelamento» solo nelle creature, dove l'app lo sostituisce con Frostbite. Sostituisce la regola del PR #525.
- **Mighty Wings non è cambiato**: la verifica proponeva «Raffica di Artigli», ma «Artigli di Drago» è una decisione dell'utente (2026-12-08, `fix-etichette-link-incantesimi.md`): Raffica di Artigli non dà artigli.
- «Un muro di forza» resta minuscolo in cinque testi: l'inglese dice «a wall of force» come cosa, con l'articolo e senza corsivo.
- **Guardia sulle etichette** (`nomiIncantesimiNelleDescrizioni.test.ts`): ogni link a un incantesimo si legge come nell'app, con le sostituzioni di `monsterSpellNames.ts` nelle creature; vale anche per i link senza etichetta o che non portano a nulla. Due eccezioni motivate: il plurale «Servitori Fantasma» e Mighty Wings. Tolta l'eccezione, Mighty Wings è rosso.
- `incantesimi-accordo` non segnala più «un incantesimo innato Traslocazione, intensificato».

## Comandi eseguiti

Correttivo, uno alla volta sul PC: guardie dei testi (`src/i18n`, `src/data/i18n`), 122 file di test che leggono i file toccati, audit `testoIt`, `tsc -b` ed eslint sui 22 file di codice, `test:guardie` per intero (639 s): verdi. Rossi incontrati e chiusi: «Status» in un testo di creatura (eccezione nella whitelist), un conteggio di «scrutare» in minuscolo, sei testi di creature e quattro link in cui avevo rimesso per errore il nome vecchio (tornati com'erano).

Primo giro, uno alla volta, sul PC.

- `npx tsc -b`: verde.
- `npx eslint` sui file toccati: 0 errori, 3 avvisi `react-refresh` in `GlobalDiceDisplay.tsx`, su righe non cambiate.
- Test cambiati, accanto al codice toccato, dei testi e che citano un nome vecchio: 422 file. I 14 rossi incontrati sono corretti e rilanciati verdi.
- test:guardie: 590 s, un rosso su circa 6300 test (`testoIt.audit.test.ts`, l'incantesimo Status, vedi sopra). Corretta l'eccezione, ho rilanciato quel file con `testoItLib` e `k10Matrix`: 86 verdi, 3 saltati. Il giro intero delle guardie non è stato rifatto.
- `check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/,docs/"`: esito rosso solo per eslint e test dei file cambiati, che non partono («La riga di comando è troppo lunga»: 325 file di test in un comando, limite di Windows). Le altre voci sono verdi; quelle due sono coperte dai lanci a gruppi qui sopra.

## Test visti rossi prima del fix

- Guardia sui testi di prima: 425 e 448 violazioni per le due regole, 163 corsivi di una parola. Sui testi di ora: una (l'eccezione del Forgiatore di Anime), più due capacità di creatura omonime che la guardia non guarda (Sputo di Cammello, Esplosione Sonora).
- `nomiIncantesimiNelleDescrizioni.test.ts` › «Benedizione, Anatema e Riarsura…»: rosso, due descrizioni chiamavano ancora se stesse «Flagello» e «Inaridire». Corrette.
- `formeTestiIt.test.ts` › «nomi di incantesimo in corsivo sempre con le maiuscole»: rosso su «visione del vero». Da lì una ricerca su tutti i testi: altri nove con il nome in minuscolo, corretti.
- `glossarioVietati.test.ts`: la ricerca nel codice ha trovato «Lampo Abbagliante» nel modale del Taumaturgo e «Raggio di Luna» fra i Colpi delle forme. Corretti.
- La prova delle schede salvate non è mai stata rossa sul comportamento: il meccanismo per id era già giusto, il test lo fissa.

## Scelte da confermare all'utente

Il testo dell'app usa già la forma indicata.

1. **Sei nomi nostri spostati**, perché il loro è diventato quello ufficiale di un altro incantesimo: Benediction = «Benedizione Protettiva», Parch = «Riarsura», Combustion = «Combustione Duratura», Imprint Message = «Messaggio Impresso», Soft Landing = «Atterraggio Soffice», Thunderous Strike = «Colpo Fragoroso».
2. **Nomi della wiki lontani dall'inglese**, presi com'erano: Crisis of Faith = «Crisi Mistica», Scramble Body = «Malanno», Antlion Trap = «Trappola della Formica», Truespeech = «Lingua Primeva», Environmental Endurance = «Resistenza Elementale», Falling Stars = «Sciame di Meteore», Breathe Fire = «Respirare Fuoco», Never Mind = «Demenza», Trickster's Twin = «Gemello dell'Incantatore».
3. **Talento e incantesimo ora diversi**: talento «Rovo del Ranger» e incantesimo «Rovi del Ranger»; talento «Curare Animale» e incantesimo «Guarire Animale».
4. **Stesso nome per cose diverse**: Individuare, Saltare, Riparare, Volare, Scrutare, Status, Anatema, Esecuzione, Furia della Tempesta sono anche azioni, tratti, termini o talenti.
5. **Phantasmal Minion**: l'incantesimo è «Servitore Fantasma», la creatura evocata resta «Servitore Fantasmatico».
6. **Runa Bane** resta «Flagello» fino al lotto 5, mentre l'incantesimo è «Anatema».
7. **«Dannosa»** nella Sorgente Divina del Chierico.
8. **Ricerca col nome vecchio**: oggi non trova nulla. Si può far riconoscere anche i nomi di prima.

## Nomi più lunghi di prima (da guardare nel QA)

104 nomi si allungano. I casi da provare in pulsanti, elenchi e stampa, con i caratteri totali: Individuazione dello Scrutamento (32), Incantamento Interdisciplinare (30), Controllare Tempo Atmosferico (29), Allucinazione Catastrofica (26), Interdizione alla Minaccia (26), Individuazione del Veleno (25), Artiglio da Sventramento (24), Gemello dell'Incantatore (24), Depositario della Magia (23), Abbondanza della Natura (23), Benedizione Protettiva (22), Sovraccarico dell'Arma (22), Combustione Duratura (20), Incubo del Risveglio (20). Nell'app c'erano già 43 nomi da 30 caratteri in su, contando questi.

## Da ricontrollare nel browser

A 1440 e a 375: linguetta Incantesimi (elenco, slot, focalizzati, rituali), pannello dei tiri con «Guarigione: Guarire», linguetta Forma, Sorgente Divina del Chierico, modale del Taumaturgo, configurazione di bacchette e pergamene, pagina 4 della stampa con i nomi lunghi.

## Non verificato

- Suite completa, banco, `*.cert.test.ts`, audit pesanti: li lancia il coordinatore.
- Nessuna prova nel browser: le larghezze sono solo contate in caratteri.
- La wiki non è stata aperta: valgono gli elenchi salvati.
- I circa 1500 incantesimi che la wiki non elenca non hanno una fonte ufficiale e tengono il nome di prima.

## Visto e non toccato

- `EsotericPolymathModal.tsx`: la ricerca guarda solo il nome inglese, anche con l'app in italiano. `HeritageSpellModal.tsx` ordina per nome inglese. Erano così prima del lotto.

## Checklist

1. Test rosso prima del fix: sì, vedi sopra; dichiarato l'unico che non lo è stato.
2. Stringhe in entrambe le lingue: sì, nessuna stringa nuova; cambiano solo valori italiani.
3. Nomi inglesi nell'interfaccia italiana: sì, «Charme» e «Status» sono i nomi della wiki.
4. Slug e `_id`: sì, la scheda salvata è provata con entrambi.
5. Livello: n.a., nessuna regola cambia.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: gli stessi dati servono entrambe; da guardare nel QA.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi presi dagli script e dal diff.
11. Regola dal manuale: n.a., solo nomi; fonte: elenchi salvati della wiki.
12. Giro di critica: sì; ha trovato le citazioni in minuscolo, i due nomi rimasti nel codice e quattro nomi delle evocazioni persi rilanciando lo script, rimessi.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, tutti i test (non audit, non cert) che citano un nome vecchio o stanno accanto al codice toccato.
15. Tutte le strade dello stesso dato: sì, nome in elenco, tiro, stampa, testo, collegamento, forma da battaglia, righe delle creature.
16. Collisioni e doppioni: sì, sei nomi spostati; resta un solo doppione voluto, «Luce Rivelatrice» (Faerie Fire e Revealing Light).

## Abbinamento

- Fonte: gli elenchi salvati della wiki (507 incantesimi, trucchetti e focalizzati, 19 rituali). Abbinati per nome inglese esatto, con grado e testo controllati nei casi dubbi.
- 526 nomi della wiki: 275 erano già uguali ai nostri, 2 (Counter Performance, Courageous Anthem) erano già giusti in `translations.ts`, 249 cambiano.
- 6 nomi nostri senza fonte si spostano perché il loro nome di oggi diventa quello ufficiale di un altro incantesimo.
- Totale: 255 nomi nuovi. I circa 1500 incantesimi che la wiki non elenca tengono il nome di oggi.

## Tabella

Fonte: **W** elenco degli incantesimi della wiki, **R** elenco dei rituali, **N** nome nostro (collisione).

| Inglese | Oggi | Nuovo | Grado | Fonte |
|---|---|---|---|---|
| Acid Grip | Presa Acida | Stretta Acida | 2° | W |
| Aerial Form | Forma Aerea | Forma Volante | 4° | W |
| Ancestral Memories | Memorie Ancestrali | Ricordi Ancestrali | foc. | W |
| Animal Feature | Tratto Animale | Aspetto Animalesco | foc. | W |
| Animal Form | Forma Animale | Forma di Animale | 2° | W |
| Animal Messenger | Messaggero Animale | Animale Messaggero | 2° | W |
| Animate Object | Animare Oggetto | Animare Oggetti | rituale | R |
| Ant Haul | Trasporto da Formica | Carico della Formica | 1° | W |
| Antlion Trap | Trappola della Formica Leone | Trappola della Formica | 3° | W |
| Appearance of Wealth | Apparenza di Ricchezza | Impressione di Ricchezza | foc. | W |
| Aqueous Orb | Sfera Acquosa | Globo d'Acqua | 3° | W |
| Arctic Rift | Fenditura Artica | Spaccatura Artica | 8° | W |
| Artistic Flourish | Svolazzo Artistico | Abbellimento Artistico | foc. | W |
| Athletic Rush | Slancio Atletico | Scatto Atletico | foc. | W |
| Augury | Auspicio | Presagio | 2° | W |
| Bane | Flagello | Anatema | 1° | W |
| Benediction | Benedizione | Benedizione Protettiva | 1° | N |
| Bind Undead | Legare Non Morti | Legare Non Morto | 3° | W |
| Binding Circle | Cerchio Vincolante | Circolo Vincolante | rituale | R |
| Bless | Benedire | Benedizione | 1° | W |
| Blight | Corruzione | Inaridire | rituale | R |
| Blur | Offuscamento | Sfocatura | 2° | W |
| Breathe Fire | Soffiare Fuoco | Respirare Fuoco | 1° | W |
| Call Spirit | Chiamare lo Spirito | Richiamare Spirito | rituale | R |
| Camel Spit | Sputo di Cammello | Sputo del Cammello | 1° | W |
| Canopy Crawler | Strisciatore del Baldacchino | Scalatore delle Chiome | foc. | W |
| Canticle of Everlasting Grief | Cantico del Dolore Eterno | Cantico del Lutto Perenne | 8° | W |
| Captivating Adoration | Adorazione Affascinante | Adorazione Accattivante | foc. | W |
| Caustic Blast | Esplosione Caustica | Scoppio Caustico | trucc. | W |
| Chain Lightning | Fulmine a Catena | Catena di Fulmini | 6° | W |
| Charm | Ammaliamento | Charme | 1° | W |
| Charming Push | Spinta Ammaliante | Fascinazione Improvvisa | foc. | W |
| Charming Touch | Tocco Ammaliante | Tocco Affascinante | foc. | W |
| Clear Mind | Mente Lucida | Svuotare la Mente | 2° | W |
| Clinging Ice | Ghiaccio Aderente | Ghiaccio Rampicante | trucc. | W |
| Cloak of Shadow | Mantello d'Ombra | Manto d'Ombra | foc. | W |
| Combustion | Combustione | Combustione Duratura | foc. | N |
| Commanding Lash | Frustata di Comando | Comando Sferzante | foc. | W |
| Community Restoration | Restauro Comunitario | Ristoro Comunitario | foc. | W |
| Competitive Edge | Vantaggio Competitivo | Competizione Estrema | foc. | W |
| Confusing Cry | Grido Confondente | Urlo Confondente | 5° | W |
| Control Water | Controllare l'Acqua | Controllare Acqua | 5° | W |
| Control Weather | Controllare il Meteo | Controllare Tempo Atmosferico | rituale | R |
| Cozy Cabin | Baita Accogliente | Capanna Accogliente | 3° | W |
| Creative Splash | Schizzo Creativo | Diluvio Creativo | foc. | W |
| Crisis of Faith | Crisi di Fede | Crisi Mistica | 3° | W |
| Croak Voice | Voce Gracchiante | Voce Gracidante | 3° | W |
| Daze | Stordimento | Frastornare | trucc. | W |
| Dazzling Flash | Lampo Abbagliante | Bagliore Accecante | foc. | W |
| Death's Call | Richiamo della Morte | Chiamata di Morte | foc. | W |
| Deceiver's Cloak | Mantello dell'Ingannatore | Manto dell'Imbroglione | foc. | W |
| Delusional Pride | Orgoglio Illusorio | Orgoglio Delirante | foc. | W |
| Desiccate | Disseccare | Avvizzimento | 8° | W |
| Detect Poison | Individuare Veleno | Individuazione del Veleno | 1° | W |
| Detect Scrying | Individuare Scrutamento | Individuazione dello Scrutamento | 4° | W |
| Detonate Magic | Detonare la Magia | Detonazione Magica | 9° | W |
| Discern Secrets | Scoprire i Segreti | Rivela Segreti | trucc. | W |
| Disguise Magic | Mascherare la Magia | Mascherare Magia | 1° | W |
| Disintegrate | Disintegrare | Disintegrazione | 6° | W |
| Dispel Magic | Dissolvi Magia | Dissolvi Magie | 2° | W |
| Divine Decree | Decreto Divino | Sentenza Divina | 7° | W |
| Divine Wrath | Ira Divina | Collera Divina | 4° | W |
| Dizzying Colors | Colori Stordenti | Colori Frastornanti | 1° | W |
| Downpour | Acquazzone | Nubifragio | foc. | W |
| Dreaming Potential | Potenziale Onirico | Sognare Potenziale | 5° | W |
| Duplicate Foe | Duplicare il Nemico | Duplicare Nemico | 7° | W |
| Earthbind | Legare alla Terra | Legato a Terra | 3° | W |
| Earthworks | Opere di Terra | Barriere di Terra | foc. | W |
| Eclipse Burst | Esplosione dell'Eclissi | Esplosione Oscurante | 7° | W |
| Embed Message | Incorporare Messaggio | Imprimere Messaggio | 2° | W |
| Enduring Might | Potenza Duratura | Resistenza Duratura | foc. | W |
| Entangling Flora | Flora Intricante | Flora Intralciante | 2° | W |
| Enthrall | Soggiogare | Estasiare | 3° | W |
| Environmental Endurance | Resistenza Ambientale | Resistenza Elementale | 2° | W |
| Ephemeral Tracking | Tracciamento Effimero | Tracce Evanescenti | foc. | W |
| Eradicate Undeath | Sradicare la Non Morte | Sradicare Non Morti | foc. | W |
| Execute | Giustiziare | Esecuzione | 7° | W |
| Fabricated Truth | Verità Fabbricata | Verità Fittizia | 10° | W |
| Falling Stars | Stelle Cadenti | Sciame di Meteore | 9° | W |
| False Vitality | Falsa Vitalità | Vitalità Falsa | 2° | W |
| Feet to Fins | Piedi in Pinne | Piedi Pinnati | 3° | W |
| Fiery Body | Corpo Fiammeggiante | Corpo Infuocato | 7° | W |
| Figment | Parvenza | Figmento | trucc. | W |
| Flame Barrier | Barriera di Fiamme | Barriera Infuocata | foc. | W |
| Fly | Volo | Volare | 4° | W |
| Foraging Friends | Amici Raccoglitori | Amichetti Foraggiatori | 1° | W |
| Forbidding Ward | Protezione Proibitiva | Interdizione alla Minaccia | trucc. | W |
| Force Barrage | Sbarramento di Forza | Raffica di Forza | 1° | W |
| Foresight | Preveggenza | Previsione | 9° | W |
| Fortify Summoning | Rafforzare l'Evocazione | Fortificare Evocazione | foc. | W |
| Freeze Time | Tempo Congelato | Congelare il Tempo | 10° | W |
| Frostbite | Morso Gelido | Congelamento | trucc. | W |
| Geas | Geas | Costrizione | rituale | R |
| Gentle Landing | Atterraggio Dolce | Atterraggio Morbido | 1° | W |
| Ghostly Carrier | Portatore Spettrale | Portatore Fantasma | 2° | W |
| Glimpse the Truth | Scorgere la Verità | Intravedere Verità | foc. | W |
| Goblin Pox | Vaiolo dei Goblin | Peste del Goblin | 1° | W |
| Gouging Claw | Artiglio Lacerante | Artiglio da Sventramento | trucc. | W |
| Grease | Untuosità | Unto | 1° | W |
| Grim Tendrils | Viticci Funesti | Rampicanti Macabri | 1° | W |
| Gust of Wind | Raffica di Vento | Folata di Vento | 1° | W |
| Harm | Danno | Ferire | 1° | W |
| Heal | Guarigione | Guarire | 1° | W |
| Heal Animal | Guarigione Animale | Guarire Animale | foc. | W |
| Hidden Mind | Mente Nascosta | Mente Celata | 8° | W |
| Hidebound | Ostinazione | Pelle Dura | 2° | W |
| Honeyed Words | Parole Melate | Parole al Miele | 4° | W |
| Howling Blizzard | Bufera Ululante | Tormenta Urlante | 5° | W |
| Hunter's Vision | Visione del Cacciatore | Vista del Cacciatore | foc. | W |
| Hurtling Stone | Pietra Scagliata | Pietra Sfrecciante | foc. | W |
| Hydraulic Torrent | Torrente Idraulico | Torrente Impetuoso | 4° | W |
| Ignite Ambition | Accendere l'Ambizione | Accendere Ambizione | foc. | W |
| Ignition | Accensione | Combustione | trucc. | W |
| Illusory Disguise | Travestimento Illusorio | Camuffamento Illusorio | 1° | W |
| Imitate Fauna | Imitare la Fauna | Imitare Fauna | foc. | W |
| Impaling Spike | Punta Trafiggente | Spuntone Impalante | 5° | W |
| Imprint Message | Imprimere Messaggio | Messaggio Impresso | 1° | N |
| Interdisciplinary Incantation | Incantesimo Interdisciplinare | Incantamento Interdisciplinare | foc. | W |
| Invoke Spirits | Invocare gli Spiriti | Invocare Spiriti | 5° | W |
| Item Facade | Facciata dell'Oggetto | Oggetto Falsificato | 1° | W |
| Jump | Salto | Saltare | 1° | W |
| Knock | Scasso | Scassinare | 2° | W |
| Laughing Fit | Accesso di Risa | Scoppio di Risa | 2° | W |
| Life Boost | Impulso Vitale | Potenziamento Vitale | foc. | W |
| Liminal Doorway | Porta Liminale | Varco Liminale | 4° | W |
| Localized Quake | Sisma Localizzato | Terremoto Localizzato | foc. | W |
| Luring Wail | Lamento Ammaliante | Lamento Adescante | 4° | W |
| Magic's Vessel | Vaso della Magia | Depositario della Magia | foc. | W |
| Malicious Shadow | Ombra Malvagia | Ombra Maligna | foc. | W |
| Malignant Sustenance | Sostentamento Maligno | Sostentamento Malevolo | foc. | W |
| Mask of Terror | Maschera del Terrore | Maschera di Terrore | 7° | W |
| Mending | Riparazione | Riparare | 1° | W |
| Metamorphosis | Metamorfosi | Trasfigurazione | 9° | W |
| Mind Reading | Lettura della Mente | Leggere nella Mente | 3° | W |
| Mindlink | Legame Mentale | Connessione Mentale | 1° | W |
| Mislead | Ingannare | Fuorviare | 6° | W |
| Moment of Renewal | Momento di Rinnovamento | Momento di Risanamento | 8° | W |
| Monstrosity Form | Forma Mostruosa | Forma di Mostruosità | 8° | W |
| Moonbeam | Raggio di Luna | Raggio Lunare | foc. | W |
| Mycological Malady | Malattia Micologica | Malattia Micotica | foc. | W |
| Mystic Beacon | Faro Mistico | Segnale Mistico | foc. | W |
| Nature Incarnate | Natura Incarnata | Incarnare Natura | 10° | W |
| Nature's Bounty | Dono della Natura | Abbondanza della Natura | foc. | W |
| Needle of Vengeance | Ago della Vendetta | Ago di Vendetta | foc. | W |
| Never Mind | Lascia Perdere | Demenza | 6° | W |
| Noise Blast | Esplosione Sonora | Frastuono | 2° | W |
| Nudge Fate | Spingere il Destino | Spintarella al Destino | trucc. | W |
| One with Plants | Unione con le Piante | Unione Vegetale | 2° | W |
| Outcast's Curse | Maledizione dell'Emarginato | Maledizione del Reietto | 4° | W |
| Overstuff | Strabordare | Pancia Piena | foc. | W |
| Overwhelming Presence | Presenza Travolgente | Presenza Soverchiante | 9° | W |
| Pack Breaker | Rompi Branco | Spacca Branco | foc. | W |
| Parch | Inaridire | Riarsura | foc. | N |
| Personal Blizzard | Bufera Personale | Tormenta Personale | foc. | W |
| Pest Form | Forma di Parassita | Forma Minuscola | 1° | W |
| Pet Cache | Nascondiglio per Animali | Nascondiglio del Famiglio | 1° | W |
| Phantasmal Calamity | Calamità Fantasmatica | Allucinazione Catastrofica | 6° | W |
| Phantasmal Minion | Servitore Fantasmatico | Servitore Fantasma | 1° | W |
| Phase Familiar | Famiglio Sfasato | Famiglio in Fase | foc. | W |
| Pinpoint | Puntare | Individuare | 8° | W |
| Planar Tether | Legame Planare | Ancora Planare | 4° | W |
| Project Image | Proiettare Immagine | Immagine Proiettata | 7° | W |
| Protective Wards | Protezioni Difensive | Interdizioni Protettive | foc. | W |
| Pulse of Civilization | Pulsazione della Civiltà | Battito della Civiltà | foc. | W |
| Pulverizing Wake | Scia Polverizzante | Riverbero Polverizzante | foc. | W |
| Pummeling Rubble | Macerie Martellanti | Detriti Distruttivi | 1° | W |
| Pushing Gust | Raffica Spingente | Folata Impetuosa | foc. | W |
| Raise Dead | Resuscitare Morti | Rianimare Morti | 6° | W |
| Ranger's Bramble | Rovo del Ranger | Rovi del Ranger | foc. | W |
| Read Aura | Leggere l'Aura | Leggere Aura | trucc. | W |
| Read Fate | Leggere il Destino | Leggere Fato | foc. | W |
| Read Omens | Leggere i Presagi | Leggere Premonizioni | 4° | W |
| Rebuke Death | Respingere la Morte | Allontanare la Morte | foc. | W |
| Regenerate | Rigenerare | Rigenerazione | 7° | W |
| Remake | Rifare | Ricostruire | 10° | W |
| Restorative Moment | Momento Ristoratore | Momento di Ristoro | foc. | W |
| Resurrect | Resurrezione | Resuscitare | rituale | R |
| Retributive Pain | Dolore Retributivo | Vendicare Dolore | foc. | W |
| Revival | Rianimazione | Reviviscenza | 10° | W |
| Rewrite Memory | Riscrivere la Memoria | Riscrivere Ricordo | 4° | W |
| Ring of Truth | Anello della Verità | Anello di Verità | 3° | W |
| Rune of Observation | Runa dell'Osservazione | Runa di Osservazione | foc. | W |
| Safeguard Secret | Custodire il Segreto | Segreto Protetto | foc. | W |
| Savor the Sting | Assaporare il Pungiglione | Infliggere Dolore | foc. | W |
| Scramble Body | Corpo Scompigliato | Malanno | foc. | W |
| Scrounger's Glee | Gioia del Rovistatore | Gioia del Parassita | trucc. | W |
| Scrying | Scrutamento | Scrutare | 6° | W |
| See the Unseen | Vedere l'Invisibile | Vedere il Non Visto | 2° | W |
| Seize Soul | Afferrare l'Anima | Ghermire Anima | 9° | W |
| Sending | Trasmissione | Inviare | 5° | W |
| Shape Stone | Plasmare la Pietra | Scolpire Pietra | 4° | W |
| Shape Wood | Plasmare il Legno | Scolpire Legno | 2° | W |
| Share Life | Condividere la Vita | Condividere Vita | 2° | W |
| Shrink | Rimpicciolire | Restringere | 2° | W |
| Slime Spit | Sputo di Melma | Sputo Melmoso | foc. | W |
| Slither | Strisciare | Serpeggiare | 5° | W |
| Slow | Rallentare | Lentezza | 3° | W |
| Soft Landing | Atterraggio Morbido | Atterraggio Soffice | 4° | N |
| Soothing Words | Parole Rasserenanti | Parole Lenitive | foc. | W |
| Speak with Plants | Parlare con le Piante | Parlare con i Vegetali | 3° | W |
| Spellwrack | Devastazione Magica | Rovina Incantesimi | 6° | W |
| Spider Sting | Puntura di Ragno | Morso del Ragno | 1° | W |
| Spirit Blast | Esplosione Spirituale | Esplosione dello Spirito | 6° | W |
| Spirit Link | Legame Spirituale | Legame con lo Spirito | 1° | W |
| Status | Stato | Status | 2° | W |
| Stoke the Heart | Riaccendere il Cuore | Aizzare il Sangue | trucc. | W |
| Stormwind Flight | Volo del Vento Tempestoso | Volo dei Venti di Tempesta | foc. | W |
| Subconscious Suggestion | Suggestione Subconscia | Suggestione Inconscia | 5° | W |
| Summon Plant or Fungus | Evoca Pianta o Fungo | Evoca Piante e Funghi | 1° | W |
| Summon Stampede | Evoca Mandria Imbizzarrita | Evoca Mandria | 7° | W |
| Summon Warden of the Wild | Evoca Custode della Natura Selvaggia | Evoca Guardiano della Natura | 8° | W |
| Sunburst | Scoppio Solare | Esplosione Solare | 7° | W |
| Sure Footing | Passo Sicuro | Passi Sicuri | 2° | W |
| Sweet Dream | Dolce Sogno | Sogni d'Oro | foc. | W |
| Take its Course | Seguire il Proprio Corso | Fare il Proprio Corso | foc. | W |
| Tangle Vine | Liana Aggrovigliante | Liana Intralciante | trucc. | W |
| Tangling Creepers | Rampicanti Aggrovigliati | Groviglio di Rampicanti | 6° | W |
| Telekinetic Haul | Trazione Telecinetica | Trasporto Telecinetico | 5° | W |
| Tempest Surge | Ondata della Tempesta | Ondata di Tempesta | foc. | W |
| Tempt Fate | Tentare il Fato | Tentare la Sorte | foc. | W |
| Threatening Mimicry | Mimetismo Minaccioso | Imitazione Minacciosa | foc. | W |
| Thunderous Strike | Colpo Tonante | Colpo Fragoroso | foc. | N |
| Thunderstrike | Colpo di Tuono | Colpo Tonante | 1° | W |
| Touch of Obedience | Tocco dell'Obbedienza | Tocco di Obbedienza | foc. | W |
| Touch of Undeath | Tocco della Non Morte | Tocco di Non Morte | foc. | W |
| Translocate | Trasferire | Traslocazione | 4° | W |
| Trickster's Twin | Gemello del Burlone | Gemello dell'Incantatore | foc. | W |
| True Target | Bersaglio Vero | Bersaglio Accurato | 7° | W |
| Truesight | Vista Verace | Visione del Vero | 6° | W |
| Truespeech | Parola Verace | Lingua Primeva | 5° | W |
| Umbral Journey | Viaggio Umbrale | Viaggio d'Ombra | 5° | W |
| Uncontrollable Dance | Danza Incontrollabile | Danza Irrefrenabile | 8° | W |
| Unfathomable Song | Canto Insondabile | Canzone Incomprensibile | 9° | W |
| Unfettered Pack | Branco Libero | Senza Ostacoli | 7° | W |
| Unimpeded Stride | Passo Senza Ostacoli | Avanzare Senza Ostacoli | foc. | W |
| Unrelenting Observation | Osservazione Implacabile | Osservazione Incessante | 8° | W |
| Untamed Shift | Mutamento Selvaggio | Morfosi Selvaggia | foc. | W |
| Vampiric Exsanguination | Dissanguamento Vampirico | Dissanguamento del Vampiro | 6° | W |
| Vanishing Tracks | Tracce Svanite | Tracce Nascoste | 1° | W |
| Veil of Dreams | Velo dei Sogni | Velo Onirico | foc. | W |
| Veil of Privacy | Velo di Riservatezza | Velo Privato | 3° | W |
| Vibrant Pattern | Motivo Vibrante | Trama Vibrante | 6° | W |
| Vibrant Thorns | Spine Vibranti | Spine Palpitanti | foc. | W |
| Vital Luminance | Luminanza Vitale | Luminosità Vitale | foc. | W |
| Vitality Lash | Frustata di Vitalità | Sferzata di Vitalità | trucc. | W |
| Void Warp | Distorsione del Vuoto | Deformazione del Vuoto | trucc. | W |
| Waking Nightmare | Incubo Desto | Incubo del Risveglio | foc. | W |
| Warning Stripes | Strisce d'Avvertimento | Strisce di Avvertimento | foc. | W |
| Warp Mind | Deformare la Mente | Distorcere Mente | 7° | W |
| Water Breathing | Respirare sott'Acqua | Respirare Sott'Acqua | 2° | W |
| Weapon Surge | Impeto d'Arma | Sovraccarico dell'Arma | foc. | W |
| Wilding Word | Parola Selvaggia | Parola Inselvatichente | trucc. | W |
| Wrathful Storm | Tempesta Iraconda | Furia della Tempesta | 9° | W |
| Zeal for Battle | Zelo per la Battaglia | Fervore della Battaglia | foc. | W |
| Zealous Conviction | Convinzione Zelante | Convincimento Zelante | 6° | W |
