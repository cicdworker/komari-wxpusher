'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../docs/check-zip.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function openPage() {
  const byId = {};
  for (const [, id] of html.matchAll(/ id="([a-z]+)"/g)) {
    byId[id] = {textContent: '', dataset:{}, addEventListener() {}};
  }
  for (const [, id, text] of html.matchAll(/id="(current|legacy)">([a-f0-9]{64})</g)) {
    byId[id].textContent = text;
  }
  const env = vm.createContext({
    document: {getElementById:id=>byId[id]}, window:{addEventListener(){}},
    crypto:{subtle:{digest: async (name, data)=>{assert.equal(name,'SHA-256');return data;}}}
  },{codeGeneration: {strings:false,wasm:false}});
  const {check,reset} = vm.runInContext(script+'\n;({check,reset})',env,{timeout:1000});
  return {check,reset,ui:byId};
}

test('file selection only, no requests, dynamic execution or persistent storage',()=>{
  assert.match(html,/default-src 'none'/);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/form-action 'none'/);
  assert.equal((html.match(/<input /g)||[]).length,1);
  assert.match(html,/<input type="file"/);
  assert.doesNotMatch(html,/\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|eval|innerHTML|cookie)\b|\b(?:src|href|action)=|https?:\/\//i);
});

test('both entries need the matching digest as well as the file length',async()=>{
  const {ui,check}=openPage();
  for(const [size,key] of [[20244,'current'],[17298,'legacy']]) {
    await check({size, arrayBuffer:()=>Buffer.from(ui[key].textContent,'hex')});
    assert.equal(ui.panel.dataset.state,key==='current'?'match':'hold');
    assert.match(ui.title.textContent,key==='current'?/1\.1\.0/:/旧版 1\.0\.0/);
    await check({size, arrayBuffer:()=>Buffer.alloc(32)});
    assert.equal(ui.panel.dataset.state,'hold');
    assert.match(ui.title.textContent,/不符/);
  }
});

test('other lengths are not read and failures clear any previous digest',async()=>{
  const {ui,check}=openPage();
  let opened=0;
  for(const size of [0,1,17297,17299,20243,20245,2**32]) {
    await check({size,arrayBuffer(){opened++;}});
    assert.equal(ui.panel.dataset.state,'hold');
  }
  assert.equal(opened,0);
  await check({size:20244,arrayBuffer:()=>Buffer.alloc(32)});
  assert.equal(ui.digest.hidden,false);
  await check({size:20244,arrayBuffer(){throw Error('synthetic name');}});
  assert.equal(ui.digest.hidden,true);
  assert.equal(ui.hex.textContent,'');
  assert.doesNotMatch(ui.detail.textContent,/synthetic name/);
});

test('a slow result cannot overwrite clear or a more recent selection',async()=>{
  const {ui,check,reset}=openPage();
  for(const action of ['clear','select']) {
    let release;
    const pending=check({size:20244,arrayBuffer:()=>new Promise(resolve=>{release=resolve;})});
    if(action==='clear') reset();
    else await check({size:1});
    release(Buffer.from(ui.current.textContent,'hex'));
    await pending;
    assert.equal(ui.panel.dataset.state,action==='clear'?'idle':'hold');
    assert.equal(ui.hex.textContent,'');
  }
});
