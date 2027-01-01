搭配使用 [obsidian-open-in-vscode](https://github.com/steelan9199/obsidian-open-in-vscode)

# Markdown-Open-Typora-Obsidian

在 VS Code 侧边栏一键用 Typora 或 Obsidian 打开当前 Markdown 文件。

## 功能

- 左侧活动栏增加快捷按钮
- 支持 **Typora** 打开当前 `.md` 文件
- 支持 **Obsidian** 打开当前 `.md` 文件
  - 光标所在的行和列一起带过去，在 Obsidian 里落到同一位置
  - 自动在 Vault 内创建 `external-notes-temp/` 目录
  - 通过软链接（回退复制）将外部文件映射到 Vault 内
- 跨平台：macOS / Windows / Linux

## 使用

1. 安装后左侧活动栏出现 Markdown-Open-Typora-Obsidian 图标
2. 打开一个 `.md` 文件
3. 点击「用 Typora 打开」或「用 Obsidian 打开」
4. 首次使用需配置对应应用的路径（Typora 填可执行文件；Obsidian 填 Vault 根目录）

用 Obsidian 打开时，扩展会：

1. 如果有未保存的修改，先保存当前文件
2. 笔记本来就在 Vault 里：不建软链，直接用它在库内的相对路径；笔记在 Vault 外：在 `external-notes-temp/` 里建立指向它的软链接（失败则复制）
3. 通过 `obsidian://open-in-vscode?vault=<库名>&file=<相对路径>&line=<行>&col=<列>` 唤起 Obsidian

最后一步由 Obsidian 侧的 [obsidian-open-in-vscode](https://github.com/steelan9199/obsidian-open-in-vscode) 插件（2.2.0 及以上，需在库中启用）接收：打开对应笔记、切到编辑视图并把光标放到同一行同一列。没装这个插件时，URI 不会被处理，Obsidian 不会有反应。

## 配置

| 配置项                                            | 说明                                                        | 例子                         |
| ------------------------------------------------- | ----------------------------------------------------------- | ---------------------------- |
| `Markdown-Open-Typora-Obsidian.typoraPath`        | Typora 可执行文件路径                                       | D:\xxx\Typora\Typora.exe     |
| `Markdown-Open-Typora-Obsidian.obsidianPath`      | 可选，仅回退用。系统打不开 `obsidian://` 时改为直接启动它   | D:\xxx\Obsidian\Obsidian.exe |
| `Markdown-Open-Typora-Obsidian.obsidianVaultPath` | Obsidian Vault 根目录路径                                   | F:\xxx\obsidian-data-master  |

## 许可证

MIT
