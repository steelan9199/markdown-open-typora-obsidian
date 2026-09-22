搭配使用 [obsidian-open-in-vscode](https://github.com/steelan9199/obsidian-open-in-vscode)

# Markdown-Open-Typora-Obsidian

在 VS Code 侧边栏一键用 Typora 或 Obsidian 打开当前 Markdown 文件。

## 功能

- 左侧活动栏增加快捷按钮
- 支持 **Typora** 打开当前 `.md` 文件
- 支持 **Obsidian** 打开当前 `.md` 文件
  - 自动在 Vault 内创建 `external-notes-temp/` 目录
  - 通过软链接（回退复制）将外部文件映射到 Vault 内
- 跨平台：macOS / Windows / Linux

## 使用

1. 安装后左侧活动栏出现 Markdown-Open-Typora-Obsidian 图标
2. 打开一个 `.md` 文件
3. 点击「用 Typora 打开」或「用 Obsidian 打开」
4. 首次使用需配置对应应用的可执行路径

## 配置

| 配置项                                            | 说明                      | 例子                         |
| ------------------------------------------------- | ------------------------- | ---------------------------- |
| `Markdown-Open-Typora-Obsidian.typoraPath`        | Typora 可执行文件路径     | D:\xxx\Typora\Typora.exe     |
| `Markdown-Open-Typora-Obsidian.obsidianPath`      | Obsidian 可执行文件路径   | D:\xxx\Obsidian\Obsidian.exe |
| `Markdown-Open-Typora-Obsidian.obsidianVaultPath` | Obsidian Vault 根目录路径 | F:\xxx\obsidian-data-master  |

## 许可证

MIT
