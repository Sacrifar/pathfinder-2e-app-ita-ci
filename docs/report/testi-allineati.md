# Testi allineati ai nomi dei lotti 1-6 (2026-12-06)

Branch `claude/testi-allineati`, da `lavoro/migliorie-6` (3933a8d31).

## Esito della verifica

Le voci 1-8 e le sezioni «testi da cambiare» di `nomi-creature-1..6.md` erano già state applicate dal secondo passo della #539 (e dalle rese del glossario riga 13). Verificato con scansione di tutti i valori italiani (testi, tabelle, glossario), escluse le sezioni nuove di descrizioni (`creatures-descriptions/n*`, `creatures-tranche-texts/n*`) e `creature-text-lots/`:

| Forma vecchia | Resa attuale | Stato |
|---|---|---|
| il contemplativo mentore | il mentore contemplativo | già fatta |
| imitatore noppera-bo | impersonatore noppera-bo | già fatta |
| cumulo shanrigol | tumulo shanrigol | già fatta |
| mauler vincolato all'anima | sbranatore vincolato all'anima | già fatta |
| teppista / bruto della banda (Gang Tough) | duro della banda | già fatta |
| guerriero drow (Drow Warrior) | combattente drow (l64 compreso); «guerriero drow» resta del Drow Fighter | già fatta |
| Tidehawk, Vengeant Thorn, Demontangle, Gray Death, Gritblight | falco delle maree, spina vendicativa, groviglio demoniaco, morte grigia, avvizzitore di graniglia | già fatte |
| hieracosphinx, Hellcrown | ieracosfinge, corona infernale | già fatte |
| discepolo wereant, sicario shobhad | discepolo formica mannara, esecutore shobhad | già fatte |
| Caretaker «il Guardiano» (l74 compreso) | il Custode | già fatta |
| Xiuh Couatl, Onyx Alliance | xiuh coatl, Alleanza d'Onice | già fatte |
| hound echo, Fungal Amalgamite, Death Coach | eco di segugio, amalgamite, carrozza della morte | già fatte |
| Grave Robber, Rigger, necrohusk, oozeshard, putrifer | profanatore di tombe, gabbiere, necroguscio, scheggia di melma, putrefattore | già fatte |
| God Caller (testo di Idovik) | invocatore di dei (il «god caller» che resta è nel campo `en`, chiave) | già fatta |

Eccezioni scritte nel glossario: Vault Keeper = Custode della Cripta (riga 190), Phantasmal Minion = Servitore Fantasmatico (riga 59), Mother Venom resta in originale (nota aggiunta in riga 13).

## Modifiche di questo lotto

1. **Strike con Striking nelle tabelle** (`creatures-summon.json`): «Bastone +1 Colpo Potente» → **Bastone +1 di Colpo Potente**; «Lancia Sacra Colpo Potente» → **Lancia Sacra di Colpo Potente** (già giusto: «Archibugio Affilato di Colpo Potente» nel lotto 1). Guardia nuova in `creatureNameLots.test.ts` («tabelle dei Colpi: armi con Striking»).
2. **Apocalypse Rider** (`feats.it.json`, descrizione `dpkGYM2QObR5QbBH`, Cavalcatura Apocalittica): etichetta del collegamento «Apocalypse Rider» → **Cavaliere dell'Apocalisse**, come la Dedizione dell'archetipo (riga 164).
3. **Guardia** `testi-allineati-ai-nomi` in `glossario-vietati.json` contro le forme vecchie (mentore, impersonatore, tumulo, mauler, duro della banda, wereant, shobhad, l'hound echo, l'amalgama, tidehawk, demontangle, vengeant thorn, «Apocalypse Rider» fuori dalla chiave della Dedizione).
4. **Glossario** riga 13: Mother Venom / figlio del veleno, forma «di Colpo Potente» nelle tabelle, Cavaliere dell'Apocalisse.

## DA DIRE (rese nuove)

- Cavaliere dell'Apocalisse (etichetta del collegamento): coerente con la Dedizione e con i Cavalieri dell'Apocalisse delle divinità, nessun termine nuovo.
- Nessun altro nome nuovo.

## Decisione da confermare

Il brief chiedeva «… di Colpo Potente» anche **nei testi**. Nella prosa dei testi la regola del 2026-12-04 (guardia `formeTestiIt`, «colpo potente con preposizione») impone «arma +2 colpo potente superiore», senza «di»: ho applicato «di Colpo Potente» solo ai nomi dei Colpi nelle tabelle (dove sono nomi d'attacco), lasciando la prosa com'è. Se si vuole la forma con «di» anche nella prosa, va cambiata la guardia e ritoccati circa 600 punti (da fare a parte).

## Da ricontrollare nel browser

- Evocazione di un'entità con un Bastone +1 di Colpo Potente o una Lancia Sacra di Colpo Potente (tabella dei Colpi): il nome del Colpo mostra «di».
- Scheda con la Dedizione del Cavaliere dell'Apocalisse: la descrizione di Cavalcatura Apocalittica finisce con il collegamento «Cavaliere dell'Apocalisse».

## Controlli

Eseguiti: `glossarioVietati`, `creatureNameLots` (12 test, 0 nomi senza resa in tutti i lotti), `formeTestiIt` (54 test verdi). Vedi sotto per `test:guardie`. Non eseguiti: tsc -b, lint, test:isolated, audit:effects, suite completa.
