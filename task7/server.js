// Task 7 - External APIs, OAuth login (GitHub), rate limiting and error handling
var express = require('express');
var crypto = require('crypto');
var rateLimit = require('./rateLimiter');

var app = express();
var PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

// 10 requests per minute for the routes that call outside APIs
var apiLimiter = rateLimit(10, 60 * 1000);


// =====================================
// ERROR HELPER for outside API calls
// =====================================
function handleExternalError(error, res) {
  console.log('External API error:', error.name, error.message);

  if (error.name === 'TimeoutError') {
    return res.status(504).json({ error: 'The outside service took too long to answer' });
  }
  res.status(502).json({ error: 'Could not reach the outside service' });
}


// =====================================
// EXTERNAL API 1: GitHub profile (no key needed)
// =====================================
app.get('/api/github/:username', apiLimiter, async function (req, res) {
  var username = req.params.username;

  // check the input before using it in a URL
  if (!/^[A-Za-z0-9-]{1,39}$/.test(username)) {
    return res.status(400).json({ error: 'Invalid GitHub username' });
  }

  try {
    var response = await fetch('https://api.github.com/users/' + username, {
      headers: { 'User-Agent': 'task7-app' },
      signal: AbortSignal.timeout(5000)          // stop waiting after 5 seconds
    });

    if (response.status === 404) {
      return res.status(404).json({ error: 'GitHub user "' + username + '" not found' });
    }
    if (response.status === 403 || response.status === 429) {
      return res.status(503).json({ error: 'GitHub limit reached. Try again later.' });
    }
    if (!response.ok) {
      return res.status(502).json({ error: 'GitHub returned an error (' + response.status + ')' });
    }

    var data = await response.json();

    // send only the fields we need
    res.json({
      login: data.login,
      name: data.name,
      avatar: data.avatar_url,
      bio: data.bio,
      repos: data.public_repos,
      followers: data.followers,
      following: data.following,
      url: data.html_url
    });
  } catch (error) {
    handleExternalError(error, res);
  }
});


// =====================================
// EXTERNAL API 2: Weather (Open-Meteo, no key needed)
// =====================================
app.get('/api/weather', apiLimiter, async function (req, res) {
  var city = (req.query.city || '').trim();

  if (city === '') {
    return res.status(400).json({ error: 'Please enter a city name' });
  }

  try {
    // step 1: city name -> latitude and longitude
    var geoResponse = await fetch(
      'https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(city),
      { signal: AbortSignal.timeout(5000) }
    );
    if (!geoResponse.ok) {
      return res.status(502).json({ error: 'Location service error' });
    }
    var geo = await geoResponse.json();

    if (!geo.results || geo.results.length === 0) {
      return res.status(404).json({ error: 'City "' + city + '" not found' });
    }
    var place = geo.results[0];

    // step 2: latitude and longitude -> weather
    var weatherResponse = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=' + place.latitude +
      '&longitude=' + place.longitude + '&current=temperature_2m,wind_speed_10m',
      { signal: AbortSignal.timeout(5000) }
    );
    if (!weatherResponse.ok) {
      return res.status(502).json({ error: 'Weather service error' });
    }
    var weather = await weatherResponse.json();

    res.json({
      city: place.name,
      country: place.country,
      temperature: weather.current.temperature_2m,
      wind: weather.current.wind_speed_10m
    });
  } catch (error) {
    handleExternalError(error, res);
  }
});


// =====================================
// OAUTH 2.0: Login with GitHub
// =====================================
var CLIENT_ID = process.env.GITHUB_CLIENT_ID;
var CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
var CALLBACK_URL = 'http://localhost:' + PORT + '/auth/github/callback';

var pendingStates = {};   // random codes we gave out (protects against fake logins)
var sessions = {};        // session id -> user info

// Step 1: send the user to GitHub
app.get('/auth/github', function (req, res) {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    return res.status(500).send('GitHub OAuth is not set up yet. Read the README.');
  }

  var state = crypto.randomBytes(16).toString('hex');
  pendingStates[state] = true;

  res.redirect(
    'https://github.com/login/oauth/authorize' +
    '?client_id=' + CLIENT_ID +
    '&redirect_uri=' + encodeURIComponent(CALLBACK_URL) +
    '&scope=read:user' +
    '&state=' + state
  );
});

// Step 2: GitHub sends the user back here with a "code"
app.get('/auth/github/callback', async function (req, res) {
  var code = req.query.code;
  var state = req.query.state;

  // the state must be one that we created
  if (!code || !state || !pendingStates[state]) {
    return res.status(400).send('Invalid login request');
  }
  delete pendingStates[state];

  try {
    // Step 3: exchange the code for an access token
    var tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code: code,
        redirect_uri: CALLBACK_URL
      }),
      signal: AbortSignal.timeout(5000)
    });
    var tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return res.status(400).send('GitHub login failed');
    }

    // Step 4: use the token to ask GitHub who the user is
    var userResponse = await fetch('https://api.github.com/user', {
      headers: { 'Authorization': 'Bearer ' + tokenData.access_token, 'User-Agent': 'task7-app' },
      signal: AbortSignal.timeout(5000)
    });
    var user = await userResponse.json();

    // Step 5: remember the user with a session cookie
    var sessionId = crypto.randomBytes(16).toString('hex');
    sessions[sessionId] = { login: user.login, name: user.name, avatar: user.avatar_url };

    res.setHeader('Set-Cookie', 'sid=' + sessionId + '; HttpOnly; Path=/');
    res.redirect('/');
  } catch (error) {
    console.log('OAuth error:', error.message);
    res.status(502).send('Could not talk to GitHub. Try again.');
  }
});

// read the session id from the cookie
function getSession(req) {
  var cookie = req.headers.cookie || '';
  var match = cookie.match(/sid=([a-f0-9]+)/);
  return match ? sessions[match[1]] : null;
}

// Who is logged in?
app.get('/api/me', function (req, res) {
  var user = getSession(req);
  if (!user) {
    return res.status(401).json({ error: 'Not logged in' });
  }
  res.json(user);
});

app.get('/auth/logout', function (req, res) {
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; Max-Age=0');
  res.redirect('/');
});


// =====================================
// 404 and global error handler
// =====================================
app.use(function (req, res) {
  res.status(404).json({ error: 'Route not found' });
});

app.use(function (err, req, res, next) {
  console.log('Server error:', err.message);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, function () {
  console.log('Server running at http://localhost:' + PORT);
});