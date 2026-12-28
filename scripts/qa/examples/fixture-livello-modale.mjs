// Esempio delle funzioni del lotto K di lib.mjs: apre una fixture a 1440 (giro − / + di livello), legge il livello,
// apre il modale di classe, legge testo e tab SENZA screenshot, elenca il pannello situazionale e fa il diff tra due stati.
// Lancio (dalla cartella di lavoro nello scratchpad, mai dal repo):
//   QA_PORT=5181 QA_PLAYWRIGHT_DIR="<scratchpad>/qa" node "<repo>/scripts/qa/examples/fixture-livello-modale.mjs" [Q27-guerriero-corsaro-sottomarino-L5] [mobile]
import { openFixture, curLevel, setLevelAny, openClassModal, modalText, modalTab, closeAllModals, sitList, pageText, overflowX, dumpTabs, diffTexts, done } from '../lib.mjs';

const name = process.argv[2] ?? 'Q27-guerriero-corsaro-sottomarino-L5';
const mobile = process.argv[3] === 'mobile';
const { ctx, page, logs, level } = await openFixture(name, { mobile });
try {
  console.log('livello dopo il giro − / +:', await curLevel(page), '(salvato:', level + ')');
  console.log('overflow orizzontale:', JSON.stringify(await overflowX(page)));

  const prima = await dumpTabs(page);                       // testo di ogni tab, per il confronto
  console.log('tab lette:', Object.keys(prima).join(', '));

  console.log('pannello situazionale:', JSON.stringify((await sitList(page)).slice(0, 6)));

  if (await openClassModal(page, { mobile })) {
    console.log('modale di classe:\n' + (await modalText(page, 600)));
    await modalTab(page, /Talenti/).catch(() => console.log('(nessuna tab Talenti in questo modale)'));
    await closeAllModals(page);
  } else console.log('modale di classe NON aperto');

  await setLevelAny(page, Math.max(1, level - 1), { mobile });   // livello −1: i talenti sopra il livello diventano inattivi
  const dopo = await dumpTabs(page);
  console.log('righe che cambiano a livello −1:', diffTexts(prima, dopo).slice(0, 12).join('\n'));
  console.log((await pageText(page, 200)).replace(/\n/g, ' | '));
} finally {
  await done(ctx, logs, 'fixture-livello-modale');
}
