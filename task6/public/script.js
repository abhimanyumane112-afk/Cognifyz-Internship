// Frontend for Task 6: login, register and notes

var authSection = document.getElementById('authSection');
var notesSection = document.getElementById('notesSection');
var isRegister = false;   // false = login mode, true = register mode


// ---------- Show the correct part of the page ----------
function showPage() {
  var token = localStorage.getItem('token');

  if (token) {
    authSection.style.display = 'none';
    notesSection.style.display = 'block';
    document.getElementById('userName').textContent = localStorage.getItem('userName');
    loadNotes();
  } else {
    authSection.style.display = 'block';
    notesSection.style.display = 'none';
  }
}

// Every request to a protected route must send the token
function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  };
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  showPage();
}


// ---------- Switch between Login and Register ----------
document.getElementById('switchLink').addEventListener('click', function (event) {
  event.preventDefault();
  isRegister = !isRegister;

  document.getElementById('authTitle').textContent = isRegister ? 'Register' : 'Login';
  document.getElementById('authBtn').textContent = isRegister ? 'Register' : 'Login';
  document.getElementById('nameRow').style.display = isRegister ? 'block' : 'none';
  this.textContent = isRegister ? 'Already have an account? Login' : 'New user? Register here';
  document.getElementById('authMessage').textContent = '';
});
document.getElementById('nameRow').style.display = 'none';


// ---------- Login or Register ----------
document.getElementById('authForm').addEventListener('submit', function (event) {
  event.preventDefault();

  var message = document.getElementById('authMessage');
  var url = isRegister ? '/api/register' : '/api/login';
  var data = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    password: document.getElementById('password').value
  };

  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(function (response) {
      return response.json().then(function (body) {
        return { ok: response.ok, body: body };
      });
    })
    .then(function (result) {
      if (!result.ok) {
        message.textContent = result.body.error;
        return;
      }

      if (isRegister) {
        // registered, now switch to the login form
        document.getElementById('switchLink').click();
        message.textContent = result.body.message;
      } else {
        // logged in, save the token in the browser
        localStorage.setItem('token', result.body.token);
        localStorage.setItem('userName', result.body.name);
        document.getElementById('authForm').reset();
        showPage();
      }
    });
});


// ---------- Load my notes ----------
function loadNotes() {
  fetch('/api/notes', { headers: authHeaders() })
    .then(function (response) {
      if (response.status === 401) {   // token expired or wrong
        logout();
        return null;
      }
      return response.json();
    })
    .then(function (notes) {
      if (!notes) return;

      var list = document.getElementById('notesList');
      list.innerHTML = '';

      if (notes.length === 0) {
        list.textContent = 'No notes yet.';
        return;
      }

      notes.forEach(function (note) {
        var div = document.createElement('div');
        div.className = 'note';

        var title = document.createElement('h3');
        title.textContent = note.title;

        var content = document.createElement('p');
        content.textContent = note.content;

        var editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'small';
        editBtn.addEventListener('click', function () {
          document.getElementById('noteId').value = note.id;
          document.getElementById('title').value = note.title;
          document.getElementById('content').value = note.content;
          document.getElementById('noteBtn').textContent = 'Update Note';
        });

        var deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'small red';
        deleteBtn.addEventListener('click', function () {
          if (!confirm('Delete this note?')) return;
          fetch('/api/notes/' + note.id, { method: 'DELETE', headers: authHeaders() })
            .then(function () { loadNotes(); });
        });

        div.appendChild(title);
        div.appendChild(content);
        div.appendChild(editBtn);
        div.appendChild(deleteBtn);
        list.appendChild(div);
      });
    });
}


// ---------- Add or update a note ----------
document.getElementById('noteForm').addEventListener('submit', function (event) {
  event.preventDefault();

  var id = document.getElementById('noteId').value;
  var url = '/api/notes';
  var method = 'POST';
  if (id !== '') {
    url = '/api/notes/' + id;
    method = 'PUT';
  }

  fetch(url, {
    method: method,
    headers: authHeaders(),
    body: JSON.stringify({
      title: document.getElementById('title').value,
      content: document.getElementById('content').value
    })
  })
    .then(function (response) {
      return response.json().then(function (body) {
        return { ok: response.ok, body: body };
      });
    })
    .then(function (result) {
      if (!result.ok) {
        document.getElementById('noteMessage').textContent = result.body.error;
        return;
      }
      resetNoteForm();
      loadNotes();
    });
});

function resetNoteForm() {
  document.getElementById('noteForm').reset();
  document.getElementById('noteId').value = '';
  document.getElementById('noteBtn').textContent = 'Add Note';
  document.getElementById('noteMessage').textContent = '';
}

document.getElementById('cancelBtn').addEventListener('click', resetNoteForm);
document.getElementById('logoutBtn').addEventListener('click', logout);

showPage();