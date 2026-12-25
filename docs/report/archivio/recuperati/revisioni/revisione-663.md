# Revisione #663 — lotto finestre di classe e Riposo (BRIEF T)

Branch `claude/fix-qa-finestre` (d1faa3eb6), base `lavoro/migliorie-6` a 7c9d8e523. Un commit, 16 file (8 di codice, 7 di test, en/it).

## Esito

**Da correggere: 0 alte, 0 medie, 1 bassa (B1).** Il resto è corretto. F-14 è conforme al manuale.

## Rilievi

### B1 (bassa) — F-5: il suggerimento dice «limite raggiunto» anche quando il motivo è un altro

`CraftingPanel.tsx`: `canAddDailyItem` restituisce `false` per quattro motivi diversi: slot di Alchimia Avanzata finiti, oggetto non idoneo (formula assente, livello dell'oggetto sopra quello del personaggio, niente tratto consumabile/alchemico), capienza erboristica finita, oggetto non erboristico. Il `title` però è sempre `crafting.dailyLimitReached` («Limite raggiunto: non restano slot di Alchimia Avanzata o capienza di preparazione erboristica»).
- Caso concreto (builder): Alchimista 5° con un oggetto giornaliero di 5° livello, poi il livello scende al 3°. Il «+» di quella riga è disattivato, con slot ancora liberi, e il suggerimento dice che il limite è raggiunto: è falso.
- Stesso caso con Erborista + Alchimista: un oggetto non curativo non passa `canPrepareHerbalItem`, anche con capienza libera.
- Rimedio: due messaggi, uno per gli slot o la capienza finiti e uno per l'oggetto non idoneo (oppure un testo neutro: «Non puoi prepararne altri: limite raggiunto o oggetto non idoneo»). Con un test sul caso del livello abbassato.

## Punto per punto

- **KO3**: `title={t('oracle.curseCorrectionHint')}` sul «Togli 1» della linguetta Maledizione, la stessa chiave della Panoramica. Il test DOM controlla il `title` in tutte e due le linguette. OK.
- **F-13**: `refillsWholePool` usa lo stesso elenco di talenti del calcolo del Rifocalizzare (riga ~210: Focalizzazione del Dominio, del Guardiano, Meditativa, del Confluire, della Tomba). La regola: Impossible Magic (Magus Remaster), Conflux Focus: «Whenever you Refocus, completely refill your focus pool». Conflux Wellspring (Secrets of Magic, pre-Remaster, `remaster: false`) richiede Conflux Focus, quindi nella build legale la spunta non cambia nulla. Nasconderla è corretto, e la riserva va comunque a 3 (test). OK.
  - Nota (non rilievo): l'elenco dei cinque talenti ora è scritto due volte nello stesso file (riga 93 su `character`, riga ~210 su `updated`). Una costante condivisa eviterebbe che si disallineino.
- **F-5**: il pulsante e il gestore usano la stessa funzione: disattivato vuol dire che il clic non fa nulla, e viceversa. Classe Doppia: `classViewOf(character, 'Alchemist')`, come prima. Test DOM con uno slot libero e con gli slot finiti. Resta B1.
- **F-7**: «Carica risorse classe» cerca la risorsa già caricata per nome, in tutte e due le lingue, e la aggiorna sul posto: nuovo massimo, usi correnti tenuti e limitati al massimo. Non la aggiunge una seconda volta. `loadedIds` evita che due modelli prendano la stessa risorsa. Idempotente: il test preme tre volte e la terza volta dà lo stesso risultato della seconda; id, massimo e usi spesi restano. OK.
  - Limite noto, accettabile: una risorsa creata a mano con lo stesso nome di un modello viene presa come quella del modello (aggiornato il massimo). La `frequency` non viene riaggiornata.
- **F-6**: `{spellName(spellId)}` al posto dell'id grezzo, con la funzione già usata nella stessa finestra (righe 385, 659, 672). Test DOM. OK.
- **F-12**: il contesto delle formule ha `@actor.system.attributes.classDC.totalModifier` e `.value` (modificatore della caratteristica chiave più competenza, 10 + quel valore). Le regole che lo leggono sono tre talenti (Dedica del Trappolaio, Esperto di Trappole, Avvelenatore Letargico: `AdjustModifier` su `inline-dc`). Il test confronta col calcolo a mano e controlla che non ci siano avvisi.
  - Nota: con la Classe Doppia usa la CD della prima classe (`classKeyAbility`/`classDCProficiency`). Per le trappole conta la CD di classe migliore. Oggi la differenza appare solo se la seconda classe ha una CD più alta. È un caso stretto e prima il valore mancava del tutto: lo segnalo, non lo blocco.
  - Il primo test (Negromante + Mago che crea schiavi, senza i tre talenti) probabilmente era già verde prima: l'avviso nasce dai talenti, ed è il secondo test a coprirlo. Non è un problema.
- **F-14**: regola verificata. Player Core 2 (`01_PF2R - Player Core 2.txt` ~5539 e ~5562): il Campione è «a warrior in the name of a deity» (la divinità è obbligatoria), e l'incantesimo di devozione è «either shields of the spirit or a spell based on your deity's divine font». Solo l'incantesimo del canale dipende dalla divinità. Il fix dà gli Scudi dello Spirito quando sono scelti, anche senza divinità. Senza divinità e senza scelta non dà nulla. La scelta «shields» è sempre offerta nel piano (`featurePlanChoices.ts` ~203: `values = ['shields', ...]`), quindi il caso si raggiunge davvero. Senza divinità «heal» non vale (test). La decisione del delegato «da confermare» è corretta: un personaggio senza divinità è incompleto per le regole, ma nel builder la scelta che non ne dipende deve valere.

## Test

Significativi: uno per punto, DOM dove il problema era nell'interfaccia (Oracolo, Grimorio, Artigianato, Risorse, Riposo), puri dove era nel calcolo (Campione, formule). Non ho lanciato test.

## Comandi eseguiti

`git fetch`, `git diff 7c9d8e523...origin/claude/fix-qa-finestre`, `git show`/`git grep` su RestModal, CraftingPanel, alchemistQuickAlchemy, featurePlanChoices, i dati Foundry (`attributes.classDC`, `conflux-wellspring.json`); grep nei manuali (Impossible Magic, Secrets of Magic, Player Core, Player Core 2).

## Da ricontrollare nel browser

- Mago + Oracolo (Fiamme) 5°, maledizione 2 → finestra Oracolo → linguetta Maledizione: passando sopra «Togli 1» compare il suggerimento della Panoramica. IT ed EN, 1440.
- Psichico + Magus 18° con Focalizzazione del Confluire e Sorgente del Confluire, riserva 0/3 → Riposo: nessuna spunta «Ho speso almeno 3…», e dopo Rifocalizzare la riserva è 3/3. 1440 IT.
- Guerriero 5° + Alchimista (Lanciabombe) → Creazione → Oggetti giornalieri: a 8/8 il «+» è grigio e ha il suggerimento; con uno slot libero è attivo. 1440 e 375 IT.
- Investigatore → Risorse → «Carica risorse classe» ×2: Fiale Versatili una sola volta; spendine una e ripremi: l'uso speso resta.
- Mago con incantesimo distintivo → finestra Mago → Grimorio: la sezione mostra il nome, non l'id.
- Negromante + Mago 12° → crea schiavi: console senza «Formula variable not found … classDC».
- Guerriero + Campione 5° senza divinità, devozione «Scudi dello Spirito» → compare la linguetta Incantesimi con Scudi dello Spirito e riserva 1; senza scelta niente linguetta.

## Delta d1faa3eb6..6d9a0ac59 (1 commit)

**B1 risolto, anche le due note. Approvata: 0 alte, 0 medie, 0 basse.**
- **B1**: `dailyAddBlock` dice perché il «+» è disattivato, con una chiave i18n per ogni motivo, e `canAddDailyItem` ne deriva: il pulsante e il gestore restano allineati.
  - Erborista: lotto pieno (`dailyHerbalFull`) se l'oggetto è tra le formule erboristiche, altrimenti non idoneo (`dailyHerbalIneligible`).
  - Alchimista: non idoneo (`dailyNotEligible`) prima degli slot finiti (`dailyLimitReached`, ora dice solo «slot di Alchimia Avanzata»).
  - Le quattro chiavi sono in en e it. Il test DOM fa la ricetta del livello abbassato (oggetto di 5° con il personaggio al 3°, slot liberi → «Non idoneo») e quella degli slot finiti, e controlla che i due messaggi siano diversi.
  - I due messaggi erboristici non hanno un test DOM, solo la presenza delle chiavi. Il ramo è semplice: lo accetto.
- **Nota della lista nel Riposo**: una sola funzione `refillsWholePool(c)`, usata dalla spunta e dal Rifocalizzare. OK.
- **Nota della CD di classe con la Classe Doppia**: il contesto delle formule prende la più alta tra la CD della prima classe e le voci `dedicated` di `classDCs`. Le voci `dedicated` sono solo quelle della seconda classe (`secondClassDCEntries`), mai quelle d'archetipo (`featProficiencies` scrive `dedicated: false`). `classDCs` si ricostruisce a ogni ricalcolo (`characterRecalculator.ts:199`), quindi spegnere la variante non lascia voci vecchie. Sulla vista della seconda classe (`isProjection`) vale solo la sua. I test coprono il Negromante come seconda classe con Guerriero, Mago e Barbaro: la vista legge la propria CD, la scheda la più alta, anche quando è quella della seconda classe.
