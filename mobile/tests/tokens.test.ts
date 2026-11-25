import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastText, darkPalette, lightPalette, mobileTokens } from '../src/theme/tokens';

test('light is the default-facing palette and both themes keep AA-ready on-colors', () => {
  assert.equal(lightPalette.primary, '#2563EB');
  assert.equal(lightPalette.primaryText, '#FFFFFF');
  assert.equal(darkPalette.primary, '#60A5FA');
  assert.equal(darkPalette.primaryText, '#0B1324');
  assert.equal(lightPalette.dangerText, '#FFFFFF');
  assert.equal(darkPalette.dangerText, '#0B1324');
});

test('primary touch targets meet 48dp', () => {
  assert.equal(mobileTokens.minTouchTarget, 48);
});

test('contrastText picks dark ink on light route colors and white ink on dark ones', () => {
  assert.equal(contrastText('#FBBF24'), '#0B1324');
  assert.equal(contrastText('#1E3A6E'), '#FFFFFF');
  assert.equal(contrastText(null), '#FFFFFF');
});
