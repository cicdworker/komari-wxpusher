const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "komari-plugin.json"), "utf8"));
const source = fs.readFileSync(path.join(root, manifest.entry), "utf8");
const token = "SPT_offline-test";
const alert = { title: "节点恢复 🔔", message: "可用\n<测试> & \"引号\"", event: { secret: "unrelated" } };

function install() {
  const calls = [];
  const channel = {};
  const fakeSignal = new AbortController().signal;
  const sandbox = vm.createContext({
    AbortSignal: { timeout(ms) { channel.timeout = ms; return fakeSignal; } },
    require(name) {
      assert.equal(name, "server");
      return {
        registerNotificationChannel(id, config, handler) {
          assert.equal(channel.id, undefined);
          Object.assign(channel, { id, config, handler });
        },
      };
    },
    async fetch(url, options) {
      calls.push({ url, options });
      return channel.reply();
    },
  });
  vm.runInContext(source + "\nload();", sandbox);
  channel.reply = () => response({ code: 1000, success: true, data: [{ code: 1000 }] });
  return { calls, channel, fakeSignal };
}

function response(body, status = 200) {
  return { status, async json() { return body; } };
}

test("registers one managed channel and links to the SPT instructions", () => {
  const { channel, calls } = install();
  assert.equal(channel.id, "wxpusher");
  assert.equal(channel.config.type, "managed");
  const field = channel.config.data.find(item => item.key === "spt_token");
  assert.equal(field.required, true);
  assert.equal(field.type, "string");
  assert.equal(field.default, undefined);
  assert.equal(channel.config.data.find(item => item.key === "spt").required, undefined);
  const mode = channel.config.data.find(item => item.key === "status_only");
  assert.equal(mode.type, "switch");
  assert.equal(mode.default, false);
  assert.match(channel.config.data[0].name.en, /clear the legacy/);
  assert.match(channel.config.data[1].name.en, /utm_source=komari#\/\?id=spt/);
  assert.deepEqual(manifest.permissions, { timeout: 10 });
  assert.ok(fs.existsSync(path.join(root, manifest.icon)));
  assert.equal(calls.length, 0);
});

test("old settings work with host defaults and can migrate in a single save", async () => {
  const { channel, calls } = install();
  const previous = { spt: "SPT_synthetic-old", spt_token: "", status_only: false };
  await channel.handler(alert, previous);
  const updated = { ...previous, spt_token: token, spt: "", status_only: true };
  await channel.handler(alert, updated);
  await channel.handler(alert, { spt_token: token });
  const [before, after, fresh] = calls.map(call => JSON.parse(call.options.body));
  assert.equal(before.spt, previous.spt);
  assert.equal(before.content, alert.title + "\n" + alert.message);
  assert.equal(after.spt, token);
  assert.equal(after.content, "Komari 有新通知，请查看面板。");
  assert.deepEqual(fresh, { ...before, spt: token });
});

test("two populated fields or malformed settings never select a recipient", async () => {
  const { channel, calls } = install();
  for (const value of [token, "SPT_synthetic-old", "bad", 1, [], false, null]) {
    for (const config of [{ spt_token: token, spt: value }, { spt: token, spt_token: value }]) {
      await assert.rejects(channel.handler(alert, config), err =>
        /legacy field|valid SPT_/.test(err.message) && !err.message.includes(token));
    }
  }
  for (const status_only of ["true", "false", 1, 0, null, [], {}]) {
    await assert.rejects(channel.handler(alert, { spt_token: token, status_only }), /fixed status/);
  }
  assert.equal(calls.length, 0);
});

test("fixed mode selects only exact event kinds, without reading the template", async () => {
  const { channel, calls } = install();
  const config = { status_only: true, spt_token: token };
  const unexpectedRead = () => { throw new Error("dynamic data must not be read"); };
  const events = [
    ["Offline", "节点离线"], ["Online", "节点上线"], ["Traffic"], ["Alert"], ["Expire"],
    ["Login"], ["Renew"], ["Online\n"], ["Offline synthetic"], ["__proto__"], ["constructor"],
    [null], [false], [1], [{}], [["Online"]], [undefined],
  ];
  for (const [event, expected = "有新通知"] of events) {
    const data = { event: { event, clients: ["synthetic-client"], message: "synthetic-body" } };
    Object.defineProperties(data, { title: { get: unexpectedRead }, message: { get: unexpectedRead } });
    await channel.handler(data, config);
    const text = "Komari " + expected + "，请查看面板。";
    assert.deepEqual(JSON.parse(calls.at(-1).options.body),
      { spt: token, contentType: 1, content: text, summary: text });
  }
  assert.equal(calls.length, events.length);
});

test("fixed mode without a nested event ignores even an Offline title", async () => {
  const { channel, calls } = install();
  await channel.handler({ title: "Offline", message: "synthetic" }, { status_only: true, spt: token });
  const text = "Komari 有新通知，请查看面板。";
  assert.deepEqual(JSON.parse(calls[0].options.body),
    { spt: token, contentType: 1, content: text, summary: text });
});

test("posts plain text to a fixed HTTPS URL with an abort signal and no redirects", async () => {
  const { channel, calls, fakeSignal } = install();
  await channel.handler(alert, { spt: " " + token + "\n", url: "https://invalid.example/" });
  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  assert.equal(url, "https://wxpusher.zjiecode.com/api/send/message/simple-push");
  assert.equal(options.method, "POST");
  assert.equal(options.redirect, "error");
  assert.equal(options.signal, fakeSignal);
  assert.equal(channel.timeout, 8000);
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(options.body), {
    spt: token, contentType: 1, summary: alert.title, content: alert.title + "\n" + alert.message,
  });
});

test("accepts either title or message and preserves long Unicode titles in the body", async () => {
  const { channel, calls } = install();
  const title = "🔔".repeat(100);
  await channel.handler({ message: "hello" }, { spt: token });
  await channel.handler({ title }, { spt: token });
  await channel.handler({ title: title + "!" }, { spt: token });
  const [body, limit, longer] = calls.map(c => JSON.parse(c.options.body));
  assert.equal(body.content, "hello");
  assert.equal(body.summary, undefined);
  assert.equal(limit.summary, title);
  assert.equal(longer.summary, undefined);
  assert.equal(longer.content, title + "!");
});

test("rejects missing, malformed or multiple tokens and blank content before sending", async () => {
  const { channel, calls } = install();
  for (const spt of [undefined, 3, "", "SPT_", "AT_test", "SPT_a SPT_b", "SPT_a,SPT_b", [token]]) {
    await assert.rejects(channel.handler(alert, { spt }), /valid SPT_/);
  }
  await assert.rejects(channel.handler({ title: "  ", message: "\t" }, { spt: token }), /empty notification/);
  assert.equal(calls.length, 0);
});

for (const [name, reply, match] of [
  ["timeout", () => { throw new Error(token); }, /timed out/],
  ["redirect", () => response({}, 307), /HTTP 307/],
  ["HTTP failure", () => response({ code: 1000, data: [{ code: 1000 }] }, 503), /HTTP 503/],
  ["invalid JSON", () => ({ status: 200, json() { throw new SyntaxError(token); } }), /invalid JSON/],
  ["null response", () => response(null), /not accepted/],
  ["outer error", () => response({ code: 1001, msg: token, data: [{ code: 1000 }] }), /request not accepted.*1001/],
  ["malformed outer code", () => response({ code: token }), /not accepted/],
  ["conflicting success flag", () => response({ code: 1000, success: false, data: [{ code: 1000 }] }), /not accepted/],
  ["missing results", () => response({ code: 1000 }), /recipient result/],
  ["empty results", () => response({ code: 1000, data: [] }), /recipient result/],
  ["null result", () => response({ code: 1000, data: [null] }), /recipient result/],
  ["unexpected second target", () => response({ code: 1000, data: [{ code: 1000 }, { code: 1001 }] }), /recipient result/],
  ["target rejected", () => response({ code: 1000, data: [{ code: 1001, status: token }] }), /recipient not accepted.*1001/],
  ["target failure flag", () => response({ code: 1000, data: [{ code: 1000, success: false }] }), /recipient not accepted/],
  ["malformed target code", () => response({ code: 1000, data: [{ code: token }] }), /recipient not accepted/],
  ["string target code", () => response({ code: 1000, data: [{ code: "1000" }] }), /recipient not accepted/],
]) {
  test(name + " produces a safe error without retrying", async () => {
    const { channel, calls } = install();
    channel.reply = reply;
    await assert.rejects(channel.handler(alert, { spt: token }), (error) => {
      assert.match(error.message, match);
      assert.equal(error.message.includes(token), false);
      return true;
    });
    assert.equal(calls.length, 1);
  });
}
