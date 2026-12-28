# Fix (T): danni dei Colpi delle forme di battaglia e «Glaive» del Barbazu

## Esito

**Fatto** il punto 1 (Piscodaemon più 9 altre forme o varianti, con audit); il punto 2 resta «Glaive» (confermato dal coordinatore). Fatte anche le tre aggiunte del coordinatore: 7 nomi «in originale», testo del talento ghoran, audit esteso. Branch `claude/fix-creature-pisco-barbazu`, partito da `origin/lavoro/migliorie-6` (f89320fa3) e allineato a 84dc22865.

Fatte anche le decisioni successive: contraccolpo del Ceustodaemon (come **tiro a sé e non come spunta**, vedi «Decisioni»), Ofalth in Aberrant Form, tratti dei tre Colpi.

**Non fatto qui, per decisione del coordinatore:** Sacred Form con l'arma preferita della divinità (va a un'altra sessione).

Tutto riguarda la **linguetta Forma** del giocatore. Mostri del GM ed evocazioni vengono da altri dati e non cambiano.

**«Glaive» in italiano è il nome in uso, non una traduzione mancante.** `equipment.it.json` ha `"Glaive": "Glaive"`, mentre `"Falcione"` è un'altra arma (`Falchion`). La stessa scelta è in `fix-2n-forme.md`, `sf2-l12-1.md`, `fix-qa-n246.md` e nel test `creatureN2.test.ts`. È anche l'unico Colpo di forma uguale in italiano e in inglese (controllati tutti, per ogni variante e rango): non ci sono altri nomi rimasti in inglese.

## Cosa cambia a schermo

| Forma (variante) | Prima | Ora |
|---|---|---|
| Daemon Form (Piscodaemon), artiglio | 2d10 + 1d6 | 2d10+10 + 1d6 |
| Daemon Form, Meladaemon, fauci e artiglio | +1d6 spirituale in più | fauci 2d10+12; artiglio 1d6+12 + 1d6 vuoto |
| Demon Form, Kithangian, chela | nessun dado di precisione | spunta +2d6, bersaglio Animale |
| Demon Form, Vloriak, artiglio | tagliente, agile, magico | perforante, senza «agile» né «magico» |
| Devil Form, Coarti | morningstar e ala senza dado aggiuntivo | +1d6 spirituale; +1d6 fuoco |
| Devil Form, Levaloch, precisione | contro impreparato | contro maldestro (con infiacchito, immobilizzato, trattenuto) |
| Fey Form, Elananx, fauci | 1d6 | 1d6 + 1d6 fuoco |
| Elemental Form, metallo, lama (ranghi 5, 6 e 7) | versatile S (su un'arma tagliente) | versatile P |
| Insect Form (Mantide), zampa anteriore | contundente | perforante |
| Sacred Form, armamento sacro | 3d6 senza tipo di danno | 3d6 contundenti (il +1d6 spirituale c'era) |
| Daemon Form, Ceustodaemon, fauci e artiglio | il d6 col contraccolpo mancava | riga «+1d6 se colpisci: lo subisce il bersaglio e subisci anche tu lo stesso danno» col pulsante «Tira 1d6» |
| Aberrant Form, Ofalth | variante assente | pugno 2d12+8 contundente, portata 3 m, Velocità 9 m, +2 ai tiri salvezza su malattia e veleno; al 6° 2d12+13, portata 4,5 m. Otyugh resta |
| Demon Form, Hezrou, artiglio | senza portata | portata 3 m |
| Aberrant Form, fauci di Gogiteth e Otyugh | portata 3 m (4,5 m al 6°) | nessuna portata al 5°, 3 m al 6° |

## File

| File | Cambiamento |
|---|---|
| `src/data/errataSystem.ts` | voci di `BATTLE_FORM_FIXES` per le varianti sopra; due piccole funzioni (`damageDiceRules`, `addStrikeDie`) |
| `src/data/battleForms.ts`, `src/utils/battleFormView.ts`, `src/components/desktop/BattleFormTab.tsx` | dado col contraccolpo: campo `recoil` della regola (non è di Foundry, lo scrive l'errata), riga di tipo `recoil` con nota e pulsante |
| `src/i18n/en.ts`, `it.ts` | stringa `battleForm.recoil` |
| `src/utils/battleFormDanniTesto.test.ts` | nuovo: **l'audit** dei danni di ogni Colpo di forma contro il testo (sta qui, non in `src/audit`, per girare in `test:guardie`) |
| `src/data/i18n/creatures-original.json` | 7 nomi di Colpi «resta in originale» (Alietta, Jambiya, Jian, Kanabo, Kopis, Lyzerium, Visperath) |
| `src/data/i18n/feats.it.json` | Ghoran Weapon Familiarity: «con il falcione (glaive)» → «con la glaive» (gli altri «falcione» sono tutti Falchion) |
| `src/utils/battleFormDannoPiscodaemon.test.ts` | nuovo, 2 test |
| `src/audit/compagniFormeTesto.ts` | nuovo: la lettura del testo degli incantesimi, spostata da `compagniFormeLib.ts` perché la usi anche la guardia |
| `src/audit/compagniFormeLib.ts` | importa da lì |
| `scripts/test-guardie.mjs` | la guardia nuova nell'elenco |
| `src/data/battleForms.test.ts` | conteggi: due regole BattleForm in più (Vloriak, ofalth), due dadi in più in Devil Form e uno nel Ceustodaemon; test dell'ofalth |
| `src/audit/k16Occorrenze.{baseline.json,known.ts}`, `k16OccorrenzeGruppi.ts` | Elananx ora ha effetto; il dado spirituale del Meladaemon è spento (gruppo-eccezione nuovo) |

Nessun file in `src/data/pf2e/` e nessun CSS toccato.

Le regole di Foundry non vengono tolte né inserite in mezzo (l'audit K16 le conta per posizione): si modificano sul posto o si accodano. Il dado spirituale del Meladaemon è azzerato (`diceNumber = 0`), non rimosso.

Un effetto collaterale in `compagniFormeLib`: il titolo di variante «Air fly 80 feet» ora è riconosciuto (prima la regex voleva una sola cifra), quindi l'audit controlla anche l'elementale d'aria. Resta verde.

### Audit dei Colpi di forma

Per ogni forma (incantesimi, talenti, effetti di campagna) e ogni variante, sui Colpi risolti: dadi e tipo del danno, bonus fisso (anche quando il Colpo non lo scrive: «damage bonus is +N» della forma, oppure zero), danni aggiuntivi (persistenti, solo sul critico), precisione contro certi bersagli, «versatile». Al rango base e ai **21 ranghi superiori** che gli incantesimi scrivono (bonus, dadi raddoppiati, un dado in più). Il testo di riferimento è quello dell'incantesimo quando nomina la variante, altrimenti la descrizione dell'effetto (varianti legacy).

Estendendolo è uscito un difetto della mia prima correzione: la lama di metallo tornava «versatile S» al 6° e 7° rango. Corretto.

**Lista nota delle forme fuori dal confronto** (`FUORI_CONFRONTO`, ognuna con un test proprio):

| Forma | Motivo | Test proprio |
|---|---|---|
| A Little Bird Told Me, Pest Form | nessun Colpo | l'elenco dei Colpi è vuoto |
| Devouring Dark Form | i Colpi vengono da altre forme | tentacolo 1d8; squalo, elementale d'acqua, verme, serpente marino uguali alla forma di origine allo stesso rango |
| Rampaging Form | la descrizione scrive i dadi prima del raddoppio | fauci uguali al canide di Animal Form al 5° (lo dice il talento), più 1d4 |
| Sacred Form | il testo non ha la riga «Melee … Damage» | 3d6 contundenti + 1d6 spirituale al 6° e all'8° |

**Lista nota delle differenze** (`DIFFERENZE_NOTE`): il testo non dice quali dadi crescono, e ho lasciato la scelta di Foundry.

| Colpo | App | Lettura letterale |
|---|---|---|
| Dinosaur Form, Triceratopo, corno al 5° e 7° | persistente sul critico 1d6 | 2d6 («double the damage dice», senza «including persistent damage») |
| Monstrosity Form, Fenice, becco al 9° | fuoco 3d4 | 2d4 («increase damage by one damage die») |

Al **rango base** l'audit controlla anche **portata** e **agile** (quelli scritti accanto al Colpo): ha trovato esattamente Hezrou, Gogiteth e Otyugh. La portata di Aberrant Form al 6° ha un test suo («+5 piedi» per ogni Colpo). L'audit **non** controlla gli altri tratti, la portata ai ranghi superiori delle altre forme né il bonus di attacco. Per **Aberrant Form «Otyugh»** il riferimento è la descrizione dell'effetto: l'incantesimo di oggi non la elenca. Il dado col contraccolpo è fuori dal confronto dei danni (il testo non gli dà un tipo) e ha un test suo.

Il valore 0 di bonus su artiglio del Ceustodaemon e tentacolo del Piscodaemon è quello stampato (Secrets of Magic: «2d6», senza «+»).

### Lettori seguiti

`getBattleForms()` → `fixKnownBattleForm` → `computeBattleFormView` → `BattleFormTab.tsx` (riga, spunte dei dadi condizionali, persistente) e `getBattleFormDamageRollFormula` (pulsante del danno). `druidWildShape` ha numeri propri. La descrizione inglese dell'effetto non è mostrata dalla linguetta, quindi non è stata ritoccata.

## Comandi eseguiti (con risultato)

- Test che toccano le forme di battaglia (30 file, trovati con grep su forme e varianti), `maxForks=2`: 466 test verdi sul primo stato.
- Sullo stato prima delle ultime decisioni, 27 file: 411 test verdi.
- Sullo stato finale, 31 file (forme, linguetta, errata, lettori, nomi in originale, parità e scansioni i18n): **440 test verdi**.
- Audit `compagni`, `k16Occorrenze`, `ruleCoverage`, `loader.fidelity`, `ruleFieldsLib`, `testoItOriginale` (`vitest.audit.config.ts`, `maxForks=2`), stato finale: **11 file, 132 test verdi**.
- Audit `ruleFields`: **2 test rossi che non vengono da questo diff**: `GrantItem.allowDuplicate` risulta ora letto ma sta ancora in `UNREAD_FIELDS` e `KNOWN_CASES` (201 casi). Il diff di questo branch non lo nomina; il commit `c11a7b864` della base lo introduce nel codice. Non l'ho rilanciato sulla base e non l'ho toccato.
- `eslint` sui file toccati: 0 errori, 1 avviso già presente (`errataSystem.ts`, `'bonus'` non usato).
Dopo la revisione, con `origin/lavoro/migliorie-6` (11489d0c2) unito senza conflitti, punta del codice `911d4c373`:

- `check:delegato --base origin/lavoro/migliorie-6`: **verde** (19 file; `tsc -b` 0 errori, eslint 0 problemi su 14 file, i18n, fixture QA, 11 file di test cambiati; area saltata, senza `--allow`).
- **test:guardie: esito — verde**, con gli audit (senza `--skip-audit`): 90 file / 4997 test (30 saltati), 12 file / 160 test, 3 file / 14 test. `ruleFields` non fa parte delle guardie.

## Checklist

1. Test rosso prima del fix: **sì**, vedi sotto; il test del tentacolo e quello sull'artiglio dell'Abrikandilu sono guardie di non-modifica.
2. Stringhe in entrambe le lingue: **sì**, `battleForm.recoil` in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: **sì**, linguetta Forma guardata in italiano; «Maldestro» viene dai nomi delle condizioni.
4. Slug e `_id`: **n.a.**, errata per nome dell'effetto come le altre.
5. Livello: **sì**. L'audit controlla tutti i ranghi superiori scritti; Daemon, Demon, Devil e Fey Form non ne hanno (il Piscodaemon è provato al 6° e all'8°).
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati salvati: **n.a.**
8. Desktop e mobile: **sì**, 1440 e 375, IT ed EN.
9. Doppia applicazione: **sì**, tolto il doppione con `fix-passaggio-w3` sul sanguinamento.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì**, riga 13.
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **sì**, una riga per variante (i test sono la guardia `battleFormDanniTesto`, salvo dove indicato).

| Variante | Fonte | Frase |
|---|---|---|
| Piscodaemon | Secrets of Magic p. 98 | «claw, Damage 2d10+10 piercing plus 1d6 evil and 1d6 persistent bleed» (anche `battleFormDannoPiscodaemon.test.ts`) |
| Meladaemon | Impossible Magic p. 131 | «jaws … 2d10 piercing; … claw … 1d6 slashing plus 1d6 void» |
| Kithangian | Impossible Magic p. 132 | «all melee Strikes deal an additional 2d6 precision damage to animals» |
| Vloriak | Impossible Magic p. 132 | «claw (unarmed, unholy), Damage 2d6 piercing plus 1d6 spirit» (anche il test dedicato su agile) |
| Coarti | Impossible Magic p. 132 | «2d6 bludgeoning plus 1d6 spirit … 1d6 bludgeoning plus 1d6 fire» |
| Levaloch | Impossible Magic p. 132 | «2d6 precision damage to clumsy, enfeebled, immobilized, or restrained creatures» |
| Elananx | Impossible Magic p. 138 | «jaws, Damage 1d6 piercing plus 1d6 fire» |
| Elementale di metallo | Player Core, *Elemental Form* | «blade (versatile piercing), Damage 1d8 slashing» |
| Mantide | Player Core, *Insect Form* | «foreleg, Damage 2d8 piercing» |
| Sacred Form | Player Core 2, *Sacred Form* | «3d6 bludgeoning damage plus 1d6 spirit damage» (test dedicato) |
| Ceustodaemon | Secrets of Magic, *Daemon Form* | «any successful jaws or claw Strike deals an additional 1d6 damage, and you take the same amount of damage» (test dedicato; il Daemon Form di Impossible Magic non lo elenca e nessuna sua variante ha il contraccolpo) |
| Ofalth | Impossible Magic, *Aberrant Form* | «Speed 30 feet; +2 … against disease and poison; … fist (reach 10 feet), Damage 2d12 bludgeoning» |
| Hezrou | Secrets of Magic, *Demon Form* | «claw (agile, reach 10 feet)» |
| Gogiteth | Impossible Magic, *Aberrant Form* | «jaws, Damage 2d10 piercing» (senza portata) |
| Otyugh | descrizione dell'effetto (legacy; non trovato nei .txt) | «jaws, Damage 3d6+8 piercing» (senza portata) |

14. Test di tutta l'area: **sì**, i file e gli audit sopra.
15. Tutte le strade dello stesso dato: **sì**, vedi «Lettori seguiti».
16. Collisioni e doppioni: **sì**, `claw` è condiviso fra Abrikandilu e Vloriak: la correzione sta in una regola con predicato `vloriak`, con un test che l'altro resti com'era.

## Test visti rossi prima del fix

- `battleFormDannoPiscodaemon.test.ts` › artiglio 2d10+10: rosso (`'2d10'` contro `'2d10+10'`).
- `battleFormDanniTesto.test.ts` › «dadi, tipi, bonus…»: rosso con esattamente le 8 varianti nuove della tabella (11 righe) prima delle errata.
- `battleFormDanniTesto.test.ts` › artiglio del Vloriak: scritto dopo il fix, poi visto rosso togliendo l'errata (tipo di danno) e togliendo i soli tratti (`agile` presente); errata ripristinata.
- `battleFormDanniTesto.test.ts` › Sacred Form: rosso (tipo di danno assente) prima dell'errata.
- Ranghi superiori: rosso su «Elemental Form [Metal] 6° e 7°: manca versatile-p» prima di estendere l'errata.
- Bonus fisso e test dedicati: rossi con modifiche temporanee poi tolte (bonus della lama forzato a 1: tre righe; Rampaging confrontata col rango 4; elementale d'acqua confrontato con la terra). Il test «nessun Colpo» non è stato visto rosso.
- Ultime decisioni, con la sola scelta «ofalth» aggiunta: rossi l'audit (portata di Gogiteth, Otyugh, Hezrou; pugno dell'ofalth mancante), la portata al 6° («ofalth: nessun Colpo») e il test del Ceustodaemon (nessun dado). Il test dell'ofalth in `battleForms.test.ts` è scritto dopo il fix.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Fixture `scripts/qa/fixtures/O3S3-chierico-forma-angelica-L13.json`. Io ho messo gli incantesimi di forma negli slot scrivendo in `localStorage` (Daemon, Demon, Devil Form al 6°; Elemental al 5°; Fey al 4°; Insect al 3°): il percorso dalla linguetta Incantesimi non è provato. Dove c'è «scelta», è la variante senza parentesi più il menu «Forma» sotto.

| Passi (linguetta Forma, 1440 e 375, IT ed EN) | Atteso |
|---|---|
| Forma Daimonica → (Piscodaemon) | Artiglio `2d10+10 + 1d6`, «Danni 2d10+10+1d6», persistente 1d6 a parte |
| Forma Daimonica → scelta Meladaemon | Artiglio «Danni 1d6+12+1d6» (tagliente, vuoto); Fauci «Danni 2d10+12» |
| Forma Demoniaca → scelta Kithangian | Chela e Pungiglione con spunta «+2d6 · Bersaglio: Animale» |
| Forma Demoniaca → scelta Vloriak / Abrikandilu | Vloriak: Artiglio perforante, senza Agile, «2d6+12+1d6»; Abrikandilu: Agile, «2d6+12» |
| Forma Diabolica → scelta Coarti | Mazzafrusto «2d6+12+1d6» (spirituale), Ala «1d6+12+1d6» (fuoco) |
| Forma Diabolica → scelta Levaloch | spunta «+2d6 · Bersaglio: Maldestro / Infiacchito / Immobilizzato / Trattenuto» |
| Forma Diabolica → (Barbazu) | Glaive «Danni 2d8+10+1d6», persistente a parte (invariato) |
| Forma Fatata → scelta Elananx | Fauci «Danni 1d6+8+1d6» (fuoco) |
| Forma Elementale → scelta metallo, rango 5, 6, 7 | Lama sempre «Versatile P»; «1d8+9+1d4», «1d8+13+1d4», «2d8+11+2d4» |
| Talento «Familiarità con le Armi Ghoran» (testo) | «Sei addestrato con la glaive, …» |
| Forma di Insetto → Mantide | Zampa anteriore perforante, «2d8+2» |
| Forma Sacra (preparare *Sacred Form* al 6°) | Armamento Sacro «3d6+8 + 1d6», icone Contundente e Spirituale |
| Forma Daimonica → (Ceustodaemon) | Artiglio e Fauci con la riga del contraccolpo, «(×2 con un colpo critico)» e «Tira 1d6»; «Danni 2d6+1d6» e «Danni 2d10+10+1d6» (solo il d6 spirituale) |
| Forma Aberrante (preparare *Aberrant Form* al 5° e al 6°) → Ofalth | Pugno «Danni 2d12+8», Portata 3 m; al 6° «2d12+13», 4,5 m. Attivata la forma, il +2 su malattia e veleno è fra le spunte dei tiri salvezza |
| Forma Aberrante → Gogiteth e Otyugh | Fauci senza portata al 5° (3 m al 6°); zampa e tentacolo Agile, 3 m (4,5 m al 6°) |
| Forma Demoniaca → (Hezrou) | Artiglio «Agile, Portata 3 m» |

Le righe delle ultime decisioni sono guardate sull'ultimo stato (Aberrant Form messa negli slot da `localStorage`): Ceustodaemon in IT ed EN a 1440 e 375 (a 375 nessun elemento oltre il bordo); Ofalth in IT a 800 e 1440, in EN a 375; con la forma attivata il +2 compare fra i modificatori del tiro in IT («Effetto con tratto: Malattia o … Veleno») ed EN («Disease or … Poison»). Gogiteth, Otyugh e Hezrou: IT a 800.

Le righe precedenti guardate con questi esiti sul commit `493295674` (l'Abrikandilu solo a 1440); Sacred Form e la lama di metallo ai ranghi 6 e 7 dopo (metallo: IT a 1440 sui tre ranghi, IT a 375 al 6°, EN a 375 al 7°). Nessuno scorrimento orizzontale a 375. La forma non è stata attivata: guardata l'anteprima. Il testo del talento ghoran non è stato guardato a schermo.

## Non verificato

- Suite completa, build, resto dell'audit degli effetti.
- I tratti dei Colpi diversi da «versatile», portata e agile (e dall'artiglio del Vloriak).
- Il +2 dell'ofalth dentro un tiro vero (visto fra le spunte, non tirato).
- I 7 nomi «in originale»: passati i test della lista, ma non ho rifatto la scansione che li aveva trovati né li ho guardati a schermo.

## Decisioni

Prese dal coordinatore e applicate: «Glaive» resta; 7 nomi «in originale»; testo ghoran corretto; audit nella stessa PR; contraccolpo del Ceustodaemon sul tiro; Ofalth aggiunta e Otyugh legacy; tratti dei tre Colpi. Triceratopo e Fenice restano come in Foundry.

**Ceustodaemon: pulsante «Tira 1d6» invece della spunta** (confermato dal coordinatore e dalla revisione). La finestra dei dadi mostra solo il totale, e il d6 del contraccolpo sommato al danno è un dado uguale a quello spirituale: con la spunta non si saprebbe quanto danno subisce chi usa la forma. Il d6 ha quindi un tiro suo sul Colpo (come il persistente), con la nota. Il pannello situazionale non cambia. Con un critico il d6 va raddoppiato a mano (il tiro non ha un tasto per il critico) e la riga lo dice: «(×2 con un colpo critico)».

**Revisione** (`revisione-691.md`): un rilievo basso, B1, la riga del contraccolpo non diceva del raddoppio sul critico. Corretto in `BattleFormTab.tsx` riusando la chiave `battleForm.persistentCrit`; test in `BattleFormTab.n09.dom.test.tsx`, visto rosso prima. Guardato a 1440 e 375, IT ed EN.

## Seguiti (fuori ambito, non corretti)

- **Sacred Form, arma preferita della divinità:** assegnata dal coordinatore a un'altra sessione.
- Audit `ruleFields` rosso per `GrantItem.allowDuplicate` (viene dalla PR 687): lo sistema V.
