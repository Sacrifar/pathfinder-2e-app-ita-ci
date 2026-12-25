# Report recuperati (2026-12-23)

Report di QA e di revisione scritti fra novembre e dicembre 2026 e mai salvati nel repo: stavano solo in nove worktree. Contenuto invariato, copiato byte per byte. Sono documenti storici: descrivono l'app alla punta che citano, non quella di oggi.

- I collegamenti e i percorsi scritti dentro i report valgono per la cartella di origine (`docs/report/`).
- Altri 19 report di QA non sono qui, perché citano codici di sessione o nomi degli account: `qa-n264-login`, `qa-n265-login`, `qa-creature-n234`, `qa-creature-t05-t15`, `qa-n250` … `qa-n260`, `qa-n263`, `qa-n266`, `qa-n268`, `qa-n270`.

## QA (`qa/`, 31 file)

| File | Origine | Argomento |
|---|---|---|
| [qa-creature-t01](qa/qa-creature-t01.md), [t02](qa/qa-creature-t02.md), [t03](qa/qa-creature-t03.md), [t04](qa/qa-creature-t04.md) | `qa-login-k-435400` | QA n235-n238: testi italiani delle capacità del Monster Core, più correzioni di nomi e del bestiario |
| [qa-n244](qa/qa-n244.md) | `qa-login-k-435400` | Uniformazioni A, B e C, incantesimi Remaster delle creature |
| [qa-n245](qa/qa-n245.md), [n246](qa/qa-n246.md), [n247](qa/qa-n247.md), [n248](qa/qa-n248.md) | `qa-login-k-435400` | Ricontrolli successivi dei fix, dal QA n244 al QA n247 |
| [qa-n249](qa/qa-n249.md) | `qa-login-k-435400` | Testi e descrizioni delle creature, lotti 1-18 |
| [qa-n261](qa/qa-n261.md) | `qa-login-k-435400` | Ricontrollo dei fix del QA n260 |
| [qa-n262](qa/qa-n262.md) | `qa-login-k-435400` | PR #605: compagno e CSS delle finestre di classe |
| [qa-n264](qa/qa-n264.md), [n265](qa/qa-n265.md) | `qa-login-k-435400` | PR da #608 a #620. Hanno lo stesso numero dei giri con lettera qui sotto, ma sono giri diversi e precedenti |
| [qa-n267](qa/qa-n267.md) | `qa-login-k-435400` | PR #629: tiri di guarigione |
| [qa-n269](qa/qa-n269.md) | `qa-login-k-435400` | PR #632: Fonte divina e slot ristretti |
| [qa-n271](qa/qa-n271.md) | `qa-login-k-435400` | PR #631: tiri di guarigione, seconda parte |
| [qa-n272](qa/qa-n272.md) | `qa-login-k-435400` | Seconda classe, PR #623, #625 e #628 |
| [qa-n273](qa/qa-n273.md) | `qa-login-k-435400` | PR #636 (Evocatore) e #642 (Rianimatore) |
| [qa-n274](qa/qa-n274.md) | `qa-login-k-435400` | PR #641 (Incantesimi Sacri) e #645 (Conoscenze) |
| [qa-n275](qa/qa-n275.md) | `qa-login-k-435400` | Giro parziale, fermato per il riavvio del PC |
| [qa-n264-S](qa/qa-n264-S.md), [qa-n265-S](qa/qa-n265-S.md) | `rilevatori-livello-961ee4` | n264: costrutto e rune. n265: Comandante, Dedizione e tattiche |
| [qa-n264-T](qa/qa-n264-T.md), [qa-n265-T](qa/qa-n265-T.md) | `busy-brahmagupta-021f4c` | n264: seguiti della stampa, scostamenti da Foundry, PF temporanei. n265: ricontrollo dei fix del n264 (Taumaturgo, mutageni, Inventore, testi) e nomi delle condizioni |
| [qa-n264-U](qa/qa-n264-U.md), [qa-n265-U](qa/qa-n265-U.md) | `gifted-hawking-e686e6` | n264: mutageni e finestra dell'Alchimista. n265: servitori |
| [qa-n264-V](qa/qa-n264-V.md), [qa-n265-V](qa/qa-n265-V.md) | `bacchette-o3-558965` | n264: mutageni in libreria, condizioni concesse, compagni. n265: menu delle scelte e rune |
| [qa-n264-W](qa/qa-n264-W.md), [qa-n265-W](qa/qa-n265-W.md) | `png-unici-8505d8` | n264: innati, inglese nei testi, sensi. n265: abilità, divinità, concessioni e Dedizioni |

## Revisioni (`revisioni/`, 352 file)

Tutte da `riserva-f4-o3-c782c2`. Il file della PR N è `revisioni/revisione-N.md`. I suffissi (`b`, `c`, `-delta`, `-correttivo`, `-verifica`, `-finale`) sono i giri successivi della stessa PR. Nella serie mancano alcuni numeri: quelle revisioni non erano nella cartella.

| PR | Primo file | Argomento |
|---|---|---|
| 478-488 | [478](revisioni/revisione-478.md) | Nomi delle evocazioni (N5, E01-E10), fix dei QA n240 e n241 |
| 489-517 | [489](revisioni/revisione-489.md) | Export Obsidian, condizioni accordate, tranche 2 dei testi delle creature (l01-l76), uniformazioni della notte |
| 518-526 | [518](revisioni/revisione-518.md) | Fix dei QA n242 e n243, uniformazioni A-C, incantesimi Legacy nella versione Remaster |
| 531-539 | [531](revisioni/revisione-531.md) | Nomi italiani delle creature (lotti 1-6), uniformazioni D, organizzazioni |
| 541-560 | [541](revisioni/revisione-541.md) | Testi delle creature, sotto-lotti da 1a a 6c, e fuori lista B |
| 562-575 | [562](revisioni/revisione-562.md) | PNG nell'iniziativa del GM, filtro di livello dei talenti, unità metriche, residui di traduzione |
| 576-606 | [576](revisioni/revisione-576.md) | Fix dei QA da n253 a n261, condizioni maiuscole, CSS delle finestre |
| 610-619 | [610](revisioni/revisione-610.md) | Fix del QA n263, etichetta della guarigione, accordi di «fata» e «fatato» |
| 621-661 | [621](revisioni/revisione-621.md) | Seconda classe (Classe Doppia), tiri di guarigione, Fonte divina, incantesimi distintivi, Rianimatore, layout degli incantesimi |
| 662-696 | [662](revisioni/revisione-662.md) | Stregone, Campione, Ladro, Riserva di Focalizzazione, incantesimi d'archetipo, contrasti, layout a 768 px, scelta dei talenti |
| 697-728 | [697](revisioni/revisione-697.md) | Forme di battaglia, oggetti con incantesimi, innati, scudi, durate, compagni, mutageni |
| 730-748 | [730](revisioni/revisione-730.md) | Stampa, scostamenti da Foundry, PF temporanei, Inventore, traduzioni, fix del QA n264 |
| 749-771 | [749](revisioni/revisione-749.md) | Servitori nell'iniziativa, rune, menu delle scelte, turni fuori sessione, Dedizioni, tattiche e stendardo del Comandante |
| 772-776 | [772](revisioni/revisione-772.md) | Concessioni di abilità di divinità, Dedizioni e talenti; istruzioni snellite |
| 777-787 | [777](revisioni/revisione-777.md) | Fix del QA n265, lotti dagli audit, finestre e CSS |
| 788-804 | [788](revisioni/revisione-788.md) | Banco di certificazione (progetto, L0-L5, atteso, bug del banco 1 e 2), «Elimina sessione», QA fisso, nomi |
| senza numero | [fuori-lista-c](revisioni/revisione-fuori-lista-c.md) | Fuori lista dei testi C |
| senza numero | [seconda-classe-1](revisioni/revisione-seconda-classe-1.md) | Seconda classe, PR 1: calcolo della magia |
| senza numero (#669) | [fix-soglia-1024](revisioni/revisione-fix-soglia-1024.md), [secondo giro](revisioni/revisione-fix-soglia-1024b.md) | Soglie del layout a 768 e 1024 px |

## Altro (`altro/`, 2 file)

Tutti e due hanno nel repo un omonimo più corto, scritto dal coordinatore. Il suffisso nel nome serve a distinguerli.

| File | Origine | Differenza dall'omonimo |
|---|---|---|
| [analisi-801-riserva-f4-o3](altro/analisi-801-riserva-f4-o3.md) | `riserva-f4-o3-c782c2` | Originale del revisore sulla PR #801; [analisi-801](../../analisi-801.md) è la versione riscritta dal coordinatore |
| [prova-cieca-fable-792-originale](altro/prova-cieca-fable-792-originale.md) | `prova-fable-792-dd9874` | Contiene l'elenco voce per voce (388 voci), che [prova-cieca-fable-792](../../prova-cieca-fable-792.md) riassume |
