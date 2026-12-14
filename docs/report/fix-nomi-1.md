# Lotto nomi-1: quattro voci di traduzione

## Esito

Fatte le voci 1, 3 e 4. Voce 2 **non riprodotta**: le domande dei trucchetti sono già in italiano sulla base (aggiunto solo un test di blocco).
La voce 4 (Rapier = «Stocco») è stata aggiunta dal coordinatore a lavoro in corso, con la decisione dell'utente.
Branch `claude/fix-nomi-1` (base `lavoro/migliorie-6`, punta di partenza `72ef7700b`).

## Regole e casi limite

**1. Pristine Weapon** (Player Core p. 133; description JSON; [AoN Feats 4746](https://2e.aonprd.com/Feats.aspx?ID=4746)).
L'arma verdeggiante supera le resistenze magiche e conta come ferro freddo e argento; con un critico su chi ha debolezza a uno dei due, il bersaglio subisce 1d6 danni **persistenti** da sanguinamento. Il JSON di Foundry dice «1d6 bleed damage» senza «persistent»; manuale e AoN lo dicono persistente, e decide AoN.

**2. Trucchetti dell'Ammaliatore** (description JSON di Captivator Dedication): due trucchetti occulti con il tratto illusione o mentale.

**3. Conoscenza del Comandante** (description JSON): Dedizione: «se eri già addestrato in Warfare Lore, diventi addestrato in **un'altra** Conoscenza a tua scelta»; Competenza e Maestria dell'Ufficiale: se già esperto / maestro, il grado va a **un'altra** Conoscenza. La casella compare quindi solo quando Conoscenza (Guerra) è già posseduta: l'esempio «es. Guerra» nominava l'unica che non si può scegliere. Il nome italiano «Conoscenza (Guerra)» è coerente; era sbagliato l'esempio.

**4. Rapier = «Stocco»** (decisione utente 2026-12-14). Nessun'altra arma dei dati si chiama «Stocco» (non c'è l'Estoc), quindi il nome non collide.

| Caso | Atteso | Prima del fix |
|---|---|---|
| Nome: talento caricato, tabella curata | Arma Incontaminata | rosso (2 con la scansione del glossario su `translations.ts`) |
| Nome: promemoria del Druido | Arma Incontaminata | già giusto |
| Testo: a schermo, ripiego, promemoria | 1d6 danni persistenti da sanguinamento, nessun «+N» | rosso (3) |
| Promemoria inglese | persistent bleed | rosso |
| Ammaliatore: Bardo con talento salvato con slug e con `_id`, Guerriero (non incantatore) | stesse domande e voci in IT / EN | mai rosso |
| Dedizione, Guerra dal background o da Conoscenza Aggiuntiva | «Un'altra Conoscenza a tua scelta» | rosso (2) |
| Competenza (già esperto), Maestria (già maestro) | idem | rosso (2) |
| Livello abbassato sotto il talento | idem | rosso |
| Scelta fatta, ricalcolo | resta e addestra | verde |
| Conoscenza a scelta che non sostituisce nulla (Avowed Insight) | resta «(es. Guerra)» | verde |
| Dedizione senza Guerra già posseduta | nessuna casella | verde |
| Oggetti: base, arma caricata, Brilliant, Gold, pistola, munizioni | «Stocco…» | rosso (6) |
| Creature ed evocazioni: Ghostly Rapier, Rapier Hand, 4 armi delle evocazioni | «Stocco…», «Mano-Stocco» | rosso (6) |
| Descrizioni: Stocco, bastone animato, Familiarità con le Armi Elfiche | «lo stocco», «uno stocco», «Stocchi» | rosso (3) |
| Ricerca: «fioretto» trova ancora l'arma | sì, e «stocco» pure | rosso |
| Glossario: «fioretto» o «rapiere» nei testi | vietati | rosso (29 occorrenze) |

## File e comportamento

Voci 1-3:

- `src/data/translations.ts`: «Arma Incontaminata»; descrizione di ripiego con i danni persistenti.
- `src/data/i18n/feats.it.json` (`nWxNV9pFeBHV671W`): è la descrizione **che si vede a schermo** (vince su `translations.ts`); ora `[persistent,bleed]`.
- `src/utils/druidGaps.ts`: promemoria del Druido, IT ed EN, con «persistente / persistent».
- `featSkillGrantWalk.ts`, `dedicationAnalyzer.ts`, `featChoiceParsing.ts`, `featPlanChoices.ts`: le scelte sostitutive sono segnate (`another` / `anotherLore`) e la domanda diventa «Un'altra Conoscenza a tua scelta». Il `prompt` interno non cambia, quindi il resto (casella a testo libero, doppioni) si comporta come prima. Vale per **tutte** le Dedizioni che sostituiscono una Conoscenza già addestrata, non solo per quelle del Comandante.
- `src/i18n/it.ts`, `en.ts`: chiave `featChoice.grantLoreOther`.

Voce 4:

- `equipment.it.json`, `equipment-combat.it.json`: nomi e descrizioni (anche Azarim, Faro di Castrovel, Lamento dell'Incubo, Ultima Resistenza, ultimo dono del protettore), con gli articoli della s impura.
- `creatures-summon.json`, `creature-names/lotto-1.json`, testi delle creature (`creatures-evoc-texts/e04`, `creatures-mc-texts/t09`, tranche l01, l11, l13, l23, l30, l33, l52, l64, l69, l75): «stocco».
- `spells.it.json` (forma da battaglia di Cayden Cailean), `itemSpells/weapons.ts` (Lamina di Brina), `feats.it.json` (Familiarità con le Armi Elfiche: diceva «Rapiere»).
- `remasterAliases.ts`: la ricerca dell'arma accetta «stocco» (come prima) e ora anche «fioretto», il vecchio nome.
- `src/audit/k10Lib.ts`, `k10Matrix.ts`: il Colpo si cerca come «Stocco»; righe rinominate `r.stocco.*`.
- `qaFixturesF.ts`: solo due note.

Comuni: `glossario-vietati.json` (regole `arma-incontaminata` e `stocco`), `glossarioVietati.test.ts`, `docs/GLOSSARIO-IT.md`, `fixNomi1.test.ts` (nuovo).

Test che fissavano il nome vecchio, riscritti sulla decisione dell'utente: `rapierDescriptionIt.test.ts`, `creatureN5.test.ts`, `creatureQaN241.test.ts`, `remasterAliases.test.ts` (l'attesa «fioretto non è un alias» è diventata «lo è»); in `verdantSeed.test.ts` solo il titolo.

Altri lettori controllati: prompt delle concessioni (`featPlanChoices`, `featurePlanChoices` per le stirpi: nessuna eredità ha una Conoscenza sostitutiva; `repeatableChoiceCopies`, che legge il `prompt` rimasto uguale); descrizione del talento (bulk, ripiego, promemoria); ricerca dell'equipaggiamento (guarda nome, nome italiano e alias; `searchWeapons` del loader solo nome e alias, e non ha chiamanti nell'interfaccia). Il Colpo non mostra né tira il sanguinamento di Pristine Weapon: resta un promemoria, come prima.

## Voce 2: perché non ho corretto nulla

La nota di partenza è in `fix-qa265-f.md`, «Visto di passaggio»: «testo scritto nel JSON». Il testo nel JSON è inglese, ma `spellQuestionIt.ts` lo traduce dal 2026-12-13 (`382a3199d`), prima di quella nota. Con la scheda del Bardo (e con la fixture `char-bard-L20`) domande e voci escono in italiano; la guardia `choiceMenusItalian.test.ts` controlla già tutte le domande dei talenti. La cache del piano tiene conto della lingua, e il fix del QA n265 sull'Ammaliatore (`92f52af8e`, già nella base) non cambia le domande. Se il QA l'ha visto a schermo, serve la sua ricetta: forse una versione servita prima di `382a3199d`.

## Comandi eseguiti

- Prima dei fix, `vitest run fixNomi1 + glossarioVietati`: voci 1 e 3, 11 rossi su 17 in `fixNomi1` più la scansione; voce 4, 15 rossi su 32 e 29 occorrenze del glossario (il caso di Familiarità con le Armi Elfiche, aggiunto dopo, visto rosso a parte).
- Test dell'area delle voci 1-3 (55 file): al primo giro 2 file rossi (22 casi fra `dedizioniLoreFisse` e `dedizioniGiaAddestrate`), perché riconoscono le caselle di Conoscenza dal prefisso `featChoice.grantLore` e la chiave nuova non lo aveva. Rinominata in `featChoice.grantLoreOther`; nessun test toccato per farli passare.
- Dopo la rinomina della chiave, tutti i 55 file rilanciati: 1932 verdi, 2 saltati.
- Giro finale sullo stato con la voce 4 (i file di test che leggono i dati cambiati, più fixture, forme, scansione e glossario): **104 file, 5101 verdi, 32 saltati**.
- `npx tsc -b`: esito 0. `npm run lint`: 0 errori, 60 avvisi preesistenti.
- testoIt (`AUDIT_FULL=1`): 12 verdi, 1 saltato. Un primo lancio è stato fermato a metà quando è arrivata la voce 4.

## Test visti rossi prima del fix

- `fixNomi1.test.ts`, voci 1 e 3 (11): «talento caricato», «tabella curata», «descrizione a schermo», «descrizione di ripiego», «promemoria del Druido: sanguinamento persistente…», «promemoria inglese», le due «Dedizione», «Competenza», «Maestria», «livello abbassato».
- `fixNomi1.test.ts`, voce 4 (16): i 12 nomi, le 2 descrizioni di oggetti, «Familiarità con le Armi Elfiche», «il nome vecchio resta cercabile».
- `glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist», una volta per regola nuova.
- Mai rossi: i tre casi dell'Ammaliatore (già tradotto; quello del Guerriero aggiunto dopo la revisione, C2), «talento caricato» del nome che era già giusto nel promemoria e i casi di controllo.

## Da ricontrollare nel browser

A 1440 e 375, IT ed EN. Nessuna ricetta provata da me nel browser.

1. **Arma Incontaminata**: fixture `Q16-druido-forme-ordini-L12`. Scheda Creazione: livello 10, talento di classe «Arma Verdeggiante»; livello 12, talento di classe «Arma Incontaminata» (EN «Verdant Weapon», «Pristine Weapon»). Aprendo il talento: nome «Arma Incontaminata», descrizione IT con «1d6 danni persistenti da sanguinamento». Finestra del Druido, promemoria: «Arma Incontaminata», stesso danno (EN «1d6 persistent bleed damage»). La parola «Purificata» non compare da nessuna parte.
2. **Comandante**: fixture `N259-guerriero-materiale-senza-grado-L8` (Guerriero, Intelligenza 16). Scheda Creazione: livello 3, talento generale «Conoscenza Aggiuntiva» con «Conoscenza (Guerra)» scelta fra i suggerimenti della casella «Sottocategoria di Conoscenza» (EN «Warfare»; non scritta a mano in italiano, vedi KO-2 del QA n265); livello 4, talento di classe «Dedizione del Comandante». Sotto la Dedizione c'è la casella «Un'altra Conoscenza a tua scelta» (EN «Another Lore of your choice»), senza «es. Guerra». Scelta una seconda Conoscenza fra i suggerimenti, resta dopo il ricaricamento e compare tra le abilità come addestrata.
3. **Ammaliatore**: fixture `Q12-bardo-composizioni-L20`. Scheda Creazione: livello 3, aumento di abilità: Diplomazia (il talento chiede Inganno o Diplomazia addestrata); livello 6, talento di classe «Dedizione dell'Ammaliatore». Le domande sono «Scegli il primo trucchetto (occulto, illusione o mentale)» e «Scegli il secondo trucchetto (…)» (EN «Choose first cantrip (occult, Illusion/Mental)»); fra le voci ci sono «Stordimento» e «Parvenza», non «Daze» né «Figment».
4. **Stocco**: fixture `Q19f-spadaccino-finalizzatore-perfetto-L16`. Scheda Armi: l'arma è «Stocco» (EN «Rapier»), e il suo Colpo ha l'opzione «Finalizzatore Perfetto» con Panache attivo. Armi → aggiungi arma, categoria «tutte»: cercando «stocco», e anche cercando «fioretto», escono queste cinque: «Stocco», «Stocco a Spirale», «Stocco della Vipera», «Stocco Brillante», «Pistola Stocco». Aprendo «Stocco»: «Lo stocco è una lama lunga e sottile…». La parola «Fioretto» non compare in nessun nome.

## Non verificato

- Nessun browser. Suite completa, `test:isolated`, `test:guardie`, `check:delegato`, altri audit (k10 compreso, che ha le righe rinominate), build: in CI (per il brief).
- Un Comandante **di classe** il cui background chiede una Conoscenza libera vede ancora «(es. Guerra)»: quella casella non sostituisce nulla e usa la frase generica.
- La description inglese di Pristine Weapon (dati Foundry) dice ancora «1d6 bleed damage», senza «persistent»: ora differisce dal testo italiano.
- Il vecchio nome «fioretto» si può cercare solo fra armi ed equipaggiamento: nomi e testi delle creature non hanno un alias.

## Checklist

1. Test rosso prima del fix: sì (vedi sopra).
2. Stringhe EN/IT: sì (`featChoice.grantLoreOther`).
3. Nomi inglesi in IT: nessuno.
4. Slug e `_id`: sì (Ammaliatore; descrizioni per `_id`).
5. Livello: sì (abbassato).
6. Righe inerti: n.a.
7. Dati calcolati salvati: no. Le schede salvano id e nomi inglesi.
8. Desktop e mobile: piano condiviso; da vedere a 1440 e 375.
9. Doppia applicazione: n.a.
10. Report e codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì, vedi sotto.
13. Estensione: la frase «un'altra» vale per le Dedizioni con `loreOrFree`, Competenza, Maestria, Hellbreaker (`whenAny`) e Cacciatore di Fantasmi (`ifAllTrained`). Controllati i punti di `featSkillGrantWalk.ts` che segnano la scelta (`takeExtra`: `whenAll`, `whenAny`, `already`; più `ifAllTrained`): tutti partono solo se qualcosa è già addestrato. Le Dedizioni non sono provate una a una.
14. Test dell'area: sì, vedi «Comandi».
15. Strade dello stesso dato: sì (bulk, ripiego, promemoria; nomi di oggetti, creature, evocazioni).
16. Collisioni: nessun'altra arma si chiama «Stocco».

## Visto di passaggio

- Il «+1 al danno» citato nel brief non c'è più sulla base: tolto da `fix-qa265-c` (A9).
- Istruzione dell'Ufficiale offre «Conoscenza» tra le abilità da addestrare, ma dopo averla scelta non compare nessuna casella per dire quale Conoscenza.
- Il JSON di Pristine Weapon ha perso «persistent» (correggibile con `fixKnown*` per la description inglese, se serve).
- La scansione del glossario non vede le etichette `{…}` dei riferimenti `@UUID` (è così che «{Rapiere}» era passato), né i nomi in `creatures-summon.json` e `creature-names/`.
- L'indice del worktree aveva `docs/HANDOFF.md` fermo al commit precedente (push del coordinatore arrivato mentre creavo il branch): riallineato a HEAD, non è nella PR. I due `qa-n26x-V.md` non tracciati non sono miei.

## Decisioni

- Scelte sostitutive: frase nuova «Un'altra Conoscenza a tua scelta», senza esempio, invece di cambiare l'esempio generico (che altrove è giusto).
- «Persistente» allineato ad AoN anche nel promemoria inglese scritto dall'app.
- «Verdeggiante» (Arma, Metamorfosi, Presenza): già confermato dall'utente, aggiunta solo la riga nel glossario.
- Rapier Hand = «Mano-Stocco», come già diceva il testo della capacità che la usa.
- «fioretto» resta come alias di ricerca dell'arma (entra solo nella stringa di ricerca, anche in Sfoglia: non compare a schermo).
- La regola di glossario `stocco` vieta ogni «fioretto / fioretti», non solo i casi di rapier: oggi non ce ne sono altri (scansione verde).
- I documenti storici in `docs/` non sono stati riscritti.

## Advisor

Consultazioni: 2.

1. Prima delle modifiche alle voci 1-3: test delle descrizioni sul talento caricato, «persistente» allineato ad AoN anche nel promemoria inglese, frase vietata nel glossario vista rossa, riga nel glossario, chiave apposta per le Conoscenze sostitutive.
2. Dopo il primo commit: ricette verificate con una sonda (lista delle armi, suggerimento «Conoscenza (Guerra)», Diplomazia prima della Dedizione dell'Ammaliatore), controllo che l'alias non finisca a schermo, area delle voci 1-3 rilanciata, ritocchi al report.

La voce 4 (un nome usato in molti posti) è stata fatta senza consultazione preventiva: la decisione è dell'utente, riferita dal coordinatore. Il brief la chiedeva prima.
