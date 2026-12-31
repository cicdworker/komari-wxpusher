const server = require("server");

const endpoint = "https://wxpusher.zjiecode.com/api/send/message/simple-push";
const configuration = {
  type: "managed",
  name: { zh_CN: "WxPusher", zh_TW: "WxPusher", en: "WxPusher" },
  data: [
    {
      type: "textbox",
      name: {
        zh_CN: "<strong>升级提醒</strong>　旧版栏可能被记入管理日志。先填第一栏并清空旧版栏，再一次保存。只改开关也请先完成这一步。",
        zh_TW: "<strong>升級提醒</strong>　舊版欄可能被記入管理日誌。先填第一欄並清空舊版欄，再一次儲存。只改開關也請先完成這一步。",
        en: "<strong>Upgrading?</strong> Admin logs may include the legacy field. Fill in the first field and clear the legacy one before saving any change, even a switch.",
      },
    },
    {
      type: "textbox",
      name: {
        zh_CN: '<a href="https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt" target="_blank" rel="noopener noreferrer">获取 WxPusher 极简推送令牌</a>',
        zh_TW: '<a href="https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt" target="_blank" rel="noopener noreferrer">取得 WxPusher 極簡推送權杖</a>',
        en: '<a href="https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt" target="_blank" rel="noopener noreferrer">Get a WxPusher Simple Push Token</a>',
      },
    },
    {
      key: "spt_token",
      type: "string",
      required: true,
      name: { zh_CN: "极简推送令牌 (SPT)", zh_TW: "極簡推送權杖 (SPT)", en: "Simple Push Token (SPT)" },
      help: {
        zh_CN: "只在这里填一个 SPT_ 开头的个人令牌。保存前清空下方旧版栏。请勿分享配置截图。",
        zh_TW: "只在這裡填一個 SPT_ 開頭的個人權杖。儲存前清空下方舊版欄。請勿分享設定截圖。",
        en: "Enter one SPT_ token here. Clear the legacy field below before saving. Keep the settings private.",
      },
    },
    {
      key: "spt",
      type: "string",
      name: { zh_CN: "旧版栏，请留空", zh_TW: "舊版欄，請留空", en: "Legacy field — leave blank" },
      help: {
        zh_CN: "升级后若有旧值，请在上方填好令牌并清空本栏，再保存。不要在此填入令牌。",
        zh_TW: "升級後若有舊值，請在上方填好權杖並清空本欄，再儲存。不要在此填入權杖。",
        en: "Upgrading? Fill in the first field, then clear this one before saving. Never paste a token here.",
      },
    },
    {
      key: "status_only",
      type: "switch",
      default: false,
      name: { zh_CN: "只发固定状态", zh_TW: "只傳固定狀態", en: "Fixed status only" },
      help: {
        zh_CN: "开启时只提示节点离线、上线或有新通知。关闭时发送原始标题和正文。",
        zh_TW: "開啟時只提示節點離線、上線或有新通知。關閉時傳送原始標題和內文。",
        en: "Send a fixed offline, online or general notice. When off, the original title and message are sent.",
      },
    },
  ],
};

function recipient(config) {
  // Komari supplies an empty default for new string fields on existing installs.
  const current = config.spt_token === undefined ? "" : config.spt_token;
  const legacy = config.spt === undefined ? "" : config.spt;
  if (typeof current !== "string" || typeof legacy !== "string") {
    throw new Error("WxPusher: enter one valid SPT_ token");
  }
  if (current.trim() && legacy.trim()) {
    throw new Error("WxPusher: clear the legacy field before saving");
  }
  const token = current.trim() || legacy.trim();
  if (!/^SPT_[A-Za-z0-9_-]+$/.test(token)) {
    throw new Error("WxPusher: enter one valid SPT_ token");
  }
  return token;
}

function makePayload(notification, config) {
  const token = recipient(config);
  if (config.status_only === true) {
    // Never render the original title, message or client metadata in this mode.
    const kind = notification.event && notification.event.event;
    const content = kind === "Offline" ? "Komari 节点离线，请查看面板。"
      : kind === "Online" ? "Komari 节点上线，请查看面板。"
      : "Komari 有新通知，请查看面板。";
    return { spt: token, contentType: 1, content, summary: content };
  }
  if (config.status_only !== undefined && config.status_only !== false) {
    throw new Error("WxPusher: check the fixed status switch");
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
  return payload;
}

async function sendWxPusher(notification, config) {
  const payload = makePayload(notification, config);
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
  if (code !== 1000 || result.data[0].success === false) {
    const detail = Number.isInteger(code) ? " (code " + code + ")" : "";
    throw new Error("WxPusher: recipient not accepted" + detail);
  }
}

function load() {
  server.registerNotificationChannel("wxpusher", configuration, sendWxPusher);
}
