const vscode = require("vscode");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PLATFORM = os.platform();
const CONFIG_NS = "Markdown-Open-Typora-Obsidian";

function resolvePath(p) {
  if (p.startsWith("~/")) {
    return path.join(os.homedir(), p.slice(2));
  }
  return p;
}

const PLACEHOLDERS = {
  typoraPath:
    PLATFORM === "darwin"
      ? "例如 /Applications/Typora.app/Contents/MacOS/Typora"
      : PLATFORM === "win32"
        ? "例如 C:\\Program Files\\Typora\\Typora.exe"
        : "例如 /usr/bin/typora",
  obsidianPath:
    PLATFORM === "darwin"
      ? "例如 /Applications/Obsidian.app/Contents/MacOS/Obsidian"
      : PLATFORM === "win32"
        ? "例如 C:\\Users\\用户名\\AppData\\Local\\Obsidian\\Obsidian.exe"
        : "例如 /usr/bin/obsidian",
  vaultPath:
    PLATFORM === "darwin"
      ? "例如 /Users/用户名/Documents/my-vault"
      : PLATFORM === "win32"
        ? "例如 C:\\Users\\用户名\\Documents\\my-vault"
        : "例如 /home/用户名/Documents/my-vault",
};

async function openWithTypora() {
  const editor = vscode.window.activeTextEditor;

  if (!editor) {
    vscode.window.showWarningMessage("当前没有打开的文件");
    return;
  }

  const filePath = editor.document.uri.fsPath;

  if (!filePath.toLowerCase().endsWith(".md")) {
    vscode.window.showWarningMessage("当前打开的不是 Markdown (.md) 文件");
    return;
  }

  let exePath = vscode.workspace
    .getConfiguration(CONFIG_NS)
    .get("typoraPath", "");

  if (!exePath) {
    const choice = await vscode.window.showWarningMessage(
      "尚未配置 Typora 路径，是否现在设置？",
      "设置路径",
    );
    if (choice === "设置路径") {
      exePath = await promptForExePath("Typora", "typoraPath");
    }
    if (!exePath) {
      return;
    }
  }

  const cmd = `"${exePath}" "${filePath}"`;

  exec(cmd, (error) => {
    if (error) {
      vscode.window.showErrorMessage(`无法启动 Typora: ${error.message}`);
    }
  });
}

async function openWithObsidian() {
  const editor = vscode.window.activeTextEditor;

  if (!editor) {
    vscode.window.showWarningMessage("当前没有打开的文件");
    return;
  }

  const filePath = editor.document.uri.fsPath;

  if (!filePath.toLowerCase().endsWith(".md")) {
    vscode.window.showWarningMessage("当前打开的不是 Markdown (.md) 文件");
    return;
  }

  const config = vscode.workspace.getConfiguration(CONFIG_NS);

  let vaultPath = resolvePath(config.get("obsidianVaultPath", ""));
  if (!vaultPath) {
    const choice = await vscode.window.showWarningMessage(
      "尚未配置 Obsidian Vault 路径，是否现在设置？",
      "设置路径",
    );
    if (choice === "设置路径") {
      vaultPath = await promptForVaultPath();
    }
    if (!vaultPath) {
      return;
    }
  }

  // A note that already lives inside the vault needs no mapping: point
  // Obsidian at its own vault-relative path, which is already indexed there.
  const relativeToVault = path.relative(
    path.resolve(vaultPath),
    path.resolve(filePath),
  );
  const insideVault =
    relativeToVault.length > 0 &&
    !relativeToVault.startsWith("..") &&
    !path.isAbsolute(relativeToVault);

  let relativePath;
  if (insideVault) {
    relativePath = relativeToVault.split(path.sep).join("/");
  } else {
    const tempDir = path.join(vaultPath, "external-notes-temp");
    try {
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
    } catch (err) {
      vscode.window.showErrorMessage(
        `无法创建 external-notes-temp 目录: ${err.message}`,
      );
      return;
    }

    const fileName = path.basename(filePath);
    const linkPath = path.join(tempDir, fileName);

    try {
      if (fs.existsSync(linkPath)) {
        try {
          const stat = fs.lstatSync(linkPath);
          if (stat.isSymbolicLink()) {
            fs.unlinkSync(linkPath);
          } else {
            fs.rmSync(linkPath, { force: true });
          }
        } catch (e) {
          fs.rmSync(linkPath, { force: true });
        }
      }
    } catch (e) {
      vscode.window.showErrorMessage(`无法清理旧链接: ${e.message}`);
      return;
    }

    try {
      fs.symlinkSync(filePath, linkPath, "file");
    } catch (symlinkErr) {
      try {
        fs.copyFileSync(filePath, linkPath);
        const hint =
          PLATFORM === "win32"
            ? "（可能需要管理员权限或开启开发者模式），已改为复制文件到 vault"
            : "，已改为复制文件到 vault";
        vscode.window.showInformationMessage(`软链接创建失败${hint}`);
      } catch (copyErr) {
        vscode.window.showErrorMessage(
          `无法创建链接或复制文件: ${copyErr.message}`,
        );
        return;
      }
    }

    relativePath = `external-notes-temp/${fileName}`;
  }

  // Let Obsidian read the latest saved content, otherwise the line passed
  // below could point at a different place than what is on disk.
  if (editor.document.isDirty) {
    try {
      await editor.document.save();
    } catch (saveErr) {
      vscode.window.showWarningMessage(`保存失败，光标位置可能不准: ${saveErr.message}`);
    }
  }

  // Open through the paired Obsidian plugin (obsidian-open-in-vscode), which
  // handles this URI and puts the cursor on the matching line and column.
  const cursor = editor.selection.active;
  const uri =
    `obsidian://open-in-vscode?vault=${encodeURIComponent(path.basename(vaultPath))}` +
    `&file=${encodeURIComponent(relativePath)}` +
    `&line=${cursor.line + 1}&col=${cursor.character + 1}`;

  let opened = false;
  try {
    opened = await vscode.env.openExternal(vscode.Uri.parse(uri));
  } catch (err) {
    opened = false;
  }
  if (opened) return;

  // Fallback for machines where the URI protocol could not be launched:
  // start Obsidian directly through its command line entry point.
  const obsidianExe = config.get("obsidianPath", "");
  if (!obsidianExe) {
    vscode.window.showErrorMessage(
      "无法唤起 Obsidian：请确认已安装 Obsidian，并在 Obsidian 中启用 open-in-vscode 插件；或在设置里填写 Obsidian 可执行文件路径作为回退。",
    );
    return;
  }

  const cmd = `"${obsidianExe}" open path="${relativePath}"`;
  exec(cmd, { cwd: vaultPath }, (error) => {
    if (error) {
      vscode.window.showErrorMessage(`无法启动 Obsidian: ${error.message}`);
    }
  });
}

async function promptForExePath(appName, configKey) {
  const input = await vscode.window.showInputBox({
    prompt: `请输入 ${appName} 可执行文件的完整路径`,
    placeHolder: PLACEHOLDERS[configKey],
    validateInput: (value) => {
      if (!value.trim()) {
        return "路径不能为空";
      }
      return null;
    },
  });
  if (input) {
    await vscode.workspace
      .getConfiguration(CONFIG_NS)
      .update(configKey, input.trim(), true);
    return input.trim();
  }
  return null;
}

async function promptForVaultPath() {
  const input = await vscode.window.showInputBox({
    prompt: "请输入 Obsidian Vault 的根目录路径",
    placeHolder: PLACEHOLDERS.vaultPath,
    validateInput: (value) => {
      if (!value.trim()) {
        return "路径不能为空";
      }
      if (!fs.existsSync(resolvePath(value.trim()))) {
        return "该路径不存在，请检查后重试";
      }
      return null;
    },
  });
  if (input) {
    const trimmed = input.trim();
    await vscode.workspace
      .getConfiguration(CONFIG_NS)
      .update("obsidianVaultPath", trimmed, true);
    return resolvePath(trimmed);
  }
  return null;
}

async function setExePath(appName, configKey) {
  const config = vscode.workspace.getConfiguration(CONFIG_NS);
  const currentPath = config.get(configKey, "");
  const input = await vscode.window.showInputBox({
    prompt: `请输入 ${appName} 可执行文件的完整路径`,
    placeHolder: PLACEHOLDERS[configKey],
    value: currentPath,
    validateInput: (value) => {
      if (!value.trim()) {
        return "路径不能为空";
      }
      return null;
    },
  });
  if (input) {
    await config.update(configKey, input.trim(), true);
    vscode.window.showInformationMessage(
      `${appName} 路径已设置为: ${input.trim()}`,
    );
  }
}

async function setVaultPath() {
  const config = vscode.workspace.getConfiguration(CONFIG_NS);
  const currentPath = config.get("obsidianVaultPath", "");
  const input = await vscode.window.showInputBox({
    prompt: "请输入 Obsidian Vault 的根目录路径",
    placeHolder: PLACEHOLDERS.vaultPath,
    value: currentPath,
    validateInput: (value) => {
      if (!value.trim()) {
        return "路径不能为空";
      }
      if (!fs.existsSync(resolvePath(value.trim()))) {
        return "该路径不存在，请检查后重试";
      }
      return null;
    },
  });
  if (input) {
    await config.update("obsidianVaultPath", input.trim(), true);
    vscode.window.showInformationMessage(
      `Obsidian Vault 路径已设置为: ${input.trim()}`,
    );
  }
}

function activate(context) {
  const openTyporaCmd = vscode.commands.registerCommand(
    "Markdown-Open-Typora-Obsidian.openInTypora",
    openWithTypora,
  );

  const openObsidianCmd = vscode.commands.registerCommand(
    "Markdown-Open-Typora-Obsidian.openInObsidian",
    openWithObsidian,
  );

  const setTyporaPathCmd = vscode.commands.registerCommand(
    "Markdown-Open-Typora-Obsidian.setTyporaPath",
    () => setExePath("Typora", "typoraPath"),
  );

  const setObsidianPathCmd = vscode.commands.registerCommand(
    "Markdown-Open-Typora-Obsidian.setObsidianPath",
    () => setExePath("Obsidian", "obsidianPath"),
  );

  const setObsidianVaultPathCmd = vscode.commands.registerCommand(
    "Markdown-Open-Typora-Obsidian.setObsidianVaultPath",
    setVaultPath,
  );

  context.subscriptions.push(
    openTyporaCmd,
    openObsidianCmd,
    setTyporaPathCmd,
    setObsidianPathCmd,
    setObsidianVaultPathCmd,
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
