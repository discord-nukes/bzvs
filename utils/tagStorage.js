const fs = require('fs');
const path = require('path');

const TAGS_FILE = path.join(__dirname, '..', 'data', 'tags.json');
const WARNINGS_FILE = path.join(__dirname, '..', 'data', 'warnings.json');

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

// ---- Tags ----
// Structure: { [guildId]: { [tagNameLowercase]: { name, content, createdBy, createdAt } } }

function getGuildTags(guildId) {
  const all = loadJson(TAGS_FILE);
  return all[guildId] || {};
}

function addTag(guildId, name, content, createdBy) {
  const all = loadJson(TAGS_FILE);
  if (!all[guildId]) all[guildId] = {};
  const key = name.toLowerCase();
  const isUpdate = Boolean(all[guildId][key]);
  all[guildId][key] = {
    name,
    content,
    createdBy,
    createdAt: new Date().toISOString(),
  };
  saveJson(TAGS_FILE, all);
  return isUpdate;
}

function getTag(guildId, name) {
  const tags = getGuildTags(guildId);
  return tags[name.toLowerCase()] || null;
}

function deleteTag(guildId, name) {
  const all = loadJson(TAGS_FILE);
  const key = name.toLowerCase();
  if (!all[guildId] || !all[guildId][key]) return false;
  delete all[guildId][key];
  saveJson(TAGS_FILE, all);
  return true;
}

function searchTags(guildId, query) {
  const tags = getGuildTags(guildId);
  const q = query.toLowerCase();
  return Object.values(tags).filter(
    (tag) =>
      tag.name.toLowerCase().includes(q) || tag.content.toLowerCase().includes(q)
  );
}

function listTags(guildId) {
  const tags = getGuildTags(guildId);
  return Object.values(tags);
}

// ---- Warnings ----
// Structure: { [guildId]: { [userId]: [{ reason, moderator, timestamp }] } }

function addWarning(guildId, userId, reason, moderator) {
  const all = loadJson(WARNINGS_FILE);
  if (!all[guildId]) all[guildId] = {};
  if (!all[guildId][userId]) all[guildId][userId] = [];
  all[guildId][userId].push({
    reason,
    moderator,
    timestamp: new Date().toISOString(),
  });
  saveJson(WARNINGS_FILE, all);
  return all[guildId][userId].length;
}

function getWarnings(guildId, userId) {
  const all = loadJson(WARNINGS_FILE);
  return (all[guildId] && all[guildId][userId]) || [];
}

module.exports = {
  addTag,
  getTag,
  deleteTag,
  searchTags,
  listTags,
  addWarning,
  getWarnings,
};
