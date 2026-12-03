import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const script = read('script.js');
const html = read('index.html');
const window = {};
runInNewContext(read('i18n.js'), {
  window, navigator: { language: 'nl-BE' },
  document: { documentElement: { dataset: {} }, addEventListener() {} },
  localStorage: { getItem() { return null; } }
});

test('the first visit shows the app; setup opens from settings only', () => {
  assert.match(html, /class="onboarding-shell hidden" id="firstRunOnboarding"/);
  assert.equal((script.match(/openOptionalOnboarding\(/g) || []).length, 2);
  assert.match(script, /replayOnboardingBtn[^]*?closeSheet\(\);\s*openOptionalOnboarding\(\);/);
});

test('radar mode and the hourly forecasts are labelled in all four languages', () => {
  const keys = ['Buienradar · tot 2 uur', 'Per uur · 6u', 'Per uur · 12u', 'Per uur · 24u'];
  keys.forEach(key => assert.ok(html.includes('>' + key + '</button>')));
  for (const lang of ['fr','de','en']) {
    keys.concat(['Rond jouw locatie','ZEER LICHT','Nu droog']).forEach(key => {
      assert.notEqual(window.WF_I18N.t(key, lang), key, lang + ' ' + key);
    });
  }
});

test('background GPS resumes only for a saved GPS choice with access already granted', async () => {
  const code = script.slice(script.indexOf('async function resumePreviouslyEnabledLocation()'), script.indexOf('async function refreshLiveLocationAfterResume()'));
  for (const [status, permission, expected] of [['ready','prompt',0],['manual','granted',0],['gps','prompt',0],['gps','denied',0],['gps','granted',1]]) {
    let calls = 0;
    const run = runInNewContext(code + '\nresumePreviouslyEnabledLocation()', {
      canonicalLocation: () => ({ status, version: 1 }),
      state: { cast: {}, tvPairing: {} },
      navigator: { permissions: { query: async () => ({state: permission}) } },
      updateCanonicalLocationStatus() {},
      startLiveLocationTracking() { calls++; }
    });
    await run;
    assert.equal(calls, expected, status + ' ' + permission);
  }
});

test('both weather views identify a default city without calling it the visitor’s location', () => {
  const helper = script.slice(script.indexOf('function homeLocationKicker()'), script.indexOf('function locationDisplayName('));
  const forecast = script.slice(script.indexOf('function renderHome()'));
  const observations = script.slice(script.indexOf('async function renderWeatherWithoutForecast('), script.indexOf('function renderHome()'));
  for (const view of [forecast, observations]) {
    assert.match(view, /class="hero-kicker">\$\{homeLocationKicker\(\)\}/);
  }
  for (const [source, expected] of [['default','STANDAARDLOCATIE'],['manual','MIJN LOCATIE'],['gps','MIJN LOCATIE']]) {
    assert.equal(runInNewContext(helper + '\nhomeLocationKicker()', {
      canonicalLocation: () => ({ source })
    }), expected);
  }
});
