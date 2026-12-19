const server = require("server");

const endpoint = "https://wxpusher.zjiecode.com/api/send/message/simple-push";
const configuration = {
  type: "managed",
  name: { zh_CN: "WxPusher", zh_TW: "WxPusher", en: "WxPusher" },
  data: [
    {
      type: "textbox",
      name: {
        zh_CN: '<a href="https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt" target="_blank" rel="noopener noreferrer">获取 WxPusher 极简推送令牌</a>',
        zh_TW: '<a href="https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt" target="_blank" rel="noopener noreferrer">取得 WxPusher 極簡推送權杖</a>',
        en: '<a href="https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt" target="_blank" rel="noopener noreferrer">Get a WxPusher Simple Push Token</a>',
      },
    },
    {
      key: "spt",
      type: "string",
      required: true,
      name: { zh_CN: "极简推送令牌 (SPT)", zh_TW: "極簡推送權杖 (SPT)", en: "Simple Push Token (SPT)" },
      help: {
        zh_CN: "填写一个以 SPT_ 开头的个人令牌，切勿分享配置截图。启用后，告警标题和正文会发送到 WxPusher。",
        zh_TW: "填寫一個以 SPT_ 開頭的個人權杖，請勿分享設定截圖。啟用後，告警標題和內文會傳送至 WxPusher。",
        en: "Enter one token starting with SPT_. Keep it private. Alert titles and messages will be sent to WxPusher.",
      },
    },
  ],
};

async function sendWxPusher(notification, config) {
  const token = typeof config.spt === "string" ? config.spt.trim() : "";
  if (!/^SPT_[A-Za-z0-9_-]+$/.test(token)) {
    throw new Error("WxPusher: enter one valid SPT_ token");
  }

  const title = String(notification.title || "").trim();
  const message = String(notification.message || "").trim();
  if (!title && !message) {
    throw new Error("WxPusher: empty notification");
  }
  const content = title && message ? title + "\n" + message : title || message;
  const payload = { spt: token, content, contentType: 1 };
  // A longer title stays in the body. Let WxPusher generate a safe summary.
  if (title && Array.from(title).length <= 100) payload.summary = title;

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch (_) {
    throw new Error("WxPusher: request failed or timed out, acceptance unknown");
  }
  if (response.status !== 200) {
    throw new Error("WxPusher: HTTP " + response.status);
  }

  // Komari may log errors. Never include the body, configuration or API messages.
  let result;
  try {
    result = await response.json();
  } catch (_) {
    throw new Error("WxPusher: invalid JSON response");
  }
  if (!result || result.code !== 1000 || result.success === false) {
    const code = result && Number.isInteger(result.code) ? " (code " + result.code + ")" : "";
    throw new Error("WxPusher: request not accepted" + code);
  }
  if (!Array.isArray(result.data) || result.data.length !== 1 || !result.data[0]) {
    throw new Error("WxPusher: missing or ambiguous recipient result");
  }
  const code = result.data[0].code;
  if (code !== 1000) {
    const detail = Number.isInteger(code) ? " (code " + code + ")" : "";
    throw new Error("WxPusher: recipient not accepted" + detail);
  }
}

function load() {
  server.registerNotificationChannel("wxpusher", configuration, sendWxPusher);
}
