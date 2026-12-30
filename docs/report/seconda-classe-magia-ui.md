# Seconda classe: incantesimi (Dual Class), PR 2: pannello

## Esito
Fatto. La tab Incantesimi mostra la seconda classe incantatrice in una sotto-linguetta col nome della classe. Dentro ci sono slot, preparati o repertorio, trucchetti, CD e attacco propri, e si lancia, si prepara e si aggiunge come nella prima classe. Vale per desktop e mobile: il mobile usa lo stesso `SpellsPanel` (`SheetTabContent.tsx:110`).

Questa PR sta **sopra la PR 1** (#623, branch `claude/seconda-classe-magia`), che contiene il ricalcolo: va unita dopo. Durante questa PR ho trovato un difetto della PR 1 (un personaggio salvato non si ricaricava identico). La correzione è un commit sul branch della PR 1, riportata qui con un merge; il dettaglio è nel report della PR 1.

## File e comportamento
- `src/components/desktop/SpellsPanel.tsx`:
  - prop nuova `classOnly`: il pannello disegna solo gli incantesimi di classe del personaggio che riceve, senza sotto-linguette e senza la barra generica del Plasmaggio;
  - nel pannello esterno, se c'è una seconda classe incantatrice (`secondaryClassView`), compare la sotto-linguetta «<classe>» dopo quella della prima classe. Dentro c'è lo stesso `SpellsPanel` con `classOnly` sulla proiezione (il personaggio con la seconda classe come classe);
  - ogni cambiamento fatto lì torna con `applySecondaryClassViewUpdate`: chiavi di classe nel blocco `secondarySpellcasting`, chiavi condivise (Riserva, focus, innati, rituali) nel blocco principale. Classi e specializzazioni restano quelle del personaggio;
  - se la prima classe non lancia incantesimi (Guerriero + Mago), la tab si apre sulla seconda classe;
  - i pulsanti di Polymath Esoterico e Sapere Profondo (talenti del Bardo, lavorano sul repertorio del Bardo) stanno solo nel pannello del Bardo. Se il Bardo è la seconda classe, stanno nel pannello interno e non nell'esterno;
  - se la sotto-linguetta della seconda classe è aperta e la seconda classe sparisce (Doppia Classe spenta, seconda classe non incantatrice), il pannello torna alla linguetta predefinita invece di restare vuoto;
  - i ranghi aperti o chiusi del pannello della seconda classe si salvano a parte (`<id>#second-class` in `pf2e-spell-rank-open`): il rango 1 del Chierico non è quello del Mago.
- Nessun gestore del pannello ricalcola il personaggio. Il grep di `recalculateCharacter`, `initializeSpellcastingForClass` e `updateSpellSlotsForLevel` in `SpellsPanel`, `spells/` e nei moduli che importano trova solo commenti. Quindi la proiezione non porta in cima al personaggio PF, talenti o competenze della seconda classe. Test DOM su Guerriero + Chierico: preparando un trucchetto e un incantesimo di rango 1, PF, talenti, TS, Percezione, abilità e competenze restano quelli del personaggio.
- `src/utils/secondaryClassView.ts`: `applySecondaryClassViewUpdate(character, updatedView)` (vedi sopra).
- `src/utils/secondaryClassSpellcasting.ts` (correzione della PR 1): il blocco nasce con `signatureSpells: []`, come lo scrive `migrateCharacter`.
- Fixture QA `scripts/qa/fixtures/DC1-mago-chierico-L5.json` e `DC2-guerriero-mago-L5.json`, generate da `src/utils/__fixtures__/qaFixturesDC.ts` e registrate in `qaFixtures.ts` (README della cartella aggiornato). Il loro `check` controlla CD 21 e attacco +11 di ogni linguetta con `getSpellcastingStats`, sulla proiezione per la seconda classe: sono i numeri delle ricette qui sotto.
- Test nuovi:
  - `src/components/desktop/SpellsPanel.secondaryClass.dom.test.tsx` (8: nomi IT/EN e CD, lancio, Guerriero + Mago, preparazione senza toccare il resto, Doppia Classe spenta con la linguetta aperta, ranghi a parte, senza Doppia Classe);
  - in `src/utils/secondaryClassSpellcasting.test.ts`, «un cambiamento fatto dal pannello della seconda classe torna intero…» e «un personaggio salvato si ricarica identico».
- `docs/MAPPA-APP.md`: la riga di `secondarySpellcasting` dice che `SpellsPanel` ora la legge.

Nessuna stringa nuova: la sotto-linguetta usa il nome localizzato della classe (`getName(cls)`).

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: pulito.
- `npx vitest run src/utils/secondaryClassSpellcasting.test.ts src/utils/qaFixtures.test.ts src/components/desktop/SpellsPanel src/components/desktop/spells/` (`maxForks=2`): 25 file, 2691 verdi, 30 saltati (gli skip sono quelli già presenti in `qaFixtures`).
- Fixture rigenerate con `QA_FIXTURES_WRITE=1` e poi ricontrollate senza: verdi.
- test:guardie: vedi la riga in fondo (turno del PC dal coordinatore).

## Checklist
1. Test rosso prima del fix: sì. Il test DOM ha 4 rossi su 5 con la proiezione spenta (il quinto è «senza Dual Class nessuna sotto-linguetta»). La fixture DC1 era rossa per il difetto di ricaricamento, e il test nuovo della PR 1 è rosso senza la correzione.
2. Stringhe in entrambe le lingue: sì. Nome della classe localizzato, provato in IT («Mago», «Chierico») e in EN («Wizard», «Cleric»).
3. Nomi inglesi nell'interfaccia: no, nessuno nuovo.
4. Slug e `_id`: n.a.
5. Livello: coperto dalla PR 1 (slot dormienti). Il pannello legge solo il blocco calcolato.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì. Il pannello interno salva solo tramite `applySecondaryClassViewUpdate` (test unitario e DOM: classe e tradizione del blocco principale invariate dopo un lancio).
8. Desktop e mobile: stesso componente. Le misure a 375 px sono da vedere nel browser (sotto).
9. Doppia applicazione: un lancio dal pannello interno spende 1 slot della seconda classe e 0 della prima (test DOM).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: GMG pp. 192-193 (incantesimi tenuti separati), già nel report della PR 1.
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, tutti i test di `SpellsPanel*` e `spells/` più ricalcolo e fixture.
15. Tutte le strade dello stesso dato: pannello e riposo sì. `printSpells` (stampa) e le finestre di classe no (vedi sotto).
16. Collisioni: la sotto-linguetta ha `data-testid="secondary-class-subtab"`, il pannello interno `data-testid="secondary-class-spells"`. Un solo `.spell-subtabs` a schermo (test DOM).

## Test visti rossi prima del fix
- `SpellsPanel.secondaryClass.dom.test.tsx`, con `secondView` forzato a `undefined`:
  - IT, sotto-linguette «Mago»/«Chierico» e CD;
  - EN;
  - lancio dal pannello interno;
  - Guerriero + Mago che si apre sul Mago.
- Stesso file, «Doppia Classe spenta con la linguetta della seconda classe aperta» e «i ranghi… si salvano a parte»: rossi senza le due correzioni (linguetta effettiva, `rankStoreId`).
- Il test di preparazione (Guerriero + Chierico) è nato verde: prova che nessun ricalcolo passa dal pannello, non un fix.
- `qaFixtures.test.ts > DC1/DC2 > e' gia' assestato`: rossi prima della correzione di `signatureSpells`.
- `secondaryClassSpellcasting.test.ts > un personaggio salvato si ricarica identico` e `il ricalcolo è stabile`: rossi senza la correzione.

## Da ricontrollare nel browser
Seminare con `seed(page, 'scripts/qa/fixtures/DC1-mago-chierico-L5.json')` (o `DC2-…`), poi `sheet(page, id)`. Id: DC1 `qa000670-0000-4000-8000-000000000670`, DC2 `qa000671-0000-4000-8000-000000000671`. Ogni riga va fatta a 1440 e a 375 px, in IT e in EN.
1. **DC1, tab Incantesimi, sotto-linguette.** Atteso: in ordine «Mago», «Chierico», «Incantesimi di focalizzazione», «Rituali», «Incantesimi innati» (EN: «Wizard», «Cleric», «Focus Spells», «Rituals», «Innate Spells»). A 375 px le sotto-linguette vanno a capo o scorrono senza uscire dallo schermo.
2. **DC1, «Mago».** Atteso: tradizione arcana, CD 21, attacco +11; Force Barrage preparato al rango 1 e Detect Magic tra i trucchetti.
3. **DC1, «Chierico».** Atteso:
   - tradizione divina, caratteristica Saggezza, CD 21, attacco +11;
   - slot 3/3/2 vuoti ai ranghi 1-3;
   - Font divino con 5 Guarigione al rango 3;
   - una sola barra di sotto-linguette (niente seconda fila dentro).
4. **DC1, «Chierico», preparare un incantesimo.** Passi: preparare Bless in uno slot di rango 1, poi lanciarlo. Atteso:
   - lo slot del Chierico risulta speso;
   - nella linguetta «Mago», Force Barrage resta preparato e non speso;
   - ricaricando la pagina, la preparazione del Chierico resta.
5. **DC1, riposo** (Riposo notturno). Atteso: lo slot speso del Chierico torna disponibile.
6. **DC2, tab Incantesimi.** Atteso: si apre sulla sotto-linguetta «Mago» (non c'è la linguetta del Guerriero), tradizione arcana, Intelligenza, CD 21, attacco +11.
7. **DC1, builder, Doppia Classe spenta.** Atteso: la sotto-linguetta «Chierico» sparisce. Riaccesa, torna con Bless ancora preparato.

## Non verificato / limiti noti
- Non provato nel browser dall'autore: solo test DOM (happy-dom) e fixture.
- **Decisione per il coordinatore: stampa e finestre di classe.** `printSpells` e le finestre di classe non leggono ancora il blocco della seconda classe: la stampa non elenca i suoi incantesimi. È lavoro da assegnare. Proposta: un compito a parte dopo la PR 4, oppure dentro la PR 4 se il coordinatore preferisce.
- Il Chierico come seconda classe non ha ancora la dottrina, né la divinità propria per il Font (oggi parte da Guarigione): arriva con il selettore della specializzazione (PR 3).
- Restano i limiti della PR 1: niente privilegi né talenti della seconda classe (PR 4); classi con soli incantesimi di focalizzazione non trattate.

## Lezioni / candidati
Nessuna lezione nuova.

## Advisor
1. Consultato prima di implementare la PR 1, piano di tutte le PR (report della PR 1).
2. Prima della chiusura della PR 2. Cambiato:
   - controllato che nessun gestore del pannello ricalcoli la proiezione, con un test DOM di preparazione che verifica PF, talenti, TS e competenze invariati;
   - corretti i due limiti che avevo dichiarato (linguetta vuota, ranghi condivisi);
   - test di ricaricamento allargato a Mago + Bardo e Animista + Stregone, sul personaggio intero (PR 1);
   - CD e attacco delle ricette controllati nel `check` delle fixture;
   - stampa e finestre di classe poste come decisione.

test:guardie: (da aggiornare a fine giro)
