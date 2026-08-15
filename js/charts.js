(function (global) {
  'use strict';

  var Store = (typeof module !== 'undefined' && module.exports) ? require('./store.js') : global.Store;

  function buildProteinBars(proteinMap, target, days, endDate) {
    return Store.lastNDates(days, endDate).map(function (d) {
      return { date: d, protein: proteinMap[d] || 0, target: target };
    });
  }

  function buildWorkoutBars(workoutMap, weeks, endDate) {
    return Store.lastNWeekKeys(weeks, endDate).map(function (wk) {
      return { week: wk, count: workoutMap[wk] || 0 };
    });
  }

  function buildWeightPoints(sortedBody) {
    return sortedBody.map(function (b) { return { date: b.date, weight: b.weight }; });
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function renderBars(rows, opts) {
    opts = opts || {};
    var w = opts.width || 320, h = opts.height || 180;
    var max = 1;
    rows.forEach(function (r) { max = Math.max(max, r.value, r.target || 0); });
    var n = rows.length || 1;
    var padL = 30, padB = 22, padT = 10, padR = 8;
    var innerW = w - padL - padR, innerH = h - padT - padB;
    var bw = innerW / n * 0.6, gap = innerW / n;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    rows.forEach(function (r, i) {
      var x = padL + i * gap + (gap - bw) / 2;
      var bh = (r.value / max) * innerH;
      var y = padT + innerH - bh;
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2" fill="' + (opts.color || '#16a34a') + '"/>';
      svg += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 8) + '" font-size="9" text-anchor="middle" fill="#94a3b8">' + esc(r.label) + '</text>';
      if (r.target) {
        var ty = padT + innerH - (r.target / max) * innerH;
        svg += '<line x1="' + padL + '" y1="' + ty.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + ty.toFixed(1) + '" stroke="#f59e0b" stroke-dasharray="3,3"/>';
      }
    });
    svg += '</svg>';
    return svg;
  }

  function renderLine(points, opts) {
    opts = opts || {};
    var w = opts.width || 320, h = opts.height || 180;
    if (!points.length) return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"></svg>';
    var padL = 30, padB = 22, padT = 10, padR = 8;
    var innerW = w - padL - padR, innerH = h - padT - padB;
    var vals = points.map(function (p) { return p.value; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max === min) { max = min + 1; }
    function x(i) { return padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW); }
    function y(v) { return padT + innerH - ((v - min) / (max - min)) * innerH; }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">';
    svg += '<polyline points="' + points.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.value).toFixed(1); }).join(' ') + '" fill="none" stroke="' + (opts.color || '#2563eb') + '" stroke-width="2"/>';
    points.forEach(function (p, i) {
      svg += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.value).toFixed(1) + '" r="3" fill="' + (opts.color || '#2563eb') + '"/>';
      svg += '<text x="' + x(i).toFixed(1) + '" y="' + (h - 8) + '" font-size="9" text-anchor="middle" fill="#94a3b8">' + esc(p.label) + '</text>';
    });
    svg += '</svg>';
    return svg;
  }

  var api = {
    buildProteinBars: buildProteinBars,
    buildWorkoutBars: buildWorkoutBars,
    buildWeightPoints: buildWeightPoints,
    renderBars: renderBars,
    renderLine: renderLine
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  else { global.Charts = api; }
})(typeof window !== 'undefined' ? window : globalThis);
