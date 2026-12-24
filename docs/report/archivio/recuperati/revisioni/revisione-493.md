# Revisione #493: tranche 2, lotti l04-l06 dei testi delle creature (claude/tranche2-l04-l06)

HEAD `76e95f7a1`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l04-l06.it.json`, 386 voci);
- una voce in `src/data/effectNamesIt.ts` (`'Blood Wake': 'Scia di Sangue'`);
- il report.

La revisione è in sola lettura (`git show`, `git grep`, node sui JSON estratti in `r493/` nello scratchpad).

**Campione di fedeltà: 65 voci,** una ogni 6 per lotto: l04 19, l05 23, l06 23. Ho letto per intero anche le voci dei dubbi: l04 #18-21, #39, #53-54.

**Glossario: tutte le 386 voci,** con lo script `r493/pat.mjs`. Lo script cerca:
- «terreno difficile superiore», «tiro salvezza di/della», «Tiro Salvezza»;
- prova piatta/secca, «gelo», «Drenato», «Indebolito/Debilitato»;
- piedi, ft e miglia, «risucchio vitale», «focus»;
- l'ordine di «danni <tipo> persistenti», «kobold», le forme di «danni spirituali»;
- residui inglesi;
- dadi, CD, ±N e conversioni in metri confrontati con l'inglese.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1: «terreno difficile superiore» invece di «maggiore» (1 voce)
l05 #63 (Krampus): «ignora il terreno difficile e il terreno difficile superiore causati da neve e ghiaccio».
- È la stessa regola della #490 B1: il glossario (Creature T10-T12) dice greater difficult terrain = **terreno difficile maggiore**.
- I testi in app scrivono «maggiore» 109 volte.

**Proposta:** «terreno difficile maggiore».

### B2: «Effetto: Ondata di Nanoniti (Glow)», con l'inglese sullo schermo (l04 #39, Android Infiltrator)
- È la resa che il parser dà di «Effect: Nanite Surge (Glow)», ed è il dubbio 3 del delegato.
- Il nome «Ondata di Nanoniti» esiste già in `translations.ts:1164`, ma «(Glow)» resta in inglese nel testo italiano.

**Proposta:** una voce in `EFFECT_NAME_IT_OVERRIDES`, `'Nanite Surge (Glow)': 'Ondata di Nanoniti (Bagliore)'`, e la stessa resa nel testo. È lo stesso schema di «Blood Wake» in questa PR.
- **Nota (preesistente, fuori lotto):** il talento si chiama «Ondata di **Nanoniti**», mentre le descrizioni dei talenti e questa prosa scrivono «**naniti**» (9 volte). La scelta è dell'utente.

## Dubbi del report
1. **Witchfire.** Le rese in app sono due: «Fuoco di Strega» è *Witchflame*, la maledizione (intestazione in `lotto-2`, «Innesco del Fuoco di Strega» in `lotto-1`); «Fiamma Stregata Opportuna» è *Opportune Witchflame* (`lotto-1`).
   - «fuoco stregato» per la creatura *Witchfire* è una parola inglese diversa, e nei testi si distingue: «il fuoco stregato … immune al fuoco di strega». Il Colpo «carezza del fuoco di strega» segue Witchflame, ed è giusto così.
   - L'unica resa fuori serie è l'intestazione **preesistente** «Fiamma Stregata Opportuna». Con Witchflame = Fuoco di Strega sarebbe «Fuoco di Strega Opportuno».
   - Proposta: tenere «fuoco stregato» per la creatura e, se l'utente vuole la famiglia allineata, correggere solo quell'intestazione. È fuori lotto.
2. **jeweler beast / bauble beast (l04 #53-54).** È la stessa creatura: le due voci hanno `creatures: ["Bauble Beast"]`, quindi «jeweler beast» è un residuo dei dati inglesi.
   - Proposta: unificare a «bestia dei ninnoli», il nome della creatura, anche in #53. Due nomi per la stessa scheda confondono al tavolo.
3. **Inno Coraggioso / Inno di Raccolta.** Sono giusti. Il Remaster ha rinominato Inspire Courage in *Courageous Anthem* e Inspire Defense in *Rallying Anthem*.
   - Nell'app: `spells.it.json` ha `"Rallying Anthem": "Inno di Raccolta"`, e «Inno Coraggioso» è il nome della spunta del Bardo e della libreria degli effetti.
   - Rendere i nomi vecchi con quelli Remaster è lo stesso criterio di Remove Curse = Purificare Afflizione.

## Coerenza dei nomi proposti con i nomi già in app
I nomi da approvare non li giudico. Ho solo cercato incoerenze con `creatures-summon.json`, `creatureNames.ts`, `translations.ts`, `spells.it.json`, `equipment.it.json` e i testi già in app.
- **Coerenti:**
  - golem: «golem di legno», «golem fossile», «golem di mitral», come «Golem di Ferro» e «Mitral» negli oggetti;
  - qualificatori: «sfinge anziana» (Elder = Anziano, come «Tsunami Elementale Anziano»), «vrykolakas antico» (Ancient = Antico);
  - «rakshasa maharaja», come «Rakshasa Raja»; «dracolisco bianco», come nero/blu/verde di l02;
  - wisp lasciati in originale, come «Wisp del Fuoco/dell'Acqua»; «ghoul di Leng»; «averla del terrore», già 5 volte nei testi;
  - «Conoscenza (Miniere)», già 3 volte in app; il protetto e il Legato, da «Legame con il Protetto».
- **Rese ricorrenti allineate all'app:**

| Resa | Volte in app | Volte nelle voci nuove |
|---|---|---|
| danni da vuoto | 123 | 18 |
| danni da vitalità | 20 | 3 |
| «Punti Ferita di guarigione» | 27 | 8 |
| controbilanciare | 214 | 20 |
| 1 miglio = 1,5 km | 37 | 2 |
| Percezione Tellurica (glossario) | — | 1 |
| «penalità di … di –N», con il trattino lungo | 225 | 16 |

  Anche licantropo per *werecreature* nella prosa di Change Shape è allineato: 21 volte in app.
- **Incantesimi citati:** coincidono con `spells.it.json` e sono Incubo, Assassino Fantasmatico, Calamità Fantasmatica, Evoca Entità, Plasmare il Legno, Lamenti dei Dannati, Impulso Caritatevole, Scrutamento, Geas, Contingenza, Velocità, Suggestione, Da Pietra a Carne, Pietrificare, Forma Animale, Portale, Possessione, Riscrivere la Memoria e Calmare.

## Campione: fedeltà
Le 65 voci sono fedeli all'inglese: niente omissioni di regole, numeri, dadi e CD giusti, distanze in metri (anche ±N m nei bonus di Velocità). Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate (Prosciugata, Maldestra, Spaventata, Stordita, Impreparata, Prona);
- tratti, «bonus/penalità di circostanza/stato di ±N», «penalità per attacchi multipli»;
- azioni (Squarciare, Inglobare, Fuggire, Sostenere un Incantesimo, Ricordare Conoscenza, Curare Ferite).

**Nota, non un rilievo:** in l05 #78 (Leng Ghoul) «regains 6d6 healing Hit Points» diventa «recupera 6d6 Punti Ferita», senza «di guarigione». Altrove i lotti lo scrivono (l04 #6). Il senso non cambia.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi.
- Nessuna prova nel browser.
- Le 321 voci fuori dal campione le ho controllate solo con i pattern, senza leggerle.
