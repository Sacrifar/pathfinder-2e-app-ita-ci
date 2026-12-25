# Lotto C1: aure e buff degli alleati

## Esito
In corso (aggiornato a ogni passo). Branch `claude/elegant-elion-30c915`, nessun push.

## Premessa: il brief partiva da una situazione già superata
- La lettura «Aura su sé stessi» esiste dal 2026-11-16 (commit `2b6922139`: `auraSelfEffects.ts`, `activeRules.ts`, inventario
  [aura-inventario.md](aura-inventario.md)). Le 135 occorrenze «111 non coperte» di `copertura-regole.md` vengono da
  `src/audit/ruleCoverage.ts:236` (`Aura: () => 'aura:solo-offerte-agli-alleati'`), che non conosce quel lavoro: il numero è stantio,
  non una lacuna reale. Il rilevatore va aggiornato (vedi «Coperto»).
- Le offerte agli alleati esistono (`allyBuffCatalog.ts`, 37 voci, `allyOffers.ts`, `allyEffects.ts`). Il lavoro vero di questo lotto è quindi
  (1) misurare cosa manca ancora, (2) aggiungere le aure di talento più diffuse che non hanno voce nel catalogo, (3) dire con precisione cosa non si fa e perché.

## 1. Inventario (script di sola lettura, 179 coppie regola Aura / effetto)
Script: `inv.cjs` nello scratchpad (legge `src/data/pf2e` di class-features, feats, heritages, equipment e dei tre pacchetti di effetti, risolve
l'uuid di ogni Aura, classifica per le chiavi di regola dell'effetto). Totale **179** (stesso numero dell'inventario del 16 nov: nessuna
deriva dai dati 8.6.1).

| Per chi vale (Foundry `affects`) | coppie |
|---|---:|
| solo alleati (63 con includesSelf vero, 14 con includesSelf falso) | 77 |
| tutti | 14 (10 + 4 senza sé) |
| solo nemici | 7 |
| Aura senza effetti (solo raggio/visuale) | 81 |

| Tipo di effetto | coppie |
|---|---:|
| solo visuale / testo (Aura senza effetti: stendardi magici senza effetto proprio, Champion's Aura, Corpse Stench…) | 81 |
| numerico puro (FlatModifier, Resistance, Weakness, Immunity, FastHealing, BaseSpeed, Sense) | 51 |
| danni (stendardi con danno; Aura of Faith e Searing Blade con AdjustStrike) | 14 |
| numerico + AdjustModifier / RollOption / ActiveEffectLike (Area Armor, Commander's Banner, Regalia, Banner of the Restful, Blessed Swiftness, Lantern) | 17 |
| condizioni / oggetti concessi (GrantItem: Hollow Star, Fuming Cloak, maledizioni dell'Oracolo, Shields of the Spirit) | 8 |
| TempHP (Wood Gate; Elysian Dew con FlatModifier) | 2 |
| altro (Aura annidate, RollTwice + Resistance di Orchard's Endurance) | 6 |

Per fonte: privilegi di classe 16, talenti 25, retaggi 1, equipaggiamento 86 (stendardi magici in 3 gradi), effetti di posture/maledizioni 23,
effetti di oggetti 7, effetti di incantesimi 21. Il dettaglio per riga resta nell'inventario del 16 nov.

### Riconciliazione con ciò che l'app fa oggi (per fonte)
| Caso | Su di sé (scheda propria) | Agli alleati (offerta in sessione) |
|---|---|---|
| Aure del Campione (Vita, Rettitudine, Determinazione) | sì, spunta `self:effect:champions-aura` | Vita e Rettitudine sì; **Determinazione no** |
| Salute Divina, Giuramento del Difensore, Aura di Fede, Benedizione di Velocità | no (`includesSelf` falso, corretto) | **no** |
| Armatura d'Area (Guardiano) | no (solo alleati adiacenti) | **no** |
| Cineticista: Aria, Acqua, Legno | Aria/Acqua sì, Legno no (TempHP) | sì (3 voci) |
| Cineticista: Fuoco, Metallo, Aura di Disperazione, Glorious Banner nemici | non toccano chi emana | nessuna voce (colpiscono i nemici) |
| Aura di Fiducia (Cavaliere dell'Aquila), Maresciallo, Overwatch | sì | Maresciallo sì; **Fiducia no**; Overwatch no |
| Stendardo del Comandante base / Glorious Banner | sì (toggle `commanders-banner`, `featSupplementRules`) | no (offerta a gesto) |
| Stendardi magici (80 coppie) | no: nessuno stato «stendardo magico scelto» | no |
| Forge Warden, Shadowpiercer | sì (aura dell'oggetto) | **no** |

## 2. Piano (consultato l'advisor; sintesi delle sue indicazioni)
- (a) **Su di sé**: già fatto da `deriveAuraSelfRules`; qui non si aggiunge nulla se non tre test di regressione sui numeri (non somma con l'offerta).
- (b) **Agli alleati**: nuove voci `category: 'aura'` nel catalogo con fonte `library` (effetti già in libreria), `grantedBy` slug + `_id` del talento,
  portata in metri. Il canale (`getAllyOffers` → `acceptAllyOffer`) non cambia.
- (c) **Nemici nell'aura**: nessuna spunta nuova. Una penalità del nemico (Aura di Disperazione −1 agli attacchi del nemico, Fuoco/Metallo) non diventa
  un bonus ai tiri del personaggio: tipo di bonus e cumulo sarebbero sbagliati. È una decisione per l'utente (sotto).
- Vincoli: niente righe informative nel pannello situazionale; l'aura ricevuta da un alleato e quella propria stessa non si sommano (stessa fonte di
  effetto); nomi italiani solo se già in `translations.ts`.

## Coperto
Commit: `c495b53e1` (voci di catalogo + test), `b4e35dfd5` (rilevatore di copertura).
1. **Tre nuove aure offerte agli alleati** (`src/data/allyBuffCatalog.ts`, categoria `aura`, fonte `rules` copiata dall'effetto Foundry; l'effetto non è nella
   libreria del selettore, quindi non compare tra gli effetti accendibili a mano). Il concedente la offre dal possesso del talento al livello giusto (slug e `_id`);
   chi riceve ha un modificatore **opzionale** sul tiro salvezza (mai sempre attivo: i predicati sono i tratti dell'effetto che si attaccano allo specifico tiro):
   - **Aura di Determinazione** (Campione 14): «You and all allies in your champion's aura gain a +1 status bonus to saving throws against mental, morph, and polymorph effects.»
   - **Salute Divina** (Campione 2): «You gain a +1 status bonus to saves against diseases and poisons» (Aura con `includesSelf: false`: vale per gli alleati; il +2 del Campione
     è già il testo del talento e sulla sua scheda compare una volta sola).
   - **Aura di Fiducia** (archetipo Cavaliere dell'Aquila 12): «You gain a +2 status bonus to saving throws against mental effects.»
   Test: `src/data/allyBuffCatalogC1.test.ts` (8 prove: offerta per possesso, sopra livello, slug/`_id`, valida per `validateOffer`, numeri sulla scheda dell'alleato
   con servizi di rete finti = `acceptAllyOffer`, doppia accettazione non somma, scheda del concedente invariata) e `allyBuffCatalog.test.ts` (40 voci).
2. **Rilevatore di copertura `Aura`** (`src/audit/ruleCoverage.ts`): non dice più «solo offerte agli alleati». Una Aura è coperta se ha effetti vuoti, se arriva alla scheda di
   chi la emana (`deriveAuraSelfRules`, a mano, di `includesSelf` falso o escluso dal testo) **e**, se l'effetto vale anche per gli alleati, il catalogo delle offerte ha la voce.
   Dopo la revisione: un effetto per i soli nemici è sempre una lacuna (`aura:nemici-senza-promemoria`: l'app non ha né spunta né promemoria); un uuid di effetto non
   risolto è una lacuna segnalata (`aura:effetto-assente:<uuid>`) salvo l'elenco esplicito `AURA_HOSTED_EFFECTS_NOT_IN_DATA` (oggi vuoto: nessun uuid è irrisolto).
   **Non coperte: 111 → 42** (con i criteri precedenti il conteggio era 34, sottostimato: Hopeful Athamaru, Forge Warden, Shadowpiercer, Overwatch, Demon's Knot ed Enlightened Presence
   erano contati coperti perché applicati su di sé ma senza offerta). Il rilevatore vede solo le fonti lette dai lettori generici: Fuoco e Metallo del Cineticista (privilegi di classe)
   restano lacune non contate. `copertura-regole.md` aggiornato.
   Salute Divina, prove secche di recupero dal danno persistente da veleno: la scheda non ha un tiro per quelle prove (`pd-recovery-check` non è letto), quindi il +1 dell'alleato
   è scritto nella descrizione della voce (da applicare a mano), non come modificatore.
3. Già coperto prima del lotto (riconciliato nell'inventario): lettura su sé delle aure di Campione (Vita, Rettitudine, Determinazione), Maresciallo, Overwatch, Cineticista
   Aria/Acqua, Demon's Knot, Shadowpiercer, Forge Warden ecc. (spunta `self:effect:<aura>`); Stendardo del Comandante base e Glorious Banner (toggle `commanders-banner`);
   offerte Vita, Rettitudine, Maresciallo, Aria/Acqua/Legno, Shattershields; Bardo: le composizioni sono già offerte (Courageous Anthem, Rallying Anthem, Song of Strength, Triple Time, Valiant Anthem).

## Non coperto e perché
| Aura | Perché | Cosa servirebbe |
|---|---|---|
| Stendardi magici (25 occorrenze nel rilevatore, 80 coppie nell'inventario) | tutte condizionate da `magical-commanders-banner:<variante>` (RollOption scelto sul privilegio dello stendardo): la scheda non ha lo stato «stendardo magico scelto» e gli effetti sono per lo più danni (`DamageDice`, es. Blazing Banner +1d4 fuoco persistente su colpo critico) | scelta dello stendardo sul privilegio + effetti di danno opzionali sul tiro; lotto a parte |
| Giuramento del Difensore, Aura di Fede | formula `@item.origin.level` / `AdjustStrike` sui tratti dei Colpi dell'alleato: né il livello del concedente né i tratti sono modellati sull'alleato | estendere `rankIsLevel` alle aure di talento; tratti `holy`/`unholy` sui Colpi |
| Armatura d'Area (Guardiano) | `+1 circostanza al Riflessi contro effetti ad area`, `+2` se il concedente è maestro nell'armatura (`AdjustModifier` con `parent:tag:master-armor`) e serve l'opzione `area-effect` sul tiro | grado pubblicato = 1/2 dalla competenza in armatura del Guardiano + spunta «effetto ad area» |
| Nimbo del Celeste Asceso | nessun nome italiano in `translations.ts` e l'aura si accende da un'opzione di tiro dedicata | termine italiano (vedi sotto) |
| Convinzione Imperitura | vale solo per creature sotto controllo con tratto non morto (`target:effect:under-control`): l'app non modella i bersagli | — |
| Primal Aegis | resistenza = modificatore di Saggezza **del concedente** (`@item.origin.abilities.wis.mod`) | grado = numero pubblicato (come Acqua del Cineticista) |
| The Hollow Star | `GrantItem` | — |
| Stendardo dell'Ululato Primevo, Scudo della Legione Unificata (equipaggiamento) | oggetti: le offerte per possesso oggi nascono da talenti e giunzioni, non da oggetti indossati | `grantedBy` per oggetto indossato/investito |
| Giunzioni Fuoco e Metallo del Cineticista, Aura di Disperazione, Glorious Banner nemici | penalità inflitte ai nemici | vedi decisione 1 |
| Legno su di sé (TempHP) | la scheda non applica `TempHP` da un'aura propria | — |

## Decisioni per l'utente
1. **Penalità ai nemici nell'aura** (Aura di Disperazione −1 agli attacchi, Fuoco: danno, Metallo: −1 agli attacchi e alla CA dei nemici): proposta = restano **testo/promemoria**,
   non diventano modificatori del personaggio, perché in PF2e una penalità del nemico non è un bonus a un tiro del personaggio. Se invece si vuole una spunta «nemico nell'aura» che mostri
   la CD o il bonus ridotti, serve prima che la finestra dadi sappia di avere un bersaglio (oggi no).
2. **Termine italiano** per «Ascended Celestial Nimbus» (effetto dell'aura della Dedizione del Celeste Asceso) e per «Blessed Swiftness», «Overwatch Field», «Hopeful Athamaru»
   (effetti senza traduzione: le loro voci di catalogo non si possono scrivere senza coniare il nome).
3. **Offerte da oggetti** (Forge Warden, Shadowpiercer, stendardi, Standard of the Primeval Howl): vuoi che un oggetto indossato generi l'offerta agli alleati, come un talento?
   Servirebbe un `grantedBy` per oggetto e la lettura dell'inventario del concedente.
4. **Stendardi magici del Comandante**: lotto a parte (stato «stendardo scelto» + effetti di danno). Oggi coperto solo lo stendardo base. Va fatto?
5. Il numero «111 non coperte» del K16 era stantio; il rilevatore ora segue il codice. Se si vuole che un'aura ad alleati «senza voce» resti sempre segnalata, la forma
   `aura:senza-offerta-alleati` (14 occorrenze, comprese quelle già applicate su di sé: Overwatch, Hopeful Athamaru, Enlightened Presence, Demon's Knot, Forge Warden, Shadowpiercer) è quella che il K16 elenca; sono voci di catalogo da scrivere appena ci sono i nomi italiani (decisione 2) e, per gli oggetti, la decisione 3.

## Da ricontrollare nel browser con login
- Sessione GM con due giocatori: il primo è un Campione di livello 14 con Aura di Determinazione, Salute Divina (livello 2): in «Le mie offerte» compaiono **Aura di Determinazione** e **Salute Divina** con portata «aura del campione (4,5 m; 9 m con Espandere l'Aura)»; sul secondo giocatore, dopo l'accettazione, nel pannello situazionale compare la voce solo in un tiro salvezza contro mentale/morph/polymorph (Determinazione) o malattia/veleno (Salute Divina), come opzione da spuntare.
- Un Cavaliere dell'Aquila di livello 12 con Aura di Fiducia: l'offerta **Aura di Fiducia** compare a 4,5 m; il +2 allo stesso modo compare solo come opzione sui tiri salvezza contro effetti mentali.
- Sul concedente il pannello non mostra l'offerta come effetto proprio; per Determinazione la sua spunta «Aura del Campione» (esistente) resta una sola riga.
- Mobile 375 px: la lista «Le mie offerte» con le due nuove voci non deve andare a capo oltre il contenitore (nessun CSS toccato).

# Lotto C1b: le altre aure senza offerta agli alleati
Commit `4f3c7d08a` (voci, meccanismi, test) e il successivo (rilevatore). Test: `src/data/allyBuffCatalogC1b.test.ts` (14 prove).

## Nuovi meccanismi (`src/utils/allyOffers.ts`)
- `grantedByItem: { itemId, raisedShield? }`: l'offerta nasce da un **oggetto in uso** (voce d'inventario indossata, investita o impugnata, non `grantedInactive`; oppure scudo equipaggiato, e alzato se serve).
  L'id è l'`_id` Foundry, quello che la scheda tiene in inventario.
- `rankFrom: 'wisdom-mod' | 'armor-mastery'`: il grado pubblicato dipende dal concedente (letto come `@item.level`, come l'Acqua del Cineticista): modificatore di Saggezza, oppure 1/2 secondo la maestria
  nell'armatura media/pesante indossata. Se il numero non c'è (Saggezza ≤ 0, armatura leggera o assente) non c'è offerta. Se il concedente cambia (sale Saggezza) `reconcileAllyEffects` aggiorna l'alleato.

## Coperto (10 voci, categoria aura, sospendibili come le altre; Convinzione Immortale tolta dopo la revisione)
| Voce | Descrizione Foundry implementata | Resa all'alleato |
|---|---|---|
| Presenza Illuminata (Monaco 16) | «You and allies within 15 feet of you gain a +2 status bonus to Will saving throws against mental effects.» | +2 stato opzionale su Volontà vs mentale |
| Dedizione dell'Osservatore (Overwatch 2, vale anche con Sorveglianza Ampia) | «When you roll Perception for initiative, you and allies within your overwatch field receive a +2 circumstance bonus on your initiative rolls.» (campo 30 ft, 60 ft con Wide Overwatch) | +2 circostanza **solo se l'iniziativa è tirata con Percezione** (predicato `perception` → selettore `initiative-perception`, come Battlefield Surveyor): nessun bonus fisso all'iniziativa. Scelta della revisione C1b |
| Dedizione del Celeste Asceso (12) | «You gain a +1 status bonus to saves against fear.» (nimbo di 30 ft) | +1 stato opzionale ai TS vs paura |
| Egida Primordiale (Druido 18) | «You gain resistance to acid, cold, electricity, fire, vitality, and void damage» = modificatore di Saggezza | sei resistenze pari al grado (= Saggezza del druido) |
| Armatura d'Area (Guardiano 4) | «allies adjacent to you gain a +1 circumstance bonus to Reflex saves against area effects. If you're a master in your armor, the bonus is +2 instead.» | +1 o +2 circostanza opzionale su Riflessi (conferma «effetto ad area») |
| Guardiano della Forgia (scudo) | «You and any adjacent allies have fire resistance 5 while you have the shield raised.» | resistenza al fuoco 5; offerta solo con scudo equipaggiato e alzato |
| Scudo della Legione Unificata | «+2 circumstance bonus to AC so long as you are within 30 feet of the shield's wielder and they have the shield raised.» | +2 circostanza alla CA; scudo alzato |
| Perforaombre (arma impugnata) | «You gain a +2 status bonus to saving throws against darkness and shadow effects.» | +2 stato opzionale; l'offerta richiede l'arma **impugnata** (`wieldedOnly`): indossata o investita non basta (revisione C1b) |
| Stendardo dell'Ululato Primevo | «Creatures in a 20-foot emanation gain a +1 item bonus to initiative checks.» | +1 oggetto all'iniziativa |
| La Stella Cava | «Any creature within the bright light of the Hollow Star gains a +1 item bonus to Occultism checks.» | +1 oggetto a Occultismo (la parte sui Dero, stordito 1, non è modellata) |
Nomi: per Overwatch Field e Ascended Celestial Nimbus l'effetto non ha un nome italiano, quindi la voce porta il nome del **talento** che la concede (già tradotto): nessun termine coniato.

## Non coperto e perché
- **Convinzione Immortale** (tolta dopo la revisione C1b): «Undead creatures under your control» sono i non morti al comando del concedente, non i PG alleati; il canale delle offerte non distingue i destinatari
  e il pannello compagni/evocati non modella un'aura sui non morti sotto controllo. Resta testo del talento; nel K16 torna tra le non coperte (`aura:senza-offerta-alleati`).
- **Giuramento del Difensore**: resistenza a un tratto di creature scelto dal Campione (`oathOfTheDefender`, tipo `custom`) con numero che legge il livello dell'origine: la scheda non ha resistenze «a creature con un tratto».
- **Aura di Fede**: aggiunge il tratto sacro/empio ai Colpi dell'alleato (`AdjustStrike`): non c'è un motore di tratti sui Colpi altrui.
- **Hopeful Athamaru**: il retaggio non ha nome italiano per l'effetto e le offerte non sono ancora derivate da retaggi (serve anche `grantedByHeritage`).
- **Demon's Knot**: artefatto maledetto; l'aura è una penalità (−1 di stato a Volontà) a chi sta intorno, compreso chi lo indossa. Non ha senso come «offerta agli alleati» e va deciso a parte.
- **The Hollow Star su di sé**: l'effetto ospita anche il `GrantItem` stordito dei Dero, quindi la scheda non applica nemmeno il +1 a Occultismo al portatore (l'alleato sì, vedi sopra).
- **Aura di Disperazione** (−1 circostanza ai TS vs paura dei **nemici** entro 4,5 m): ignorata di proposito. Nessun tiro del personaggio la usa e, per la regola del pannello situazionale
  (solo voci che il personaggio attiva e che non esistono altrove), non ci va una riga informativa; resta il testo della descrizione. Il rilevatore la classifica `aura:nemici-senza-promemoria` come
  forma ignorata di proposito in `ruleCoverage.json`. Stessa cosa per Fuoco e Metallo del Cineticista.
- **Stendardi magici del Comandante** (25 occorrenze): fuori su indicazione del coordinatore.

## Rilevatore e conteggio
Aura non coperte nel K16: 111 → 42 (C1) → **31** (C1b dopo la revisione) + 1 ignorata di proposito: 25 stendardi, Oath, Undying Conviction, Aura of Faith, Hopeful Athamaru, Demon's Knot, The Hollow Star. `Primal Aegis` conta come coperta su di
sé perché la applica già `druidGaps.ts` (aggiunta ad `AURA_SELF_COVERED_ELSEWHERE`).

## Decisioni per l'utente (C1b)
1. Nome italiano per l'effetto «Overwatch Field», «Ascended Celestial Nimbus» e «Hopeful Athamaru»: oggi le voci usano il nome del talento che le concede.
2. Un'aura dei nemici (Disperazione, Fuoco, Metallo, Glorious Banner nemici) può restare solo testo, come ora?
3. Demon's Knot: va offerto in qualche forma o resta solo del portatore?

## Da ricontrollare nel browser con login (C1b)
- Sessione GM, un Monaco di livello 16 e un Druido di livello 18 (Saggezza 18): le offerte **Presenza Illuminata** e **Egida Primordiale** compaiono in «Le mie offerte»; l'alleato che accetta Egida ha 6 resistenze pari a 4.
- Un Guardiano con armatura media e maestria: **Armatura d'Area** si offre con +2; con armatura leggera non compare.
- Un personaggio con **Guardiano della Forgia** equipaggiato: l'offerta compare solo dopo «Alza lo scudo» e sparisce abbassandolo.
- Un personaggio con **Perforaombre** impugnato / **Stendardo dell'Ululato Primevo** in mano: l'offerta compare; nell'inventario togliendo l'oggetto sparisce.
## Decisione dell'utente (2026-11-21)
L'utente **ha approvato i nomi** delle aure rimaste senza traduzione (Ascended Celestial Nimbus, Blessed Swiftness, Overwatch Field, Hopeful Athamaru e gli altri della lista di C1b): le stringhe italiane definitive non sono state indicate, quindi le voci di catalogo usano ancora il nome del talento già tradotto; le voci per Blessed Swiftness e Hopeful Athamaru non sono state scritte (mancano la sorgente per retaggio e la stringa). Da fare: nel prossimo giro, con le stringhe italiane, aggiungere `grantedByHeritage`/le due voci. L'utente ha chiesto anche gli **stendardi magici del Comandante** (sotto).

# Lotto C1c: stendardi magici del Comandante
Branch `lavoro/lotto-c1c-stendardi`. **Parziale**: 3 stendardi su 5 famiglie con effetto sono applicabili oggi e sono offerti agli alleati; le altre due famiglie e lo stendardo del Comandante base no, con il motivo.

## Come sono fatti
Gli stendardi magici sono oggetti `aura, magical` («affixed or held in one hand») con due regole Aura (raggio 30 ft): una senza stendardo del Comandante (`not magical-commanders-banner:<slug>`: vale per chi lo regge, anche non Comandante) e una con la scelta del Comandante. Entrambe danno lo stesso effetto («You and allies within the banner's aura …»): l'offerta agli alleati nasce quindi dall'**oggetto in uso** (`grantedByItem`, come le altre aure di oggetto), senza distinguere i due casi. Gli stendardi senza effetti propri (Arcane Standard, Banner of Creeping Death, …: 56 coppie nel K16) hanno l'aura solo come luce/testo: restano testo.

## Coperti (offerta agli alleati, numeri provati da `allyBuffCatalogC1c.test.ts`)
| Stendardo | Effetto (description) | Resa |
|---|---|---|
| Faro del Fuoco dell'Alba (Maggiore, 13) | «+1 status bonus to saving throws against unholy effects to all creatures within the banner's aura» | +1 di stato opzionale ai TS contro effetti empi |
| Stendardo delle Fatture (10) / (Maggiore, 20) | «resistance 5 (10) to damage from spells» | Resistenza 5 / 10 agli incantesimi (una voce per grado, ognuna con l'id del suo oggetto) |
Nomi italiani: dai dati (`equipment.it.json`: «Faro del Fuoco dell'Alba (Maggiore)», «Stendardo delle Fatture», «Stendardo delle Fatture (Maggiore)»), nessun termine coniato.

## Non applicabili oggi (motivo)
| Stendardo | Perché |
|---|---|
| Stendardo del Riposo (3 gradi) | «+1/+2/+3 bonus di oggetto alle CD di Percezione»: la scheda non applica i modificatori alle CD (`perception-dc` non è nella mappa dei selettori): l'offerta sarebbe inerte |
| Stendardo Ardente (3 gradi) | «colpo critico: +1d4/d6/d8 fuoco persistente»: i dadi `persistent` sono scartati dal lettore dei danni (`situationalEffects`: `category: persistent` → ignorato) |
| Stendardo del Furfante (3 gradi) | «colpo critico contro bersaglio fuori guardia: +1d4/d6/d8 di precisione»: serve una condizione sul bersaglio («fuori guardia») che il tiro non conosce; da modellare come spunta sul tiro con `critical: true` |
| Stendardo del Comandante (privilegio) e Glorious Banner | già coperti su di sé dal toggle `commanders-banner`; l'offerta agli alleati richiede un possesso da privilegio/stato dello stendardo piantato (`bannerPlanted`): non esiste ancora |
Il lato «su di sé» degli stendardi coperti (chi lo regge riceve l'effetto: «You and allies») non è applicato: `deriveAuraSelfRules` scarta le aure col predicato `banner`. Per questo il K16 continua a contare queste Aura come non coperte (**non ho abbassato il numero**).

## Da ricontrollare nel browser con login
- Sessione GM, Comandante (o chiunque) con uno **Stendardo delle Fatture** in mano: l'offerta compare, l'alleato ha «Resistenza 5 agli incantesimi»; senza lo stendardo in uso sparisce.
- Risposta alla domanda rimasta aperta da C1b: uno stendardo si può solo **indossare** nell'inventario (non si impugna), quindi `grantedByItem` lo accetta con `worn` (oltre a `invested` e `wielded`). Nessun controllo ulteriore.
- Lavoro da fare nel lotto successivo: il lato «su di sé» degli stendardi (chi lo regge riceve l'effetto; oggi `deriveAuraSelfRules` scarta i predicati `banner`). → fatto nella parte 2 (sotto).

# Lotto C1c, parte 2: stendardi (su di sé, Comandante, danno sul critico)
Branch di lavoro: worktree `adoring-allen-dfe313`, un commit per punto (i punti 3 e 4 insieme: stesse sei voci e stesso lettore dei dadi).

## 1. Lato «su di sé» (chi porta lo stendardo)
- **Perché era scartato**: `deriveAuraSelfRules` rifiutava ogni Aura col testo `banner` nel predicato (stendardo del Comandante e varianti non modellati).
- **Ora**: dei due Aura di uno stendardo magico si applica solo quello «portato» (`not magical-commanders-banner:<slug>`: vale per chiunque lo porti); la gemella con la scelta del Comandante è lo stesso effetto e si salta (altrimenti due volte). Lo stendardo del Comandante vero (privilegio, Glorious Banner) resta coperto dal codice a mano.
- Mai sempre attivo: spunta situazionale `self:effect:<slug>` («stendardo portato»), etichette EN/IT per Faro del Fuoco dell'Alba (Maggiore), Stendardo delle Fatture e Maggiore.
- Il Maggiore: l'effetto condiviso ha una regola «+10» col tag `parent:tag:major-hexwise-banner`; il tag lo aggiunge l'Aura (`alterations`). Ora i tag dell'Aura decidono quale regola vale (base 5, Maggiore 10: prova nel test, una sola riga).
- Test: `bannerSelfEffects.test.ts`.

## 2. Stato «piantato»: NON creato, con il motivo
Il brief diceva che Stendardo del Comandante e Glorious Banner «valgono solo piantati». **Il testo dice altro**: «As long as your banner is visible and in your possession, it provides an aura…» e, per lo stendardo piantato, «you gain the same basic benefits as when it is in your possession». Piantarlo (Stendardo Vegetale) sposta solo l'origine e allarga l'area (emanazione 30 ft → esplosione 40 ft; con Glorious 60 → 80). Parere dell'advisor concorde.
- **Rappresentazione**: nessuno stato piantato. L'offerta agli alleati compare solo con la spunta già esistente `commanders-banner` (è il «pause or resume» del testo; si spegne anche se un nemico rimuove lo stendardo).
- Due voci in coda al catalogo: `aura:commander:commanders-banner` (+1 di stato a Volontà contro paura, opzionale sul tiro; cede il posto al Glorioso) e `aura:commander:glorious-banner` (+2 a Volontà contro paura, +1 di stato a CA, Tempra e Riflessi). Il livello rispetta l'invariante: a 19 resta la base, a 20 il Glorioso.
- Raggio da piantato scritto nel testo della portata (12 m / 24 m), non una spunta: una spunta «piantato» non attiverebbe niente (l'effetto «Plant Banner» dei PF temporanei non è nella libreria e i PF di Stendardo Vegetale non sono modellati).
- **Campi nuovi** in `AllyBuffEntry` (rischio di sovrapposizione con l'altra sessione che aggiunge le concessioni da privilegio/retaggio): `grantedByClass` (nome della classe), `requiresToggle`, `replacedByFeat`. Se l'altra sessione ha un campo equivalente va unificato.
- Test: `allyBuffCatalogCommanderBanner.test.ts`.

## 3. Stendardo Ardente (Blazing Banner; 4 / Superiore 12 / Maggiore 19)
Sul colpo critico dell'alleato: promemoria «+1d4/1d6/1d8 danni persistenti da fuoco con un colpo critico, subiti a fine turno del bersaglio: non fanno parte del totale». Riusa `mergePersistentReminders` come gli altri persistenti. `readDamageDice` legge i dadi persistenti SOLO da una regola scritta a mano che lo chiede (`persistentReminder: true`): i persistenti dei dati Foundry restano fuori (altro codice li copre, o non sono letti), per non cambiare altro.
Test: `allyBuffCatalogC1cStrikeBanners.test.ts`.

## 4. Stendardo del Furfante (Knave's Standard; 4 / 12 / 19)
Dado di precisione 1d4/1d6/1d8 solo sul critico e con la spunta sul tiro «Bersaglio: Fuori guardia» (`target:condition:off-guard`, etichetta già esistente).

## 5. Stendardo del Riposo (Banner of the Restful; 4 / 12 / 19)
La scheda **non mostra la CD di Percezione** (la mostra solo la parte GM). Offerta con regola fedele al libro ma inerte (`perception-dc`) e **promemoria** nel testo dell'effetto ricevuto («+1/+2/+3 di oggetto alla CD di Percezione, protezione da freddo e caldo intensi: aggiungi a mano»). Limite: il testo del promemoria è in inglese (le voci a regole scritte a mano non hanno descrizione italiana nel progetto).

## Conteggio del K16 (rilevatore aggiornato)
- Il rilevatore valuta la regola Aura «con scelta del Comandante» come la gemella portata: le due non si contano più come lacune diverse.
- Aure non coperte: **31 → 25 (offerte e gemelle) → 13** dopo i correttivi della revisione, **→ 12** dopo il merge con il lotto C1d (Hopeful Athamaru esce dalle «senza offerta»; +1 ignorata di proposito). Il catalogo è a 66 voci. La lacuna del portatore di Ardente e Furfante («you or an ally») è **chiusa**: il portatore riceve il proprio danno sul critico. Restano: 6 `AdjustModifier` del Riposo (solo promemoria sul portatore), 4 senza offerta agli alleati, Glorious Banner come «stendardo non modellato» (1) e 1 `GrantItem`.
- Test del rilevatore: `ruleCoverage.audit.test.ts` (due casi nuovi).

## Correttivi dopo la revisione della PR #127
- **Riposo**: tolta la regola inerte `perception-dc`; l'effetto è solo promemoria, con una riga sulla carta dell'effetto ricevuto (`noteKeys`, chiavi `effects.note.restfulBanner1/2/3`, EN e IT, con il numero del grado). Il campo `AllyBuffEntry.noteKeys` ammette `rules: []`. Il test del catalogo ora controlla che le righe esistano in EN e IT, che non resti nessuna regola su `perception-dc`, e `describeActiveEffect` mostra la riga.
- **Portatore di Ardente e Furfante**: `deriveAuraSelfRules` ora applica `DamageDice` (stessa spunta `self:effect:<slug>`, solo critico, promemoria persistente per l'Ardente, spunta «fuori guardia» per il Furfante tramite `AURA_SELF_EXTRA_PREDICATE`); il `DamageAlteration` dei dadi Superiore/Maggiore alza le facce (d6/d8) e non rende più l'effetto parziale. Nessun altro Aura dei dati ha `DamageDice`. Test in `bannerSelfEffects.test.ts`.
- Restano non applicate su chi li porta: l'`AdjustModifier` del Riposo (solo promemoria).

## Non fatto / da decidere
- PF temporanei di Stendardo Vegetale non modellati.

## Da ricontrollare nel browser
- Comandante con spunta stendardo accesa: l'offerta «Stendardo del Comandante» compare, spenta sparisce; a livello 20 con Stendardo Glorioso compare quella.
- Alleato con un Stendardo Ardente in mano: sul tiro dei danni di un critico compare il promemoria del fuoco persistente; con uno Stendardo del Furfante la spunta «fuori guardia» sul tiro.
- Portatore di uno Stendardo delle Fatture: spunta situazionale «stendardo portato» → resistenza 5 agli incantesimi.

# Lotto C1d: nomi approvati e le due aure rimaste (Rapidità Benedetta, Athamaru Speranzoso)
Branch `lavoro/aure-nomi` (da `lavoro/migliorie-6`), nessun push. Test: `src/data/allyBuffCatalogC1d.test.ts` (13 prove).

## Nomi (approvati dall'utente 2026-11-21)
Ascended Celestial Nimbus = **Nimbo del Celeste Asceso** (sostituisce «Nimbo Celestiale Asceso» in `effectLibrary.ts` e nel glossario), Blessed Swiftness = **Rapidità Benedetta** (aggiunto in `effectLibrary.ts`),
Overwatch Field = **Campo di Sorveglianza** (già in `effectLibrary.ts`, `it.ts` e glossario), Hopeful Athamaru = **Athamaru Speranzoso** (già in `translations.ts`). Le voci Nimbo e Campo di Sorveglianza ora portano il nome
dell'effetto, non più quello del talento («Dedizione del Celeste Asceso», «Dedizione dell'Osservatore»); le chiavi di rete non cambiano.

## Nuovi meccanismi (`src/utils/allyOffers.ts`)
- `grantedByHeritage: { heritageSlug, heritageRawId }`: l'offerta nasce dal retaggio del concedente (`character.heritageId`, slug del loader o `_id` Foundry, come `AllyAuraGrant`).
- `grantedByFeature: { blessing: 'blessed-swiftness' }`: l'offerta nasce da una benedizione del Campione, letta con `hasBlessing` (slot al livello 3, Seconda Benedizione al livello 8 compresa): non c'è una voce in `feats`.
Un solo modo di possesso per voce (test di catalogo aggiornati); `ruleCoverage.ts` riconosce `grantedByHeritage` come offerta.

## Coperto
| Voce | Descrizione Foundry implementata | Resa all'alleato |
|---|---|---|
| Rapidità Benedetta (`aura:champion:blessed-swiftness`) | «when the movement of one of your allies triggers an enemy's reaction while the ally is in your champion's aura, the ally gains a +2 status bonus to all defenses against that reaction» | +2 di stato opzionale a CA, Tempra, Riflessi e Volontà, solo con la conferma «reazione scatenata dal tuo movimento» (predicato `movement-reaction`, stringa nuova in `en.ts`/`it.ts`); mai sempre attivo |
| Athamaru Speranzoso (`aura:heritage:hopeful-athamaru`) | «a 10-foot aura that grants any ally in it a +1 circumstance bonus to saving throws against fear» | +1 di circostanza opzionale ai TS contro paura, aura di 3 m |
Il concedente non riceve nulla dalla propria aura (`includesSelf` falso / «alleato» di Player Core): provato dai test. La parte «+1,5 m di Velocità» di Rapidità Benedetta resta su di sé (non cambiata).

## Rilevatore e conteggio
Aura non coperte nel K16: **31 → 30** (`audit-out/rule-coverage.json`, regenerato): Hopeful Athamaru esce dall'elenco. Blessed Swiftness non era nell'elenco (i privilegi di classe non sono letti dai lettori generici del rilevatore). `docs/report/copertura-regole.md` aggiornato.

## Da ricontrollare nel browser con login
- Sessione GM, un Campione di livello 3 con la benedizione Rapidità Benedetta: in «Le mie offerte» compare **Rapidità Benedetta** (aura del campione 4,5 m); sull'alleato il pannello situazionale la offre sui tiri di CA e salvezza solo con la spunta «reazione scatenata dal tuo movimento».
- Un Athamaru con il retaggio Athamaru Speranzoso: l'offerta **Athamaru Speranzoso** (3 m); +1 di circostanza solo sui TS contro paura.

# Lotto C2: Lingering Composition, B728 e le aure rimaste
Branch `claude/elastic-shannon-b4da41` (base `lavoro/migliorie-6`), PR in bozza. Test: `allyOffersLingering.test.ts`, `allyBuffCatalogC2.test.ts`, `SituationalPanelUnits.test.tsx`, `ruleCoverage.audit.test.ts`.

## B466 (Lingering Composition)
Description: «If your next action is to cast a cantrip composition with a duration of 1 round, attempt a Performance check ... Critical Success The composition lasts 4 rounds. Success The composition lasts 3 rounds. Failure The composition lasts 1 round, but you don't spend the Focus Point.»
Modello: le quattro composizioni-trucchetto del catalogo (Inno Coraggioso, di Raccolta, Canto della Forza, Tempo Triplo) hanno `lingers: true`. Il concedente col talento (slug o `_id`) può offrire 1, 3 o 4 round (selettore nel modulo «Offri agli alleati», che compare solo col talento); senza talento il tetto resta 1. Il tetto di rete di chi riceve (`maxOfferRounds`) è 4 per queste voci; le altre restano al proprio. La prova di Esibizione la tira il giocatore: l'app non la tira, sceglie il risultato. Aggiornate tre attese che fissavano il tetto a 1 round sull'Inno Coraggioso (`allyEffects.test.ts`, `allyOffersValidation.test.ts`).

## B728 (+1 TS dell'Aura di Vita doppio)
Riprodotto sulla scheda del Campione: con la spunta «Aura del campione» accesa il +1 ai TS contro vuoto compariva sotto la spunta e come riga opzionale (stessa regola, due righe). Sulla scheda di chi riceve l'offerta ce n'è una sola. Correzione in `SituationalEffectsPanel.tsx`: con il gruppo acceso le righe «serve un tiro» che hanno già la loro riga opzionale non si ripetono sotto la spunta; a gruppo spento restano (dicono cosa darebbe). Vale per tutti i gruppi, non solo l'Aura di Vita. Test: sotto la correzione 3 occorrenze di «Aura of Life», dopo 2 (resistenza + riga opzionale).

## Le 12 aure del K16 (13 con quella ignorata di proposito)
| Aura | Esito |
|---|---|
| Oath of the Defender | NON modellata, **B729 aperto** (lacuna visibile nel K16, non in `ignoredForms`): la resistenza vale contro il tratto scelto dal Campione ogni giorno (scelta che l'offerta non porta), +5 con la reazione; la scheda non ha resistenze condizionate al tratto del nemico se non come testo |
| Undying Conviction | NON modellata, ignorata di proposito (`ignoredForms`): vale solo per i non morti sotto il tuo controllo |
| Aura of Faith | NON modellata, **B730 aperto** (lacuna visibile nel K16, non in `ignoredForms`): aggiunge holy/unholy ai Colpi degli alleati (AdjustStrike), dipende dalla santificazione del concedente e la scheda non legge tratti del Colpo da un effetto ricevuto |
| Demon's Knot | **offerta** `aura:item:demons-knot` (collana indossata): -1 di stato ai TS di Volontà entro 9 m. Su di sé già c'era. Nome IT dall'equipaggiamento («Nodo del Demone») |
| The Hollow Star | **su di sé**: la `GrantItem` «stordito 1» ha predicato `self:trait:dero` (nessuna ascendenza Player Core è Dero) e non rende più l'effetto parziale; il +1 di oggetto a Occultismo arriva a chi la tiene con la spunta `self:effect:the-hollow-star` («La Stella Cava»). L'offerta c'era già |
| Glorious Banner | coperto: su di sé lo applica il codice del Comandante, l'offerta del talento c'è già; il rilevatore non lo conta più come «non modellato» |
| Restful Banner (6 `AdjustModifier`) | promemoria: nessun consumatore reale della CD di Percezione (cercato: nessuna riga della scheda la mostra, la vede il GM). Forma propria `aura:promemoria-cd-percezione` in `ignoredForms` con il motivo |

**Correttivo dopo la revisione di #131:** (1) il promemoria del Riposo si riconosce solo dalle voci `aura:item:banner-of-the-restful*`; (2) il gruppo del pannello non mostra più una lista vuota quando tutte le sue righe sono già opzionali (test con Aura della Determinazione); (3) Oath of the Defender (**B729**) e Aura of Faith (**B730**) sono bug aperti nel registro e tornano lacune visibili nel K16 (tolte da `ignoredForms`: aure non coperte **2**); Undying Conviction resta ignorata perché vale solo per i non morti sotto il tuo controllo (la scheda del giocatore non è un non morto e gli evocati non hanno un pannello di regole).

K16, aure non coperte: **12 → 2** dopo il correttivo (Oath, Aura of Faith; 9 forme ignorate di proposito con motivo; `audit-out` regenerato in una cartella temporanea con `ruleCoverage.audit.test.ts`). Catalogo a 67 voci.

## Nomi IT da approvare
Nessun nome nuovo di aura/capacità: «Nodo del Demone» e «La Stella Cava» sono già i nomi dell'equipaggiamento nel progetto. Etichetta nuova del selettore: «Durata con Composizione Persistente (prova di Esibizione: fallimento 1, successo 3, successo critico 4 round)» (usa il nome del talento già in translations.ts).

## B729 e B730 chiusi (Giuramento del Difensore, Aura di Fede)

**K16, aure non coperte: 2 → 0** (le due erano `aura:non-modellata:oath-of-the-defender` e `aura:non-modellata:aura-of-faith`; il conteggio vero lo rigenera la CI con l'audit, in locale non lanciato). Undying Conviction resta ignorata di proposito.

- **Giuramento del Difensore** (`aura:champion:oath-of-the-defender`, `Giuramento del Difensore` è già in `feats.it.json`). Il tratto lo sceglie il Campione ogni giorno: è la scelta giornaliera del talento (`choiceMap.oathOfTheDefender`, già nel pannello situazionale); `getOathOfTheDefenderTrait` la legge, esclude celestial se holy e fiend se unholy. L'offerta porta `choices.trait` e il livello del Campione come grado (`rankFrom: 'level'`, `rankIsLevel`). Chi riceve ottiene una `Resistance` `custom` (condizionata, «danni da <tratto>») = 2 + floor((livello − 2)/5): 2/3/4/5 ai livelli 2/7/12/17. Se il Campione cambia tratto o livello, `reconcileAllyEffects` aggiorna l'effetto già accettato (anche le scelte). Senza tratto scelto nessuna offerta.
- **Il +5 della reazione è una spunta vera** (correttivo della revisione di #134): chi riceve trova nel pannello situazionale «Reazione del Campione: +5 resistenza (Giuramento del Difensore)» (atomo `self:effect:champions-resistance`, come in Foundry). Spenta la resistenza è 2/3/4/5; accesa vale la resistenza della reazione del Campione con il +5, cioè 7 + livello del Campione (14 al 7°, 19 al 12°), perché le resistenze contro lo stesso danno non si sommano (come `7 + @item.origin.level` nell'effetto Foundry); l'etichetta dice «solo contro il danno che ha innescato la reazione» e di spegnerla dopo. Due regole per tratto con predicato opposto, mai due resistenze insieme. La nota «solo sul tipo di danno più alto» è nelle `noteKeys` (`allyOffer.oathHighestNote`, EN/IT) e compare sulla carta.
- **Tratti vietati**: la scelta giornaliera del talento non offre più celestial al Campione holy né fiend all'unholy (`featDailyPicks.ts`); «Le mie offerte» mostra il tratto pubblicato accanto all'aura («tratto: non morto»).
- **Carta di Aura di Fede**: `effectDescribe.ts` ha il caso `AdjustStrike` («I tuoi Colpi ottengono il tratto sacro»), anche nella riga dell'offerta da accettare. Nomi dei tratti in IT: sacro / empio (già nei dati), aberrazione, celestiale, drago, immondo, non morto: da approvare («empio» al posto di «sacrilego» proposto nel correttivo, perché `Unholy` = «Empio» è già nei dati).
- Test del correttivo (6 in `allyBuffCatalogC2Oaths.test.ts`): spunta spenta/accesa, nota, tratti vietati, tratto in «Le mie offerte», carta di Aura di Fede, hook di riconciliazione con cambio del tratto.
- **Aura di Fede** (`aura:champion:aura-of-faith`, «Aura di Fede» già in `feats.it.json`). Offerta con `choices.trait` = holy/unholy dalla santificazione del Campione (senza santificazione nessuna offerta). Capacità generale nuova: `AdjustStrike` (`mode add`, `property traits`) accettato tra le regole degli effetti degli alleati (`ALLY_EXTRA_RULE_KEYS`, solo voci con `extraRuleKeys`) e letto da `getAllyStrikeTraits` (`allyStrikeTraits.ts`), agganciato a `getStrikeTraits`. Chi accetta è l'«alleato consenziente»: l'accettazione è la conferma, nessuna spunta in più. Il tratto sparisce se l'offerta è ritirata.
- Test: `src/data/allyBuffCatalogC2Oaths.test.ts` (18, compresi i correttivi); aggiornati `ruleCoverage.audit.test.ts`, `allyBuffCatalog.test.ts` (69 voci), `allyBuffCatalogShareEdge.test.ts`.
- Nomi italiani dei due talenti: nessuno nuovo (già tradotti). Nuovi solo i nomi dei tratti, vedi sopra («Nomi dei tratti in IT … da approvare»).

## Da ricontrollare nel browser
- Campione (Giuramento del Difensore + tratto scelto nel pannello situazionale) e alleato in sessione: l'alleato vede «Giuramento del Difensore» con la resistenza condizionata al tratto; cambiando tratto il giorno dopo l'effetto si aggiorna. Campione santificato con Aura di Fede: l'alleato vede holy/unholy tra i tratti dei suoi Colpi.
- Bardo con Composizione Persistente (Maestro), sessione GM: «Offri agli alleati» → Inno Coraggioso: compare il selettore della durata (1/3/4 round); senza il talento non compare. L'alleato vede «rimasti 3 round».
- Campione con Aura di Vita e spunta «Aura del campione» accesa: il +1 TS contro vuoto sta solo nelle righe opzionali; spenta compare sotto la spunta.
- Chi tiene La Stella Cava: spunta «La Stella Cava» nel pannello situazionale, +1 Occultismo (oggetto). Chi indossa il Nodo del Demone: l'offerta compare in «Le mie offerte».
