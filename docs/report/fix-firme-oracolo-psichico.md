# Numero degli incantesimi distintivi di Oracolo e Psichico

## Esito
Fatto, sul branch `claude/fix-firme-oracolo-psichico` (base `lavoro/migliorie-6`, be530d549). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/640 (guardie e `check:delegato` in attesa del turno sul PC). Sacred Spells e Reanimator Dedication: assegnati dal coordinatore ad altre sessioni.

**Causa del «5 invece di 3»:** `getExtraSignatureSpellsFromClass` (spellHeightening.ts) sommava a Oracolo e Psichico un distintivo «extra» ai livelli 2, 4, 6… oltre a quello per rango (5° livello: 3 ranghi + 2). Quegli extra non esistono nelle regole. I trucchetti e gli slot non c'entravano.

## Regola
- Oracolo, Player Core 2, «Signature Spells 3rd»: «For each spell rank you have access to, choose one spell of that rank to be a signature spell».
- Stregone, Player Core 2: stessa frase, 3° livello. Bardo, Player Core: idem. Psichico, Dark Archive Remastered: idem. Evocatore, Impossible Magic: idem.
- Description del privilegio `signature-spells.json`: la stessa frase; le cinque classi lo ricevono al 3° (`classes/*.json`).
- Signature Spell Expansion (10°, Stregone: Player Core 2; Psichico: Dark Archive Remastered): «You gain two additional signature spells», di rango base 3 o meno.
- I trucchetti non sono un rango di slot: non contano.

## Un incantesimo distintivo per rango (secondo giro, deciso dal coordinatore)
- Nuovo `src/utils/signatureSpellRules.ts`: ogni rango con slot è un posto. Un incantesimo occupa il rango base o uno a cui è imparato potenziato (`heightenedSpells`): due di 1° rango sono legali se uno è imparato anche al 3°. Signature Spell Expansion aggiunge 2 posti a parte, che possono ripetere un rango già preso, purché il rango base sia 3 o meno. Gli altri distintivi extra implementati (Faceless Trickster, Esoteric Polymath, Arcane Evolution) sono derivati e non occupano posti.
- La casella rifiuta il doppione e il suggerimento dice perché («Hai già un incantesimo distintivo di questo rango», «Limite…», «Espansione…», «Non hai slot incantesimo di questo rango»).
- Scheda salvata con due dello stesso rango: un avviso per rango sopra «Aggiungi incantesimo», con i nomi; le caselle restano spuntate e il giocatore toglie quella che vuole. Nulla si cancella da solo.
- Il badge conta le scelte che possono occupare un posto ora (in repertorio, con un rango che ha slot), anche quelle di troppo: quelle di un rango perso scendendo di livello, i trucchetti e gli incantesimi tolti dal repertorio restano salvati e non contano (prima un incantesimo tolto continuava a occupare il limite).
- `knownSpells` e incantesimi potenziati si confrontano risolti (id o slug). Gli avvisi guardano tutti i ranghi e i posti dei talenti presi più in alto: scendere di livello non chiede di togliere nulla.
- **Blocco di una dedica:** solo il totale, nessun vincolo di rango (Player Core 2, archetipi da incantatore: «you can select one spell from your repertoire as a signature spell»).
- **Ultimate Polymath:** il ricalcolo riscriveva `signatureSpells` con tutto il repertorio, perdendo le scelte (scendendo dal 20° restavano tutte). Ora è derivato in `isSignatureSpell` (e in `summonSources`): niente caselle, badge «Tutto il repertorio è distintivo». Le schede già riscritte, se scendono di livello, vedono gli avvisi e scelgono.
- Il blocco «Signature Spell Expansion» di `sorcererGaps.test.ts` è stato ripristinato (richiesta del coordinatore) e riscritto sulle funzioni attuali, con il doppione di rango > 3 rifiutato: quello vecchio ammetteva più distintivi di 5° rango. Visto rosso (3 casi) azzerando per prova i 2 extra. Tolto invece il caso a ranghi di `signatureSpellLimit.test.ts`, coperto da `signatureSpellRules.test.ts`. In 5 test di `SpellRow` tolta la prop `canAddSignatureSpell`, non più esistente.
- Test visti rossi prima del collegamento: `signatureSpellRules.test.ts` › «il secondo dello stesso rango è rifiutato…» (5 classi) e i due di Ultimate Polymath. Visti rossi dopo l'advisor, prima della correzione: 6 casi su slug, discesa di livello e dedica. Gli altri casi provano il modulo nuovo e sono nati con lui; le prove del pannello (avvisi, suggerimenti) sono nate dopo il codice.
- `src/styles/desktop.css`: classe nuova `.signature-conflict` per l'avviso (la classe riusata all'inizio non aveva alcuna regola).

## Dopo l'unione della base (Reanimator #642 e Sacred Spells)
- Unita `origin/lavoro/migliorie-6` (0ba8186a3), conflitti risolti tenendo entrambe le parti.
- `signatureSpellRules.ts`: i distintivi dati da Rianimatore e Sacred Spells non occupano posti, anche se già spuntati; i ranghi di Master Summoner (`getSummoningSlotRanks`) sono posti (senza test dedicato).
- `signatureSpellGrants.test.ts` (2 casi), visti rossi leggendo l'elenco salvato per intero.
- Dopo l'unione: `tsc -b` ed eslint puliti, 52 file dell'area, 3221 verdi, 30 saltati; col test nuovo i 3 file dei distintivi, 69 verdi.
- La prima voce di «Trovato e non corretto» è superata: i due talenti ora sono implementati.
- Dopo la revisione: scendendo sotto il livello di Sacred Spells o della dedica del Rianimatore compariva l'avviso «togline uno». Gli avvisi ora escludono i distintivi dati dai talenti anche presi più in alto (`countedChoices(grown)`). Test visto rosso prima del fix (il ciclo si ferma al primo caso, Sacred Spells); 6 file dell'area, 113 verdi; `tsc -b` ed eslint puliti.

## File e comportamento
- `src/utils/spellHeightening.ts`: una sola funzione, `getSignatureSpellBreakdown` (base, extra, totale), da cui leggono limite e badge.
  - Tolti gli extra di classe (con `getExtraSignatureSpellsFromClass` e `getSignatureSpellCount`, rimasta senza chiamanti).
  - 0 distintivi sotto il 3° livello per tutte le classi (prima solo il Bardo).
  - Signature Spell Expansion (Psychic) ora conta (slug e `_id`), con lo stesso vincolo di rango ≤ 3 dello Stregone: prima non era collegata (il numero era coperto dagli extra finti).
- `src/components/desktop/SpellsPanel.tsx`: il badge «n/totale (base + extra)» non calcola più la base per conto suo. Si corregge anche il blocco di una dedica (Guerriero con Bard Dedication), che mostrava i ranghi invece dei distintivi concessi.
- `src/i18n/it.ts`: l'avviso dei 2 extra diceva il nome inglese del talento; ora «Espansione di Incantesimo Distintivo» (nome già in `feats.it.json`).
- `src/data/translations.ts`: il talento dello Psichico si chiamava «Espansione Incantesimo Firma (Psichico)»; ora «Espansione di Incantesimo Distintivo (Psichico)», come dice il glossario (Signature Spell = Incantesimo Distintivo). Corretta anche la sua `descriptionIt` di riserva, che descriveva un altro effetto (a schermo ne arrivava già una giusta).
- Test nuovi `signatureSpellLimit.test.ts`, `SpellsPanel.signatureBadge.test.tsx`; `bardAudit.test.ts` adattato alla funzione tolta; fixture `FD1`, `FD2` (`qaFixturesJ.ts`).

| livello | 1 | 2 | 3 | 5 | 10 | 19 | 20 |
|---|---|---|---|---|---|---|---|
| Oracolo, Psichico, Stregone, Bardo | 0 | 0 | 2 | 3 | 5 | 10 | 10 |
| Evocatore (nessun 10° rango) | 0 | | 2 | 3 | 5 | 9 | |

**Scelta (builder-mode):** le scelte salvate non vengono mai tolte. Una scheda salvata col vecchio limite mostra «5/3» e gli avvisi: le caselle spuntate restano attive per toglierle. Finché non le toglie, quegli incantesimi restano distintivi.

**Numeri che i giocatori vedono cambiare:** Oracolo e Psichico scendono (al 20° da 20 a 10). Al 1° e 2° livello nessuna classe ne ha più (prima Stregone, Evocatore, Oracolo e Psichico ne offrivano almeno uno).

Altri lettori controllati: `SpellRow` (casella e suggerimento), `spellsPanelState` (`canMakeSignatureSpell`, `toggleSignatureSpellOf`), `PsychicModal` («+2», invariato), `summonSources`, `effectSuggestions` (leggono l'elenco salvato, non il limite), `facelessTrickster` (distintivi derivati, fuori dal limite), stampa (`PrintPage4`: stella da `printSpells`).

Ricontrollati per Ultimate Polymath derivato (chi leggeva l'array riscritto): stampa (`printSpells`), `SpellRow`, `restrictedSlotSpells` e i ranghi potenziati passano da `isSignatureSpell`; `summonSources` ha il suo ramo; `effectSuggestions` somma già `knownSpells`. Leggono l'array salvato senza passarci solo funzioni senza chiamanti (`getEffectiveSignatureSpells` di `esotericPolymath.ts`, gli scambi di `versatileSignature.ts`).

## Comandi eseguiti
- `npm run generate:pf2e-data`: ok.
- Vitest mirato (20 file dell'area, maxForks=2): 310 verdi.
- `QA_FIXTURES_WRITE=1 … qaFixtures.test.ts`: 2414 verdi, 30 saltati.
- Badge, `nomiDuplicati`, `useLanguage.names`, `qaFixtures` (primo giro): 2572 verdi, 30 saltati.
- Dopo «un per rango»: 40 file dell'area (tutti i test che citano i distintivi, `SpellRow`, Ultimate Polymath, più `qaFixtures`): 3095 verdi, 30 saltati.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- Dopo le ultime correzioni e il CSS: `tsc -b` ed eslint puliti; 53 file dell'area, 793 verdi.
- Dopo il blocco ripristinato: i 3 file dei distintivi, 74 verdi; `tsc -b` ed eslint puliti.
- test:guardie (base 857962b56 unita): tutto verde, dopo aver rigenerato le fixture FD1 e FD2 (la base azzera la riserva di focalizzazione senza mistero).
- check:delegato senza `--audit`: ESITO VERDE.

## Test visti rossi prima del fix
- `src/utils/signatureSpellLimit.test.ts` › «incantesimi distintivi: Oracle/Psychic/Sorcerer/Bard › livello …» (33 rossi su 38; i valori: Oracolo 5° → 5 invece di 3, 1° → 1 invece di 0). I casi del Bardo erano rossi solo perché `getSignatureSpellBreakdown` non esisteva ancora: il suo numero era già giusto.
- `src/components/desktop/SpellsPanel.signatureBadge.test.tsx` › «Sorcerer di livello 1», «Bard di livello 2»: scritto dopo il fix, visto rosso rimettendo nel badge il conto dei soli ranghi («0/1(1+0)»).
- I casi della dedica non sono stati visti rossi: il limite era già giusto, cambiava solo il badge.

## Checklist
1. Test rosso prima del fix: sì, con le eccezioni dette sopra.
2. Stringhe in entrambe le lingue: sì; 5 chiavi nuove in `en.ts` e `it.ts`, una italiana corretta; badge provato in IT ed EN.
3. Nomi inglesi nell'interfaccia italiana: sì (corretto l'avviso).
4. Slug e `_id`: sì, entrambi i talenti di espansione.
5. Livello: sì, 9° e 10°, slot più alto, 5° → 2° → 5°.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, il limite è calcolato.
8. Desktop e mobile: sì, stesso `SpellsPanel`; ricette sotto.
9. Doppia applicazione: sì, un solo punto aggiunge i 2 extra.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: sì.
13. Estensione ad altri oggetti: Signature Spell Expansion (Psychic), frase sopra, test «Signature Spell Expansion (Psychic)»; Ultimate Polymath («all of the spells in your repertoire are signature spells»), test in `signatureSpellRules.test.ts`.
14. Test di tutta l'area: sì (grep su `signatureSpells`, `spellHeightening'`, id del talento).
15. Tutte le strade dello stesso dato: sì (lettori sopra).
16. Collisioni e doppioni: sì; le chiavi i18n nuove non esistevano, la chiave React degli avvisi è l'elenco degli id (un incantesimo sta in un solo gruppo), `.signature-conflict` è un nome nuovo.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/desktop.css`, accanto a `.signature-spells-badge` (stesso pannello, desktop e mobile), con i token `--desktop-*`.
- Elementi toccati: `.signature-conflict` (linguetta Incantesimi, sopra «Aggiungi incantesimo»). Elemento nuovo: non c'è un «prima».

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.signature-conflict` | non esisteva | non misurato: nessun browser | non esisteva | non misurato: nessun browser |

## Da ricontrollare nel browser
Ricette a 1440 e 375, in italiano. I badge dei quattro file e le cinque caselle di FD1 (ranghi già aperti) sono controllati in `SpellsPanel.signatureBadge.test.tsx`; i clic no.
1. Fixture `FD1-oracolo-distintivi-L5`: scheda → linguetta Incantesimi. Atteso badge «0/3 (3 + 0)», nessun avviso. Spunta Guarigione → la casella di Benedire è disabilitata, suggerimento «Hai già un incantesimo distintivo di questo rango». Spunta Vedere l'Invisibile ed Eroismo → «3/3»; Benedire e Silenzio disabilitate, suggerimento «Limite incantesimi distintivi raggiunto».
2. Fixture `FD2-oracolo-distintivi-salvati-L5`: linguetta Incantesimi. Atteso «5/3 (3 + 0)», cinque caselle spuntate e due avvisi in un riquadro col bordo arancione: «Un solo incantesimo distintivo per rango. Rango 1: Guarigione, Benedire. Togli la spunta finché ne tieni 1.» e «… Rango 2: Vedere l'Invisibile, Silenzio. …». Togli Benedire e Silenzio → «3/3», avvisi spariti, le due caselle disabilitate. Controlla che l'avviso a 375 px vada a capo senza uscire dallo schermo.
3. Fixture `Q21d-psichico-L14`: linguetta Incantesimi. Atteso «0/9 (7 + 2)».
4. Fixture `Q21c-oracolo-potere-dotato-L6`: linguetta Incantesimi. Atteso «0/3 (3 + 0)».

## Non verificato
- Browser: non aperto (DELEGA: solo se il brief lo chiede).
- Suite completa, `test:isolated`, audit, build: del coordinatore.
- Un talento di espansione preso tramite dedica da un'altra classe (es. Stregone con quello dello Psichico) non conta, come prima per quello dello Stregone.
- Limite noto della discesa di livello: con l'espansione, sceso sotto il 10°, il badge mostra per esempio «7/5» senza avviso e tutte le scelte restano distintive (l'app non può sapere quali due appartengono al talento; non si chiede di togliere nulla).

## Trovato e non corretto (fuori dal brief)
- Due talenti che danno distintivi extra non sono implementati (nessun codice in `src`); con «uno per rango», spuntare a mano quegli incantesimi occupa il posto del loro rango. Da assegnare:
  - **Sacred Spells** (Hallowed Necromancer, 4°): all'incantatore spontaneo col privilegio, due incantesimi della sua lista, scelti dal giocatore, distintivi «in addition to your normal signature spells».
  - **Reanimator Dedication** (2°): all'incantatore spontaneo, Summon Undead nel repertorio è distintivo «in addition to your usual signature spells» (anche `summonSources`, che legge l'elenco salvato).
- «Incantesimo di firma / firma» resta in altri testi italiani (`feats.it.json`, comprese le descrizioni delle due espansioni; `it.ts`, es. `wizard.signatureSpells`; `translations.ts`): il glossario dice «Incantesimo Distintivo».
- `hasUnlimitedSignatureSpells` (`summonerEidolon.ts`, `summonerSimpleFeats.ts`) è il vecchio privilegio dell'Evocatore (Secrets of Magic): non ha lettori nei componenti, è codice morto.
- `docs/audit/overrides/psychic.json` dice ancora che l'espansione non ha effetto sul limite (e `bard.json` nomina `applyUltimatePolymathEffects`, tolta): note da rinfrescare.

## Advisor
7 consultazioni (le ultime: ricontrollare i lettori dell'array per Ultimate Polymath, fatto; ripristinare il blocco senza cambiare la regola, lasciando i due talenti mancanti al coordinatore). Prima del fix: soglia del 3° per tutte le classi, espansione dello Psichico, badge che calcolava da solo, tabella su personaggi veri. Dopo il commit: verificare il testo a schermo del talento dello Psichico (nome allineato al glossario), provare le ricette sui file veri, rifare la ricerca nelle liste QA. Sul secondo giro: confronto del repertorio per slug, avvisi dopo la discesa di livello, condizione della dedica scritta due volte, classe dell'avviso senza CSS (tutti corretti).
