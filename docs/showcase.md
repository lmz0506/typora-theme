# 一级标题 Heading 1 — Antigravity 样式采样

这是一段用于 **1:1 复刻 Typora 主题** 的标准正文段落，包含中文与 English 混排、**加粗文本**、*斜体文本*、~~删除线~~、`行内代码 inline_code` 以及 [超链接样式](https://example.com)。通过这一页，可以一次性提取所有排版、颜色、间距与高亮 Token。

## 二级标题 Heading 2

### 三级标题 Heading 3

#### 四级标题 Heading 4

##### 五级标题 Heading 5

###### 六级标题 Heading 6

---

## 引用与提示框（Blockquote & Alerts）

> 这是一段普通引用块（Blockquote），用来采样左边框颜色、背景色、内边距与文字颜色。
>
> > 这是嵌套引用块的第二层级内容。
> > nihao
> > [!NOTE]
> > 这是 **NOTE** 提示框，用于采样信息类 Alert 的背景、边框、标题图标与文字颜色。

> [!TIP]
> 这是 **TIP** 提示框，用于采样建议类 Alert 的配色与圆角。

> [!IMPORTANT]
> 这是 **IMPORTANT** 提示框，用于采样重要提醒类 Alert 的配色。

> [!WARNING]
> 这是 **WARNING** 提示框，用于采样警告类 Alert 的配色。

> [!CAUTION]
> 这是 **CAUTION** 提示框，用于采样危险/警示类 Alert 的配色。



> [!TIP]
>
> 这是提示

## 列表与任务列表

- 无序列表第一项，包含 `code` 与 **粗体**
  - 嵌套无序列表子项 A
  - 嵌套无序列表子项 B
- 无序列表第二项

1. 有序列表第一项
2. 有序列表第二项
   1. 嵌套有序列表子项

- [x] 已完成的任务项（Checked）
- [ ] 未完成的任务项（Unchecked）

## 表格（Table）

| 元素类型   | 说明                    | 示例代码            |  状态  |
| :----- | :-------------------- | :-------------- | :--: |
| 标题层级   | 覆盖 `h1` 至 `h6` 的字号与间距 | `# Title`       |  正常  |
| 代码块    | 含圆角、背景色与语法高亮          | `const x = 42;` |  正常  |
| 提示卡片   | GitHub 风格五种 Alert     | `> [!TIP]`      |  正常  |
| 斑马纹/边框 | 表头背景、单元格边框与对齐         | `| a | b |`     |  正常  |

## 代码块与语法高亮（Code Blocks）

```python
# Python 语法高亮采样：注释、关键字、装饰器、类型、字符串、数字
from dataclasses import dataclass
from typing import Optional

@dataclass
class ThemeToken:
    name: str
    hex_value: str
    opacity: float = 1.0

def resolve_color(token: Optional[ThemeToken], fallback: str = "#1f1f1f") -> str:
    """解析并返回最终颜色值"""
    if token is None or not token.hex_value.startswith("#"):
        return fallback
    return f"{token.hex_value} /* {token.name} ({token.opacity}) */"
```

```typescript
// TypeScript / JS 语法高亮采样
interface ThemeSpec {
  readonly mode: 'light' | 'dark';
  fontSize: number;
  accent?: string;
}

export async function loadTheme(spec: ThemeSpec): Promise<boolean> {
  const regex = /^#[0-9a-fA-F]{6}$/;
  const valid = spec.accent ? regex.test(spec.accent) : true;
  console.log(`Loaded ${spec.mode} theme:`, valid, spec.fontSize + 2);
  return valid;
}
```

```json
{
  "name": "antigravity-theme",
  "version": "1.0.0",
  "dark": false,
  "tokens": ["#ffffff", "#1f1f1f", 14, true, null]
}
```

## 数学公式与行内细节

行内公式示例：$E = mc^2$ 与 $\alpha + \beta = \gamma$。

$$
\text{ContrastRatio}(L_1, L_2) = \frac{L_1 + 0.05}{L_2 + 0.05}
$$
