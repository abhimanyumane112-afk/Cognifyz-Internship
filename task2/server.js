// Cognifyz Task 2 - Inline styles, client-side validation, server-side validation, temporary storage
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));

const users = []; // temporary server-side storage (lost on restart)
let nextId = 1;

const COURSES = ['Python Full Stack', 'Web Development', 'Data Science'];

// Server-side validation: never trust the browser
function validate(body) {
  const errors = [];
  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const phone = (body.phone || '').trim();
  const age = Number(body.age);
  const course = body.course;

  if (name.length < 2 || name.length > 50) errors.push('Name must be 2 to 50 characters.');
  if (!/^[A-Za-z ]+$/.test(name)) errors.push('Name can contain only letters and spaces.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Enter a valid email address.');
  if (!/^[6-9]\d{9}$/.test(phone)) errors.push('Phone must be a 10-digit Indian mobile number.');
  if (!Number.isInteger(age) || age < 16 || age > 100) errors.push('Age must be a whole number between 16 and 100.');
  if (!COURSES.includes(course)) errors.push('Please choose a valid course.');
  if (!body.terms) errors.push('You must accept the terms and conditions.');
  if (users.some((u) => u.email === email)) errors.push('This email is already registered.');

  return { errors, clean: { name, email, phone, age, course } };
}

app.get('/', (req, res) => {
  res.render('index', { errors: [], values: {}, success: null, courses: COURSES });
});

app.post('/register', (req, res) => {
  const { errors, clean } = validate(req.body);

  if (errors.length > 0) {
    return res.status(400).render('index', { errors, values: req.body, success: null, courses: COURSES });
  }

  users.push({ id: nextId++, ...clean, registeredAt: new Date().toLocaleString() });
  res.render('index', { errors: [], values: {}, success: `Welcome, ${clean.name}! You are registered.`, courses: COURSES });
});

app.get('/users', (req, res) => res.render('users', { users }));

app.post('/users/:id/delete', (req, res) => {
  const i = users.findIndex((u) => u.id === Number(req.params.id));
  if (i !== -1) users.splice(i, 1);
  res.redirect('/users');
});

app.use((req, res) => res.status(404).send('Page not found'));

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));