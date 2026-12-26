import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { Icon } from './Icon';
import type { IconProps } from './Icon';
import { getIconMarkup } from '../../icons/registry';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Icon', () => {
  it('exposes only the single-style public API', () => {
    expectTypeOf<keyof IconProps>().toEqualTypeOf<'name' | 'size' | 'label' | 'className'>();
  });

  it('renders decorative icons at one em with inherited color', () => {
    const html = renderToStaticMarkup(<Icon name="dice-d20" />);
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain('width="1em" height="1em"');
    expect(html).toContain('fill="currentColor"');
    expect(html).toContain('focusable="false" aria-hidden="true"');
    expect(html).not.toMatch(/role=|aria-label=|data-icon-set=/);
    expect(html).toContain(getIconMarkup('dice-d20', true));
  });

  it('exposes an escaped accessible label as an image', () => {
    const html = renderToStaticMarkup(<Icon name="warning" label={' Avviso "PF" <test> '} />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Avviso &quot;PF&quot; &lt;test&gt;"');
    expect(html).not.toContain('aria-hidden');
    expect(html).toContain('focusable="false"');
    expect(renderToStaticMarkup(<Icon name="warning" label="   " />)).toContain('aria-hidden="true"');
  });

  it('supports relative and numeric sizes, classes and compact geometry', () => {
    const html = renderToStaticMarkup(<Icon name="censer" size="1.5em" className="preview" />);
    expect(html).toContain('width="1.5em" height="1.5em"');
    expect(html).toContain('class="pf2e-icon preview"');
    expect(html).toContain(getIconMarkup('censer'));
    const compact = renderToStaticMarkup(<Icon name="cornucopia" size={16} />);
    expect(compact).toContain('width="16" height="16"');
    expect(compact).toContain(getIconMarkup('cornucopia', true));
  });

  it('renders actions and aliases without browser globals', () => {
    vi.stubGlobal('window', undefined);
    const action = renderToStaticMarkup(<Icon name="reaction" label="Reazione" />);
    expect(action).toContain(getIconMarkup('reaction'));
    expect(action).not.toContain('stroke=');
    expect(renderToStaticMarkup(<Icon name="panache" />)).toContain(getIconMarkup('lightning', true));
  });
});
