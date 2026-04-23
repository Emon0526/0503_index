# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个纯前端抽奖系统（单页 HTML + CSS + JS，无构建工具、无依赖），专为婚礼 / 活动"草木为证 爱意生长"主题定制。本目录是独立 git 仓库，同时也是父仓库 `AiCode/static-web/` 下众多自包含子项目之一。

## 开发命令

```bash
# 本地预览（无构建步骤）
python3 -m http.server 8000
# 然后浏览器打开 http://localhost:8000/

# 或直接双击打开（localStorage 在 file:// 协议下仍可用）
open index.html
```

没有 lint、测试、构建流程——改完代码刷新浏览器即可。

## 架构要点

### 号码格式的硬约束

号码池固定为 `20260503001 - 20260503200`（共 200 个，11 位数字）。这个范围在 `script.js` 的 `LotterySystem` 构造函数中硬编码，并在 UI 中以只读形式展示。数字的前 8 位（`20260503`）是固定的日期前缀，滚动动画中只有第 9-11 位是真正随机变化的——见 `getRandomDigitForPosition()`：

- 位 0-7：永远返回固定数字 `2,0,2,6,0,5,0,3`
- 位 8：0-2 之间随机（因为池上限是 200，百位只能是 0/1/2）
- 位 9-10：0-9 之间随机

如果调整池范围，**必须同步修改** `getRandomDigitForPosition()` 的固定数字数组和百位的上限，否则滚动动画会显示出池外的号码。

### 11 列独立滚动器

`index.html` 的号码容器是空的，11 个 `.digit-column` 由 JS 在运行时创建（`createDigitColumns`）。每列内部是一个 15 项的 `.digit-roller`，通过 `translateY` 做循环滚动，`FINAL_DIGIT_INDEX = 7` 决定停下时对齐到哪一项。停止时列是**按打乱顺序**依次锁定的（`stopColumnsSequentially` + `shuffle`），每列间隔 200ms，这也是为什么整个停止动画耗时 `DIGIT_COUNT * 200 + 500` 毫秒后才弹出中奖弹窗。

动画高度随视口切换：桌面 200px / 移动端 (≤720px) 140px，见 `getDigitHeight()`。

### 中奖记录与去重

中奖号码通过 `localStorage`（键 `lotteryWinners`）持久化，最多保留 20 条。每次启动时 `loadWinners()` 会把已存记录填入 `usedNumbers: Set`，`generateWinner()` 从中剔除已中奖号码——这是"已抽过的号码会被移除"机制的实现方式。删除某条记录会把号码重新放回可抽池。

记录条目的 `id` 字段是为了支持单条删除；历史旧记录（没有 id 的）在读取时会通过 `${number}-${time}-${index}` 补全一个 legacy id。

### 状态机

`isRunning`、`isResultModalOpen`、`currentWinner` 三个状态决定按钮和空格键的行为：
- 空格键在弹窗打开时关闭弹窗，否则触发 `toggleLottery()`
- 焦点在 INPUT/TEXTAREA/SELECT 上时空格键不拦截（避免影响输入）；但焦点在 `toggleButton` 上时允许空格触发（否则 Tab 到按钮后按空格会被浏览器默认点击 + 本处理器双触发，因此特判放行）
- 号码抽完时 `toggleButton` 置灰；`resetButton` 在抽奖进行中置灰

### 文件作用

- `index.html` — 结构骨架，号码容器为空（运行时生成）
- `script.js` — 单 class `LotterySystem` + 两个全局函数 `confirmWinner()` / `closeModal()`（HTML 内联 `onclick` 调用）
- `styles.css` — 奶油/暖棕主题，变量定义在 `:root`；背景图 `bg.png` 在 `body` 上通过 `background-attachment: fixed` 固定
- `bg.png` — 背景图（~10MB，大文件）
- `wx.html` — 独立的微信公众号富文本片段（与抽奖系统无关联，是从公众号编辑器导出的联系人二维码 HTML）

## 注意事项

- `script.js:395` 顶层 `new LotterySystem()` 没有等待 `DOMContentLoaded`——因为 `<script>` 在 `</body>` 前，DOM 已就绪。如果把 script 移到 head 或加 `defer`/`async` 要重新检查这个假设。
- 修改池大小时，200 这个数字出现在 README 里三处、UI 里、`poolEnd` 常量里——改完搜一遍 `200` / `20260503200` 确认同步。
- 弹窗"确认"按钮 (`confirm-btn`) 通过 HTML 内联 `onclick="confirmWinner()"` 调用，不是事件委托——如果要改 class 名注意这里。
