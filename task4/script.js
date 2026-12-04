// ===================================
// PART 1: CLIENT-SIDE ROUTING
// ===================================

function showPage() {
  // get the part after # in the URL, for example #signup -> signup
  var name = location.hash.replace('#', '');
  if (name === '') {
    name = 'home';
  }

  // hide all pages
  var pages = document.querySelectorAll('.page');
  for (var i = 0; i < pages.length; i++) {
    pages[i].style.display = 'none';
  }

  // show the selected page (go to home if the name is wrong)
  var current = document.getElementById(name);
  if (current) {
    current.style.display = 'block';
  } else {
    document.getElementById('home').style.display = 'block';
  }
}

window.addEventListener('hashchange', showPage);
showPage();


// ===================================
// PART 2: SIGN UP FORM VALIDATION
// ===================================

var passwordInput = document.getElementById('password');

// Count how many password rules are passed (maximum 5)
function getScore(p) {
  var score = 0;
  if (p.length >= 8) score++;
  if (/[a-z]/.test(p)) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return score;
}

// Update the strength bar while the user types
passwordInput.addEventListener('input', function () {
  var score = getScore(passwordInput.value);
  var bar = document.getElementById('strengthBar');
  var text = document.getElementById('strengthText');

  bar.style.width = (score * 20) + '%';

  if (passwordInput.value === '') {
    text.textContent = '';
  } else if (score <= 2) {
    bar.style.backgroundColor = 'red';
    text.textContent = 'Weak';
  } else if (score <= 4) {
    bar.style.backgroundColor = 'orange';
    text.textContent = 'Medium';
  } else {
    bar.style.backgroundColor = 'green';
    text.textContent = 'Strong';
  }
});

// Check everything when the form is submitted
document.getElementById('signupForm').addEventListener('submit', function (event) {
  event.preventDefault();   // stop the page from reloading

  var username = document.getElementById('username').value.trim();
  var email = document.getElementById('email').value.trim();
  var password = passwordInput.value;
  var confirm = document.getElementById('confirm').value;
  var valid = true;

  // clear old messages
  document.getElementById('usernameError').textContent = '';
  document.getElementById('emailError').textContent = '';
  document.getElementById('passwordError').textContent = '';
  document.getElementById('confirmError').textContent = '';
  document.getElementById('successMessage').textContent = '';

  // username: 3 to 15 letters, numbers or underscore
  if (!/^[A-Za-z0-9_]{3,15}$/.test(username)) {
    document.getElementById('usernameError').textContent = 'Username must be 3-15 letters, numbers or underscore';
    valid = false;
  }

  // email
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.getElementById('emailError').textContent = 'Enter a valid email';
    valid = false;
  }

  // password must pass all 5 rules
  if (getScore(password) < 5) {
    document.getElementById('passwordError').textContent = 'Use 8+ characters with small, capital, number and symbol';
    valid = false;
  }

  // confirm password
  if (confirm !== password || confirm === '') {
    document.getElementById('confirmError').textContent = 'Passwords do not match';
    valid = false;
  }

  if (valid) {
    document.getElementById('successMessage').textContent = 'Registration successful!';
    document.getElementById('signupForm').reset();
    document.getElementById('strengthBar').style.width = '0';
    document.getElementById('strengthText').textContent = '';
  }
});


// ===================================
// PART 3: DYNAMIC TASK LIST (DOM)
// ===================================

var tasks = [];   // each task looks like { text: 'Study', done: false }

function showTasks() {
  var list = document.getElementById('taskList');
  list.innerHTML = '';   // remove old items, then draw again

  tasks.forEach(function (task, index) {
    var li = document.createElement('li');
    if (task.done) {
      li.className = 'done';
    }

    var span = document.createElement('span');
    span.textContent = task.text;

    var doneBtn = document.createElement('button');
    doneBtn.textContent = task.done ? 'Undo' : 'Done';
    doneBtn.addEventListener('click', function () {
      task.done = !task.done;
      showTasks();
    });

    var deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', function () {
      tasks.splice(index, 1);
      showTasks();
    });

    li.appendChild(span);
    li.appendChild(doneBtn);
    li.appendChild(deleteBtn);
    list.appendChild(li);
  });

  // show how many tasks are left
  var left = 0;
  tasks.forEach(function (t) {
    if (!t.done) left++;
  });
  document.getElementById('taskCount').textContent = left + ' task(s) left';
}

document.getElementById('addBtn').addEventListener('click', function () {
  var input = document.getElementById('taskInput');
  var text = input.value.trim();

  if (text === '') {
    document.getElementById('taskError').textContent = 'Please enter a task';
    return;
  }

  document.getElementById('taskError').textContent = '';
  tasks.push({ text: text, done: false });
  input.value = '';
  showTasks();
});

showTasks();