// Older Samsung TVs (2017-2019) need these.
if (!String.prototype.padStart) String.prototype.padStart = function (n, c) { var s = String(this); c = c || ' '; while (s.length < n) s = c + s; return s.slice(-Math.max(n, String(this).length)); };
if (!Array.prototype.flat) Array.prototype.flat = function () { return [].concat.apply([], this); };
if (!Object.fromEntries) Object.fromEntries = function (a) { var o = {}; a.forEach(function (p) { o[p[0]] = p[1]; }); return o; };
