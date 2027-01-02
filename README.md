# WxPusher for Komari

[English](#english) · [默认市场 / Catalog](https://github.com/komari-monitor/plugin-market/blob/main/v1.json) · [手动下载 / Download ZIP](https://github.com/cicdworker/komari-wxpusher/releases/latest/download/komari-wxpusher.zip)

> **1.1.0 升级提醒**　先确认面板显示新版本。填好第一栏，清空旧版栏，再一次保存。哪怕只改一个开关，也请先完成这一步。旧版栏的内容可能进入管理日志。见[迁移与提醒示例](docs/status-only.md)。市场版本可能晚于这里的发布包。

在 Komari 的通知渠道列表里选择 **WxPusher**，填入一个极简推送令牌 (SPT)，即可把离线、恢复和其他已配置的通知发到自己的设备。不需要创建应用或编写 Webhook。插件由 WxPusher 团队维护，适用于支持通知插件的 Komari 1.6.0 及以上版本。

## 安装和验证

1. 在 Komari 服务端的插件市场搜索 **WxPusher 通知**，核对作者为 `WxPusher`、标识为 `komari-wxpusher`。检查来源和权限，确认信任后安装并启用。已安装时先核对版本和启用状态。
2. 在 [WxPusher 官网](https://wxpusher.zjiecode.com/?utm_source=komari) 查看个人推送入门指引，[获取个人 SPT](https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt)。也可以在 [WxPusher 客户端](https://wxpusher.zjiecode.com/download/?utm_source=komari) 的「我的」中查看。请妥善保管，任何得到令牌的人都能向你发送消息。
3. 先安排备用告警，切换渠道会影响后续通知。打开通知设置，选择 **WxPusher**。在 1.1.0 的第一栏填入一个以 `SPT_` 开头的令牌，清空旧版栏。若只想接收固定提示，打开「只发固定状态」。核对后保存一次。只看到一个输入栏时，先确认版本，不要在旧版栏填令牌。
4. 点击「发送测试消息」，在客户端确认收到。接口成功只表示提交的消息已被受理。
5. 用测试节点验证一次告警和恢复。若只收到测试消息，检查对应的告警规则是否启用及是否满足触发条件。

### 市场里找不到插件时

先检查 **服务端** 版本是否达到 1.6.0。如果面板暂时没显示该条目，可在 [v1.1.0 发布页](https://github.com/cicdworker/komari-wxpusher/releases/tag/v1.1.0) 下载 `komari-wxpusher.zip`，核对 SHA-256 和文件内容，再到插件管理页上传并启用。不要上传 GitHub 自动生成的源码包。安装途径选一种即可。

手动下载的两个版本都叫 `komari-wxpusher.zip`。想知道拿到的是哪一个？打开[离线核对页](docs/check-zip.html)，点 **Download raw file** 保存 HTML，在本机用浏览器打开，选择刚下载的插件 ZIP。它按大小和 SHA-256 区分 1.0.0、1.1.0 和未匹配的文件，不上传或解压。结果只针对所选文件。已通过市场安装时，请直接看面板里的已安装版本。

[安装教程，含 ZIP 检查、告警与恢复演练](https://www.cnblogs.com/zjiecode/p/24027393) · [首次收件演示](https://wxpusher.zjiecode.com/tutorials/simple.html?utm_source=komari)

## 数据与排障

[测试成功，却没收到告警或恢复通知？](docs/notification-check.md) 按表核对三次发送与收件时间，找出第一条缺失的记录。

- 默认发送个人令牌、原始标题和正文。开启「只发固定状态」后，同一条固定短句用于摘要与正文，仍会提交令牌。此开关只影响该插件的对外请求，Komari 本机仍可能保留原始通知。配置模板时，请排除不应外发的内容。
- Komari 使用普通文本输入框管理该令牌。保护管理员权限和备份，截图前遮住令牌。插件报错不会回显令牌、告警正文或服务器返回的原文。
- 请求超时后请先查看客户端收件记录。插件不自动重试。若接口拒绝请求，请检查令牌和消息内容。若提示收件目标失败，请确认使用的是收件账号当前的 SPT。
- 停用前请将 Komari 的通知渠道切换到可用的替代项。

## English

This plugin adds **WxPusher** to the notification channel selector in Komari 1.6.0 or later. It supports one recipient. The WxPusher team maintains this plugin independently of Komari.

1. Search for **WxPusher Notifications** in the Komari plugin market. Look for `komari-wxpusher` by `WxPusher`. Review its source and permissions, then install and enable it if you trust it. If the listing is missing, check the server version and use the manual option below.
2. Visit [WxPusher](https://wxpusher.zjiecode.com/?utm_source=komari). [Get your Simple Push Token](https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt) or find it in the [WxPusher app](https://wxpusher.zjiecode.com/download/?utm_source=komari).
3. Arrange a fallback before switching. In **WxPusher** 1.1.0, enter one `SPT_` token in the first field and clear the legacy field before saving any changes. Enable **Fixed status only** to send just an offline, online or general notice.
4. Send a test message, confirm receipt on your device, then check an alert and recovery on a test node. Restore a working alternative before disabling this plugin.

**Which ZIP did I download?** Save the [offline checker](docs/check-zip.html) using **Download raw file**, then open the HTML locally. It compares the file size and SHA-256 with releases 1.0.0 and 1.1.0 without uploading or extracting the archive. Check the installed version in the dashboard separately.

**Manual installation.** Download the [v1.1.0 release asset](https://github.com/cicdworker/komari-wxpusher/releases/tag/v1.1.0) named `komari-wxpusher.zip`. Verify its SHA-256 and contents, then upload and enable it in the plugin manager. Skip this step if you installed from the market. GitHub’s generated source archive cannot be installed directly.

By default, the token, title and plain-text alert body go to WxPusher over HTTPS. Fixed status mode replaces the title and body with a short preset. Komari can still store notification details locally. The legacy field may appear in admin logs. If it may have been exposed, rotate the token and update other integrations using it. See the [migration guide](docs/status-only.md#english). Protect the admin screen and backups. Anyone with the token can send you messages.

The plugin expects HTTP 200 and code 1000 for both the request and its single recipient. This confirms acceptance. Check device delivery separately. A timeout leaves the result unknown. Check the inbox before retrying. The plugin does not follow redirects or retry automatically.

## 本地验证与打包 / Test and package

Node.js 18+ and Python 3.9+ are sufficient. Tests use a mock transport and never send a message.

```sh
node --test
python3 build.py
```

安装包生成在 `dist/komari-wxpusher.zip`。The build prints the package SHA-256. Runtime dependencies are provided by Komari.

本指南由 WxPusher 团队维护，AI 辅助编写。The WxPusher team prepared this guide with AI assistance.
