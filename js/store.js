(function (global) {
  'use strict';

  var KEYS = { workouts: 'fa_workouts', diet: 'fa_diet', body: 'fa_body', settings: 'fa_settings' };
  var DEFAULT_SETTINGS = { proteinTarget: 110, calorieTarget: 2300 };
  var MEALS = ['lunch', 'dinner', 'snack'];

  function pad(n) { return String(n).padStart(2, '0'); }

  function toDateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function todayStr() { return toDateStr(new Date()); }

  function isDateStr(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }

  function isPositiveNumber(v) { return typeof v === 'number' && isFinite(v) && v >= 0; }

  function weekKey(dateStr) {
    var d = new Date(dateStr + 'T00:00:00');
    var onejan = new Date(d.getFullYear(), 0, 1);
    var week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
    return d.getFullYear() + '-W' + pad(week);
  }

  function lastNDates(n, endDate) {
    var out = [];
    var d = new Date(endDate + 'T00:00:00');
    for (var i = n - 1; i >= 0; i--) {
      out.push(toDateStr(new Date(d.getTime() - i * 86400000)));
    }
    return out;
  }

  function lastNWeekKeys(n, endDate) {
    var out = [];
    var d = new Date(endDate + 'T00:00:00');
    for (var i = n - 1; i >= 0; i--) {
      out.push(weekKey(toDateStr(new Date(d.getTime() - i * 7 * 86400000))));
    }
    return out;
  }

  function validateWorkout(entry) {
    var errors = [];
    if (!entry || !isDateStr(entry.date)) errors.push('日期无效');
    if (entry && entry.dayType !== 'A' && entry.dayType !== 'B') errors.push('训练日类型无效');
    if (!entry || !Array.isArray(entry.exercises) || entry.exercises.length === 0) {
      errors.push('至少记录一个动作');
    } else {
      entry.exercises.forEach(function (ex, i) {
        if (!ex || typeof ex.name !== 'string' || !ex.name) errors.push('第' + (i + 1) + '个动作名称无效');
        if (!ex || !isPositiveNumber(ex.weight)) errors.push('第' + (i + 1) + '个动作重量无效');
        if (!ex || !isPositiveNumber(ex.sets)) errors.push('第' + (i + 1) + '个动作组数无效');
        if (!ex || !isPositiveNumber(ex.reps)) errors.push('第' + (i + 1) + '个动作次数无效');
      });
    }
    return { ok: errors.length === 0, errors: errors };
  }

  function validateDiet(entry) {
    var errors = [];
    if (!entry || !isDateStr(entry.date)) errors.push('日期无效');
    if (!entry || MEALS.indexOf(entry.meal) === -1) errors.push('餐次无效');
    if (!entry || typeof entry.food !== 'string' || !entry.food.trim()) errors.push('食物内容不能为空');
    if (!entry || !isPositiveNumber(entry.protein)) errors.push('蛋白质无效');
    if (!entry || !isPositiveNumber(entry.calories)) errors.push('热量无效');
    return { ok: errors.length === 0, errors: errors };
  }

  function validateBody(entry) {
    var errors = [];
    if (!entry || !isDateStr(entry.date)) errors.push('日期无效');
    if (!entry || !isPositiveNumber(entry.weight) || entry.weight <= 0) errors.push('体重无效');
    if (entry && entry.bodyFat != null && !isPositiveNumber(entry.bodyFat)) errors.push('体脂无效');
    return { ok: errors.length === 0, errors: errors };
  }

  function proteinByDate(dietEntries) {
    var map = {};
    dietEntries.forEach(function (e) { map[e.date] = (map[e.date] || 0) + e.protein; });
    return map;
  }

  function workoutCountByWeek(workouts) {
    var map = {};
    workouts.forEach(function (w) { var k = weekKey(w.date); map[k] = (map[k] || 0) + 1; });
    return map;
  }

  function sortedBody(bodyEntries) {
    return bodyEntries.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  function createStore(storage) {
    function read(key, fallback) {
      try { var raw = storage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
      catch (e) { return fallback; }
    }
    function write(key, value) { storage.setItem(key, JSON.stringify(value)); }
    return {
      getWorkouts: function () { return read(KEYS.workouts, []); },
      setWorkouts: function (v) { write(KEYS.workouts, v); },
      getDiet: function () { return read(KEYS.diet, []); },
      setDiet: function (v) { write(KEYS.diet, v); },
      getBody: function () { return read(KEYS.body, []); },
      setBody: function (v) { write(KEYS.body, v); },
      getSettings: function () { return read(KEYS.settings, DEFAULT_SETTINGS); },
      setSettings: function (v) { write(KEYS.settings, v); }
    };
  }

  var api = {
    KEYS: KEYS, DEFAULT_SETTINGS: DEFAULT_SETTINGS, MEALS: MEALS,
    todayStr: todayStr, toDateStr: toDateStr, weekKey: weekKey,
    lastNDates: lastNDates, lastNWeekKeys: lastNWeekKeys,
    isPositiveNumber: isPositiveNumber,
    validateWorkout: validateWorkout, validateDiet: validateDiet, validateBody: validateBody,
    proteinByDate: proteinByDate, workoutCountByWeek: workoutCountByWeek, sortedBody: sortedBody,
    createStore: createStore
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  else { global.Store = api; }
})(typeof window !== 'undefined' ? window : globalThis);
