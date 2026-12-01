import { describe, it, expect, beforeEach } from 'vitest';
import { axe } from 'vitest-axe';
import './spinner.js';
import type { RrSpinner } from './spinner.js';

function createSpinner(): RrSpinner {
  const el = document.createElement('rr-spinner') as RrSpinner;
  document.body.appendChild(el);
  return el;
}

describe('rr-spinner styles', () => {
  // Regression: a dropped `}` once left the reduced-motion block open, so the
  // size variants, the keyframes, the track/arc strokes and .sr-only all only
  // applied under `reduce` — everyone else saw a black disc and the word
  // "Loading". Shipped from July to December 2026 and was baked into the
  // visual baseline, so no test caught it.
  function reduceBlock(css: string): string {
    const start = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(start).toBeGreaterThan(-1);
    let depth = 0;
    for (let i = css.indexOf('{', start); i < css.length; i++) {
      if (css[i] === '{') depth++;
      if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
    }
    throw new Error('reduced-motion block is never closed');
  }

  it('reduced-motion block only stops the animation', async () => {
    const { RrSpinner } = await import('./spinner.js');
    const block = reduceBlock(RrSpinner.styles.cssText);
    for (const leaked of ['@keyframes', 'size=', '.track', '.arc', '.sr-only', 'color:']) {
      expect(block, `"${leaked}" is nested inside the reduced-motion block`).not.toContain(leaked);
    }
  });
});

describe('rr-spinner', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('renders with default size md', async () => {
    const el = createSpinner();
    await el.updateComplete;
    expect(el.size).toBe('md');
  });

  it('reflects size attribute for all variants', async () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const el = createSpinner();
      el.size = size;
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe(size);
    }
  });

  it('renders an SVG element', async () => {
    const el = createSpinner();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('svg')).toBeTruthy();
  });

  it('SVG is aria-hidden', async () => {
    const el = createSpinner();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders default label in sr-only span', async () => {
    const el = createSpinner();
    await el.updateComplete;
    const srOnly = el.shadowRoot!.querySelector('.sr-only');
    expect(srOnly).toBeTruthy();
    expect(srOnly!.textContent?.trim()).toBe('Loading');
  });

  it('renders custom label text', async () => {
    const el = createSpinner();
    el.label = 'Saving changes…';
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.sr-only')!.textContent?.trim()).toBe('Saving changes…');
  });

  it('sr-only span has role="status"', async () => {
    const el = createSpinner();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.sr-only')!.getAttribute('role')).toBe('status');
  });

  it('renders track and arc circles', async () => {
    const el = createSpinner();
    await el.updateComplete;
    const circles = el.shadowRoot!.querySelectorAll('circle');
    expect(circles.length).toBe(2);
    expect(circles[0].classList.contains('track')).toBe(true);
    expect(circles[1].classList.contains('arc')).toBe(true);
  });

  it('arc circle has stroke-dasharray for partial fill', async () => {
    const el = createSpinner();
    await el.updateComplete;
    const arc = el.shadowRoot!.querySelector('circle.arc')!;
    expect(arc.getAttribute('stroke-dasharray')).toBeTruthy();
  });

  it('has no a11y violations — default', async () => {
    createSpinner();
    const results = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(results).toHaveNoViolations();
  });

  it('has no a11y violations — sm size', async () => {
    const el = createSpinner();
    el.size = 'sm';
    await el.updateComplete;
    const results = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(results).toHaveNoViolations();
  });

  it('has no a11y violations — custom label', async () => {
    const el = createSpinner();
    el.label = 'Processing payment';
    await el.updateComplete;
    const results = await axe(document.body, { rules: { region: { enabled: false } } });
    expect(results).toHaveNoViolations();
  });
});
