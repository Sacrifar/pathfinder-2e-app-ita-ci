/* Audit harness (class). Writes raw data to the scratchpad; asserts nothing. */
import { it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from '../utils/spellcastingInitializer';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const CF_DIR = path.resolve(__dirname, '../data/pf2e/class-features');
const strip = (h: string) => h.replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

it('class snapshots + feature statements', () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const cfByName: Record<string, any> = {};
  for (const f of fs.readdirSync(CF_DIR)) {
    if (!f.endsWith('.json') || f.startsWith('_')) continue;
    const d = JSON.parse(fs.readFileSync(path.join(CF_DIR, f), 'utf8'));
    cfByName[d.name.toLowerCase()] = d;
  }
  const result: any = {};
  for (const cls of classes) {
    const raw = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/pf2e/classes', cls.name.toLowerCase().replace(/ /g, '-') + '.json'), 'utf8'));
    const features = Object.values<any>(raw.system.items).map(i => {
      const cf = cfByName[i.name.toLowerCase()];
      return { name: i.name, level: i.level, found: !!cf, text: cf ? strip(cf.system.description.value) : '',
        rules: cf ? (cf.system.rules || []).map((r: any) => r.key + (r.path ? ':' + r.path : '') + (r.mode ? ':' + r.mode : '') + (r.value !== undefined && typeof r.value !== 'object' ? '=' + r.value : '')) : [] };
    });
    const snaps: any = {};
    for (let lvl = 1; lvl <= 20; lvl++) {
      try {
        let b = { ...createEmptyCharacter(), classId: cls.id, level: lvl } as Character;
        b = initializeSpellcastingForClass(b); b = updateSpellSlotsForLevel(b);
        const ch = recalculateCharacter(b) as any;
        snaps[lvl] = {
          saves: ch.saves, perception: ch.perception,
          armor: Object.fromEntries((ch.armorProficiencies || []).map((a: any) => [a.category, a.proficiency])),
          weapons: Object.fromEntries((ch.weaponProficiencies || []).map((a: any) => [a.category, a.proficiency])),
          classDC: ch.classDCProficiency, spell: cls.hasSpellcasting ? ch.spellcasting?.proficiency : undefined,
          hp: ch.hitPoints.max, speed: ch.speed, senses: ch.senses, res: ch.resistances,
          focus: ch.spellcasting?.focusPool?.max,
          skills: (ch.skills || []).filter((s: any) => s.proficiency !== 'untrained').map((s: any) => s.name + ':' + s.proficiency),
          slots: ch.spellcasting?.spellSlots,
          other: Object.keys(ch).filter(k => !(k in createEmptyCharacter())).sort(),
        };
      } catch (e: any) { snaps[lvl] = { error: String(e.message || e) }; }
    }
    result[cls.name] = { id: cls.id, hasSpellcasting: cls.hasSpellcasting, base: { hp: raw.system.hp, perception: raw.system.perception, saves: [raw.system.savingThrows], attacks: raw.system.attacks, defenses: raw.system.defenses }, features, snaps };
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'class-snap.json'), JSON.stringify(result));
});
