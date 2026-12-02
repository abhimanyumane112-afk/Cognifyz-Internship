const express = require('express');
const path = require('path');
const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));

const submissions = [];

app.get('/', (req, res) => res.render('index'));

app.post('/submit', (req, res) => {
  const { name, email, age, course, message } = req.body;
  const entry = { name, email, age, course, message, time: new Date().toLocaleString() };
  submissions.push(entry);
  res.render('thankyou', { entry });
});

app.get('/submissions', (req, res) => res.render('submissions', { submissions }));

app.listen(3000, () => console.log('http://localhost:3000'));