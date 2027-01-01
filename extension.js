const vscode = require("vscode");
const { exec } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const PLATFORM = os.platform();
const CONFIG_NS = "Markdown-Open-Typora-Obsidian";

const PLACEHOLDERS = {
  typoraPath:
    PLATFORM === "darwin"
      ? "例如 /Applications/Typora.app/Contents/MacOS/Typora"
      : PLATFORM === "win32"
        ? "例如 C:\\Program Files\\Typora\\Typora.exe"
        : "例如 /usr/bin/typora",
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

function obsidianConfigDir() {
  if (PLATFORM === "win32") {
    return path.join(
      process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
      "obsidian",
    );
  }
  if (PLATFORM === "darwin") {
    return path.join(os.homedir(), "Library", "Application Support", "obsidian");
  }
  return path.join(
    process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"),
    "obsidian",
  );
}

function readVaultRegistry() {
  try {
    const raw = fs.readFileSync(
      path.join(obsidianConfigDir(), "obsidian.json"),
      "utf8",
    );
    const data = JSON.parse(raw);
    const vaults = data && data.vaults ? Object.values(data.vaults) : [];
    return vaults
      .filter((v) => v && typeof v.path === "string")
      .map((v) => ({
        name: path.basename(v.path.replace(/[\\/]+$/, "")),
        open: !!v.open,
      }));
  } catch (err) {
    return [];
  }
}

// Obsidian routes an incoming obsidian:// link by `path` (vault containing
// that file) or, when there is no `path`, by `vault`. A file outside every
// vault has no containing vault, so the link must carry `vault` and put the
// file in `file` instead of `path`.
function detectVaultName(filePath) {
  const configured = vscode.workspace
    .getConfiguration(CONFIG_NS)
    .get("obsidianVaultName", "")
    .trim();
  if (configured) return configured;

  // File inside a vault: the nearest ancestor that has a .obsidian folder.
  let dir = path.dirname(filePath);
  for (;;) {
    try {
      if (fs.existsSync(path.join(dir, ".obsidian"))) return path.basename(dir);
    } catch (err) {
      // ignore and keep walking up
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  // File outside every vault: fall back to the vault registry, but only
  // when it is unambiguous (one vault, or one currently open vault).
  const vaults = readVaultRegistry();
  if (vaults.length === 1) return vaults[0].name;
  const open = vaults.filter((v) => v.open);
  if (open.length === 1) return open[0].name;
  return "";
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

  // Let Obsidian read the latest saved content, otherwise the line passed
  // below could point at a different place than what is on disk.
  if (editor.document.isDirty) {
    try {
      await editor.document.save();
    } catch (saveErr) {
      vscode.window.showWarningMessage(`保存失败，光标位置可能不准: ${saveErr.message}`);
    }
  }

  // Send the absolute path plus the 1-based cursor. The paired Obsidian
  // plugin decides whether the file is inside the vault or outside it:
  // inside it opens the indexed note, outside it opens Obsidian's external
  // file view. `vault` is what lets Obsidian route the link to the right
  // vault window; the path itself goes in `file` because Obsidian treats
  // `path` as "the file must live in some vault".
  const vaultName = detectVaultName(filePath);
  const cursor = editor.selection.active;
  let uri = "obsidian://open-in-vscode?";
  if (vaultName) uri += `vault=${encodeURIComponent(vaultName)}&`;
  uri +=
    `file=${encodeURIComponent(filePath)}` +
    `&line=${cursor.line + 1}&col=${cursor.character + 1}`;

  let opened = false;
  try {
    opened = await vscode.env.openExternal(vscode.Uri.parse(uri));
  } catch (err) {
    opened = false;
  }
  if (opened) return;

  vscode.window.showErrorMessage(
    "无法唤起 Obsidian：请确认已安装 Obsidian，并在 Obsidian 中安装并启用 open-in-vscode 插件（2.3.0 及以上）。",
  );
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

  context.subscriptions.push(
    openTyporaCmd,
    openObsidianCmd,
    setTyporaPathCmd,
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
