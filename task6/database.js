var Database = require('better-sqlite3');

var db = new Database('notes.db');   

db.exec(
  'CREATE TABLE IF NOT EXISTS users (' +
  '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
  '  name TEXT NOT NULL,' +
  '  email TEXT NOT NULL UNIQUE,' +
  '  password TEXT NOT NULL' +
  ');' +
  'CREATE TABLE IF NOT EXISTS notes (' +
  '  id INTEGER PRIMARY KEY AUTOINCREMENT,' +
  '  user_id INTEGER NOT NULL,' +
  '  title TEXT NOT NULL,' +
  '  content TEXT,' +
  '  FOREIGN KEY (user_id) REFERENCES users(id)' +
  ');'
);

module.exports = db;