// Richiede nel profilo un PG (il primo) e un talento custom "Test Aura Scudo IT" (+1 CA) nel pack.
import { launch, done, shot, sheet, firstId, pick, setLevel, readState } from '../lib.mjs';
import { voce } from '../testi-app.mjs';
const { ctx, page, logs } = await launch();
try {
const id = await firstId(page);
await sheet(page, id);
console.log('L1 base', JSON.stringify(await readState(page)));
await setLevel(page, 3);
console.log('L3 no feat', JSON.stringify(await readState(page)));
await pick(page, voce('builder.generalFeat', { intero: true }), 'Test Aura Scudo IT');
console.log('L3 with general feat (AC expect +1)', JSON.stringify(await readState(page)));
await shot(page, 'L3-general-feat');
await setLevel(page, 1);
console.log('back L1 (feat above level; AC expect base)', JSON.stringify(await readState(page)));
await setLevel(page, 3);
console.log('up L3 again (AC expect +1 again)', JSON.stringify(await readState(page)));
} catch (e) { console.log('ERR', String(e).slice(0, 800)); await shot(page, 'err'); }
await done(ctx, logs, 'feat-level-roundtrip');
