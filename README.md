搭配使用 [obsidian-open-in-vscode](https://github.com/steelan9199/obsidian-open-in-vscode)

# Markdown-Open-Typora-Obsidian

在 VS Code 侧边栏一键用 Typora 或 Obsidian 打开当前 Markdown 文件。

## 功能

- 左侧活动栏增加快捷按钮
- 支持 **Typora** 打开当前 `.md` 文件
- 支持 **Obsidian** 打开当前 `.md` 文件
  - 光标所在的行和列一起带过去，在 Obsidian 里落到同一位置
  - 文件在库内、库外都支持：库内打开原笔记，库外由 Obsidian 直接作为外部文件打开
- 跨平台：macOS / Windows / Linux

## 使用

1. 安装后左侧活动栏出现 Markdown-Open-Typora-Obsidian 图标
2. 打开一个 `.md` 文件
3. 点击「用 Typora 打开」或「用 Obsidian 打开」
4. 首次使用 Typora 需配置可执行文件路径；Obsidian 不需要配置路径

用 Obsidian 打开时，扩展会：

1. 如果有未保存的修改，先保存当前文件
2. 确定要把链接交给哪个库：文件在某库内则自动用该库的 `.obsidian` 父目录；文件在库外则读 Obsidian 的库注册表（只有一个库或只有一个已打开的库时自动选中），也可用 `obsidianVaultName` 指定
3. 通过 `obsidian://open-in-vscode?vault=<库名>&file=<文件绝对路径>&line=<行>&col=<列>` 唤起 Obsidian

> 注意：文件路径放在 `file` 而不是 `path`。Obsidian 主进程收到 `obsidian://` 链接时，只要带 `path` 就只按「文件属于哪个库」来路由，库外文件会直接报 **Vault not found**；带 `vault` 才能把链接交给指定库窗口，再由插件处理库外路径。

最后一步由 Obsidian 侧的 [obsidian-open-in-vscode](https://github.com/steelan9199/obsidian-open-in-vscode) 插件（2.3.0 及以上，需在库中启用）接收：自行判断文件在库内还是库外，打开对应笔记、切到编辑视图并把光标放到同一行同一列。没装这个插件时，URI 不会被处理，Obsidian 不会有反应。

## 配置

| 配置项                                           | 说明                                                          | 例子                     |
| ------------------------------------------------ | ------------------------------------------------------------- | ------------------------ |
| `Markdown-Open-Typora-Obsidian.typoraPath`       | Typora 可执行文件路径                                         | D:\xxx\Typora\Typora.exe |
| `Markdown-Open-Typora-Obsidian.obsidianVaultName` | 可选，Obsidian 库名；留空自动探测，多库且文件在库外时建议填写 | 临时仓库                 |

## 许可证

MIT
