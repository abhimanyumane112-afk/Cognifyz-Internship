
var express = require('express');
var app = express();

app.use(express.json());          // read JSON sent by the browser
app.use(express.static('public')); // serve the frontend files

// Data is stored in an array (it is lost when the server restarts)
var students = [
  { id: 1, name: 'Rahul Patil', email: 'rahul@example.com', course: 'Python' },
  { id: 2, name: 'Sneha Joshi', email: 'sneha@example.com', course: 'Web Development' }
];
var nextId = 3;

// ---------- READ all ----------
// GET /api/students
app.get('/api/students', function (req, res) {
  res.json(students);
});

// ---------- READ one ----------
// GET /api/students/2
app.get('/api/students/:id', function (req, res) {
  var id = Number(req.params.id);
  var student = students.find(function (s) { return s.id === id; });

  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  res.json(student);
});

// ---------- CREATE ----------
// POST /api/students
app.post('/api/students', function (req, res) {
  var name = (req.body.name || '').trim();
  var email = (req.body.email || '').trim();
  var course = (req.body.course || '').trim();

  if (name === '' || email === '' || course === '') {
    return res.status(400).json({ error: 'Name, email and course are required' });
  }

  var student = { id: nextId, name: name, email: email, course: course };
  nextId++;
  students.push(student);

  res.status(201).json(student);
});

// ---------- UPDATE ----------
// PUT /api/students/2
app.put('/api/students/:id', function (req, res) {
  var id = Number(req.params.id);
  var student = students.find(function (s) { return s.id === id; });

  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  var name = (req.body.name || '').trim();
  var email = (req.body.email || '').trim();
  var course = (req.body.course || '').trim();

  if (name === '' || email === '' || course === '') {
    return res.status(400).json({ error: 'Name, email and course are required' });
  }

  student.name = name;
  student.email = email;
  student.course = course;

  res.json(student);
});

// ---------- DELETE ----------
// DELETE /api/students/2
app.delete('/api/students/:id', function (req, res) {
  var id = Number(req.params.id);
  var index = students.findIndex(function (s) { return s.id === id; });

  if (index === -1) {
    return res.status(404).json({ error: 'Student not found' });
  }

  students.splice(index, 1);
  res.json({ message: 'Student deleted' });
});

app.listen(3000, function () {
  console.log('Server running at http://localhost:3000');
});