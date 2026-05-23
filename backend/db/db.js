const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const { DATA_DIR, DB_PATH } = require('../config/paths');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('SQLite connect error:', err.message);
  } else {
    if (process.env.NODE_ENV !== 'test') {
      console.log('Connected to SQLite:', DB_PATH);
    }
  }
});

module.exports = db;