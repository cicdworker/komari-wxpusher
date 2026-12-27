'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../docs/receipt.html'), 'utf8');

function start() {
  const byId = {};
  class Node {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.dataset = {};
      this.handlers = {};
      this.textContent = '';
    }
    append(...n) { this.children.push(...n); }
    addEventListener(type, fn) { this.handlers[type] = fn; }
    setAttribute(key, value) { this[key] = value; }
  }
  for (const [,id] of html.matchAll(/ id="([a-z]+)"/g)) byId[id] = new Node(id);
  const buttons = Array.from(html.matchAll(/data-case="([0-9]+)">([^<]+)</g),
    ([,,label]) => Object.assign(new Node('button'), {textContent:label}));
  const ctx = vm.createContext({
    Option: class { constructor(text) { this.text = text; } },
    document:{
      createElement: tag=>new Node(tag),
      getElementById: id=>byId[id],
      querySelectorAll(selector) { assert.equal(selector, '[data-case]'); return buttons; }
    }
  }, {codeGeneration: {strings:false, wasm:false}});
  const js = html.match(/<script>([\s\S]+?)<\/script>/)[1];
  const fields = vm.runInContext(js + '\nfields', ctx, {timeout: 1000});
  return {byId,buttons,fields};
}

test('offline only, no form input or data transfer',()=>{
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|cookie|eval|innerHTML)\b|\b(?:src|href|action)=|<input|<textarea|https?:\/\//i);
  assert.equal((html.match(/<script>/g) || []).length, 1);
});

test('four presets, then clear',()=>{
  const {byId,buttons,fields} = start();
  assert.equal(fields.length, 3);
  assert.equal(buttons.length, 4);
  for (const [index,word,count] of [[0,'告警规则',1],[1,'恢复事件',2],[2,'超时后已看到',3],[3,'设备的通知',3]]) {
    buttons[index].handlers.click();
    assert.equal(buttons.filter(b=>b['aria-pressed']==='true').length, 1);
    assert.ok(byId.heading.textContent.includes(word));
    assert.ok(byId.count.textContent.endsWith(count+' / 3'));
  }
  byId.clear.handlers.click();
  assert.ok(byId.count.textContent.endsWith('0 / 3'));
  assert.equal(fields.every(({a})=>a.dataset.state==='unknown'),true);
});

test('all 8,000 combinations count only phone evidence and flag the earliest gap',()=>{
  const {byId,fields} = start();
  for(let k = 0; k < 8000; k++) {
    let n=k, count=0, first='';
    for(const [i,f] of fields.entries()) {
      const send = n % 5; n=Math.floor(n/5);
      const seen = n % 4; n=Math.floor(n/4);
      f.left.selectedIndex=send; f.right.selectedIndex=seen;
      if(seen>=2) count++;
      if (!first && !(seen===3 && (send===0 || send===2))) first=['手动测试','触发告警','恢复正常'][i];
    }
    fields[0].left.handlers.change();
    assert.ok(byId.count.textContent.endsWith(count+' / 3'));
    assert.ok(byId.heading.textContent.startsWith(first||'三次收件均已确认'));
    assert.ok(byId.detail.textContent.length > 0);
  }
});
