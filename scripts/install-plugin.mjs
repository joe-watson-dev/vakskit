import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const srcPluginDir = path.join(repoRoot, 'plugin');
const mcpEntry = path.join(repoRoot, 'mcp', 'dist', 'index.js');
const iconSrc = path.join(repoRoot, 'public', 'icons', 'icon128.png');
const targetDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'vakskit');

if (!fs.existsSync(mcpEntry)) {
  console.error(`Missing built MCP server at ${mcpEntry}. Run "pnpm mcp:install && pnpm mcp:build" first.`);
  process.exit(1);
}

// Keep repo plugin/assets/logo.png synced too
const repoAssetsDir = path.join(srcPluginDir, 'assets');
fs.mkdirSync(repoAssetsDir, { recursive: true });
if (fs.existsSync(iconSrc)) {
  fs.copyFileSync(iconSrc, path.join(repoAssetsDir, 'logo.png'));
}

// Copy plugin bundle to ~/.gemini/config/plugins/vakskit
fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(srcPluginDir, targetDir, { recursive: true });

// Point local Antigravity install directly to the built local MCP binary
const localMcpConfig = {
  mcpServers: {
    vakskit: {
      command: 'node',
      args: [mcpEntry],
    },
  },
};
fs.writeFileSync(path.join(targetDir, 'mcp_config.json'), JSON.stringify(localMcpConfig, null, 2) + '\n', 'utf8');

console.log(`Installed VaksKit plugin to ${targetDir}`);
console.log(`MCP server entrypoint: node ${mcpEntry}`);
