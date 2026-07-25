const fs = require('fs');
const path = require('path');

const LINKS_FILE = path.join(__dirname, '..', 'data', 'lastfm_links.json');

function loadLastfmLinks() {
  if (!fs.existsSync(LINKS_FILE)) {
    fs.writeFileSync(LINKS_FILE, JSON.stringify({}, null, 2));
  }
  return JSON.parse(fs.readFileSync(LINKS_FILE, 'utf8'));
}

function saveLastfmLinks(data) {
  fs.writeFileSync(LINKS_FILE, JSON.stringify(data, null, 2));
}

module.exports = { loadLastfmLinks, saveLastfmLinks };
