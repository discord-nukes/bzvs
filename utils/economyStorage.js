const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'economy.json');

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ users: {} }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function getUser(data, userId) {
  if (!data.users[userId]) {
    data.users[userId] = {
      balance: 500,
      bank: 0,
      lastWork: 0,
      lastRob: 0,
      lastHeist: 0,
    };
  }
  return data.users[userId];
}

module.exports = { loadData, saveData, getUser };
