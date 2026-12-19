// Insieme N del §3 di prova-metodo.md, congelato prima della prova.
const N = [
  'B001', 'B009', 'B010', 'B012', 'B014', 'B021', 'B022', 'B023', 'B030', 'B038',
  'B045', 'B046', 'B049', 'B054', 'B055', 'B065', 'B066', 'B067', 'B069', 'B070',
  'B071', 'B075', 'B081', 'B086', 'B087', 'B091', 'B099', 'B100', 'B101', 'B102',
  'B104', 'B126', 'B127', 'B135', 'B136', 'B141', 'B147', 'B151', 'B156', 'B163',
  'B177', 'B182', 'B196', 'B197', 'B220', 'B230', 'B234', 'B237', 'B243', 'B246',
  'B249', 'B250', 'B251', 'B252', 'B255', 'B256', 'B257', 'B259', 'B262', 'B268',
  'B270', 'B271', 'B275', 'B277', 'B278', 'B282', 'B287', 'B291', 'B295', 'B298',
  'B307', 'B309', 'B312', 'B315', 'B316', 'B317', 'B318', 'B319', 'B320', 'B322',
  'B325', 'B326', 'B328', 'B329', 'B330', 'B331', 'B340', 'B342', 'B343', 'B346',
  'B347', 'B350', 'B351', 'B354', 'B357', 'B358', 'B359', 'B361', 'B362', 'B364',
  'B365', 'B368', 'B385', 'B415', 'B416', 'B427', 'B432', 'B446', 'B491', 'B494',
  'B501', 'B525', 'B532', 'B536', 'B586', 'B588', 'B598', 'B603', 'B633', 'B634',
  'B652', 'B655', 'B668', 'B673', 'B676', 'B678', 'B682', 'B685', 'B695', 'B698',
  'B700', 'B707', 'B714', 'B718', 'B764', 'B765', 'B785', 'B807', 'B808', 'B811',
  'B818',
]

if (N.length !== 141 || new Set(N).size !== 141 || !N.every(id => /^B\d{3}$/.test(id))) {
  throw new Error('L’insieme N deve contenere 141 ID distinti nel formato Bxxx.')
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = mulberry32(20261219)
N.sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))

// Fisher-Yates, dall’ultimo elemento al secondo.
for (let i = N.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1))
  ;[N[i], N[j]] = [N[j], N[i]]
}

for (const id of N.slice(0, 40)) console.log(id)
