// Sohbet geçmişi ve notlar telefonda, SQLite içinde kalır.
import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("asistan.db");
db.execSync(`
  CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT, content TEXT, at INTEGER);
  CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT, at INTEGER);
`);

export const saveMessage = (role, content) =>
  db.runSync("INSERT INTO messages (role, content, at) VALUES (?, ?, ?)", role, content, Date.now());
export const recentMessages = (n = 12) =>
  db.getAllSync("SELECT role, content FROM messages ORDER BY id DESC LIMIT ?", n).reverse();
export const addNote = (text) =>
  db.runSync("INSERT INTO notes (text, at) VALUES (?, ?)", text, Date.now());
export const listNotes = () => db.getAllSync("SELECT text FROM notes ORDER BY id DESC LIMIT 20");
