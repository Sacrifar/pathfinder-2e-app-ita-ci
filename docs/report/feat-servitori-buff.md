# Servitori: effetti, aure e condizioni (PR 1 di 2)

Ramo `claude/feat-servitori-buff`, partito da `claude/feat-servitori-iniziativa` (**da unire dopo #749**), PR in bozza verso `lavoro/migliorie-6`.

## Esito

Compagno animale (di classe compreso), famiglio, costrutto dell'Inventore ed evocazioni hanno ora le loro carte di effetti e condizioni, ricevono le aure accese e gli effetti «tu e i tuoi alleati» del PG, e i numeri sulla carta li contano. **Restano per la PR 2:** offerte degli alleati della sessione accettate per un servitore, stampa, riga dei servitori nell'iniziativa.

## File cambiati e comportamento

| File | Cosa |
|---|---|
| `types/character.ts` | `Character.minionStates` (condizioni, effetti, spunte per servitore), ripulito da `migrateCharacter` |
| `utils/minionStates.ts` (nuovo) | aggiunta, rimozione, valori, spunte |
| `utils/turnEffects.ts`, `compositionDuration.ts`, `RestModal.tsx`, `summonedCreatures.ts`, `PetsPanel.tsx` | durate e condizioni dei servitori nei turni del padrone, a fine scontro e col riposo; spariscono con l'evocazione o il pet tolto |
| `utils/minionModifiers.ts` (nuovo) | cosa raggiunge un servitore e quanto vale: carte proprie, aure del PG (con i loro interruttori), composizioni e «tu e i tuoi alleati», condizioni; immunità, senza mente (mentali), nessuna lingua (linguistici) |
| `utils/minionView.ts` (nuovo) | CA, TS, Percezione, abilità, Colpi e danni con i modificatori |
| `data/allyBuffCatalog.ts`, `utils/allyOffers.ts` | campo `traits` e `mental` su 16 voci |
| `components/desktop/MinionEffects.tsx`, `styles/minion-effects.css` (nuovi), `PetsPanel`, `SummonCard`, `ClassCompanionPanel`, `InventorModal`, `i18n` | riquadro «Effetti e condizioni» con «+ Condizione» e «+ Effetto» |
| `docs/MAPPA-APP.md`, `docs/CSS-MAPPA.md` | righe nuove |

**Cambia anche il PG:** «Spaventato» aggiunto dal sorgente delle condizioni ha l'id dei dati, non lo slug, e `turnEffects` cercava lo slug: a fine turno non scendeva mai. Ora scende (test visto rosso prima del fix).

**Regole usate** (Player Core 1): «Minions», p. 301 (nel turno del padrone, 2 azioni, 0 reazioni; gli animali seguono l'istinto, i senza mente non agiscono); il compagno animale ha i tratti animal e minion (p. 206); «Speech» del famiglio, p. 213 (parla solo con quell'abilità). Il compagno animale non ha lingue nel suo blocco: non capisce gli effetti linguistici; non è senza mente. Il costrutto non è senza mente e parla solo con la modifica che gli dà una lingua.

## Comandi eseguiti

- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori (60 avvisi preesistenti).
- `npx vitest run` (maxForks 2) su: pannelli dei compagni, SummonCard, InventorModal, turnEffects, summonedCreatures, compositionDuration, allyOffers, allyEffects, summonModifiers, importCycles, chunkCycles, i18n, minion*, MinionEffects, allyBuffCatalog, styles: 102 file, 991 test, tutti verdi.
- Dopo la revisione #751: 99 file, 1089 test verdi. Dopo le resistenze (revisione #752): 117 file, 1058 test verdi; dopo il Giuramento del Difensore: minion*, PetsPanel, MinionEffects (149 test) verdi. Ogni volta `tsc` pulito e lint 0 errori.
- Le prove della finestra del Ranger e di quella dell'Inventore (`PetsPanel.minionDefenses.test.tsx`) sono scritte dopo la correzione, non viste rosse.

## Cosa NON è verificato

- Suite completa, `test:isolated`, audit, build, `test:guardie`: non eseguiti (vietati sul PC dal brief), li fa la CI.
- Niente nel browser. CSS (`minion-effects.css`, 44 px sotto i 768) non misurato: nessun browser.
- Lo scenario aggiunto in `src/audit/testoItComponenti.ts` (PetsPanel con effetti sul compagno) è solo controllato dai tipi: lo gira l'audit in CI.
- Le durate che scendono nei turni richiedono la sessione: coperte da test, non provate dal vivo.

## Da ricontrollare nel browser

Fixture in `scripts/qa/fixtures`. Ogni ricetta a 1440 e a 375, IT ed EN.

1. **Famiglio** (`D-strega-famiglio-L5`, linguetta Compagni). Partenza: CA 17, Tempra +9, Riflessi +7, Volontà +9, Percezione +8. «+ Condizione» → Spaventato 2: CA 15, +7 / +5 / +7, Percezione +6. «+ Effetto» → Eroismo di 3° rango: CA 15, +8 / +6 / +8, Percezione +7, carta «Eroismo · round rimasti: 100». «+» e «−» cambiano il valore della condizione; «×» toglie tutto e tornano i numeri di partenza. Ricaricare la pagina: le carte restano.
2. **Compagno di classe** (`Q18-ranger-gittata-L8`). Partenza: CA 23, TS +12 / +13 / +11, Percezione +11, Fauci +13, 1d8+2. Eroismo (3°): CA 23, +13 / +14 / +12, Percezione +12, Fauci +14. Poi Spaventato 1: CA 22, +12 / +13 / +11, Percezione +11, Fauci +13. Le stesse carte si vedono nella finestra del Ranger.
3. **Costrutto** (`DCP1-inventore-costrutto-L3`, finestra dell'Inventore). Partenza: CA 18, TS +7 / +8 / +6, Percezione +6, Schianto +8 1d8+3. Nauseato 1: «Immune: non si applica», numeri uguali. Maldestro 1: CA 17, Riflessi +7. Tolte le condizioni, Eroismo (3°): TS +8 / +9 / +7, Percezione +7, Colpi +9, danni uguali.
4. **Aure** (`G-campione-aura-L14`: linguetta Compagni, «Aggiungi famiglio o compagno» → compagno animale, Lupo). Partenza: CA 29, TS +18 / +19 / +17, Percezione +17. Sul lupo compaiono «Aura di Vita · tua aura» (con spunta) e «Aura di Rettitudine · tua aura»; spuntando la spunta di Aura di Vita i tre TS diventano +19 / +20 / +18. Le due carte dicono «Resistenza vuoto 5» e «Resistenza empio 5» e tra le statistiche del lupo compare «Resistenze: vuoto 5, empio 5». Spegnendo l'aura del campione nel pannello degli effetti situazionali le due righe spariscono e i TS tornano +18 / +19 / +17.
5. **Composizione** (`G-bardo-composizioni-L5`: aggiungere un famiglio senza abilità). Partenza: CA 17, TS +7 / +9 / +9, Percezione +8. Lanciare Inno Coraggioso: sul famiglio «Inno Coraggioso · da te» con la spunta «+1 … solo se: …paura»; spuntandola i TS diventano +8 / +10 / +10.
6. **Privo di mente** (`O3S6-mago-evocazioni-riti-L20`: evocare una creatura con il tratto «Privo di mente», per esempio uno scheletro). Annotare CA, TS, Percezione e Colpi della carta; «+ Effetto» → Inno Coraggioso: «Privo di mente: gli effetti mentali non si applicano», e CA, TS, Percezione e Colpi restano identici a quelli annotati.
7. **Riposo** (ricetta 1 con Eroismo acceso): il riposo lungo toglie la carta.
8. **A 375**, dalla linguetta Compagni, dalla finestra del Ranger e dalla finestra dell'Inventore: «+ Condizione» e «+ Effetto» si aprono sopra la finestra, si scorrono, si chiudono con «×» e col tasto Indietro senza chiudere la finestra sotto.
9. **PG** (con sessione, login): Spaventato 2 aggiunto dal sorgente al PG e al famiglio; a fine del proprio turno diventano 1.
10. **Turni** (con sessione, login): Eroismo sul famiglio, i round rimasti scendono di 1 a ogni proprio turno.

11. **Postura del Cineticista** (`G-cineta-scudi-frantumati-L12`: aggiungere un famiglio). Annotare la CA del famiglio. Sul PG accendere l'effetto «Scudi Frantumati»: sul famiglio compare la carta «Scudi Frantumati · da te» e la CA sale di 1; spento l'effetto, torna com'era.
12. **Resistenze** (`D-strega-famiglio-L5`, famiglio). «+ Effetto» → «Resistere all'Energia», tipo Fuoco, grado 4: la carta dice «Resistenza fuoco 10» e tra le righe del famiglio compare «Resistenze: fuoco 10» (EN «Resistance fire 10», «Resistances: fire 10»). Aggiungerne un secondo di grado 7 (sostituisce il primo): «fuoco 15». «×»: la riga sparisce. Stessa prova sul compagno (`Q18-ranger-gittata-L8`), anche nella finestra del Ranger («Resistenza: fuoco 10»), e sul costrutto (`DCP1-inventore-costrutto-L3`: «Resistenza fuoco 10»).

## Correzioni dopo la revisione (`revisione-751.md`)

- **B1**: campo `areaAllies` sulle voci di catalogo che valgono per tutti gli alleati nell'area; il filtro dei servitori è `composition || includesSelf || areaAllies`, anche per la carta accesa sul PG (posture dell'aura cinetica).
  - Dentro: Inno Valoroso, Chiamata alle Armi, Scudi dello Spirito, Scudi Frantumati, Accendere le Fiamme Interiori, Spettri nella Tempesta, Guardiani del Vetro Marino, Resistenza del Frutteto, Nimbo Termico. Benedizione, Benedizione divina, Stendardo del cavaliere, Aura Ectoplasmatica e Benedizione della Sfida (offerta solo a 3 azioni) c'erano già con `includesSelf`.
  - Fuori, perché i bersagli li sceglie chi lancia o serve una posizione precisa: Protezione, Resistere all'Energia, Convinzione, Radici Intrecciate, Diluvio (scoppio piazzato a distanza, «creatures in the area»), Difesa a Tappeto (adiacenti), le capacità dello scudo su un alleato, Condividi Cacciatore, gli impulsi a tocco.
- **B2**: «Privo di mente: gli effetti mentali non si applicano».
- **C1**: Athamaru Speranzoso ha il tratto `mental`.
- Test visti rossi prima del fix (5): Inno Valoroso sui Colpi, posture offerte o accese, postura scalata sul livello, guardia «ogni emanazione o aura cinetica dice se copre gli alleati», elenco dei mentali.

## Correzione della revisione #752 (resistenze)

- Le regole Resistance, Weakness e Immunity delle carte si sommano a quelle del servitore (`utils/minionDefenses.ts`): per tipo vale la più alta, come sul PG. Ogni carta dice cosa dà.
- Restano fuori dalle righe «sempre valide»: le resistenze solo contro certe fonti (tipo `custom`, Giuramento del Difensore: stanno sulla carta) e le regole con una condizione che le scelte non decidono (seconda regola di Nimbo Termico, giunzione del Cineticista).
- Controllati tutti gli effetti di libreria con queste regole: quelli senza righe hanno una scelta non fatta, una condizione indecidibile o sono bloccati dal tratto. Elemental Sheath non si risolve nemmeno sul PG (la sua scelta è annidata).
- Test visto rosso: Resistere all'Energia sul compagno e sul famiglio (`PetsPanel.minionDefenses.test.tsx`); il resto in `minionDefenses.test.ts`.
- Giuramento del Difensore: sul servitore la carta non diceva nulla, perché la spunta «reazione del Campione» lasciava indecisa anche la regola base. Ora le spunte `self:effect:` che il servitore non ha valgono spente: «Resistenza danni da non morto 4» (EN «Resistance damage from undead 4») sulla carta, col tratto del giorno. Test visto rosso.

## Ricontrollo: B3 e immunità del costrutto

- **B3**: nel confronto «all damage» (statblock) e «all-damage» (regole) sono lo stesso tipo, anche per le immunità; il tipo dato si scrive con gli spazi. Vale anche per le resistenze «a tutti i danni» proprie del costrutto.
- **Preesistente**: le 14 immunità proprie del costrutto compaiono nella finestra dell'Inventore (una riga «Immune: …») e in stampa (riga «Immunità»), insieme a quelle degli effetti e senza doppioni; nomi italiani come nelle schede delle creature.
- Test visti rossi prima (3): tipo di due parole nello statblock, riga della finestra, riga di stampa.
- Controlli: `tsc` pulito, lint 0 errori, 78 file / 690 test verdi.
- **Da ricontrollare nel browser** (`DCP1-inventore-costrutto-L3`, finestra dell'Inventore): «Immune: sanguinamento, effetti di morte, malattia, condannato, prosciugato, affaticato, guarigione, attacchi non letali, paralizzato, veleno, nauseato, privo di sensi, vitalità, vuoto» (EN «Immune: bleed, death effects, disease, doomed, drained, fatigued, healing, nonlethal attacks, paralyzed, poison, sickened, unconscious, vitality, void»). «+ Effetto» → l'effetto di libreria «Sand Form» non ripete «sanguinamento»; in stampa la riga «Immunità» del costrutto.

## Visto di passaggio

- `spells.innate.condition.mindlessUndead` scrive «non morti senza mente» (c'era già; il glossario dice «Privo di mente»).
- Le aure del campione ricevute da un alleato della sessione seguono il catalogo e le sospensioni del mittente; per i propri servitori vale in più l'interruttore dell'aura. Da guardare insieme nella PR 2.
- `useTurnEffects.ts` parla di un «manual button» per i turni che non ho trovato: fuori sessione le durate in round non scendono, né per il PG né per i servitori.
- `docs/report/qa-n264-U.md` è non tracciato nel worktree: non è di questo lotto, non toccato.

## Altri lettori controllati

- Carta del famiglio, del compagno (scheda e finestre di classe), del costrutto, dell'evocazione: usano le viste nuove.
- **PR 2:** `utils/printCompanions.ts` (compagno, famiglio, costrutto, evocazione stampati senza modificatori), `utils/sessionMinions.ts` → `InitiativeMinions` (PF e CA pubblicati senza modificatori), offerte della sessione.
- Esportazione e sincronizzazione: nessun elenco di campi da aggiornare (`minionStates` viaggia col personaggio).

## Decisioni (consigliate, da confermare se serve)

1. «+ Effetto» su un servitore non dà PF temporanei; contano i `FlatModifier` e le resistenze, debolezze e immunità (niente Velocità).
2. Un effetto «fino alla fine del prossimo turno del bersaglio» segue il turno del padrone (deciso dall'utente).
3. Un'aura del PG vale per tutti i suoi servitori: non si può togliere a uno solo (fuori portata).
4. I bonus d'oggetto di un effetto possono sommarsi alla bardatura del compagno: le carte non espongono le componenti.
5. Prosciugato non abbassa i PF massimi del servitore (nota sulla riga).
6. Un'evocazione capisce i linguistici se il suo statblock ha almeno una lingua.
7. Due voci del catalogo con lo stesso effetto possono comparire due volte; i bonus non si sommano (stesso tipo).
8. Le carte mostrano nome e spunte, non la descrizione; i bonus sempre validi sono già nei numeri.
9. L'eidolon e i tre incantesimi spirituali non ricevono nulla (brief).

## Checklist, test e advisor

- Test nuovi: `minionStates.test.ts`, `minionModifiers.test.ts`, `minionView.test.ts`, `MinionEffects.test.tsx`. Visto rosso prima del fix: «Spaventato» con l'id dei dati. Gli altri provano moduli e funzioni nuovi (scritti col codice).
- IT ed EN: chiavi `minion.*` in entrambe; nessun nome inglese nel test del riquadro in italiano.
- Nessuna riga situazionale nuova nel pannello; spunte solo sulla carta del servitore.
- Nessun dato calcolato salvato; nessuna doppia applicazione (le viste si applicano dal lettore, mai dentro `calculate*Stats`).
- `test:guardie`: non eseguito (brief).
- Advisor: 2 consultazioni. La prima ha fissato il taglio delle due PR, l'uso di `getAllyOffers` per le aure e la pulizia dello stato all'evocazione; la seconda ha trovato le carte senza contatore dei round e «Spaventato» che non scendeva.
