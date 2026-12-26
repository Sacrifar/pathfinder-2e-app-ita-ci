# Revisione #732: scostamenti da Foundry ricontrollati su AoN (claude/audit-scostamenti, punta f86f02328)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Ho rivisto in sola lettura il diff `946e8c98b..f86f02328` (7 commit). `merge-tree` con `origin/lavoro/migliorie-6` è pulito (b66c2d66d). Non ho lanciato test né `tsc`.

Fonti:
- txt: Player Core 2 (`01_PF2R - Player Core 2.txt`) e Player Core;
- JSON di Foundry;
- AoN, letto con l'agente web-fetch: Equipment 2660, Relics 13, Classes 63 e le 8 pagine del campione.

## 1. Le 4 B

**Colpo Preciso senza panache: giusto.** È la più pesante e l'ho verificata su tre fonti.
- **Player Core 2 txt (~9795):** «When you make a Strike with an agile or finesse melee weapon or agile or finesse unarmed attack, you deal 2 additional precision damage. If the Strike is part of a finisher, the additional damage is 2d6 precision damage instead». Il panache non compare.
- **AoN, Classes 63 (Remaster):** stessa frase. L'agente conferma che il panache serve solo ai finalizzatori.
- **JSON di Foundry (`precise-strike.json`):**
  - il `FlatModifier` ha predicato `{not: finisher}`, mischia o Flying Blade al 1° incremento, agile o accurata;
  - i `DamageDice` vogliono `finisher`, che a sua volta richiede panache.
- **La correzione:** toglie solo la voce `precise-strike` di `EXTRA_PREDICATES`, quindi valgono le regole di Foundry così come sono.
  - L'oracolo dei PG di riferimento ora aggiunge `precision.flat` al danno: Schermidore 1d6+2, 2d6+3, 2d6+6, 4d6+12, coerente con +2/+3/+4/+6 ai livelli.
  - Il test dopo verifica che Flying Blade funzioni senza panache e che non ci sia una spunta doppia.

**Skysunder: giusto.** Sono due regole diverse e ora l'app le applica entrambe, sotto la stessa spunta.
- **AoN (Equipment 2660):** fra i doni minori, «divine retribution Strikes made with Skysunder gain the deadly d4 trait».
- **Dono generico (Relics 13):** «Make a Strike against that foe, dealing an additional damage die on a hit».
- **Codice:** mantiene l'`ItemAlteration` di Foundry (letale d4, predicato `divine-retribution`) e aggiunge:
  - la spunta (`RollOption` attivabile, una volta per Colpo in `strikeTraitToggles`);
  - il dado in più.
- Il controllo `!rules.some(RollOption divine-retribution)` evita di aggiungerli due volte. Il passaggio da `map` a `flatMap` è tipizzato.

**Mighty Bulwark senza tipo: giusto.**
- **Testi:** il tratto Baluardo (Player Core ~20906) dice «you add a +3 modifier instead of your Dexterity modifier», senza tipo. Mighty Bulwark (PC2 ~12952) lo porta «from +3 to +4».
- **Foundry:** `FlatModifier` senza tipo più `AdjustModifier` che sopprime `dex`. Il +4 sostituisce la Destrezza, non si somma a lei.
- **Con la copertura:** prima, con il tipo circostanza, competeva con la copertura (+2 di circostanza); ora si somma, come vuole il testo (ricetta 3).

**Copertura da prono: giusto.**
- **Testo:** Take Cover (Player Core ~32152, AoN Actions 2307) da prono dà copertura maggiore solo contro gli attacchi a distanza.
- **Codice:** la quarta scelta `cover-greater-prone` dà +4 solo alla CA, e solo con la spunta «Contro attacchi a distanza» (`self:effect:cover-vs-ranged`). È giusto che non tocchi Riflessi né Furtività, perché il testo parla solo di attacchi a distanza.
- **Etichette:** IT ed EN presenti.

## 2. Campione di 8 A su AoN: tutte confermate

| Voce | AoN | App |
|---|---|---|
| Musical Accompaniment | «–4 circumstance penalty» | circostanza ✓ |
| Extract Poison | «next successful attack» | un solo attacco ✓ |
| Core Cannon | forza 3d6 anche al 20° (sale solo il fuoco) | 3d6 ✓ |
| Beastmaster's Sigil | sanguinamento persistente sul critico 1d6 / 2d6 / 3d6 | 1d6/2d6/3d6 ✓ |
| Swimming Animal | solo «unarmed Strikes» | solo senz'armi ✓ |
| Daemon Form | «20 temporary Hit Points» | 20 ✓ |
| Aberrant Form | portata 3 m già al 5° per gli attacchi che la dichiarano; le fauci del gogiteth non ne hanno; al 6° «+5 feet» | portata 3 m delle fauci solo dal 6° ✓ (il fix riguarda solo quelle) |
| Heart of the Kaiju | dati di un incantesimo di 9° rango | rango 9 ✓ |

Nota sulla tabella del report: la riga di Aberrant Form vale per le fauci di gogiteth e otyugh, non per tutte le forme. È giusta, ma conviene scriverlo, perché letta da sola sembra contraddire AoN.

## 3. Le 4 C: proposte

1. **Lo scudo occupa una mano.** Non è una C, è una A: Player Core (~21083-21086) dice «All shields, unless specifically noted… must be strapped to your arm and held in one hand, so you can't hold anything with that hand… A buckler, however, doesn't take» a hand.
   **Proposta:** tenerla e spostarla fra le A.
2. **Vantaggio del Cacciatore condiviso (Precisione), livello dei dadi.** Warden's Boon concede «your hunter's edge» all'alleato, e i gradini dell'11° e del 19° di Precision (`precision.json`) sono quelli della classe del Ranger.
   **Proposta:** tenere il livello del Ranger (decisione D3); è la lettura più diretta di «your».
3. **Adapt Self, nuoto.** Non c'è una regola generale sui multipli di 5. Però il movimento si conta a quadretti da 1,5 m, quindi una Velocità di 12 piedi muove comunque 2 quadretti (3 m). L'unica regola con un arrotondamento esplicito, il Salto (Player Core ~18254), dice «rounded down to the nearest 5 feet».
   **Proposta:** tenere l'app (25 → 10, cioè 3 m). È il risultato pratico sulla griglia, e il 13 di Foundry darebbe comunque 2 quadretti.
4. **Twirling Throw oltre il 1° incremento.** Flying Blade (JSON): «You apply your Precise Strike damage on ranged Strikes you make with a thrown weapon within that weapon's first range increment… and any other finisher that includes a Strike that can benefit from your precise strike». Twirling Throw (PC2 ~10186) toglie solo la penalità di gittata del 2° e 3° incremento, non estende Colpo Preciso.
   **Proposta:** tenere l'app (solo il 1° incremento). L'estensione di Foundry (`finisher:twirling-throw`, fino al 3°) non ha appoggio nel testo.

## 4. Le 4 R

Le terrei tutte e quattro. Nessuna mi sembra sbagliata.
- **Kitsune Spell Familiarity:** Figment è il nome Remaster di Ghost Sound.
- **Student of Perfection:** gli incantesimi qi sono il Remaster dei ki strike.
- **Claws of the Dragon:** decisione utente del 2026-11-24.
- **Incantesimi Legacy delle creature:** sostituirli con i nomi Remaster è coerente con il resto dell'app. Il report dice che non sono stati controllati uno per uno.

## Non verificato

- **Controlli:** suite, guardie, audit e build non li ho lanciati.
- **Audit:** la riga di Precise Strike in `k16Occorrenze.baseline.json` si aggiorna al prossimo giro completo, come dice il report.
- **Browser:** le 4 ricette restano al QA.
