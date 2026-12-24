# Revisione #498: tranche 2, lotti l22-l24 dei testi delle creature (claude/tranche2-l22-l24, Kingmaker)

HEAD `b3a2e16d5`. Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l22-l24.it.json`, 122 + 146 + 156 voci);
- il report `docs/report/tranche2-l22-l24.md`.

Nessun file di codice cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r498/`, nello scratchpad.

- **Campione di fedeltà: 61 voci,** l22 una ogni 6 (21), l23 una ogni 7 (21), l24 una ogni 8 (19), più le voci dei dubbi (l22 #13, #15, #41, #55; l23 #44, #76).
- **Glossario: tutte le 424 voci,** con `r493/pat.mjs`, più Intimidire/Intrattenere, Shield Block, licantropo e i nomi di luogo inglesi.
- **Effetti: tutte le 424 voci,** con `r496/eff.mjs`, contro i nomi delle capacità già in app.

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: l22 #55, «Rimuovere Maledizione» invece di «Purificare Afflizione»
- Inglese: remove curse, l'incantesimo pre-Remaster. Nel Remaster è diventato *cleanse affliction*, che in `spells.it.json` si chiama «Purificare Afflizione».
- Nei testi delle creature i precedenti sono misti: «Purificare Afflizione» 2 volte (bestiario, lotti 10 e 40), «rimuovere maledizione» 2 volte (lotti 5 e 7).

È lo stesso criterio della #493 (Rallying Anthem e gli altri): quando un incantesimo del vecchio regolamento ha un erede nel Remaster, la prosa usa il nome che l'app mostra nella lista degli incantesimi. Al tavolo il GM cerca «Purificare Afflizione» e lo trova; «Rimuovere Maledizione» nell'app non esiste come incantesimo.

**Resa consigliata: «Purificare Afflizione»** (maiuscolo, nome di incantesimo). Seguito facoltativo, fuori lotto: allineare le 2 «rimuovere maledizione» dei lotti 5 e 7.

### B2: l23 #76, Release Jewel: «Jewel» è il cane, non una gemma
- Il testo dice «Se Pavetta non Sostiene la sua azione **Rilasciare la Gemma**, **Jewel** può…»: nella stessa frase il nome è tradotto (gemma) e lasciato in originale (Jewel).
- Il nome della capacità «Rilasciare la Gemma» non è nuovo: viene da `lotto-1.it.json` (`names`, «Release Jewel», riga 2770), quindi anche l'intestazione è sbagliata già in app.

Jewel è il nome proprio del cane di Pavetta, e i nomi dei PNG e degli animali con nome restano in originale (riga 11 del glossario).

**Resa consigliata: «Sguinzagliare Jewel»**, sia nel nome in `lotto-1` sia in l23 #76. «Release» qui è liberare l'animale perché attacchi: «sguinzagliare» lo dice in una parola ed evita il doppio senso. Il nome in `lotto-1` è preesistente, ma va cambiato insieme alla voce, altrimenti intestazione e prosa non coincidono.

### B3: «di N° livello» e «di N° rango» per gli incantesimi, nella stessa PR
- l23 #61 (Quickened Casting): «incantesimo … di **4° rango**».
- l24 #19, #40, #53, #87, #114 (Quickened Casting, 5 voci): «di 8° / 7° / 4° / 6° / 8° **livello**».
- l24 #112 (Contingency): «Trasferire, intensificato al **5° livello**».

L'inglese dice «4th level» in tutte e due le forme: la PR lo rende in due modi diversi. Gli altri incantesimi della PR usano già «rango» (l22 #55, l23 #130 e #132, l24 #7).

**Resa consigliata: «rango»** nelle 6 voci di l24. È la parola del Remaster per gli incantesimi, ed è quella che la scheda mostra negli slot. Restano «livello» le frasi sui livelli delle creature, come l24 #3 «un animale di 1° livello o superiore», che è corretta.

## Luoghi (riga 11 del glossario)
I 4 luoghi nuovi non hanno nessuna resa concorrente in app:
- **Mille Respiri** (Thousandbreaths): compare già una volta in app, nella stessa forma;
- **Culla di Lamashtu** (Cradle of Lamashtu);
- **Lago delle Candele** (Candlemere);
- **Casa ai Confini del Tempo** (House at the Edge of Time).

Anche gli altri nomi geografici coincidono con l'app: Terre Rubate. Pitax, Drelev e Brevoy restano invariati, come nomi propri di una parola sola.

**Rese consigliate: le 4 proposte del report.** Seguito facoltativo: aggiungere i 4 nomi inglesi a `LUOGHI_INGLESI` in `src/data/i18n/luoghiGolarion.test.ts`, così la guardia li cerca nei testi futuri.

I PNG restano in originale, come dice la stessa riga 11: Stag Lord, Horned Hunter, Tiger Lord, Knurly Witch, Wriggling Man, Old Crackjaw, Tree that Weeps, Lonely Warrior, Gardener. «Re delle Lanterne» e «Vecchio Dente Aguzzo» (Old Sharptooth, da «Invocare Vecchio Dente Aguzzo» in `lotto-1`) riusano le rese già in app; Old Crackjaw, che in app non ha una resa, resta in originale.

## Dubbi: rese consigliate

| Dubbio | Resa consigliata | Perché |
|---|---|---|
| remove curse (l22 #55) | **Purificare Afflizione** | Vedi B1. |
| Release Jewel (l23 #76) | **Sguinzagliare Jewel** | Vedi B2: Jewel è il nome del cane e resta in originale. |
| Attacks of Opportunity (l23 #44) | **Attacchi di Opportunità** | Coincide con l'intestazione `gmCheat` «Attacco di Opportunità» e con 13 precedenti. |
| werecreature (l22 #13, #15) | **licantropo** nella prosa; «nello stesso tipo di creatura mannara» nella formula della maledizione | Glossario: werecreature = licantropo. La formula della maledizione ha 4 precedenti identici in app. |
| «4th level» degli incantesimi | **rango** | Vedi B3. |

## Regole: rispettate
- **Glossario:** 0 «Esibizione», 0 «Intimidazione», 0 «Parata con lo Scudo»; «Blocco con lo Scudo» 1 volta.
- **Danni persistenti:** «danni persistenti da sanguinamento» per bleed.
- **Prosciugare la Vita** (Drain Life, l24 #101-102) con «Prosciugato».
- **Falsi positivi dello script:** «gigante del gelo» (è il nome della creatura Frost Giant, non un tipo di danno), l23 #40 «Conoscenza della Navigazione» (forma già accettata), la CD di controbilanciare di l24 #63.

## Effetti
- **9 «Effetto: X» coincidono** con il nome della capacità.
- Gli altri (Furia, Parata Gemella, Parata Aldori, Maledizione del Cavaliere Tombale, Prosciugare la Vita, Morsi dello Sciame, Teste dell'Idra, Magia della Stirpe di Darivan, Ringraziamento…) il parser li conosce già, oppure non c'è una capacità con lo stesso nome. Il report dà verde la guardia `creatureTextEffettiIt`.

## Campione: fedeltà
Le 61 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (emanazioni di 9, 24, 30 e 36 m, aura di 9 m, Velocità di volo e salti in m).

Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate: Spaventata, Accecato, Impreparati, Trattenuti, Immobilizzati, Condannato, Confusa, Rallentata, Stordite, Velocizzato;
- tratti (Plasmaggio, Polimorfismo, Primordiale, Incapacitazione), «prova semplice», «che ha attivato l'innesco».

I nomi degli oggetti e delle creature coincidono con l'app: Verga dei Rasoi, Tigre Mannara, Fuoco Fatuo, Gigante delle Colline, Lucertoloide, orsogufo. «Segugio di Tindalos» resta il nome della creatura già in app; «mastino di Tindalos» è la creatura diversa (Mastiff of Tindalos), quindi va bene.

**Nota, non un rilievo:** l22 #3 «recuperano 12d6 Punti Ferita» non dice «di guarigione»; l'effetto al tavolo è lo stesso.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: mi baso sul report del delegato.
- Nessuna prova nel browser.
- Le circa 360 voci fuori dal campione le ho controllate solo con i pattern e con lo script degli effetti.
