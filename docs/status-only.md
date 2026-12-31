# 手机只看离线和上线状态，节点名称留在 Komari

适用插件 1.1.0。在通知渠道打开「只发固定状态」，同一条固定短句会放入摘要和正文。开关控制消息内容，其他事件也会提醒。关闭时沿用原来的标题和正文。

| Komari 传来的事件类型 | WxPusher 收到的文字 |
| --- | --- |
| Offline | Komari 节点离线，请查看面板。 |
| Online | Komari 节点上线，请查看面板。 |
| 其他或未知 | Komari 有新通知，请查看面板。 |

例如两台测试机先后离线，手机上会有两条相同的提示。要区分节点，回面板按时间查看。即使标题写着 Offline，只要事件类型不匹配，也只会得到通用提醒。这个开关不会把多条通知合为一条。

## 首次使用与升级

1. 先确认备用告警可用。打开插件管理，核对版本为 1.1.0。刷新通知设置，看见两个输入栏和一个开关再继续。若只看见一栏，请先检查安装版本和页面缓存。
2. 只在可信的私有管理界面操作。把个人 SPT 填在第一栏「极简推送令牌」，清空第二栏「旧版栏」。新装时第二栏一直留空。旧版栏的内容可能进入管理日志。怀疑旧令牌外泄时请先安排更换，其他使用同一令牌的服务也要同步更新。
3. 打开「只发固定状态」。确认第一栏已填、第二栏为空，**最后只保存一次**。哪怕只改开关，也不要带着旧版栏的值保存。不要发送配置截图或分享管理日志。
4. 重新打开确认开关和两栏状态。愿意向自己的设备发送一条真实消息时，再点面板测试并查看客户端消息列表。下一次测试节点发生离线与上线时，依次核对两条提示。可先用[离线计时练习](notification-check.md)判断预期，勿中断实际服务。

**旧配置不会自动迁移。** 只有旧值时插件仍能沿用原配置发送，默认转发原文。两栏都有值时会停止本次发送，避免选错收件人。发送检查发生在保存之后，不能拦截宿主记录旧版栏。迁移后退回 1.0.0 会丢失对新栏的识别，先切换到可用的备用告警。

固定模式下插件仍发送个人令牌、文本类型及上表中的短句。接收方能看出使用了 Komari、通知时间和部分状态。此模式不拦截 Komari 自身的配置保存、日志或备份，也不会清理已有记录。请限制这些内容的访问权限。

## English

With plugin 1.1.0, **Fixed status only** uses one of three fixed Chinese messages for both content and summary. Exact Offline and Online events have separate messages. All other events produce a generic reminder. Check the dashboard for details. The default remains full text.

Arrange a backup alert first. Confirm version 1.1.0 and refresh the panel. Enter one personal token in the first field, clear the legacy field, choose the switch setting and **save once**. Even a switch change can submit the legacy value to admin logs. Replace any potentially exposed token and update other integrations sharing it. Existing single-field configurations still work until migration. Two populated fields stop delivery. An older plugin cannot read the new field after a downgrade.

Enable delivery only in a trusted installation. Fixed status mode still sends your token and reveals notification timing. It does not change Komari's own storage, logs or backups. Verify a test message on your device, then check both transitions on a dedicated test node.

## 离线复核

在仓库根目录用 Node.js 18 或更高版本运行 `node --test test/plugin.test.js`。测试覆盖旧配置、迁移、双栏冲突、未知事件、原文排除以及模拟回执。参照 Komari 1.7.1 的[事件定义](https://github.com/komari-monitor/komari/blob/1.7.1/database/models/messageEvent/MessageEvent.go)和[配置表单](https://github.com/komari-monitor/komari-web/blob/1.7.1/src/pages/admin/notification/channels.tsx)。AI 辅助编写并做离线验证，未在实际面板安装或发出消息。
