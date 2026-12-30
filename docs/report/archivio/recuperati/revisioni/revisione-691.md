# Revisione PR #691 — `claude/fix-creature-pisco-barbazu` (8576ed3e8)

Confronto con il merge-base 84dc22865, che contiene già la #690. La base di oggi è 11489d0c2 (con la #692): `git merge-tree` con `origin/lavoro/migliorie-6` è pulito. 18 file.

## Verdetto
**Da correggere: 0 alte, 0 medie, 1 bassa.**

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
**B1 — Ceustodaemon: la riga del d6 col contraccolpo non dice che sul critico va raddoppiato.**
- **Regola.** Secrets of Magic, Daemon Form: «any successful jaws or claw Strike deals an additional 1d6 damage, and you take the same amount of damage». Il d6 è danno del Colpo, quindi con un colpo critico si raddoppia (Player Core, «Doubling and Halving Damage»). Il report del delegato lo dice: «Con un critico il d6 va raddoppiato a mano».
- **Cosa fa la scheda.** La riga della linguetta Forma mostra `+1d6 se colpisci: lo subisce il bersaglio e subisci anche tu lo stesso danno` (`battleForm.recoil`) e il pulsante «Tira 1d6», senza alcun accenno al critico. Il persistente, accanto, porta invece «(×2 con un colpo critico)» (`battleForm.persistentCrit`).
- **Effetto al tavolo.** Su un critico il giocatore aggiunge 1d6 invece di 2×1d6, al bersaglio e a sé stesso.
- **Correzione.** Aggiungere alla riga del contraccolpo lo stesso «×2 con un colpo critico» del persistente (`BattleFormTab.tsx:293`, o dentro le chiavi `battleForm.recoil` IT ed EN), e un'asserzione nella guardia sul testo della riga.

## Risposte alle domande del brief

### Ceustodaemon: pulsante a parte o spunta?
Il pulsante a parte è la scelta giusta e rispetta la regola.
- Il d6 è danno in più del Colpo, ma il giocatore deve conoscerne il valore per subirlo lui stesso. La finestra dei dadi mostra solo il totale: con una spunta nel tiro il numero si perderebbe.
- Il d6 non entra nel tiro del Colpo: `totalFormula` somma solo le voci `always`, e `getBattleFormDamageRollFormula` aggiunge solo le `conditional` accese.
- È su fauci e artiglio e su nessun'altra forma (test dedicato), e non ha tipo (è danno del Colpo).
- Manca solo l'indicazione del raddoppio sul critico (B1).

### Doppioni con il persistente della #690
- La #690 è già nel merge-base. Il sanguinamento delle forme resta `persistent` (riga a parte) e il contraccolpo è un tipo nuovo, `recoil`, controllato prima: nessuna voce finisce in due posti.
- Piscodaemon: il tiro dell'artiglio è `2d10+10+1d6`, cioè perforante più spirituale; il sanguinamento resta fuori, come prova `sanguinamentoPersistente.test.ts`.
- Nella guardia, il «bleed» del testo conta come persistente, con la stessa regola di `battleFormView`.

### Buchi della guardia (`battleFormDanniTesto.test.ts`)
- **Copertura.**
  - Confronta ogni variante di ogni forma, al rango base e ai 21 ranghi superiori scritti.
  - Le forme senza testo devono essere zero, i Colpi controllati almeno 300.
  - Le eccezioni sono due liste chiuse: 5 forme fuori confronto, ciascuna con un test proprio, e 3 differenze note con il motivo.
  - Segnala sia i Colpi del testo che mancano nell'app sia i Colpi dell'app che il testo non ha.
- **Ranghi superiori.** Ho cercato «Heightened (+N)» negli incantesimi di forma di battaglia: c'è solo The Everfull Moon, che tocca i PF temporanei. Nessun danno sfugge al parser, che legge solo «Heightened (N)».
- **Limiti accettabili, non rilievi.**
  - Per le forme con una seconda scelta (tradizione di Dragon Form) si prova solo la prima opzione.
  - I dadi `conditional` si confrontano solo quando il testo li scrive come precisione «all Strikes … to X».
  - Il contraccolpo è escluso dal confronto e ha il suo test.

## Controllato

### Regole sui manuali
| Forma | Fonte | Esito |
|---|---|---|
| Piscodaemon | Secrets of Magic | artiglio «2d10+10 piercing plus 1d6 evil and 1d6 persistent bleed», con il +10 |
| Ceustodaemon | Secrets of Magic | d6 in più con contraccolpo su fauci e artiglio |
| Meladaemon | Impossible Magic | fauci 2d10 senza danno spirituale; il dado di Foundry azzerato con le posizioni conservate (eccezione k16 dichiarata) |
| Aberrant Form | Impossible Magic | ofalth: Velocità 30, +2 di circostanza ai TS contro malattia e veleno, pugno con portata 10 e 2d12 contundenti |
| | | 5°: CA 18+liv, PF temp. 13, attacco +18, danno +8, Atletica +20; 6°: Enorme, CA 21, PF 26, +22, +13, +23, portata +5 |
| | | fauci di gogiteth e otyugh senza portata scritta |
| Demon Form | Impossible Magic | Vloriak: artiglio perforante, non agile, più 1d6 spirituale; l'Abrikandilu resta tagliente e agile |
| | | Kithangian: precisione 2d6 contro gli animali su tutti i Colpi in mischia |
| Devil Form | Impossible Magic | Coarti: +1d6 spirituale sulla morning star, +1d6 fuoco sull'ala |
| | | Levaloch: precisione contro i goffi, non contro gli impreparati |
| Fey Form | Impossible Magic | Elananx: fauci +1d6 fuoco (predicato `elanax` corretto) |
| Elemental Form | Impossible Magic | Metallo: lama versatile P |
| Insect Form | Player Core | Mantide: zampa anteriore 2d8 perforante |
| Hezrou | Secrets of Magic | artiglio agile con portata 10 |

### Testi
- `battleForm.recoil` IT ed EN sono presenti in entrambi i dizionari.
- «la glaive» è coerente con `equipment.it.json` («Glaive») e col glossario («monarch's glaive = la glaive»).
- I 7 nomi in `creatures-original.json` sono nomi d'arma o propri.

### Conteggi
- `battleForms.test.ts`: 108 regole (106 più Vloriak e ofalth); dadi in più per Devil Form (+2) e Ceustodaemon (+1).
- k16: baseline e casi noti allineati; `non-osservabile` passa da 1052 a 1051.
- Nota non bloccante: in `k16Occorrenze.known.ts` manca uno spazio dopo la virgola (`1051,'niente…`).

## Da ricontrollare nel browser
- Dopo B1: linguetta Forma, Daemon Form (Ceustodaemon), riga del contraccolpo su fauci e artiglio con «×2 con un colpo critico», in IT e EN, a 1440 e 375.
- Aberrant Form: la scelta «ofalth» compare fra le varianti, con il nome tradotto.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git diff --stat` e `git diff` dal merge-base; lettura completa del diff (1130 righe).
- `git merge-tree --write-tree origin/lavoro/migliorie-6 <branch>`: pulito.
- `git show`:
  - di `battleFormView.ts`, `battleFormTab.ts` e `BattleFormTab.tsx`, per i lettori di `kind`;
  - della description dell'effetto Ceustodaemon;
  - del glossario, per «glaive».
- Script sugli incantesimi di forma per cercare «Heightened (+N)».
- Manuali txt: grep e lettura parziale su Secrets of Magic (Daemon Form), Impossible Magic (Aberrant, Daemon, Demon, Devil, Fey, Elemental Form) e Player Core (Insect Form).
- Nessun test lanciato.
