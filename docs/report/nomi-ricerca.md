# Nomi: ricerca coi nomi vecchi e ordine «Poderosa +1»

## Esito

Fatte le due parti, sul ramo `claude/nomi-ricerca` (base bb5ad1bca), un commit ciascuna:

1. d77d92ad6: gli elenchi con ricerca trovano una voce anche dal nome italiano di prima dei lotti. La voce mostra il nome nuovo con la nota «(prima «Stocco»)».
2. 58c74844d: «+N» sta in fondo alle rune, nei nomi composti e nei testi.

Un terzo commit corregge i 5 rilievi della revisione e i difetti già presenti: vedi «Correzioni dopo la revisione», in fondo. Dove una frase delle parti 1 e 2 dice altro, vale quella sezione.

## 1. La ricerca trova i nomi italiani di prima

- **Fonti.** Gli oggetti usano la tabella che c'era già e che serve alle schede salvate (`src/utils/formerItalianItemNames.ts` con `…Lot5.ts`): nessuna copia. Per incantesimi, talenti, azioni e condizioni la tabella non esisteva: `scripts/generate-former-names.mjs` la ricava dalla storia di git (nome prima dei lotti e nome di oggi) e scrive `src/data/generated/formerItalianNames.generated.ts`. Contiene 292 incantesimi, 900 talenti, 55 azioni e 8 condizioni.
- **A schermo.** Accanto al nome nuovo compare «(prima «Stocco»)», in inglese `formerly “…”`. La nota appare solo se nessun nome di oggi contiene il testo cercato e solo da tre lettere in su.
- **Ordine.** Prima i risultati che il filtro dell'elenco prende già (nome nuovo o inglese, tratto, gruppo), ognuno al suo posto; poi quelli trovati solo dal nome vecchio. Se un nome vecchio è oggi il nome di un'altra voce, quella voce viene prima.
- **In inglese** la tabella non si carica e i risultati sono gli stessi di prima.
- **Dove funziona:** negozio dell'equipaggiamento, armi, `/browse` (oggetti, incantesimi, talenti, azioni, condizioni), ricerca rapida e tesoro del GM, formule dell'artigianato, rune nelle finestre di armi e armature, incantesimi (scheda, finestra di scelta, Polimata Esoterico, oggetti personalizzati), rituali, talenti (scelta e pannello).

### Lasciati fuori

Hanno un filtro loro, che non passa dalla funzione comune:

- pannello Azioni (`actionSearch.ts`), finestra delle condizioni, finestra delle tattiche
- scelta di stirpe, eredità, background, classe, specializzazione e divinità, anche in `/browse`
- creature: aggiunta del GM, evocazioni, elenco del GM, pagina dei mostri
- `PlanChoiceModal`, `EffectLibraryPicker`, `GMEffectApplyPopover`, lingue
- `searchWeapons`, `searchSpells`, `searchFeats` e `searchGear` di `pf2e-loader`: nessuno le usa

L'ordine vecchio («+1 poderosa») non si può cercare in nessun elenco: le ricerche filtrano le voci del catalogo, e nessuna voce del catalogo ha un nome composto con le rune.

### Misure

6009 oggetti, 2036 incantesimi, 6486 talenti; mediana in millisecondi per una lettera digitata, senza e con i nomi vecchi.

| Elenco | Testo | Senza | Con |
|---|---|---|---|
| Oggetti | «sto» | 10,8 | 17,1 |
| Oggetti | «stocco» | 12,1 | 13,8 |
| Oggetti | «zzz» | 11,9 | 12,8 |
| Incantesimi | due testi | 2,2 e 3,1 | 3,8 e 3,6 |
| Talenti | due testi | 12,7 e 12,2 | 17,3 e 15,5 |
| Ricerca rapida del GM | un testo | 3,1 | 4,9 |

Con una o due lettere il tempo non cambia. La tabella nuova pesa 45,5 KB (17,7 KB compressi), si scarica solo quando si apre una ricerca in italiano e si legge una volta in circa 16 ms. `startupClosure.test.ts` controlla che resti fuori dal primo caricamento.

## 2. «Poderosa +1»

- **Regola della wiki** (i tre file `wiki-*.txt`): nome base, runa fondamentale, rune di proprietà, «+N» in fondo. Resiliente fa lo stesso: «Cotta di Maglia Resiliente Superiore Resistente al Fuoco +2». Nessun file ha l'ordine opposto.
- **Nomi composti** (`weaponName.ts`, `armorName.ts`, `runeNameAgreementIt.ts`): «Spada d'Arme Poderosa Superiore +2», «Spadone Poderoso Infuocato +1», «Guanti d'Arme Poderosi +1». Le rune con un nome-aggettivo si accordano con l'oggetto, come nella wiki; quelle con un sostantivo («Ferimento», «Tocco Fantasma») restano come sono.
- **Testi**: oggetti, incantesimi, talenti e creature, 41 file in `src/data/i18n/`. I quattro file grandi sono stati cambiati da un elenco di sostituzioni; il risultato è identico a quello calcolato a parte e ho letto per intero il diff, creature comprese. Rifatta a mano una frase che era sbagliata anche prima («corsaletto resistente all'acido e resistente al fuoco superiore +2»).
- **Schede salvate**: il nome si ricompone dalle rune salvate, quindi una scheda con «Spada d'Arme +2 (Poderosa Superiore)» mostra il nome nuovo (`oldSavedItemName.test.ts`).
- **Guardie**: regola nuova `cifra-prima-della-runa` in `glossario-vietati.json`; in `formeTestiIt.test.ts` la regola sull'ordine è rovesciata.

### Scelte su punti che la wiki non copre

- **Materiale**: in parentesi dopo la cifra nei nomi («Spada d'Arme Poderosa +1 (Ferro Freddo di grado basso)»), dopo la cifra nella prosa («poderosa superiore sacra +2 di ferro freddo»).
- **Runa retta da «con»**: resta dopo la cifra («falcione poderoso +2 con runa di decadimento»).
- **Scudi**: tengono la parentesi unica («Scudo d'Acciaio (Rinforzante Moderata)»), perché non hanno potenziamento.
- **Arma Grande**: «Spada d'Arme Grande Poderosa +2»; al plurale «Grandi».
- **Un nome solo inglese** conta come maschile («Longsword Poderoso +1»).

### Decisioni superate

La forma nuova sostituisce la parentesi unica del commit 8f430def6 e l'ordine con la cifra prima della runa, segnato in `formeTestiIt.test.ts` come deciso dall'utente il 2026-12-04. L'incarico lo chiede espressamente. `GLOSSARIO-IT.md` è aggiornato.

Altri lettori controllati: Colpi (`strikeData`), zaino e Difesa (`inventoryData`), finestre di armi e armature, Inventore, attivazioni degli oggetti, stampa pagine 1 e 2, esportazione di testo (in inglese, invariata). Prendono tutti il nome dalle stesse funzioni.

## Comandi eseguiti

Un comando per volta, un solo fork.

- Parte 1, 186 file di test in cinque gruppi (148-214 s l'uno): 3713 verdi, 4 rossi. Uno era `CustomItemModal.test.tsx`, corretto e rifatto verde; gli altri tre venivano dalla parte 2 a metà e sono verdi nel giro seguente.
- Parte 2, 140 file in tre gruppi (91, 103 e 440 s), con nomi, catalogo, rune, guardie dei testi, `importCycles` e `startupClosure`: 6259 verdi, 32 saltati, 1 rosso. Era `ItemActivationsSection.dom.test.tsx`, che attendeva il femminile su un bastone: attesa corretta, rifatto verde.
- `npx tsc -b`: pulito, 68 s.
- `npx eslint` sulle cartelle toccate: 0 errori, 31 avvisi.
- test:guardie: rosso, 1 caso su 6306, 637 s. Corse principale e isolati verdi; nella corsa audit il solo `testoIt.audit.test.ts`, per `FormerNameNote` (vedi «Critica»). Dopo la correzione ho rifatto quel file con `testoItLib.audit.test.ts` (verdi), `testoItEn.audit.test.ts` (verde) e `formeTestiIt.test.ts` (verde), non l'intero giro.

## Test visti rossi prima del fix

Parte 1, `src/components/formerNamesSearch.dom.test.tsx`: 17 prove in italiano rosse prima di collegare gli elenchi, le 2 in inglese già verdi. In più `CustomItemModal.test.tsx › searches English/Italian names, edits the grant, saves and round-trips the actual form values`, rossa per la nota e poi corretta.

Parte 2, 34 prove rosse in 11 file col codice di prima:

- `runeNameAgreementIt.test.ts`: sei esempi della wiki e tre prove sugli accordi
- `armorName.test.ts` (3), `runeGradeNamesIt.test.ts` (2), `runeBaseNamesIt.test.ts` (2), `oldSavedItemName.test.ts` (6), `qaN259Items.test.ts` (1), `mythicRunes.test.ts` (1)
- a schermo: `WeaponOptionsModal.rune.dom.test.tsx › Comprare le rune` (1), `OptionsModalsIt.test.tsx` (5), `DefensePanelStoredName.test.tsx` (2), `InventorModal.oldWeaponName.dom.test.tsx` (2)

Le attese di queste prove dicevano la forma vecchia; le ho cambiate perché l'incarico cambia la forma.

## Misure CSS

Nessun CSS toccato. La nota è un `<small>` nello stesso elemento del nome.

## Da ricontrollare nel browser

App in italiano, a 1440 e a 375 px. Fixture `scripts/qa/fixtures/O3S3-guerriero-rune-armatura-scudo-L8.json`, salvo dove è scritto altro.

1. Zaino: la Spada Corta si legge «Spada Corta Poderosa Infuocata Gelida Superiore +2», l'armatura «Corsaletto Resiliente +2», lo scudo «Scudo d'Acciaio (Animata)», la spada salvata col nome «+1 Fiammante Spada Lunga» si legge «Spada d'Arme Infuocata +1». A 375 px il nome lungo va a capo e non copre i pulsanti.
2. Carta del Colpo della Spada Corta: stesso nome dello zaino, tiro +18, danni 2d6+2.
3. Opzioni del Corsaletto: scegli «Scivolosa» ed «Estinzione», poi «Salva senza pagare». Atteso: «Corsaletto Resiliente Scivoloso Estinzione +2».
4. Aggiunta di un'arma, cerca «stocco»: compare «Spada da Lato (prima «Stocco»)». A 375 px la nota va a capo dentro la riga.
5. `/browse`, talenti, cerca «Abbandono Sconsiderato»: la voce ha il nome di oggi e la nota col nome vecchio.
6. Rituali (scheda con incantesimi, `O3S3-chierico-forma-angelica-L13.json`), aggiunta di un rito, cerca «animare oggetto»: «Animare Oggetti (prima «Animare Oggetto»)».
7. Passa all'inglese e ripeti il punto 4: nessuna nota.

## Checklist

1. Test rosso prima del fix: sì, elenco sopra.
2. Stringhe in entrambe le lingue: sì, `search.formerName` in `en.ts` e `it.ts`.
3. Nomi inglesi nell'interfaccia italiana: sì, nessuno nuovo.
4. Slug e `_id`: n.a., la ricerca usa il nome inglese della voce.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, il nome composto si ricalcola dalle rune e la nota non si salva.
8. Desktop e mobile: stessi componenti; da guardare nel browser.
9. Doppia applicazione: n.a., nessun effetto numerico.
10. Il report dice quello che fa il codice: sì, conteggi presi dagli script e dal diff.
11. Regola dal manuale: n.a., solo nomi; la fonte sono i tre file della wiki.
12. Giro di critica: sì, vedi «Critica».
13. Estensione ad altri oggetti: sì, armi e armature; gli scudi restano, vedi sopra.
14. Test di tutta l'area: sì.
15. Tutte le strade del dato: sì, vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì, un nome vecchio che oggi è di un'altra voce mostra prima quella.

## Critica

- `test:guardie` ha trovato `FormerNameNote` fuori dall'inventario dei componenti a schermo. Ora `testoItComponenti.ts` lo monta con «stocco». Il nome vecchio nella nota è vietato dal glossario, quindi c'è un'eccezione motivata per quel solo componente (`testoIt.eccezioni.ts`, `nota-nome-di-prima`). La correzione sta nel secondo commit, anche se riguarda la parte 1.
- La nota chiamava la lingua anche quando non aveva nulla da mostrare e rompeva un test di `CustomItemModal`: corretto.
- La guardia nuova, provata su tutti i testi, ha trovato altre tre frasi con le rune in elenco («le rune +1, Poderosa e …»), cambiate per errore: quella di Mind Projectiles è tornata com'era (vedi in fondo), le due delle creature restano per decisione del coordinatore.
- La prova sugli accordi ha trovato «Demolittore» al posto di «Demolitore»: corretto.
- La regola del tratto «vigorosa» segnalava per errore «falce poderosa superiore affilata +2»: ora riconosce la cifra dopo la runa.

## Non verificato

- Nessun browser aperto: le sette ricette qui sopra restano da fare.
- Suite completa e audit: li fa la CI.

## Visto e non toccato

- **Materiale prima delle rune.** Uno script segnala 38 punti, alcuni per errore, in `equipment-combat.it.json` (35) e `equipment.it.json` (3): il materiale sta prima delle rune e la cifra in fondo («spada d'arme di adamantio poderosa superiore +2»). La cifra è al posto giusto, il materiale no rispetto alla regola scritta qui sopra. Nessuna regola del glossario li vieta.
- **Due elenchi di rune nelle creature** (`l51.it.json:30`, Ruinous Weapons, e `l72.it.json:102`, Sacred Fire) sono dello stesso tipo di Mind Projectiles: rune separate, con la cifra spostata in fondo. Restano così per decisione del coordinatore.

## Correzioni dopo la revisione

Tutti e cinque i rilievi e i difetti già presenti sono corretti. Le prove nuove erano rosse col codice di 58c74844d: 15 nei tre file di test dei nomi e del glossario, 3 a schermo in `formerNamesSearch.dom.test.tsx`.

| Punto | Che cosa è cambiato | Prova |
|---|---|---|
| 1. Ordine vecchio | I quattro testi di `equipment-combat.it.json` sono corretti. La regola `cifra-prima-della-runa` conosce tutte le rune dei cataloghi e vede anche un materiale in mezzo. Rilanciata su tutti i testi ha trovato anche l'armatura di pelle resistente al fuoco (`LTQDnvgZtY495c3x`) e l'esempio nella descrizione di due rune (`armorRunes.ts`): corretti. | `glossarioVietati.test.ts`: ogni runa, accordata, e ogni materiale. Una runa nuova fuori dall'elenco la fa fallire. |
| 2. Mind Projectiles | Il testo è tornato identico a quello della base: tre rune separate. Uno script ha confrontato i 500 testi cambiati dal secondo commit: fra oggetti, incantesimi e talenti era l'unico caso. | Un elenco «le rune +1, Poderosa e…» non è più segnalato. |
| 3. Tabella dei nomi vecchi | `npm run generate:former-names` la riscrive e stampa le quattro righe da copiare nella prova. I passi sono in cima allo script e accanto alla prova. Rigenerata oggi: identica. | Conteggi e impronta in `formerItalianNames.test.ts`. Provata togliendo una riga: rossa. |
| 4. Accenti e apostrofi | «Bastone Bo», «Familiarita con le Armi Gnome» e «Respirare sott’Acqua» trovano la voce, senza nota perché il nome è lo stesso. | Ogni nome vecchio di incantesimi, talenti e armi, com'è, senza accenti e con l'apostrofo curvo; a schermo armi, `/browse`, ricerca rapida e talenti. |
| 5. Posto in elenco | Chi supera il filtro di oggi, anche per un tratto o un gruppo, resta al suo posto e prende solo la nota. | Otto testi su armi, talenti, incantesimi e ricerca rapida; a schermo la Lingua di Fuoco con «lam». |
| Già presenti | «Ominos» è «Ominous», «affectano» è «colpiscono», «Resistenza all'Energia» ha l'apostrofo dritto e un nome salvato con quello curvo si ritrova. Nel tesoro del GM il nome esatto viene per primo: «Mazzafrusto». | `formerItalianItemNames.test.ts`, `formerItalianNames.test.ts` |

**Velocità dopo il punto 5** (mediana in ms per lettera, senza e con i nomi vecchi): oggetti «sto» 1,7 e 2,3, «stocco» 1,5 e 2,6, «zzz» 2,1 e 2,0; incantesimi 0,5 e 1,0, 0,5 e 0,6; talenti 1,7 e 3,0, 1,8 e 2,3; ricerca rapida 1,9 e 3,1. I valori assoluti non si confrontano con la tabella della parte 1, presa con un altro script: conta la differenza fra le due colonne.

**Limite della prova 3.** Si accorge di una tabella cambiata o rigenerata a metà. Non si accorge di un lotto futuro dimenticato: la riga in `SNAPSHOTS` va aggiunta a mano, perché per controllarlo servirebbe la storia di git completa.

**Comandi.**

- Test dell'area, 99 file con un solo fork: 2140 verdi, 337 s.
- `npx tsc -b` pulito; `npx eslint` sui file toccati pulito.
- test:guardie: tutto verde in 701 s (6305 verdi, 35 saltati, 116 file).
- `check:delegato -- --base 58c74844d --no-tsc`: VERDE, 21 file nell'area.
- Suite completa: la fa la CI. Nessun browser aperto.

## Ultimi due punti

1. **Senza accenti si trovano tutte le voci.** In italiano, da tre lettere in su, ogni voce il cui nome di oggi contiene il testo a meno di accenti e apostrofo curvo esce nell'elenco, anche se non ha un nome vecchio. Prima usciva solo chi ne aveva uno: «familiarita» dava 4 talenti e ora 32, «furtivita» 1 e ora 9, «elettricita» 3 oggetti e ora 11, «verita» 3 incantesimi e ora 5. Vale per tutti gli elenchi che passano dalla funzione comune, comprese le rune d'armatura («resistenza all’energia»), la ricerca rapida (anche le eredità) e tutte le pagine di `/browse`. Chi supera già il filtro resta al suo posto; le voci nuove vengono dopo, senza nota. In inglese non cambia nulla.
   - Prova: ogni parola accentata dei nomi di oggetti, incantesimi, talenti e azioni; prima della correzione 197 davano un elenco parziale.
   - La revisione contava 10 oggetti per «elettricita»: nel dizionario sono 11.
2. **Scelta dei talenti protetta.** Una prova a schermo con «astuto», «demoni» e «duello» controlla che i talenti trovati solo col nome vecchio vengano dopo quelli di oggi. Rimesso il filtro `() => true` in `FeatBrowser.tsx`, sono rossi tutti e tre i casi.

I nomi senza accenti si preparano una volta per voce e il testo cercato una volta per lettera: una prova conta le conversioni. Il tesoro del GM rifaceva l'intero catalogo a ogni lettera; ora lo tiene per tutta la ricerca.

**Velocità** (mediana in ms per lettera, senza e con la ricerca italiana; fra un giro e l'altro i valori ballano di 1-2 ms):

| Elenco | Prima di questo commit | Dopo |
|---|---|---|
| Oggetti, quattro testi | 3,0-4,0 e 4,4-5,2 | 1,4-1,7 e 4,6-5,2 |
| Incantesimi, tre testi | 0,6-0,7 e 0,8-1,1 | 0,4-0,5 e 0,7-1,0 |
| Talenti, due testi | 3,5-4,0 e 5,1-5,8 | 1,4-4,0 e 3,6-5,4 |
| Ricerca rapida «sto» | 2,2 e 4,5 | 1,6 e 5,9 |
| Tesoro del GM «sto», per lettera | 16,2 | 1,3 |

La prima ricerca in un elenco prepara i nomi: 27 ms sugli oggetti (prima 16), 15 sui talenti (prima 11), 4 sugli incantesimi (come prima).

**Comandi.**

- Test mirati, 73 file con un solo fork: 1304 verdi, 400 s.
- `npx tsc -b` pulito.
- `check:delegato -- --base 707531cae --no-tsc`: VERDE, 10 file nell'area.
- `test:guardie` intero non rifatto, come da incarico; suite completa in CI; nessun browser aperto.

## Otto testi vecchi

Commit a parte, dai rilievi T1 e T2 del ricontrollo sul Ladro.

- La descrizione di Cacciare la Preda chiamava l'azione «Caccia alla Preda».
- «Lesser cover» è «copertura minore» in Penetrating Fire (due volte), Redirecting Shot, Staff of Sieges, Guiding Star, Guiding Starknife e Golden-Cased Bullet (Greater e Major). «Riparo» è diventato «copertura» anche per gli altri gradi: nello Staff of Sieges «riparo superiore» è «copertura maggiore».
- Da sapere: «copertura superiore», già presente in Guiding Star e Golden-Cased Bullet (Major), è rimasta. Nei testi italiani convivono «copertura maggiore» (40 volte prima di questo commit) e «copertura superiore» (21), e il glossario non ha una riga per «greater cover».
- Resta un «riparo standard» in `equipment.it.json:8404`, fuori dall'elenco ricevuto.
- Guardie dei testi: 71 file, 2524 verdi; `testoIt.audit` e `testoItLib.audit`, 76 verdi. `check:delegato` non ripetuto su questo commit, che cambia solo testi.

## Prova rossa in CI

`CraftingPanel.test.tsx`, «searches localized names ignoring case and accents in it and resets on reopen», rossa sulla punta unita d1b1f6648 e anche da sola: non dipende dagli altri file.

- **Causa**: nel codice, dal commit 716c69a53. La parte che ignora gli accenti guardava anche il nome inglese. La finestra delle formule di Creazione Alchemica cerca apposta solo nel nome mostrato, quindi in italiano «Unique» trovava «Ampolla caffè unica».
- **Correzione**: per ignorare accenti e apostrofo curvo si guarda solo il nome mostrato in italiano (quello inglese se manca la traduzione). Il nome inglese resta affidato al filtro di ogni elenco: gli altri lo cercano già. La prova rossa non è cambiata; una nuova in `formerItalianNames.test.ts` controlla lo stesso caso sulla funzione comune.
- **Da sapere**: in italiano un nome inglese scritto con l'apostrofo curvo («healer’s») torna a non essere trovato, come prima di 716c69a53 e come nell'interfaccia inglese.
- **Perché era sfuggita**: i test mirati erano scelti a mano. Ora l'elenco viene dagli import: chi importa un modulo della ricerca, direttamente o attraverso un altro file.
- **Prove**: 173 file, 2408 verdi: 132 importano direttamente un modulo della ricerca, 41 attraverso un altro file. Di questi, 119 non erano tra i 73 lanciati per 716c69a53. `check:delegato -- --base d1b1f6648 --no-tsc`: VERDE. Restano alla CI 30 file di audit e certificazione che arrivano agli stessi moduli, `tsc` e la suite completa.

## Decisioni richieste

Nessuna. Da sapere: la forma nuova supera la decisione del 2026-12-04 sull'ordine e la parentesi unica, come chiesto dall'incarico.

## Candidato hook

`npx vitest run $(cat elenco)` con circa 190 file → bloccare oltre 8000 caratteri e consigliare gruppi. La lezione è già scritta (`docs/lezioni/test-tipi-lint.md`), ma l'errore si è ripetuto: Windows non lancia alcun test e il comando in sottofondo esce con 0.
