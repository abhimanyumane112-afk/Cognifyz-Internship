// Frontend for Task 7

var limitInfo = document.getElementById('limitInfo');

// Show how many requests are left (the server sends this in a header)
function showLimit(response) {
  var left = response.headers.get('X-RateLimit-Remaining');
  if (left !== null) {
    limitInfo.textContent = 'Requests left this minute: ' + left;
  }
}

// One function to call our own server and return { ok, body }
function callApi(url) {
  return fetch(url).then(function (response) {
    showLimit(response);
    return response.json().then(function (body) {
      return { ok: response.ok, body: body };
    });
  });
}


// ---------- GitHub ----------
document.getElementById('githubBtn').addEventListener('click', function () {
  var username = document.getElementById('githubInput').value.trim();
  var error = document.getElementById('githubError');
  var result = document.getElementById('githubResult');
  error.textContent = '';
  result.innerHTML = '';

  if (username === '') {
    error.textContent = 'Please enter a username';
    return;
  }

  callApi('/api/github/' + encodeURIComponent(username))
    .then(function (r) {
      if (!r.ok) {
        error.textContent = r.body.error;
        return;
      }

      var p = r.body;
      var div = document.createElement('div');
      div.className = 'profile';

      var img = document.createElement('img');
      img.src = p.avatar;

      var name = document.createElement('h3');
      name.textContent = p.name || p.login;

      var bio = document.createElement('p');
      bio.textContent = p.bio || 'No bio';

      var stats = document.createElement('p');
      stats.textContent = 'Repos: ' + p.repos + ' | Followers: ' + p.followers + ' | Following: ' + p.following;

      var link = document.createElement('a');
      link.href = p.url;
      link.target = '_blank';
      link.textContent = 'Open on GitHub';

      div.appendChild(img);
      div.appendChild(name);
      div.appendChild(bio);
      div.appendChild(stats);
      div.appendChild(link);
      result.appendChild(div);
    })
    .catch(function () {
      error.textContent = 'Could not connect to the server';
    });
});


// ---------- Weather ----------
document.getElementById('weatherBtn').addEventListener('click', function () {
  var city = document.getElementById('cityInput').value.trim();
  var error = document.getElementById('weatherError');
  var result = document.getElementById('weatherResult');
  error.textContent = '';
  result.innerHTML = '';

  if (city === '') {
    error.textContent = 'Please enter a city';
    return;
  }

  callApi('/api/weather?city=' + encodeURIComponent(city))
    .then(function (r) {
      if (!r.ok) {
        error.textContent = r.body.error;
        return;
      }

      var w = r.body;
      var p = document.createElement('p');
      p.textContent = w.city + ', ' + w.country + ': ' + w.temperature + ' °C, wind ' + w.wind + ' km/h';
      result.appendChild(p);
    })
    .catch(function () {
      error.textContent = 'Could not connect to the server';
    });
});


// ---------- OAuth login area ----------
function showLogin() {
  var area = document.getElementById('loginArea');

  fetch('/api/me')
    .then(function (response) {
      if (!response.ok) {
        // not logged in
        area.innerHTML = '<a class="btn" href="/auth/github">Login with GitHub</a>';
        return null;
      }
      return response.json();
    })
    .then(function (user) {
      if (!user) return;

      area.innerHTML = '';
      var text = document.createElement('span');
      text.textContent = 'Logged in as ' + user.login + ' ';
      var logout = document.createElement('a');
      logout.className = 'btn gray';
      logout.href = '/auth/logout';
      logout.textContent = 'Logout';
      area.appendChild(text);
      area.appendChild(logout);
    });
}

showLogin();