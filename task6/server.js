var express = require('express');
var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var db = require('./database');

var app = express();
var SECRET = 'change-this-secret-key';   // used to sign the login tokens

app.use(express.json());
app.use(express.static('public'));


app.post('/api/register', function (req, res) {
  var name = (req.body.name || '').trim();
  var email = (req.body.email || '').trim().toLowerCase();
  var password = req.body.password || '';

  if (name === '' || email === '' || password === '') {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  // is this email already used?
  var existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  // never save the real password, save the hash
  var hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hash);

  res.status(201).json({ message: 'Registered successfully. Please login.' });
});


app.post('/api/login', function (req, res) {
  var email = (req.body.email || '').trim().toLowerCase();
  var password = req.body.password || '';

  var user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  // same message for both cases, so attackers cannot find which emails exist
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }

  // make a token that is valid for 2 hours
  var token = jwt.sign({ id: user.id, name: user.name }, SECRET, { expiresIn: '2h' });
  res.json({ token: token, name: user.name });
});


function checkLogin(req, res, next) {
  var header = req.headers.authorization;   // looks like: Bearer <token>

  if (!header) {
    return res.status(401).json({ error: 'Please login first' });
  }

  var token = header.split(' ')[1];

  try {
    req.user = jwt.verify(token, SECRET);   // gives { id, name }
    next();                                 // allowed, go to the route
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}



app.get('/api/notes', checkLogin, function (req, res) {
  var notes = db.prepare('SELECT id, title, content FROM notes WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  res.json(notes);
});


app.post('/api/notes', checkLogin, function (req, res) {
  var title = (req.body.title || '').trim();
  var content = (req.body.content || '').trim();

  if (title === '') {
    return res.status(400).json({ error: 'Title is required' });
  }

  var result = db.prepare('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)').run(req.user.id, title, content);
  res.status(201).json({ id: result.lastInsertRowid, title: title, content: content });
});


app.put('/api/notes/:id', checkLogin, function (req, res) {
  var note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);

  if (!note) {
    return res.status(404).json({ error: 'Note not found' });
  }
  
  if (note.user_id !== req.user.id) {
    return res.status(403).json({ error: 'This note is not yours' });
  }

  var title = (req.body.title || '').trim();
  var content = (req.body.content || '').trim();
  if (title === '') {
    return res.status(400).json({ error: 'Title is required' });
  }

  db.prepare('UPDATE notes SET title = ?, content = ? WHERE id = ?').run(title, content, note.id);
  res.json({ id: note.id, title: title, content: content });
});


app.delete('/api/notes/:id', checkLogin, function (req, res) {
  var note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);

  if (!note) {
    return res.status(404).json({ error: 'Note not found' });
  }

  if (note.user_id !== req.user.id) {
    return res.status(403).json({ error: 'This note is not yours' });
  }

  db.prepare('DELETE FROM notes WHERE id = ?').run(note.id);
  res.json({ message: 'Note deleted' });
});


app.listen(3000, function () {
  console.log('Server running at http://localhost:3000');
});