// Task 7 - Rate limiting (our own simple version, no package)
// Allows only "max" requests from one IP address in "windowMs" milliseconds.

var requests = {};   // example: { '::1': { count: 3, start: 1700000000000 } }

function rateLimit(max, windowMs) {
  return function (req, res, next) {
    var ip = req.ip;
    var now = Date.now();
    var info = requests[ip];

    // first request, or the time window is over: start a new window
    if (!info || now - info.start > windowMs) {
      info = { count: 0, start: now };
      requests[ip] = info;
    }

    info.count++;

    // tell the browser how many requests are left
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - info.count));

    if (info.count > max) {
      var wait = Math.ceil((info.start + windowMs - now) / 1000);
      res.setHeader('Retry-After', wait);
      return res.status(429).json({ error: 'Too many requests. Try again in ' + wait + ' seconds.' });
    }

    next();
  };
}

// remove old entries every minute so memory does not keep growing
setInterval(function () {
  var now = Date.now();
  Object.keys(requests).forEach(function (ip) {
    if (now - requests[ip].start > 60 * 60 * 1000) {
      delete requests[ip];
    }
  });
}, 60 * 1000);

module.exports = rateLimit;