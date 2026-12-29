# Revisione PR #767: uso al tavolo delle tattiche del Comandante

- **Punta:** 0baad52f9, ramo `claude/feat-tattiche-uso`.
- **Diff:** contro d5eaf91ed (la #766, ancora da unire); 7 commit propri.
- **Report del delegato:** `docs/report/feat-tattiche-uso.md`.

## Esito
**Approvabile dopo 1 media (M1).** 0 bloccanti, 0 alte, 0 basse, 1 cosmetica.

## 1. Regole, tattica per tattica (description completa dei JSON 8.6.1)
Ho controllato con uno script tutte le 37 tattiche: frequenza (`system.frequency`) e TS (`@Check[...]`, con `against:commander`) contro `TACTIC_USE`.
- **Usi:** 7 «una volta al giorno» (Ghigliottina Sanguinante, Cry Havoc!, Salva dell'Esecutore, Per Talmandor!, Balista Istantanea, Rivitalizzazione Sanguigna, Carica della Valchiria) e 7 «una volta ogni 10 minuti» (Cercare e Distruggere, Merlatura di Cadaveri, Muro Specchiato, Assalto a Piranha, Saltare Cadere e Bloccare, Pronti Mira Fuoco!, Carica Ruggente). La tabella coincide: nessuna in più e nessuna in meno.
- **TS:** coincidono tutti, compresi i due di Ghigliottina (Tempra e Volontà) e il TS base di Cry Havoc!. Sono tutti contro la CD di classe, e `getTacticDC` prende la CD «commander» (classe, seconda classe o Dedizione) con le penalità delle condizioni.
- **Numeri:**
  - Assalto a Piranha: resistenza ignorata pari al livello («equal to your level»).
  - Cercare e Distruggere: precisione pari a metà livello.
  - Prendere l'Altura: 25/15 ft (7,5/4,5 m), e 40/25 ft (12/7,5 m) con Conoscenza (Guerra) leggendaria. Il testo dice «o» e la carta scrive «o».
- **Tiri:**
  - Balista: competenza in armi da guerra, Colpo a distanza (Destrezza), bonus di oggetto pari a chi aiuta (al massimo +4), 10d12 perforanti. Con la progressione automatica vale il più alto dei due bonus di oggetto: è giusto, perché i bonus dello stesso tipo non si sommano.
  - Rivitalizzazione: 10d6 di cura.
  - Per Talmandor: il modificatore di controbilanciare è quello di Conoscenza (Guerra).
- **Conoscenza (Guerra) al posto di un'abilità:** Alpinistico (Scalare), Navale (Nuotare) e Ombre al Chiaro di Luna (Nascondersi, Muoversi Furtivamente) sono gli unici tre «Special» del genere, e lo chiedono solo «if you have this tactic prepared». È quello che fa `getLoreInPlace`.
- **Stendardo:** i tasti (tiri e «Usa») e le offerte si fermano solo con la Dedizione ad aura spenta. È coerente con B761 della #766, e riprendere un uso già segnato resta possibile.

## 2. Righe inerti e effetti sempre attivi
- Il pannello situazionale non ha righe nuove.
- Più Grandi Sono e Cercare e Distruggere sono predicati sul tiro: Spingere, Riposizionare o Sgambettare con «chi aiuta», e `seek-and-destroy-target`. Quindi sono spunte facoltative e non cambiano i totali.
- Alpinistico, Navale e Aspetta... sono offerte che l'alleato accetta, ognuna con la sua durata. Per Aspetta... il +1 vale solo «mentre Ritarda o ha Preparato»; la carta lo dice («Remove this effect when you stop Delaying…») e l'alleato la spegne. È accettabile: non esiste una condizione «sta Ritardando» da leggere.
- Il conteggio degli usi avvisa e non blocca (decisione approvata).
- L'azzeramento è giusto:
  - il riposo lungo azzera tutte le tattiche;
  - Rifocalizzare e «Fine incontro» azzerano solo quelle da 10 minuti.
- `usedTactics` resta anche se si toglie la preparazione, come dice il report (regola dell'introduzione). La migrazione la ripulisce.

## 3. Offerte agli alleati e stendardo spento
- **Nuove offerte:** `getOfferableAllyBuffs` le propone solo se la tattica è preparata e non è fermata da `bannerStopsTactic` (lo stendardo spento, solo per la Dedizione).
- **Offerte già fatte:** restano pubblicate anche se poi lo stendardo si spegne, perché `stillMeetsOfferRequirements` controlla solo che la tattica sia preparata. Per le regole è giusto: il segnale si dà quando si usa la tattica, e da lì l'effetto dura «until the end of your next turn» senza chiedere l'aura per tutta la durata. Spegnere lo stendardo non toglie quello che è già stato concesso.
- **Ritiro:** se la tattica non è più preparata, l'offerta si ritira. Succede ai preparativi del giorno, quando l'offerta è comunque scaduta.
- **«Tutti i compagni»:** `includesSelf` c'è solo per Alpinistico e Navale, gli unici due testi che dicono «you and each ally». Le altre tre tattiche hanno compagni scelti.

## 4. Lingua e 44 px
- **Lingua:** tutte le chiavi sono in en e in it, e i nomi italiani delle tattiche si leggono da `getContentNameIt('action', …)`. Dove si scrive in prosa compare «Conoscenza (Guerra)», come vuole il glossario (lotto D); «Sapienza» c'è solo nel messaggio di un commit.
- **44 px:** `.tactic-use-button` e la select di chi aiuta hanno `min-height: 44px`, e i colori sono dichiarati insieme al fondo. Non ho misurato nel browser: c'è una ricetta nel report.

## 5. La modifica a `ruleFields.audit.test.ts` non nasconde casi
Cambia solo la scheda di prova di Cry Havoc!, che ora deve averla preparata perché le Azioni mostrano solo le preparate. Il controllo è identico (riga fra le Azioni e partecipanti di partenza uguali alla sotto-opzione dei dati), e non cambiano eccezioni o elenchi. Anche gli altri test cambiati aggiungono solo la tattica preparata (`fix3dActions`, `grantedActions1k`, `secondClassPanels`) o contano le 5 voci nuove (`allyBuffCatalog`). In `allyBuffCatalogL7b` le tattiche escono da un controllo, ma il motivo è scritto e `tacticOffers.test.ts` le prova. Sono decisioni.

## M1 (media): «TS Volontà» e «TS Tempra semplice» contro il glossario, su ogni carta con TS e in stampa
- **Dove:** `it.ts:5697-5698`: `'tactics.use.dc': 'TS {save} contro CD {dc}'` e `'tactics.use.basicDc': 'TS {save} semplice contro CD {dc}'`.
- **Il glossario** (`GLOSSARIO-IT.md` righe 45-46 e 421, decisioni utente del 2026-12-04 e del 2026-12-07) dice:
  - i tiri salvezza si scrivono sempre con «su»: «TS su Volontà», mai senza;
  - basic save si traduce **«base»** («tiro salvezza base su Riflessi»).
- **Perché «semplice» è peggio:** nell'app «prova semplice» è il flat check («Prova semplice CD 11»). Sulla carta di Cry Havoc! «TS Tempra semplice» si legge come una prova semplice.
- **Dove si vede:** il testo compare su 10 tattiche (le 9 con TS e Cry Havoc!) e anche in stampa, in italiano.
- **Fix:** scrivere `'TS su {save} contro CD {dc}'` e `'TS base su {save} contro CD {dc}'`, e aggiungere un'attesa nel test italiano della carta.

## C1 (cosmetica): spazi persi
- `MyAllyOffersSection.tsx:152`: `? getContentNameIt('action', n) :getContentNameIt(...)`.
- `allyBuffCatalog.ts`, commento di Recupero Schermato: `(Comandante 4):«When`.
- `allyBuffCatalogL7b.test.ts`: `!e.grantedByJunction &&!e.grantedBy`.

È la solita svista di `replace_all`.

## Seguiti (non sono rilievi)
- **Ombre al Chiaro di Luna:** fa contare i compagni come «Following the Expert», che è un numero (il bonus di circostanza di Seguire l'Esperto). Secondo il criterio del report potrebbe meritare un'offerta. Però il testo non dice chi è l'esperto, e l'effetto «Seguire l'Esperto» è già nella libreria degli effetti. Da decidere in G5 o dopo, senza fretta.
- **Brandire:** nessuna tattica controlla «stendardo in mano». Il report lo distingue dall'aura, ma non c'è un controllo né per la classe né per la Dedizione. È preesistente e da mettere in lotto se serve.
- **Radunarsi a Me!** fermata ad aura spenta: è il criterio della #766, segnalato dal delegato.

## Da ricontrollare nel browser
- Le otto ricette del report.
- Con M1 corretta: sulla carta di Carica Ruggente in IT si legge «TS su Volontà contro CD N»; su Cry Havoc! si legge «TS base su Tempra».
- A 375: il tasto lungo «Controbilanciare (Conoscenza (Guerra)) +M» va a capo senza uscire dalla carta.

## Non verificato
- Niente suite, niente test:guardie, niente audit e niente browser.
- Ho letto il diff, le funzioni nuove (`tacticUse`, `tacticDC`, `tacticRolls`, `TacticUseBlock`, le offerte) e le description complete. La tabella degli usi e dei TS l'ho confrontata con uno script.
- Non ho visto la sincronizzazione vera in sessione.

---

## Ricontrollo alla punta 07f961fe5 (diff da 0baad52f9, un solo commit, nessuna unione)

**Esito: approvabile.** M1, C1 e i punti di Gemini sono chiusi. 0 alte, 0 medie, 0 basse. C'è 1 preesistente (PE1) da mettere in lotto, che avrei dovuto vedere nella prima revisione.

### Le correzioni
- **M1:** «TS su {save} contro CD» e «TS base su {save} contro CD», con le attese in italiano nel test DOM (Carica Ruggente e Cry Havoc!).
- **C1:** i tre spazi sono rimessi. Il commento di Recupero Schermato ha perso la «»» di chiusura, ma è solo un commento.
- **Balista:** chi aiuta entra come buff di oggetto (`selector: 'attack'`) dentro `calculateWeaponAttack`, quindi con i bonus di oggetto della scheda (mutageno) e con la progressione automatica vale il più alto, e non si sommano. Il test (+3 del mutageno contro 1 e 4 compagni: 29 e 30) lo prova.
- **Contrasto della carta di Cry Havoc!:** testo chiaro e select con il fondo della carta, alta 44 px. Il test legge il CSS.
- **Più Grandi Sono rinnovata:** `reconcileAllyEffects` aggiorna le scelte anche per le voci con `choices` proprie. Il test (3, poi 1) dà +1.
- **Precisione di Cercare e Distruggere:** `flatModifierBonusType` non restituisce più «untyped» quando c'è `damageCategory: 'precision'`. Ho controllato che la modifica non tocchi altre regole: nei dati Foundry (`src/data/pf2e`, `custom-items`) le FlatModifier di precisione sono 11, tutte **senza** `type`, e nel codice scritto a mano c'è solo questa. L'affermazione di U è giusta.
- **Tattiche da 10 minuti:** ora anche Curare Ferite (10 minuti di attività) le rimette, con il test. Quindi le azzerano il riposo lungo, Rifocalizzare, Curare Ferite, «Fine incontro» e il tasto sulla carta.

### Manca un riposo generico di 10 minuti?
Per il tavolo, no. Il caso tipico, cioè lo scontro e poi la pausa, è «Fine incontro», e tutti i Comandanti ce l'hanno. Per un Comandante senza Focalizzazione e senza Medicina che passa 10 minuti fuori da un incontro resta il tasto «Di nuovo disponibile» sulla carta, che è un solo clic. Il conteggio avvisa e non blocca, quindi non c'è un caso senza via d'uscita. Un tasto «Passano 10 minuti» nel dialogo del riposo sarebbe comodo anche per altre capacità ogni 10 minuti, ma è una funzione per tutta l'app, non di questa PR. Al massimo è un seguito facoltativo.

### PE1 (preesistente, da mettere in lotto): la descrizione delle offerte agli alleati è solo in inglese
- **Dove:** in `allyBuffCatalog.ts` le voci hanno `nameIt` ma non `descriptionIt`, e `buildAllyRulesEffectDef` copia solo `description`. Un giocatore italiano che riceve l'offerta legge il testo in inglese, per esempio «You have a climb Speed of 20 feet…» o le condizioni di Aspetta... e di Più Grandi Sono.
- **Quanto è esteso:** riguarda tutte le 82 voci, non solo le 6 tattiche di #767 e #769. Il delegato l'ha segnalato. Avrei dovuto vederlo nella prima revisione.
- **Fix:** aggiungere `descriptionIt` al tipo della voce e a `buildAllyRulesEffectDef`, scrivere i testi a lotti cominciando dalle voci con condizioni (le tattiche), e aggiungere una guardia per le voci senza testo italiano.
- **Gravità:** dipende da dove compare il testo. Se è sempre visibile sulla carta ricevuta, è un «inglese sempre visibile».

### Non verificato
Niente suite e niente browser. Ho letto il commit, i test nuovi e le regole di precisione nei dati (con uno script).
