(function () {
  'use strict';

  var store = Store.createStore(localStorage);
  var TITLE = { today: '今天', log: '记录', stats: '统计', settings: '设置' };
  var MEAL_LABEL = { lunch: '午餐', dinner: '晚餐', snack: '夜宵' };
  var TEMPLATE = {
    A: [
      { name: '坐姿腿举', machine: '插片坐姿蹬腿', sets: 3, reps: 12 },
      { name: '坐姿推胸', machine: '插片坐姿推胸', sets: 3, reps: 12 },
      { name: '高位下拉', machine: '挂片高位下拉', sets: 3, reps: 12 },
      { name: '坐姿腿弯举', machine: '插片坐姿屈腿', sets: 3, reps: 15 },
      { name: '绳索侧平举', machine: '小飞鸟', sets: 2, reps: 15 },
      { name: '绳索下压', machine: '小飞鸟', sets: 2, reps: 15 }
    ],
    B: [
      { name: '坐姿腿举', machine: '插片坐姿蹬腿', sets: 3, reps: 12 },
      { name: '助力引体向上', machine: '插片助力单双杠', sets: 3, reps: 10 },
      { name: '绳索划船', machine: '小飞鸟', sets: 3, reps: 12 },
      { name: '夹胸', machine: '插片蝴蝶机', sets: 3, reps: 15 },
      { name: '大腿外扩', machine: '插片大腿外扩', sets: 2, reps: 15 },
      { name: '绳索弯举', machine: '小飞鸟', sets: 2, reps: 15 }
    ]
  };

  function $(sel) { return document.querySelector(sel); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function today() { return Store.todayStr(); }
  function num(id) { var v = parseFloat($(id).value); return isNaN(v) ? null : v; }
  function bindDelete(containerSel, onDelete) {
    $(containerSel).querySelectorAll('.del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (confirm('确定删除这条记录吗？')) onDelete(btn.getAttribute('data-id'));
      });
    });
  }
  function hasData() { return store.getWorkouts().length || store.getDiet().length || store.getBody().length; }

  function showView(name) {
    ['today', 'log', 'stats', 'settings'].forEach(function (v) {
      $('#view-' + v).classList.toggle('hidden', v !== name);
    });
    document.querySelectorAll('.nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-nav') === name);
    });
    $('#page-title').textContent = TITLE[name];
    if (name === 'today') renderToday();
    if (name === 'stats') renderStats();
    if (name === 'settings') renderSettings();
  }

  function showSub(name) {
    ['workout', 'diet', 'body'].forEach(function (s) {
      $('#sub-' + s).classList.toggle('hidden', s !== name);
    });
    document.querySelectorAll('.subtab').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-subtab') === name);
    });
    if (name === 'workout') renderWorkoutForm();
    if (name === 'diet') renderDietForm();
    if (name === 'body') renderBodyForm();
  }

  function renderToday() {
    var t = today();
    var w = store.getWorkouts().some(function (x) { return x.date === t; });
    $('#today-workout').textContent = w ? '✅ 已完成' : '未记录';
    var protein = (Store.proteinByDate(store.getDiet())[t] || 0);
    var target = store.getSettings().proteinTarget;
    $('#protein-text').textContent = protein + ' / ' + target + ' g';
    $('#protein-bar').style.width = Math.min(100, Math.round(protein / target * 100)) + '%';
    var body = Store.sortedBody(store.getBody());
    $('#latest-weight').textContent = body.length ? body[body.length - 1].weight + ' kg' : '—';
  }

  function renderWorkoutForm() {
    $('#w-date').value = today();
    renderExerciseRows(TEMPLATE.A);
    renderWorkoutHistory();
  }

  function renderExerciseRows(dayType) {
    var box = $('#w-exercises');
    box.innerHTML = '';
    TEMPLATE[dayType].forEach(function (ex) {
      addExerciseRow(box, ex.name, '', ex.sets, ex.reps);
    });
  }

  function addExerciseRow(box, name, weight, sets, reps) {
    var row = document.createElement('div');
    row.className = 'ex-row';
    row.innerHTML =
      '<input class="ex-name" type="text" value="' + esc(name || '') + '" placeholder="动作">' +
      '<input class="ex-w" type="number" inputmode="decimal" value="' + (weight === '' ? '' : weight) + '" placeholder="重量">' +
      '<input class="ex-s" type="number" inputmode="numeric" value="' + sets + '" placeholder="组">' +
      '<input class="ex-r" type="number" inputmode="numeric" value="' + reps + '" placeholder="次">' +
      '<button class="ex-del" type="button" title="删除">×</button>';
    row.querySelector('.ex-del').addEventListener('click', function () { row.remove(); });
    box.appendChild(row);
  }

  function currentDayType() {
    return document.querySelector('.seg-btn[data-day].active').getAttribute('data-day');
  }

  function collectExercises() {
    var out = [];
    document.querySelectorAll('#w-exercises .ex-row').forEach(function (row) {
      var name = row.querySelector('.ex-name').value.trim();
      var weight = parseFloat(row.querySelector('.ex-w').value);
      var sets = parseInt(row.querySelector('.ex-s').value, 10);
      var reps = parseInt(row.querySelector('.ex-r').value, 10);
      out.push({ name: name, weight: isNaN(weight) ? 0 : weight, sets: isNaN(sets) ? 0 : sets, reps: isNaN(reps) ? 0 : reps });
    });
    return out;
  }

  function renderWorkoutHistory() {
    var list = store.getWorkouts().slice().reverse().slice(0, 20);
    $('#w-history').innerHTML = list.length ? list.map(function (w) {
      return '<div class="item"><span>' + esc(w.date) + ' · ' + w.dayType + ' 日 · ' + w.exercises.length + ' 动作</span><button class="del" data-id="' + w.id + '">删</button></div>';
    }).join('') : '<p class="muted">暂无记录</p>';
    bindDelete('#w-history', function (id) {
      store.setWorkouts(store.getWorkouts().filter(function (w) { return w.id !== id; }));
      renderWorkoutHistory();
    });
  }

  function renderDietForm() {
    $('#d-date').value = today();
    var list = store.getDiet().filter(function (e) { return e.date === today(); });
    $('#d-today').innerHTML = list.length ? list.map(function (e) {
      return '<div class="item"><span>' + MEAL_LABEL[e.meal] + ' · ' + esc(e.food) + ' · ' + e.protein + 'g/' + e.calories + 'kcal</span><button class="del" data-id="' + e.id + '">删</button></div>';
    }).join('') : '<p class="muted">今天还没记录</p>';
    bindDelete('#d-today', function (id) {
      store.setDiet(store.getDiet().filter(function (e) { return e.id !== id; }));
      renderDietForm();
    });
  }

  function renderBodyForm() {
    $('#b-date').value = today();
    var list = Store.sortedBody(store.getBody()).reverse().slice(0, 20);
    $('#b-history').innerHTML = list.length ? list.map(function (e) {
      return '<div class="item"><span>' + esc(e.date) + ' · ' + e.weight + 'kg' + (e.bodyFat != null ? ' · ' + e.bodyFat + '%' : '') + '</span><button class="del" data-id="' + e.id + '">删</button></div>';
    }).join('') : '<p class="muted">暂无记录</p>';
    bindDelete('#b-history', function (id) {
      store.setBody(store.getBody().filter(function (e) { return e.id !== id; }));
      renderBodyForm();
    });
  }

  function renderStats() {
    var settings = store.getSettings();
    var t = today();
    var proteinMap = Store.proteinByDate(store.getDiet());
    var proteinRows = Charts.buildProteinBars(proteinMap, settings.proteinTarget, 7, t).map(function (r) {
      return { label: r.date.slice(5), value: r.protein, target: r.target };
    });
    $('#chart-protein').innerHTML = Charts.renderBars(proteinRows, { color: '#16a34a' });

    var wkMap = Store.workoutCountByWeek(store.getWorkouts());
    var wkRows = Charts.buildWorkoutBars(wkMap, 6, t).map(function (r) {
      return { label: r.week, value: r.count };
    });
    $('#chart-workout').innerHTML = Charts.renderBars(wkRows, { color: '#2563eb' });

    var body = Store.sortedBody(store.getBody()).slice(-14);
    var pts = Charts.buildWeightPoints(body).map(function (p) { return { label: p.date.slice(5), value: p.weight }; });
    $('#chart-weight').innerHTML = Charts.renderLine(pts, { color: '#2563eb' });
  }

  function renderSettings() {
    var s = store.getSettings();
    $('#s-protein').value = s.proteinTarget;
    $('#s-calories').value = s.calorieTarget;
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  }

  function toCSV(headers, rows) {
    function cell(v) {
      var s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    return [headers, rows.map(function (r) { return r.map(cell).join(','); }).join('\n')].join('\n');
  }

  function exportJSON() {
    if (!hasData()) { alert('暂无数据可导出'); return; }
    var data = { workouts: store.getWorkouts(), diet: store.getDiet(), body: store.getBody(), settings: store.getSettings() };
    download('fitness-backup-' + today() + '.json', JSON.stringify(data, null, 2), 'application/json');
  }

  function exportWorkoutsCSV() {
    var w = store.getWorkouts();
    if (!w.length) { alert('暂无训练数据'); return; }
    var rows = w.map(function (x) {
      return [x.date, x.dayType, x.exercises.map(function (e) { return e.name + '(' + e.weight + 'x' + e.sets + 'x' + e.reps + ')'; }).join(' | ')];
    });
    download('workouts.csv', toCSV(['日期', '训练日', '动作'], rows), 'text/csv');
  }

  function exportDietCSV() {
    var d = store.getDiet();
    if (!d.length) { alert('暂无饮食数据'); return; }
    var rows = d.map(function (e) { return [e.date, MEAL_LABEL[e.meal], e.food, e.protein, e.calories]; });
    download('diet.csv', toCSV(['日期', '餐次', '内容', '蛋白质g', '热量kcal'], rows), 'text/csv');
  }

  function exportBodyCSV() {
    var b = store.getBody();
    if (!b.length) { alert('暂无身体数据'); return; }
    var rows = b.map(function (e) { return [e.date, e.weight, e.bodyFat == null ? '' : e.bodyFat]; });
    download('body.csv', toCSV(['日期', '体重kg', '体脂%'], rows), 'text/csv');
  }

  function exportMarkdown() {
    if (!hasData()) { alert('暂无数据可导出'); return; }
    var md = '# 健身饮食记录导出\n\n## 训练\n';
    store.getWorkouts().slice().reverse().forEach(function (w) {
      md += '- ' + w.date + ' ' + w.dayType + '日：' + w.exercises.map(function (e) { return e.name + ' ' + e.weight + 'kg ' + e.sets + '×' + e.reps; }).join('；') + '\n';
    });
    md += '\n## 饮食\n';
    store.getDiet().slice().reverse().forEach(function (e) {
      md += '- ' + e.date + ' ' + MEAL_LABEL[e.meal] + '：' + e.food + '（蛋白 ' + e.protein + 'g，' + e.calories + 'kcal）\n';
    });
    md += '\n## 身体数据\n';
    Store.sortedBody(store.getBody()).reverse().forEach(function (e) {
      md += '- ' + e.date + '：' + e.weight + 'kg' + (e.bodyFat != null ? '，体脂 ' + e.bodyFat + '%' : '') + '\n';
    });
    download('fitness-' + today() + '.md', md, 'text/markdown');
  }

  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function () { showView(b.getAttribute('data-nav')); });
  });
  document.querySelectorAll('[data-nav]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.classList.contains('nav-btn')) return;
      showView(b.getAttribute('data-nav'));
      var sub = b.getAttribute('data-sub');
      if (sub) showSub(sub);
    });
  });
  document.querySelectorAll('.subtab').forEach(function (b) {
    b.addEventListener('click', function () { showSub(b.getAttribute('data-subtab')); });
  });

  document.querySelectorAll('.seg-btn[data-day]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.seg-btn[data-day]').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      renderExerciseRows(b.getAttribute('data-day'));
    });
  });
  document.querySelectorAll('.seg-btn[data-meal]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.seg-btn[data-meal]').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
    });
  });
  $('#w-add').addEventListener('click', function () { addExerciseRow($('#w-exercises'), '', '', 3, 12); });

  $('#w-save').addEventListener('click', function () {
    var entry = { id: String(Date.now()), date: $('#w-date').value, dayType: currentDayType(), exercises: collectExercises(), note: $('#w-note').value.trim() };
    var v = Store.validateWorkout(entry);
    var msg = $('#w-msg');
    if (!v.ok) { msg.textContent = v.errors.join('；'); msg.className = 'msg'; return; }
    var list = store.getWorkouts(); list.push(entry); store.setWorkouts(list);
    msg.textContent = '已保存'; msg.className = 'msg ok';
    $('#w-note').value = '';
    renderWorkoutHistory();
  });

  $('#d-save').addEventListener('click', function () {
    var active = document.querySelector('.seg-btn[data-meal].active');
    var entry = { id: String(Date.now()), date: $('#d-date').value, meal: active.getAttribute('data-meal'), food: $('#d-food').value.trim(), protein: num('#d-protein') || 0, calories: num('#d-calories') || 0 };
    var v = Store.validateDiet(entry);
    var msg = $('#d-msg');
    if (!v.ok) { msg.textContent = v.errors.join('；'); msg.className = 'msg'; return; }
    var list = store.getDiet(); list.push(entry); store.setDiet(list);
    msg.textContent = '已保存'; msg.className = 'msg ok';
    $('#d-food').value = ''; $('#d-protein').value = ''; $('#d-calories').value = '';
    renderDietForm();
  });

  $('#b-save').addEventListener('click', function () {
    var bf = $('#b-bodyfat').value === '' ? null : (parseFloat($('#b-bodyfat').value) || null);
    var entry = { id: String(Date.now()), date: $('#b-date').value, weight: num('#b-weight') || 0, bodyFat: bf };
    var v = Store.validateBody(entry);
    var msg = $('#b-msg');
    if (!v.ok) { msg.textContent = v.errors.join('；'); msg.className = 'msg'; return; }
    var list = store.getBody(); list.push(entry); store.setBody(list);
    msg.textContent = '已保存'; msg.className = 'msg ok';
    $('#b-weight').value = ''; $('#b-bodyfat').value = '';
    renderBodyForm();
  });

  $('#s-save').addEventListener('click', function () {
    var v = { proteinTarget: num('#s-protein') || 110, calorieTarget: num('#s-calories') || 2300 };
    store.setSettings(v);
    var msg = $('#s-msg'); msg.textContent = '已保存'; msg.className = 'msg ok';
  });

  $('#e-json').addEventListener('click', exportJSON);
  $('#e-csv-workout').addEventListener('click', exportWorkoutsCSV);
  $('#e-csv-diet').addEventListener('click', exportDietCSV);
  $('#e-csv-body').addEventListener('click', exportBodyCSV);
  $('#e-md').addEventListener('click', exportMarkdown);

  $('#i-file').addEventListener('change', function (ev) {
    var f = ev.target.files[0]; if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (Array.isArray(data.workouts)) store.setWorkouts(data.workouts);
        if (Array.isArray(data.diet)) store.setDiet(data.diet);
        if (Array.isArray(data.body)) store.setBody(data.body);
        if (data.settings && data.settings.proteinTarget) store.setSettings(data.settings);
        $('#i-msg').textContent = '导入成功'; $('#i-msg').className = 'msg ok';
      } catch (e) { $('#i-msg').textContent = '文件格式错误'; $('#i-msg').className = 'msg'; }
    };
    reader.readAsText(f);
  });

  showView('today');
  showSub('workout');
})();
