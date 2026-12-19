# Lotto T2: i 160 prerequisiti approvati dall'utente

Branch `claude/lotto-t2-prerequisiti` da `origin/claude/lotto-t1-testi` (b780585ee). L'utente ha approvato il 2026-11-25 tutti i nomi del gruppo (c) di T1; le frasi descrittive e i dubbi li ha decisi il coordinatore (o chi scrive, dove indicato).

## Esito (testi distinti / occorrenze)
| | Prima di T2 | Dopo |
|---|---|---|
| prerequisiti ancora uguali all'inglese | 163 / 191 (gruppo (c) 160 / 188 + 3 nomi propri) | **5 / 5**: Adhyabhau, Ponpoko, Ru-Shi (nomi propri invariati), Megavolt (il nome approvato è identico) e «magnum opus» (latino) |
Lista chiusa (`prerequisitesL3It.test.ts`): tetto 5 / 5 (era 163 / 191); `prerequisitesT2It.test.ts` elenca i 5 testi per nome.

## Che cosa è cambiato
- `src/utils/prerequisiteFixedIt.ts` (nuovo): tabella chiusa «testo inglese normalizzato → resa» con tutti i 160 testi del gruppo (c); `normalizePrerequisiteKey` (minuscolo, spazi singoli, senza punto finale, apostrofo dritto). Letta all'inizio di `t1Phrase` in `prerequisitePhrasesIt.ts`: un testo non in tabella resta inglese (tutto o niente). Le frasi in seconda persona sono scritte in minuscolo: `asSentence` mette la maiuscola e il punto («Sei morto e sei tornato come fantasma.»), come L3.
- Nomi mostrati dall'app, allineati al prerequisito (checklist 15): `classFeatureNamesIt.ts`: Vocazione del Demagogo / dell'Attore / del Domatore, Armamento Benedetto, Scudo Benedetto, Rapidità Benedetta; `i18n/feats.it.json`: «Visione dell'Anima (Bardo/Stregone)» (prima «Vista delle Anime») e «Apparizione Sconcertante (Vigilante)» (prima «Apparizione Sconvolgente»); `translations.ts`: «Apparizione Sconcertante (Carnedeformata)» (prima «Aspetto Sconvolgente»). Già coincidenti: Acquisto Predittivo, Famiglio Spirituale, Posizione del Rimbalzo, Alchimia Efficiente, Angelico, Portatore della Legge, Toccato dalle Muse, Generato dall'Ombra / dal Pozzo / dall'Inferno, Dedizioni Celebrità e Damerino, Megavolt. I nomi senza voce nei dati (Living Hair, Exalt, Stunning Fist, Wholeness of Body, Fiendsbane Oath, Hatchling Flight, Consults the Spirits, Embodiment of Balance, Eclectic Sword Training, Rivethun Practitioner…) compaiono solo come prerequisito: nessun altro punto dell'app da toccare.
- `docs/GLOSSARIO-IT.md`: riga «Prerequisiti (lotto T2)» con data, fonte e tutti i termini (approvati dall'utente; decisioni del coordinatore; dubbi rimasti).
- Test aggiornati con il motivo (non per avere verde): `prerequisitesL3It.test.ts` (Pharasma/usher, warden spell, Zevgavizeb, Living Hair, tetto 5/5), `prerequisitesL4It.test.ts` (Handler/Demagogue/Thespian's Calling, warden spell), `prerequisitesT1It.test.ts` (esempi «senza resa» sostituiti da testi che restano inglesi).

## Correzione dell'utente: Pitborn
**Pitborn = «Nato nell'Abisso»** (non «Generato dal Pozzo»: i Pitborn sono nefilim legati ai demoni dell'Abisso, «Nato» rende «born»). Applicato ovunque: `translations.ts` (nome del talento di lignaggio, mostrato dall'app), i due prerequisiti con Grimspawn/Pitborn/Hellspawn (`prerequisiteFixedIt.ts`), `GLOSSARIO-IT.md`, test (`prerequisitesT2It.test.ts`, blocco «Pitborn»). Grep di «Pitborn» nei `*.it.json`, in `translations.ts` e in `src`: nessun'altra occorrenza (nemmeno la creatura «Pitborn Adept»: i nomi delle creature non sono tradotti nei file di traduzione); gli altri file con «Generato dal Pozzo» sono solo i report storici `docs/report/qa-giro-*` e `lotto-t1-proposte.md` (resi coerenti qui sotto in T1). Hellspawn «Generato dall'Inferno» e Grimspawn «Generato dall'Ombra» invariati.

## Decisioni del coordinatore applicate
Dandy = Damerino («Celebrità o Damerino»); Ruffian Rogue = Ladro Rissoso; «allineamento permesso dalla divinità scelta»; «incantesimo del Custode Tratto Animale»; tutte le frasi descrittive come proposte in `docs/report/lotto-t1-proposte.md`.

## I «?» del report T1 (decisi da me)
- «focus spell» = **incantesimo di focalizzazione** (in T2 era «incantesimo focus»; cambiato in tutta l'app dal lotto T3, decisione dell'utente 2026-11-25): «incantesimo di focalizzazione Assalto Dimensionale», «… con almeno uno dei tuoi incantesimi di focalizzazione».
- «Embodiment of Balance» = «Incarnazione dell'Equilibrio» (approvato); «Eclectic Sword Training» e simili: come proposti.
- «Living Hair» e «Exalt» come approvati; «alignment» in italiano come deciso.
- **Correzioni della revisione di #273**: Rend = «Squarciare» e Trample = «Calpestare» (glossario, non «Lacerare»/«Travolgere»); «Ali di Drago» e «Soffio di Drago» (spells.it.json); «scoperta di campo del Lanciabombe»; «archetipo del Mutaforme Melmoso» (Dedizione già tradotta); «Spasimi di Morte»; «con il tratto spinta o sgambetto»; «chierico con la Fonte Dannosa, oracolo delle ossa o mago necromante». «incantesimo focus» è poi diventato «incantesimo di focalizzazione» in tutta l'app (lotto T3, decisione dell'utente 2026-11-25).
- **Dubbi rimasti** (da riconfermare, nessuna regola li usa fuori da un solo testo ciascuno): «usher» = «accompagnatore» («un accompagnatore psicopompo»); «to augment you» = «potenziarti»; «hellknight signifer» = «Signifer dei Cavalieri Infernali»; «Elven Lore» = «Conoscenza (Elfica)» e i sottotipi Gioco d'Azzardo, Guida, Belkzen, Zevgavizeb, Tian Xia, Verme delle Caverne come sottotipi di Conoscenza **solo dentro il prerequisito** (non sono stati aggiunti a `loreSubtypeTranslations`: nessun altro punto dell'app li mostra).

## Testi prima → dopo
L'elenco completo inglese → italiano dei 160 testi, in 8 blocchi, è in `docs/report/lotto-t1-proposte.md` (sezione 3) e nella tabella `FIXED` di `prerequisiteFixedIt.ts` (uguale, con le sole differenze delle decisioni sopra: Celebrità o Damerino, Ladro Rissoso, Visione dell'Anima, Apparizione Sconcertante, incantesimo del Custode Tratto Animale, allineamento). `prerequisitesT2It.test.ts` verifica per ogni nome approvato la resa finale e i nomi delle schede.

## Checklist 1-16 (rilettura)
- **15 Tutte le strade dello stesso dato**: il nome di un talento/privilegio compare (a) nel prerequisito (`localizePrerequisite`: schede dei talenti, requisiti non soddisfatti, validatore), (b) come nome del talento (`feats.it.json`, `translations.ts`), (c) come nome del privilegio (`classFeatureNamesIt.ts`), (d) come effetto (`effectNamesIt.ts`, «Rapidità Benedetta» già allineata). Seguiti tutti: Soulsight e Startling Appearance (3 talenti) rinominati nei due file; i test (`prerequisitesT2It.test.ts`) verificano che il nome qualificato «Nome (Classe)» parta dalla resa del prerequisito.
- **16 Collisioni e doppioni**: la tabella ha chiavi uniche (una sola voce per testo, nessuna chiave dei testi creatura toccata); «Megavolt» identico all'inglese resta nella lista chiusa.
- Le altre voci non riguardano (nessuno storage, tiro o dato di gioco).

## Test visti rossi prima del fix
I 160 testi erano uguali all'inglese prima del lotto (la lista chiusa di T1 contava 163 / 191 ed è scesa a 5 / 5); i quattro test aggiornati sopra erano rossi con il nuovo codice finché non hanno ricevuto la resa approvata e il motivo.

## Verifiche
tsc/eslint puliti; vitest (maxForks=2): T2, T1, L3, L4, Magus, Dedizioni 205 test verdi; vedi il messaggio finale per `test:guardie`. Non verificato: browser (scheda di un talento con prerequisito, carta di «Apparizione Sconcertante», 1440 e 375 px).
