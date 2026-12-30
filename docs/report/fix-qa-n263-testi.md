# Fix fuori lista del QA n263: testi italiani

## Esito

Fatto (fuori lista 2, 3, 4, 6 di `qa-n263.md`). Branch `claude/fix-qa-n263-testi`, base `origin/lavoro/migliorie-6` (1453c96aa). Esito di `test:guardie` e `check:delegato` in «Comandi eseguiti».

## File e comportamento

1. **Tratti in inglese** (`src/utils/traitLabel.ts`): «Tactic» = Tattica, «Brutal» = Brutale. La scansione di tutte le azioni e di tutti i tratti dell'archivio creature (creatura, Colpi, capacità) ha trovato altri tratti senza nome italiano, tradotti nello stesso punto.
2. **Marchiare per la Morte** (nome registrato in `actions.it.json`): nel testo dell'azione «Marchio di Morte» (2 volte) è ora «Marchiare per la Morte»; in «You Can't Hide From Us» (`feats.it.json`) «marchiata a morte» è ora «marchiata per la morte». Controllati anche gli altri rimandi (talenti dell'Assassino e testi delle creature): usano già il nome o il participio «marchiato per la morte».
3. **Articoli davanti a s impura, z, gn, ps**: «uno Sgambettare» e gli altri casi trovati, anche dietro un rimando `@UUID` senza etichetta (JSON italiani di talenti, oggetti, incantesimi, descrizioni delle creature, `heritageDescriptionsIt.ts`, `it.ts`). Corretto anche «con i stirpi» in «con le stirpi».
4. **Eidolon Elementale**: un blocco per elemento in italiano (`classSpecializationDescriptionsIt.ts`) e in inglese (`classSpecializations.ts`: i blocchi della fonte restano quando il testo italiano ne ha; i titoli escono «Elemental Burst (7th)»). `SummonerModal.tsx` rispetta gli a capo (`white-space: pre-line` in linea). Nella stessa descrizione «Maelstrom Elementale» è ora «Vortice Elementale» (nome registrato) e le lingue seguono `languages.ts` (Sussurrante, Pirico, Talassico).

## Dopo la revisione (0 alte, 0 medie, 2 basse)

- **B1** (`traitLabel.ts`): «Uccisione Certa», «Diavolo Marino», «Nato dalle Spore» con le maiuscole dei nomi già tradotti; i tratti d'arma restano minuscoli. Test nuovo in `trattiItalianiQaN263.test.ts`.
- **B2, forma dell'inglese**:
  - Le righe vuote tra i blocchi valgono ora solo per l'Eidolon Elementale (lista chiusa `ENGLISH_WITH_BLOCKS` in `classSpecializations.ts`). Con la regola di prima le menti coscienti dello Psichico in EN diventavano 53-65 righe con 26-32 vuote (misura nel browser): si leggevano male. Ora ogni altra specializzazione ha in EN lo stesso testo del ramo base.
  - `white-space: pre-line` resta nella finestra dell'Evocatore per tutti gli Eidolon. In EN cambia forma solo per Demone, Pianta e Non Morto: i quattro gradi di successo vanno a capo uno per riga, senza righe vuote né frasi spezzate. Gli altri sono un paragrafo unico come prima. Tenuto perché si legge meglio.
  - Test nuovo in `eidolonElementaleBlocchi.test.ts`.

## Decisioni richieste

- **Termini nuovi**: approvati dal coordinatore sulle scelte consigliate mentre l'utente dormiva, **da confermare dall'utente** (scritti anche in `docs/GLOSSARIO-IT.md`): Tactic = Tattica; Brutal = Brutale; Litany = Litania; Critical Fusion = Fusione critica; Certain Kill = Uccisione Certa; Versatile (fire) = Versatile fuoco; Herald = Araldo; Blight = Piaga; Sporeborn = Nato dalle Spore; Wild Hunt = Caccia Selvaggia; Sea Devil = Diavolo Marino. Materiali col nome già in uso: Adamantio, Ferro freddo, Argento. Invariati: Magus, Spellshot, Stamina, Esoterica, Tandem, Golem; grippli → Tripkee.
- **Tratti lasciati in originale come nomi propri**, oltre a quelli già approvati in `creatures-original.json`: anadi, anugobu, aphorite, ardande, charau-ka, drow, formian, ganzi, geniekin, ghoran, gigas, hantu, hryngar, ikeshti, kaiju, kovintus, lilu, morlock, mortic, nindoru, paaridar, palinthanos, seugathi, shabti, shisk, shobhad, shoony, siktempora, skelm, skulk, spriggan, stheno, talos, tripkee. Dove il nome compare nei nomi italiani delle creature resta anche lì in originale.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: dati invariati.
- Vitest sui file singoli (verdi): `trattiItalianiQaN263`, `traitLabel`, `articoliSImpura`, `eidolonElementaleBlocchi`, `classSpecializations.descriptionIt`, `classFeatureDescriptionsIt`, `bestiaryFamilies`, `creatureN1/N2/N3/N5`, `creatureNames*`, `creatureNameLots`, `creatureOriginal`, `creatureDescriptionsShared`, `creatureTextGuards`, `creatureTextLots.table`, `creatureConditionCase`, `monsterDisplay`, `italianLiteralPropsScan`, `nomiOggettiInDescrizione`, `condizioniMaiuscole.*`.
- ESLint sui file TypeScript toccati: pulito.
- Merge di `origin/lavoro/migliorie-6` (b32ddf4e9): senza conflitti.
- test:guardie: dopo il merge, 477 s; audit (160 test) e isolati (7) verdi; principale 1 rosso su 4539 (`distanzeInMetriIt`: la tabella italiana era letta prima della conversione in metri in `classSpecializations.ts`). Corretto in `ca99f4400` e rilanciato il file (10 verdi) con `eidolonElementaleBlocchi` e `classSpecializations.descriptionIt`; il resto delle guardie non è stato rilanciato.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE, con `tsc -b` 0 errori ed ESLint pulito; due avvisi per lo `style` in linea di `SummonerModal.tsx` (scelto per non toccare un CSS, come il browser delle specializzazioni).
- Dopo la revisione (`b2c33f232`): `test:guardie` completo VERDE (principale 77 file, 4539 test e 30 saltati; audit 160; isolati 7) e `check:delegato` VERDE, con gli stessi due avvisi.

## Checklist

1. Test rosso prima del fix: sì (vedi sotto).
2. Stringhe in entrambe le lingue: sì; in inglese cambiano forma il testo dell'Eidolon Elementale (blocchi) e, nella finestra dell'Evocatore, i gradi di successo di Demone, Pianta e Non Morto; i tratti in inglese restano com'erano.
3. Nomi inglesi nell'interfaccia italiana: sì, scansione dei tratti; restano i nomi propri elencati.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: modifica di testi e a capo; righe nel browser a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì (corretto dopo la revisione: la prima stesura diceva che in inglese cambiava solo l'Eidolon Elementale).
11. Regola dal manuale: n.a., nessuna regola cambiata.
12. Advisor: sì; accolti i rilievi (dati rigenerati, altri rimandi di Mark for Death, titoli inglesi, guardia estesa).
13. Estensione ad altri oggetti: n.a.; l'estensione è ai tratti e agli articoli trovati dalle scansioni.
14. Test di tutta l'area: sì; nessun test aspettava le vecchie stringhe (grep).
15. Tutte le strade dello stesso dato: sì; la descrizione dell'Eidolon è letta dalla finestra dell'Evocatore e dal browser delle specializzazioni (già `pre-line`); la ricerca del browser la legge come testo.
16. Collisioni e doppioni: sì; i testi delle creature hanno per chiave l'inglese, che non cambia.

## Test visti rossi prima del fix

Sui sorgenti di partenza (7 rossi su 8; il verde è l'autoprova della scansione):

- `trattiItalianiQaN263.test.ts` › Tactic è «Tattica» e Brutal è «Brutale»; › tutti i tratti delle azioni; › tutti i tratti dell'archivio creature.
- `articoliSImpura.test.ts` › nessun testo italiano ha l'articolo sbagliato.
- `eidolonElementaleBlocchi.test.ts` › in italiano; › in inglese; › un solo nome.

«Marchiare per la Morte» non ha un test proprio (due parole in un testo). I due test aggiunti dopo la revisione (maiuscole, forma dell'inglese) non sono stati visti rossi: lo stato di prima di B2 è stato misurato nel browser.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. Sfoglia azioni, IT: una tattica del Comandante ha il tratto «Tattica»; EN «Tactic».
2. Archivio creature, IT: Gigante Tenebrico (`tenebric giant`), Colpo con la roccia: tratto «Brutale».
3. Sfoglia azioni, IT: «Marchiare per la Morte», nel testo nessun «Marchio di Morte».
4. Finestra Spadaccino (o Sfoglia talenti «Scatto Infame»), IT: «Puoi tentare uno Sgambettare».
5. Finestra Evocatore con Eidolon Elementale, Panoramica e scheda Eidolon, IT e EN, 1440 e 375: un blocco per ogni elemento (Aria, Terra, Fuoco, Metallo, Acqua, Legno), nessun «¶», nessuno sbordo; EN «Elemental Burst (7th)».
6. Scelta dell'Eidolon (browser delle specializzazioni), IT e EN: stessi blocchi.
7. Finestra Evocatore, EN, Eidolon Demone (o Pianta, Non Morto): i gradi di successo uno per riga, nessuna riga vuota.
8. Browser delle specializzazioni, Psichico, EN: menti coscienti come prima (nessuna riga vuota tra le voci).

## Verificato nel browser dopo la revisione

Server di sviluppo, personaggi di prova poi rimossi. Finestra dell'Evocatore a 1440 e 375, nessuno sbordo orizzontale:

- Eidolon Elementale: EN 26 blocchi, IT 14 blocchi separati da righe vuote.
- Eidolon Demone, EN: quattro a capo ai gradi di successo, nessuna riga vuota.

La riga 8 non è stata guardata a schermo: il testo inglese dello Psichico è tornato quello del ramo base (diff e test).

## Non verificato

Suite completa, `test:isolated` (salvo le guardie), build; Eidolon Pianta e Non Morto a schermo (misurati dalla console); browser delle specializzazioni dopo la revisione.

## Follow-up (non fatti)

- Le descrizioni degli altri Eidolon nella finestra dell'Evocatore sono ancora un paragrafo unico.
- Il testo inglese di partenza dell'Eidolon Elementale ha «Language s Sussuran … (wood elemental),» (refuso nei dati Foundry).
- Preesistente, EN, Eidolon Demone: si legge «an additional 1spirit damage» (il rimando del danno perde lo spazio).
