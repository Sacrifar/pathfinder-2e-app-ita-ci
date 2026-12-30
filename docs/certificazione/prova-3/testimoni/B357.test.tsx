import { expect, it } from 'vitest'
import { loadNamesByCategory } from '../../../../src/i18n/glossarioLib'
import {
  backgroundTranslations, druidFeatTranslations, featTranslations, investigatorFeatTranslations,
  rangerFeatTranslations, thaumaturgeFeatTranslations, thaumaturgeImplementTranslations,
} from '../../../../src/data/translations'

// Le 28 collisioni di 404be6a2, con le stesse precedenze di nomiDuplicati.test.ts.
const names = loadNamesByCategory()
const feats = {
  ...investigatorFeatTranslations, ...thaumaturgeImplementTranslations, ...thaumaturgeFeatTranslations,
  ...rangerFeatTranslations, ...druidFeatTranslations, ...featTranslations,
}
const groups = [
  ['Deckhand', 'Sailor'],
  ['Fumesoul', 'Smokesoul'],
  ['Ride', 'Ride On'],
  ['Felling Shot', 'Felling Strike'],
  ['Debilitating Shot', 'Debilitating Strike'],
  ['Bond Companion', 'Bonded Companion'],
  ['Catfolk Dance', 'Feline Dance'],
  ['Become Shadow', 'Become as Shadow'],
  ['Dragon Shape', 'Form of the Dragon', 'Shape of the Dragon'],
  ['Hybrid Form', 'Hybrid Shape'],
  ['Cleansing Spell', 'Purifying Spell'],
  ['Friendly Fling', 'Friendly Toss'],
  ['Fiendish Magic', 'Infernal Magic'],
  ['Wild Magic', 'Wildborn Magic'],
  ['Fast Swimmer', 'Swift Swimmer'],
  ['Sure Feet', 'Sure-Footed'],
  ['Scar-Thick Skin', 'Scarred Hide'],
  ['Animal Fleetness', 'Animal Swiftness'],
  ['Fleet', 'Swift'],
  ['Fast Recovery', 'Quick Recovery'],
  ['Desperate Resuscitation', 'Desperate Revival'],
  ['Running Recharge', 'Running Reload'],
  ['Blood And Spirit', 'Blood and Spirit'],
  ['Skilled Climber', 'Skillful Climber'],
  ['Hypnotic Gaze', 'Mesmerizing Gaze'],
  ['Fade Away', 'Fading'],
  ['One with Earth', 'One with the Land'],
  ['Voice of Elements', 'Voice of the Elements'],
]

for (const group of groups) {
  it('B357 — ' + group.join(' / '), () => {
    const background = group[0] === 'Deckhand'
    const curated = background ? backgroundTranslations : feats
    const bulk = background ? names.backgrounds : names.feats
    const labels = group.map(key => curated[key]?.nameIt ?? bulk[key])
    // Le chiavi morte eliminate non generano più conflitti.
    const present = labels.filter(Boolean)
    expect(new Set(present).size).toBe(present.length)
  })
}
