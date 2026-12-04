var form = document.getElementById('studentForm');
var tableBody = document.getElementById('tableBody');
var message = document.getElementById('message');

// ---------- Get all students and show them in the table ----------
function loadStudents() {
  fetch('/api/students')
    .then(function (response) { return response.json(); })
    .then(function (students) {
      tableBody.innerHTML = '';

      students.forEach(function (student) {
        var row = document.createElement('tr');

        row.innerHTML =
          '<td>' + student.id + '</td>' +
          '<td></td><td></td><td></td><td></td>';

        // textContent is used so that typed text can never run as HTML
        row.children[1].textContent = student.name;
        row.children[2].textContent = student.email;
        row.children[3].textContent = student.course;

        var editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.className = 'small';
        editBtn.addEventListener('click', function () {
          startEdit(student);
        });

        var deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'small red';
        deleteBtn.addEventListener('click', function () {
          deleteStudent(student.id);
        });

        row.children[4].appendChild(editBtn);
        row.children[4].appendChild(deleteBtn);
        tableBody.appendChild(row);
      });
    });
}

// ---------- Add a new student or update an old one ----------
form.addEventListener('submit', function (event) {
  event.preventDefault();

  var id = document.getElementById('studentId').value;
  var data = {
    name: document.getElementById('name').value,
    email: document.getElementById('email').value,
    course: document.getElementById('course').value
  };

  // if id is filled we are editing (PUT), otherwise we are adding (POST)
  var url = '/api/students';
  var method = 'POST';
  if (id !== '') {
    url = '/api/students/' + id;
    method = 'PUT';
  }

  fetch(url, {
    method: method,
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
        message.textContent = result.body.error;   // show the error from the server
        return;
      }
      resetForm();
      loadStudents();
    });
});

// ---------- Put the student's data into the form for editing ----------
function startEdit(student) {
  document.getElementById('studentId').value = student.id;
  document.getElementById('name').value = student.name;
  document.getElementById('email').value = student.email;
  document.getElementById('course').value = student.course;
  document.getElementById('saveBtn').textContent = 'Update Student';
  message.textContent = '';
  window.scrollTo(0, 0);
}

// ---------- Delete ----------
function deleteStudent(id) {
  if (!confirm('Delete this student?')) {
    return;
  }

  fetch('/api/students/' + id, { method: 'DELETE' })
    .then(function () {
      loadStudents();
    });
}

// ---------- Clear the form ----------
function resetForm() {
  form.reset();
  document.getElementById('studentId').value = '';
  document.getElementById('saveBtn').textContent = 'Add Student';
  message.textContent = '';
}

document.getElementById('cancelBtn').addEventListener('click', resetForm);

loadStudents();