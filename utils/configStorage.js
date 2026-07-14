const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, '..', 'data', 'welcomeConfig.json');

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return raw.trim() ? JSON.parse(raw) : {};
  } catch (err) {
    console.error(`Failed to read ${filePath}:`, err);
    return {};
  }
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// Structure: { [guildId]: { roleId, channelId, message, enabled } }

function setWelcomeConfig(guildId, { roleId, channelId, message }) {
  const all = loadJson(CONFIG_FILE);
  const existing = all[guildId] || {};
  all[guildId] = {
    roleId: roleId !== undefined ? roleId : existing.roleId || null,
    channelId: channelId !== undefined ? channelId : existing.channelId || null,
    message: message !== undefined ? message : existing.message || 'Welcome {user} to {server}! 🎉',
    enabled: true,
  };
  saveJson(CONFIG_FILE, all);
  return all[guildId];
}

function getWelcomeConfig(guildId) {
  const all = loadJson(CONFIG_FILE);
  return all[guildId] || null;
}

function disableWelcome(guildId) {
  const all = loadJson(CONFIG_FILE);
  if (!all[guildId]) return false;
  all[guildId].enabled = false;
  saveJson(CONFIG_FILE, all);
  return true;
}

function enableWelcome(guildId) {
  const all = loadJson(CONFIG_FILE);
  if (!all[guildId]) return false;
  all[guildId].enabled = true;
  saveJson(CONFIG_FILE, all);
  return true;
}

module.exports = {
  setWelcomeConfig,
  getWelcomeConfig,
  disableWelcome,
  enableWelcome,
};
