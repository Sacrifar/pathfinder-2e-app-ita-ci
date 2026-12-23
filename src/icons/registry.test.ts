import { describe, expect, it } from 'vitest';
import { iconCatalog, iconGroups, iconNames } from './names';
import { iconRegistry, getIconMarkup, isCompactIconSize } from './registry';
import { iconGeometry } from './geometry';
import { iconAliases, resolveIconAlias } from './aliases';
import { DAMAGE_TYPE_ICON } from './damageTypes';
import { emojiContexts, emojiMap, resolveEmojiIcon } from './emojiMap';

const actions = ['action-one', 'action-two', 'action-three', 'action-free', 'reaction'];

describe('single icon registry', () => {
  it('covers every semantic name with no unlisted drawings or aliases', () => {
    expect(new Set(iconNames).size).toBe(iconNames.length);
    expect(Object.keys(iconRegistry).sort()).toEqual([...iconNames].sort());
    expect(iconNames.length).toBeGreaterThanOrEqual(228);
    for (const name of iconNames) {
      expect(iconCatalog[name].label.trim()).not.toBe('');
      expect(iconCatalog[name].label).not.toContain('?');
      expect(iconGroups).toHaveProperty(iconCatalog[name].group);
      expect(name).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
    }
  });

  it('contains only nonempty self-contained currentColor paths', () => {
    for (const name of iconNames) {
      for (const compact of [false, true]) {
        const markup = getIconMarkup(name, compact);
        expect(markup, name).toMatch(/^<path d="[^"\s][^"]+"/);
        expect(markup).toContain('currentColor');
        expect(markup).not.toMatch(/<script|<image|<use|\bon\w+=|\bid=|url\(|href=|#[\da-f]{3}/i);
        expect(markup).toMatch(/\/>$/);
      }
    }
  });

  it('uses filled PF2e actions and uniform 1.8-unit outlines elsewhere', () => {
    for (const [name, definition] of Object.entries(iconRegistry)) {
      if (actions.includes(name)) {
        expect(definition.body).toContain('fill="currentColor" fill-rule="evenodd"');
        expect(definition.body).not.toContain('stroke=');
      } else {
        expect(definition.body, name).toContain('fill="none" stroke="currentColor" stroke-width="1.8"');
        expect(definition.body).toContain('stroke-linecap="round" stroke-linejoin="round"');
      }
    }
  });

  it('keeps each canonical concept distinguishable and shares only explicit aliases', () => {
    const drawings = Object.values(iconGeometry).map(definition => definition.body);
    expect(new Set(drawings).size).toBe(drawings.length);
    for (const [alias, target] of Object.entries(iconAliases)) {
      expect(iconNames).toContain(alias);
      expect(iconGeometry).toHaveProperty(target);
      expect(iconAliases).not.toHaveProperty(target);
      expect(resolveIconAlias(alias)).toBe(target);
      expect(iconRegistry[alias as keyof typeof iconAliases]).toBe(iconGeometry[target]);
    }
    expect(resolveIconAlias('unknown')).toBeUndefined();
    expect(resolveIconAlias('toString')).toBeUndefined();
  });

  it('selects optional compact paths at sizes up to 16px', () => {
    expect(getIconMarkup('cornucopia', true)).not.toBe(getIconMarkup('cornucopia'));
    expect(getIconMarkup('shield', true)).toBe(getIconMarkup('shield'));
    for (const size of [14, 16, '14px', '16px', '1em', '.875rem']) {
      expect(isCompactIconSize(size)).toBe(true);
    }
    for (const size of [0, -1, 24, 48, '24px', '1.25em', '3rem', 'var(--icon-size)']) {
      expect(isCompactIconSize(size)).toBe(false);
    }
  });

  it('maps every PF2e damage type to an existing icon, with compact variants where needed', () => {
    const types = ['bludgeoning', 'piercing', 'slashing', 'fire', 'cold', 'electricity', 'acid', 'sonic', 'force',
      'vitality', 'void', 'spirit', 'mental', 'poison', 'bleed', 'untyped', 'precision'];
    for (const type of types) {
      expect(DAMAGE_TYPE_ICON, type).toHaveProperty(type);
      expect(iconNames, type).toContain(DAMAGE_TYPE_ICON[type]);
    }
    expect(Object.keys(DAMAGE_TYPE_ICON).sort()).toEqual([...types].sort());
    for (const name of ['damage-acid', 'damage-sonic', 'damage-cold', 'damage-force', 'damage-void'] as const) {
      expect(getIconMarkup(name, true)).not.toBe(getIconMarkup(name));
    }
  });

  it('maps every current glyph to existing names with explicit ambiguous contexts', () => {
    for (const name of Object.values(emojiMap)) expect(iconNames).toContain(name);
    for (const name of iconNames) {
      for (const symbol of iconCatalog[name].symbols) {
        expect(resolveEmojiIcon(symbol, name), name + ' / ' + symbol).toBe(name);
      }
    }
    for (const [symbol, names] of Object.entries(emojiContexts)) {
      expect(resolveEmojiIcon(symbol)).toBeUndefined();
      for (const name of names) expect(resolveEmojiIcon(symbol, name)).toBe(name);
    }
    expect(resolveEmojiIcon('🏆', 'chalice')).toBe('chalice');
    expect(resolveEmojiIcon('🏆', 'wreath')).toBe('wreath');
    expect(resolveEmojiIcon('🧯')).toBe('censer');
    expect(resolveEmojiIcon('🇮🇹')).toBe('globe');
    expect(resolveEmojiIcon('🇬🇧')).toBe('globe');
    expect(resolveEmojiIcon('🦩', 'crane-stance')).toBe('crane-stance');
    expect(resolveEmojiIcon('✡️')).toBe('seven-branched-sword');
    expect(resolveEmojiIcon('toString')).toBeUndefined();
    expect(resolveEmojiIcon('unknown')).toBeUndefined();
  });
});
