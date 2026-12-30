'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../docs/grace.html'), 'utf8');

function start() {
  function control() {
    return {
      style: {}, handlers: {},
      setAttribute(k, v) { this[k] = v; },
      addEventListener(k, fn) { this.handlers[k] = fn; },
    };
  }
  const fields = {};
  for (const [, id, attributes] of html.matchAll(/ id="([a-z]+)"([^>]*)>/g)) {
    assert.ok(!fields[id]);
    fields[id] = Object.assign(control(), {
      value: attributes.match(/value="(\d+)"/)?.[1],
      checked: /\bchecked\b/.test(attributes),
    });
  }
  const buttons = Array.from(html.matchAll(/ data-pair="([0-9,]+)"/g),
    ([, pair]) => Object.assign(control(), { dataset: { pair } }));
  const document = {
    getElementById: id => fields[id],
    querySelectorAll(key) { assert.equal(key, '[data-pair]'); return buttons; },
  };
  const ctx = vm.createContext({ document }, { codeGeneration: { strings: false, wasm: false } });
  const source = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  const explain = vm.runInContext(source + '\nexplain', ctx, { timeout: 1000 });
  return { fields, buttons, explain };
}

test('only local controls, no transport, storage or free text', () => {
  assert.match(html, /default-src 'none'/);
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|cookie|eval|innerHTML)\b|\b(?:src|href|action)=|<textarea|https?:\/\//i);
  assert.equal((html.match(/<input /g) || []).length, 4);
  assert.equal((html.match(/<input [^>]*\btype="(?:checkbox|range)"/g) || []).length, 4);
  assert.equal((html.match(/<script>/g) || []).length, 1);
});

test('all four examples, equal-time ambiguity and zero fallback', () => {
  const { fields, buttons } = start();
  assert.equal(buttons.length, 4);
  assert.equal(fields.gapval.textContent, '120 秒');
  assert.equal(fields.graceval.textContent, '180 秒');
  for (const [i, key, width, end] of [
    [0, '都不会', '100%', 180], [1, '预计触发', '75%', 180],
    [2, '无法确定', '100%', 180], [3, '都不会', '100%', 300],
  ]) {
    buttons[i].handlers.click();
    assert.equal(buttons.filter(b => b['aria-pressed'] === 'true').length, 1);
    assert.equal(buttons[i]['aria-pressed'], 'true');
    assert.ok(fields.answer.textContent.includes(key));
    assert.equal(fields.gracebar.style.width, width);
    assert.equal(fields.graceend.textContent, '第 ' + end + ' 秒到期');
  }
  assert.equal(fields.gapbar.style.width, '80%');
  assert.ok(fields.scale.textContent.includes('300 秒'));
  fields.gap.value = '301';
  fields.gap.handlers.input();
  assert.ok(fields.answer.textContent.includes('预计触发'));
  assert.ok(buttons.every(b => b['aria-pressed'] === 'false'));
});

test('disabled switches keep timer off until both are enabled', () => {
  const { fields, buttons } = start();
  for (const pair of [[true, false], [false, true], [false, false]]) {
    [fields.global.checked, fields.node.checked] = pair;
    fields.node.handlers.input();
    assert.equal(fields.gracebar.hidden, true);
    assert.equal(fields.graceend.textContent, '未启动');
    assert.ok(fields.detail.textContent.includes('已关闭'));
    assert.equal(fields.detail.textContent.includes('全局'), !pair[0]);
    assert.equal(fields.detail.textContent.includes('本节点'), !pair[1]);
    buttons[1].handlers.click();
    assert.equal(fields.gracebar.hidden, false);
    assert.equal(fields.global.checked && fields.node.checked, true);
  }
});

test('all permitted durations keep ties uncertain and short outages quiet', () => {
  const { explain } = start();
  for (let grace = 0; grace <= 600; grace++) {
    const threshold = grace || 300;
    for (let gap = 1; gap <= 600; gap++) {
      const { delay, heading } = explain(gap, grace, true, true);
      assert.equal(delay, threshold);
      assert.ok(heading.includes(['都不会', '无法确定', '预计触发'][Math.sign(gap - threshold) + 1]));
    }
  }
});
