# Revisione PR #651 (T): etichette dei link agli incantesimi, nomi nelle descrizioni, guardia nuova

- **Branch:** `claude/fix-etichette-link-incantesimi` → `lavoro/migliorie-6`, 2 commit (`a15eb371d`, `2cd47d47f`).
- **File:**
  - `equipment-combat.it.json`, `feats.it.json`, `spells.it.json`;
  - il test `nomiIncantesimiNelleDescrizioni.test.ts`, ora tra le guardie (`scripts/test-guardie.mjs`);
  - il report del delegato.
- **Fuori da questa revisione:** il delta per «Integrità del Corpo» e Mighty Wings, che arriverà a parte.

**Esito: 0 alte, 1 media, 0 basse.**

## Rilievi

### M1 (media): Boreal Staff (Major), il link a Ray of Frost torna al nome legacy contro il glossario, e la guardia lo impone
In `equipment-combat.it.json` (Boreal Staff (Major)) il link `@UUID[Compendium.pf2e.spells-srd.Item.Ray of Frost]{Morso Gelido}` è diventato `{Raggio di Gelo}`.

Il glossario (`docs/GLOSSARIO-IT.md`, righe 140 e 184, lotto uniformazioni B e PR #525) dice: «Incantesimi legacy: l'etichetta nei testi prende il nome Remaster (Ray of Frost = Morso Gelido, Faerie Fire = Luce Rivelatrice)». La voce legacy Ray of Frost, come voce a sé, è «Raggio di Gelo», ma solo dove la versione legacy resta, cioè nelle creature con Spellstrike.

La guardia nuova confronta l'etichetta con `getContentNameIt` dell'incantesimo collegato, che per il legacy Ray of Frost è «Raggio di Gelo». Ha quindi segnalato come errore un'etichetta giusta per regola, e il fix l'ha cambiata. Per Faerie Fire il problema non si vede, perché lì anche la voce legacy ha il nome Remaster («Luce Rivelatrice», coppia nella whitelist dei duplicati). Ray of Frost è l'unico legacy con un nome proprio diverso, ed è l'unico caso emerso.

Senza correzione restano due problemi:
- il bastone mostra un nome diverso da quello che il glossario vuole;
- ogni futuro link a Ray of Frost con l'etichetta Remaster diventa rosso in test:guardie.

**Correzione proposta:**
1. Rimettere `{Morso Gelido}` nel Boreal Staff (Major).
2. Nella guardia, accettare per i legacy rinominati l'etichetta col nome del successore Remaster. Per esempio un elenco chiuso `LEGACY_LABEL: Record<string, string> = { 'Ray of Frost': 'Frostbite' }`, controllato con `nameIt(successore)`, con motivo e rimando al glossario. In alternativa, la voce `'src/data/i18n/equipment-combat.it.json|Ray of Frost|Morso Gelido'` in `LABEL_AS_WRITTEN`. La prima vale per regola e copre anche i link futuri.
3. Aggiungere un caso di test che prova l'eccezione (l'elenco di eccezioni «che non servono più» la tiene viva).

## Nomi controllati (a posto)
Ogni etichetta nuova è uguale al nome che l'app mostra (`translations.ts` prima, poi `names` di `spells.it.json`):

| Incantesimo | Nome | Fonte |
|---|---|---|
| Draw Blood | Far Scorrere il Sangue | translations.ts:768 |
| Carryall | Portatutto | spells.it.json |
| Incarnate Shadow Minuet | Minuetto Incarnato d'Ombra | translations.ts:840 |
| Confusing Colors | Colori Confondenti | spells.it.json |
| Phantasmal Custodians | Custodi Fantasmatici | spells.it.json |
| Harmonize Self | Armonizzare Se Stessi | spells.it.json |
| Qi Blast | Esplosione di Qi | spells.it.json |
| Flurry of Claws | Raffica di Artigli | spells.it.json |
| Illusory Creature | Creatura Illusoria | spells.it.json |
| Still Life Storage | Deposito di Natura Morta | translations.ts:738 |
| Beckon the Blasphemous Brethren | Richiamare i Fratelli Blasfemi | translations.ts:723 |
| Invent Code | Inventare il Codice | translations.ts:811 |
| Dispel Magic | Dissolvi Magia | spells.it.json |
| Cloudborne Haven | Rifugio nelle Nuvole | translations.ts:725 |
| Timely Reminder | Promemoria Opportuno | translations.ts:789 |
| Ghost Rush | Corsa Spettrale | translations.ts:807 |
| Call of the Quenching | Richiamo dello Spegnimento | translations.ts:718 |

- Per Carryall, Confusing Colors, Phantasmal Custodians, Harmonize Self, Qi Blast e Flurry of Claws l'originale usa come etichetta il nome legacy, ma il link punta all'incantesimo Remaster. In questi casi il nome dell'incantesimo collegato è giusto, a differenza di M1, dove il link punta al legacy.
- Nomi in maiuscolo anche in corsivo, come vuole la decisione dell'utente.
- «Il <em>Richiamo…</em>»: l'articolo è stato corretto insieme al nome.
- **Bone Moth's Kiss = «Bacio della Falena Ossea».** È il nome di `translations.ts:797`, quello che l'app mostrava già, ed è ora anche in `names`. Nel branch non resta «Falena d'Ossa» in `src` né nel glossario, e non ci sono duplicati con «Esplosione Ossea» o «Gabbia Ossea» (nomi diversi). «Scudo d'osso» per Bone Shield è coerente col nome dell'incantesimo.
- **Pocket Gala, «Servitori Fantasmatici».** Il plurale è voluto dalla frase ed è anche nell'originale. Unica voce di `LABEL_AS_WRITTEN`, va bene.
- **Borrow Time in `OWN_NAME_AS_PROSE`.** Nell'originale è un verbo: eccezione giusta.

## La guardia (falsi positivi)
- La risoluzione passa da `getContentNameIt` con `loadContentTranslations()` in `beforeAll`, come l'app; la #646 leggeva solo `names`.
- Copertura: tutti i `.json` di `src/data/i18n` (compresi i testi delle creature) e i `.ts` di `classFeatureDescriptionsIt`.
  - La regex accetta sia `@UUID[Compendium.pf2e.spells-srd.Item.X]` sia `@Compendium[pf2e.spells-srd.X]`.
  - L'obiettivo si cerca per `_id` o per nome.
  - L'apostrofo con la barra (`\'`) dei `.ts` è normalizzato.
- È a prova di vuoto: sotto i 500 link controllati il test è rosso, e così pure un'eccezione che non serve più.
- **Falsi positivi possibili.**
  - Il confronto ora tiene conto delle maiuscole, giusto per la regola «nomi di incantesimo maiuscoli».
  - Restano due classi di falsi positivi: le etichette flesse dalla frase (plurali, come Pocket Gala), gestite con `LABEL_AS_WRITTEN`, e i legacy rinominati (M1), oggi non gestiti.
  - Nei `.json` un `\"` dentro l'etichetta non è normalizzato. Oggi non ce ne sono (il test è verde), quindi non è un rilievo.
- **Costo.** Il file legge tutto `src/data/i18n` (testi delle creature compresi) e carica le traduzioni. In test:guardie va bene, ma la durata di questo file non è misurata nel report.

## Note (non rilievi)
- «Integrità del Corpo» compare ancora in `prerequisiteFixedIt.ts` (con il suo test) e due volte in `creatures-tranche-texts/l36.it.json`. Il delta annunciato di T dovrà dire se è il nome del privilegio legacy Wholeness of Body (da tenere) o un riferimento a Harmonize Self (da allineare).
- Il report dichiara test:guardie e check:delegato da fare.

## Comandi eseguiti
- `git diff origin/lavoro/migliorie-6...origin/claude/fix-etichette-link-incantesimi`.
- Script Python nello scratchpad per elencare le etichette cambiate.
- `git show` di `translations.ts`, `spells.it.json`, `GLOSSARIO-IT.md` e del report; `git grep` delle etichette legacy (Ray of Frost, Faerie Fire), di «Falena d'Ossa» e di «Integrità del Corpo».
- Tutto in sola lettura; nessun test lanciato.

## Da ricontrollare nel browser (italiano)
1. Bastone Boreale (Maggiore): nell'elenco degli incantesimi del bastone il link al trucchetto si chiama «Morso Gelido» (dopo la correzione di M1).
2. Bastone del Domatore (anche Superiore) e talento Disk Rider: link «Portatutto» che apre Portatutto.
3. Talento Mighty Wings: «Raffica di Artigli»; Heaven's Thunder: «Esplosione di Qi», due volte.
4. Incantesimo Bone Moth's Kiss: titolo e descrizione «Bacio della Falena Ossea», malattia compresa.
5. Wyrm Drinker: «Creatura Illusoria» come link e «(solo draghi)» fuori dal link.

---

# Delta 2cd47d47f → d114b7c0c (cb3f24e9b, e68cac5d5, 60a488692, d114b7c0c)

**Esito: 0 alte, 0 medie, 0 basse. M1 risolta.**

## M1: risolta
- `equipment-combat.it.json`: le due etichette del Bastone Boreale (normale e Maggiore) sono di nuovo `Ray of Frost]{Morso Gelido}`. Lo stesso vale per i due link in `feats.it.json` (righe 6874 e 8244 a d114b7c0c).
- Nella guardia, `LEGACY_LABEL = { 'Ray of Frost': 'Frostbite' }` confronta l'etichetta col nome del successore.
- Il test nuovo copre anche i link senza etichetta, e controlla che l'elenco serva ancora (nome legacy ≠ nome del successore) e che i link esistano (> 0). Così, se qualcuno rimettesse «Raggio di Gelo», la guardia diventerebbe rossa.

## «Se Stessi» e «Raggio di Gelo»
- `git grep -i "armonizzare se "` su `src` a d114b7c0c: 0 risultati. «Armonizzare Sé Stessi» ora ha l'accento in `spells.it.json`, `prerequisiteFixedIt.ts` (col test T2) e nelle due righe di `l36.it.json`. Le altre occorrenze di «se stessi/se stesse» sono prosa comune (descrizioni delle creature, `actions.it.json`), non nomi.
- `git grep "Raggio di Gelo"` su `src`:
  - nessuna etichetta di link;
  - la voce a sé in `spells.it.json` (`"Ray of Frost": "Raggio di Gelo"`, voluta, PR #525);
  - testo semplice dello Spellstrike in `l37` (Onyiji), `l40` (Ivarsa) e `l45` (Blade Magus), con i test di `GMMonsterStatBlock`. È l'eccezione scritta nel glossario alla riga 184, «nei testi delle creature resta Morso Gelido tranne in quelle con Spellstrike»: corretta, perché lì la creatura lancia il trucchetto legacy;
  - fixture QA e commenti.
- «Integrità del Corpo» resta solo nella voce del glossario T2, dove ora è dichiarata come resa del nome legacy e rimanda ad Armonizzare Sé Stessi. Nessun testo italiano la contiene: la guardia `/integrità del corpo|armonizzare se stess/i` su tutte le fonti italiane è vuota per costruzione.

## Mighty Wings: meccanica dei 27 m
- **Manuale.** Dragon Disciple non è nei .txt della cartella dei manuali: grep di «Dragon Disciple» e di «fly Speed increases to 90 feet» senza risultati. Ho verificato sulla description completa del JSON (`feats/archetype/dragon-disciple/mighty-wings.json`, livello 18):
  - «a fly Speed equal to your Speed»;
  - «If you spend 1 Focus Point to cast Dragon Wings, your fly Speed increases to 90 feet for the duration, unless your Speed is faster, and you gain the effects of Dragon Claws».
- **Regola.**
  - Il talento ha già `BaseSpeed fly = land`.
  - L'effetto di Ali di Drago (`max(60, land)`) viene sdoppiato: senza il talento resta 60; con `feat:mighty-wings` diventa `max(90, land)`. È esattamente «90 feet … unless your Speed is faster».
  - 90 ft = 27 m, coerente con la scala 1,5 m = 5 ft.
- **«Spendi 1 Punto Focalizzazione».** Ali di Drago esiste solo come incantesimo di focalizzazione (`spells/focus/dragon-wings.json`, tratti `focus` e `sorcerer`, Player Core 2). Quindi ogni lancio, e dunque ogni effetto acceso, costa un PF, e la regola sull'effetto non deve distinguere fra slot e focalizzazione. Resta fuori solo il lancio senza PF di un eventuale Ricaricare Focus gratuito: caso marginale, da tavolo.
- **Livello.** `feat:mighty-wings` passa per i talenti effettivi, filtrati per livello: a 17 il test ritrova 60. Lo stesso test copre il talento salvato come slug.
- **UI.** Il riquadro dell'effetto scrive una sola velocità. Non c'è un secondo interruttore situazionale (`self:effect:dragon-wings`): la regola vive sull'effetto. Va bene per la regola del pannello «solo voci che si attivano lì, senza duplicati».
- **Artigli di Drago.** L'etichetta `Flurry of Claws]{Artigli di Drago}` è giusta: l'originale dice «Dragon Claws» (l'incantesimo legacy), quindi l'eccezione in `LABEL_AS_WRITTEN` è motivata.
  - Il talento Claws of the Dragon resta «Artigli del Drago», e l'errata italiana di `r1Regole` dice «sostituisce il vecchio Artigli di Drago (Dragon Claws)», come da decisione dell'utente.
  - Il commento dell'errata («Dragon Claws … nothing to apply») è corretto: Raffica di Artigli non dà gli effetti del vecchio incantesimo.

## Note, non rilievi
- `prerequisitesT2It.test.ts`: manca uno spazio dopo `['Wholeness of Body', 'Armonizzare Sé Stessi'],`. È solo formattazione.
- `src/icons/names.ts:396` ha `"wholeness-of-body": { label: "Integrità del corpo" }`. È l'etichetta del catalogo delle icone, con la «c» minuscola come le voci vicine, e non è un link né un testo di regole. Il nome legacy lì è coerente col glossario; se il coordinatore vuole uniformare l'icona al successore, è fuori dal delta.

## Comandi eseguiti (delta)
- `git diff 2cd47d47f d114b7c0c` (codice, i18n, glossario).
- `git grep` a d114b7c0c di «se stess», «armonizzare se », «Raggio di Gelo», `Ray of Frost]{…}` e «Integrità del Corpo».
- Lettura con node della description e delle rules di Mighty Wings, dell'effetto e dell'incantesimo Dragon Wings.
- Grep dei manuali .txt: Dragon Disciple assente.
- Nessun test lanciato (sola lettura).

## Da ricontrollare nel browser (delta, italiano)
6. Stregone di 18° con Mighty Wings: senza Ali di Drago il volo è pari alla Velocità; accendendo l'effetto Ali di Drago la scheda mostra 27 m e il riquadro dell'effetto scrive una sola velocità (27 m); a 17° torna a 18 m.
7. Talento Mighty Wings in italiano: link «Artigli di Drago» e «27 m»; talento Claws of the Dragon: «Artigli del Drago», con «sostituisce il vecchio Artigli di Drago (Dragon Claws)».
8. Prerequisito «Wholeness of Body» di un talento del Monaco: si legge «Armonizzare Sé Stessi», con l'accento.
