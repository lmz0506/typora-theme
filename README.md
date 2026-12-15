# Typora Themes Collection (Antigravity & Drake)

个人维护的 Typora 主题合集，包含 1:1 复刻并做护眼优化的 **Antigravity Desktop 2.0 风格主题（深色 + 浅色）**，以及经典 **Drake** 主题。

兼容 **Typora 0.9.x（如 0.9.41）** 与 **Typora 1.x**。

---

## 包含主题

| 主题名称 | 主题文件 | 风格说明 |
| :--- | :--- | :--- |
| **Antigravity Dark** | `themes/antigravity-dark.css` | 复刻 Antigravity Desktop 2.0 内置 Markdown 文档深色样式，柔和暗炭黑护眼配色 + 自然无硬框微悬浮正文面 + Prism Okaidia 代码块卡片 + 五色 GitHub Alerts |
| **Antigravity Light** | `themes/antigravity-light.css` | 同套排版几何的浅色版本，柔灰底槽 + 纯白微悬浮正文面 + 高对比浅色代码高亮 |
| **Drake** | `themes/drake.css` + `themes/drake.user.css` | 经典 Drake 主题及个人自定义扩展配置 |

### Antigravity 主题特性

- **舒适护眼与自然微悬浮**：正文区取消居中窄栏限制，铺满编辑区并采用极微色阶差 + 漫反射柔影呈现自然浮起感，避免生硬外框和纯黑刺白眩光。
- **精细排版层次**：无下划线 H1–H6 标题阶梯、全层级实心列表圆点、柔和无硬框圆角行内代码胶囊、现代圆角细边表格、微润底色引用块与五色 GitHub Alerts（`NOTE` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION`）。
- **代码块卡片与语法高亮**：圆角代码块卡片 + 顶部小写语言栏 Header + 柔和化 Prism Okaidia 配色，原生语言选择框收进 Header 右上角。
- **Typora 0.9.x 深度适配**：
  - 恢复左侧边栏右上角原生 `<` 收起/隐藏按钮；
  - 屏蔽全局 `base.user.css` 注入的正文与大纲自动标题序号（不影响其他主题）；
  - 修复源码模式行首字符鼠标点击偏移问题。

---

## 目录结构

```text
typora-theme/
├── README.md
├── docs/
│   └── showcase.md              # 全元素样式验收示例文档
└── themes/
    ├── antigravity-dark.css     # Antigravity 深色主题入口
    ├── antigravity-light.css    # Antigravity 浅色主题入口
    ├── antigravity/
    │   ├── base.css             # Antigravity 公共排版与组件样式
    │   └── enhance.js           # 可选：Typora 0.9.x 彩色 Alerts / 代码复制 / 侧栏拖拽增强脚本
    ├── drake.css                # Drake 主题
    └── drake.user.css           # Drake 用户扩展样式
```

---

## 安装指南

### 第一步：打开 Typora 主题目录

1. 打开 Typora，进入 **文件 → 偏好设置（Preferences）→ 外观（Appearance）**。
2. 点击 **打开主题文件夹（Open Theme Folder）**，默认路径一般为：
   - **Windows**: `C:\Users\<你的用户名>\AppData\Roaming\Typora\themes`
   - **macOS**: `~/Library/Application Support/abnerworks.Typora/themes`
   - **Linux**: `~/.config/Typora/themes`

### 第二步：复制主题文件

克隆或下载本仓库后，将仓库 `themes/` 目录下的**所有文件和文件夹**直接复制到上一步打开的 Typora 主题文件夹中：

```text
Typora/themes/
├── antigravity-dark.css
├── antigravity-light.css
├── antigravity/
│   ├── base.css
│   └── enhance.js
├── drake.css
└── drake.user.css
```

> **Windows PowerShell 快速安装命令**（在仓库根目录执行）：
>
> ```powershell
> Copy-Item -Path ".\themes\*" -Destination "$env:APPDATA\Typora\themes\" -Recurse -Force
> ```

### 第三步：启用主题

1. **完全退出并重启 Typora**。
2. 在顶部菜单栏选择 **主题（Themes）**：
   - 选择 **Antigravity Dark** 启用深色主题；
   - 选择 **Antigravity Light** 启用浅色主题；
   - 选择 **Drake** 启用 Drake 主题。

---

## 可选增强：Typora 0.9.x 开启五色 GitHub Alerts 与代码复制

> **说明**：Typora 1.8+ 已原生支持 `> [!NOTE]` 等 GitHub Alerts 语法，无需此步骤；如果你使用的是 **Typora 0.9.x（例如 0.9.41）**，可挂载 `antigravity/enhance.js` 获得：
> 1. 五色 GitHub Alerts（`NOTE` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION`）实时渲染（不改动 Markdown 原文，光标移入时自动显示源码以便编辑）；
> 2. 代码块右上角悬浮「复制」按钮；
> 3. 左侧边栏边缘拖动调节宽度（双击恢复默认 `260px`）。
>
> 该脚本严格通过 `--antigravity-enabled: 1` 门控，**仅在启用 Antigravity Dark / Light 主题时生效**，切换其他主题自动静默关闭。

### Windows PowerShell 一键挂载（会自动备份 `window.html`）

请先将脚本中的 `$typoraWindowHtml` 改为你本机 Typora 安装路径下的 `window.html`（例如 `E:\Typora\resources\app\window.html` 或 `C:\Program Files\Typora\resources\app\window.html`）：

```powershell
$typoraWindowHtml = "E:\Typora\resources\app\window.html"
$backup = "$typoraWindowHtml.ag_bak"
$enhancePath = ($env:APPDATA + "\Typora\themes\antigravity\enhance.js") -replace "\\", "/"
$tag = "<script id=`"antigravity-enhance-script`" src=`"file:///$enhancePath`"></script>"

$content = [System.IO.File]::ReadAllText($typoraWindowHtml, [System.Text.UTF8Encoding]::new($false))
if (-not (Test-Path $backup)) {
    [System.IO.File]::WriteAllText($backup, $content, [System.Text.UTF8Encoding]::new($false))
}
if ($content -notlike "*antigravity-enhance-script*") {
    $idx = $content.LastIndexOf("</body>")
    $content = $content.Insert($idx, $tag)
    [System.IO.File]::WriteAllText($typoraWindowHtml, $content, [System.Text.UTF8Encoding]::new($false))
    Write-Output "挂载成功，请重启 Typora 生效。"
} else {
    Write-Output "已挂载，无需重复操作。"
}
```

### 卸载恢复增强脚本

如需还原 `window.html`，直接用备份文件覆盖即可：

```powershell
Copy-Item "E:\Typora\resources\app\window.html.ag_bak" "E:\Typora\resources\app\window.html" -Force
```

---

## 效果预览与验收

你可以直接用 Typora 打开仓库自带的 [docs/showcase.md](docs/showcase.md)，一站式检查标题层级、引用块、五种 GitHub Alerts、嵌套列表、任务列表、表格、Python/TypeScript/JSON 代码高亮与数学公式的完整渲染效果。
