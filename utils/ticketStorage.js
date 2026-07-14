const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, '..', 'data', 'ticketConfig.json');
const TICKETS_FILE = path.join(__dirname, '..', 'data', 'tickets.json');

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

// ---- Per-guild config ----
// { [guildId]: { supportRoleId, categoryId, transcriptChannelId, counter } }

function setConfig(guildId, updates) {
  const all = loadJson(CONFIG_FILE);
  const existing = all[guildId] || { counter: 0 };
  all[guildId] = { ...existing, ...updates };
  saveJson(CONFIG_FILE, all);
  return all[guildId];
}

function getConfig(guildId) {
  const all = loadJson(CONFIG_FILE);
  return all[guildId] || null;
}

function nextTicketNumber(guildId) {
  const all = loadJson(CONFIG_FILE);
  const existing = all[guildId] || { counter: 0 };
  existing.counter = (existing.counter || 0) + 1;
  all[guildId] = existing;
  saveJson(CONFIG_FILE, all);
  return existing.counter;
}

// ---- Active tickets ----
// { [channelId]: { guildId, userId, claimedBy, ticketNumber, createdAt } }

function createTicket(channelId, data) {
  const all = loadJson(TICKETS_FILE);
  all[channelId] = { ...data, createdAt: new Date().toISOString() };
  saveJson(TICKETS_FILE, all);
  return all[channelId];
}

function getTicket(channelId) {
  const all = loadJson(TICKETS_FILE);
  return all[channelId] || null;
}

function updateTicket(channelId, updates) {
  const all = loadJson(TICKETS_FILE);
  if (!all[channelId]) return null;
  all[channelId] = { ...all[channelId], ...updates };
  saveJson(TICKETS_FILE, all);
  return all[channelId];
}

function deleteTicket(channelId) {
  const all = loadJson(TICKETS_FILE);
  if (!all[channelId]) return false;
  delete all[channelId];
  saveJson(TICKETS_FILE, all);
  return true;
}

module.exports = {
  setConfig,
  getConfig,
  nextTicketNumber,
  createTicket,
  getTicket,
  updateTicket,
  deleteTicket,
};
