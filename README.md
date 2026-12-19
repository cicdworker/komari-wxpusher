# WxPusher for Komari

[English](#english) · [下载插件 / Download plugin](https://github.com/cicdworker/komari-wxpusher/releases/latest/download/komari-wxpusher.zip)

在 Komari 的通知渠道列表里选择 **WxPusher**，填入一个极简推送令牌 (SPT)，即可把离线、恢复和其他已配置的通知发到自己的设备。不需要创建应用或编写 Webhook。插件由 WxPusher 团队维护，适用于支持通知插件的 Komari 1.6.0 及以上版本。

## 安装和验证

1. [获取个人 SPT](https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt)。也可以在 [WxPusher 客户端](https://wxpusher.zjiecode.com/download/?utm_source=komari) 的「我的」中查看。请妥善保管，任何得到令牌的人都能向你发送消息。
2. 下载 Release 中的 `komari-wxpusher.zip`，在 Komari 管理后台上传这个插件包并启用。GitHub 自动生成的源码压缩包不能直接安装。
3. 打开通知设置，选择 **WxPusher**，粘贴一个以 `SPT_` 开头的令牌并保存。若已有其他通知渠道，先记录当前配置，切换渠道会影响后续告警。
4. 点击「发送测试消息」，在客户端确认收到。接口成功只表示提交的消息已被受理。
5. 用测试节点验证一次告警和恢复。若只收到测试消息，检查对应的告警规则是否启用及是否满足触发条件。

## 数据与排障

- 插件只在发送通知时向 WxPusher 官方接口提交个人令牌、告警标题和正文。消息使用纯文本。配置告警模板时，请排除不应外发的内容。
- Komari 使用普通文本输入框管理该令牌。保护管理员权限和备份，截图前遮住令牌。插件报错不会回显令牌、告警正文或服务器返回的原文。
- 请求超时后请先查看客户端收件记录。插件不自动重试。若接口拒绝请求，请检查令牌和消息内容。若提示收件目标失败，请确认使用的是收件账号当前的 SPT。
- 停用前请将 Komari 的通知渠道切换到可用的替代项。

## English

This plugin adds **WxPusher** to the notification channel selector in Komari 1.6.0 or later. It supports one recipient. The WxPusher team maintains this plugin independently of Komari.

1. [Get your Simple Push Token](https://wxpusher.zjiecode.com/docs/?utm_source=komari#/?id=spt) or find it in the [WxPusher app](https://wxpusher.zjiecode.com/download/?utm_source=komari).
2. Upload the `komari-wxpusher.zip` release asset in Komari's plugin manager and enable it. GitHub’s generated source archive cannot be installed directly.
3. Note your previous notification channel before switching. Choose **WxPusher**, enter one `SPT_` token and save.
4. Send a test message, confirm receipt on your device, then check an alert and recovery on a test node. Restore a working alternative before disabling this plugin.

Only the token, title and plain-text alert body are submitted to the official WxPusher HTTPS endpoint. Remove sensitive information from your alert templates. Komari may display the token in plain text. Protect admin access, backups and screenshots. Anyone with the token can send you messages.

The plugin expects HTTP 200 and code 1000 for both the request and its single recipient. This confirms acceptance. Check device delivery separately. A timeout leaves the result unknown. Check the inbox before retrying. The plugin does not follow redirects or retry automatically.

## 本地验证与打包 / Test and package

Node.js 18+ and Python 3.9+ are sufficient. Tests use a mock transport and never send a message.

```sh
node --test
python3 build.py
```

安装包生成在 `dist/komari-wxpusher.zip`。The build prints the package SHA-256. Runtime dependencies are provided by Komari.
