/*
  Музыка и звуки игры модели 2. Готовые записи с лицензией CC0 (общественное достояние), выбраны 25.12.2026:
  музыка - «Summer Memories», автор Juhani Junkala (SubspaceAudio), набор JRPG Pack 4 Calm; звуки - Kenney (kenney.nl).
  Записи лежат в audio/muzyka.js и audio/zvuki.js, собирает их dev/sborka_zvuka/sborka.py. Они внутри файлов js, а не отдельными mp3:
  так музыка играет и на сайте, и когда игру открыли из папки двойным щелчком. Загружаются после первого экрана, он их не ждет.
  Громкость низкая: на выходе не выше 0,05 (LEVEL: музыка и самый громкий звук вместе).
  AudioContext создается только по нажатию «Начать» (или после перезагрузки - по первому нажатию игрока).
  Кнопка ♫ выключает и музыку, и звуки. Вкладка скрыта - музыка на паузе; в финале она затихает за 2 с и больше не играет.
*/
(function () {
  "use strict";

  // Громкость на выходе. Записи выровнены по пику, поэтому число - это самый громкий момент записи.
  var LEVEL = { music: 0.030, step: 0.011, enter: 0.018, open: 0.018, done: 0.020 };
  var STEPS = 4; // записей шага четыре, идут по кругу: одинаковый шаг подряд звучит как стук
  var FILES = ["audio/zvuki.js", "audio/muzyka.js"];

  var ctx = null, master = null, music = null, ready = {}, asked = {};
  var enabled = true, ended = false, hidden = false, stepNo = 0;
  var clock = null, doubt = false, busy = 0; // проверка, что звук и правда идет (см. check)
  var made = 0; // сколько записей запущено (для тестов)

  function nothing() { /* без этого звука игра продолжается */ }

  // Загрузить записи. Если файл не пришел, попробуем еще раз, когда игрок нажмет ♫ или «Начать».
  function load() {
    if (!enabled || ended) return;
    FILES.forEach(function (src) {
      if (asked[src]) return;
      var s = document.createElement("script");
      asked[src] = true;
      s.src = src;
      s.async = true;
      s.onload = decode;
      s.onerror = function () { asked[src] = false; };
      document.head.appendChild(s);
    });
  }

  function bytes(text) {
    var s = window.atob(text), a = new Uint8Array(s.length), i;
    for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a.buffer;
  }
  // Где начинается сам звук: mp3 добавляет в начало немного тишины.
  function head(buf) {
    var d = buf.getChannelData(0), i = 0;
    while (i < d.length && Math.abs(d[i]) < 0.02) i++;
    return i < d.length ? Math.max(0, i / buf.sampleRate - 0.003) : 0;
  }
  // Распаковать все, что уже загрузилось. Старый Safari понимает только вызов с двумя функциями, поэтому он и здесь.
  function decode() {
    var store = window.M2_SOUND || {};
    if (!ctx) return;
    Object.keys(store).forEach(function (name) {
      var item = store[name], raw, p;
      if (!item.data) return;
      try {
        raw = bytes(item.data);
        item.data = ""; // текст больше не нужен
        p = ctx.decodeAudioData(raw, function (buf) {
          ready[name] = { buf: buf, item: item, at: name === "music" ? item.start : head(buf) };
          if (name === "music") startMusic();
        }, nothing);
        if (p && p.catch) p.catch(nothing);
      } catch (e) { /* звук недоступен */ }
    });
  }

  // Запустить запись. Музыка идет по кругу внутри записи, поэтому стыка нет.
  function play(name, level) {
    var r = ready[name], src, g, now;
    if (!r || !ctx || !enabled || ended) return null;
    try {
      src = ctx.createBufferSource();
      g = ctx.createGain();
      now = ctx.currentTime;
      src.buffer = r.buf;
      g.gain.setValueAtTime(level, now);
      src.connect(g);
      g.connect(master);
      if (r.item.to) { src.loop = true; src.loopStart = r.item.from; src.loopEnd = r.item.to; }
      src.start(now, r.at);
      made++;
      return src;
    } catch (e) { return null; }
  }
  function startMusic() {
    if (!music && !hidden) music = play("music", LEVEL.music);
  }

  // Разбудить звук. Если нажатия еще не было, браузер откажет: это не ошибка, попробуем при следующем нажатии.
  function wake() {
    try { var p = ctx.resume(); if (p && p.catch) p.catch(nothing); } catch (e) { /* нет */ }
  }
  function volume(v) {
    try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(v, ctx.currentTime); } catch (e) { /* нет */ }
  }
  // Создает AudioContext. Вызывать только из обработчика нажатия (так браузер разрешает звук).
  function begin() {
    if (ended) return;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 1;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return; }
    }
    if (ctx.state !== "running" && !hidden) { wake(); mark(); }
    load();
    decode();
    startMusic();
  }

  // Айфон после погасшего экрана, другого приложения или звонка иногда отвечает, что звук играет, а на самом деле тихо:
  // часы звука стоят. Это ошибка WebKit, будит его только пауза и запуск заново, то же, что два нажатия на ♫.
  // Поэтому при нажатии смотрим, идут ли часы, а после возвращения в игру первым нажатием перезапускаем звук всегда.
  function mark() { clock = { audio: ctx.currentTime, real: Date.now() }; }
  function stuck() {
    var was = clock, real = Date.now();
    if (!was) mark();
    if (!was || real - was.real < 500) return false;
    mark();
    return clock.audio - was.audio < 0.05;
  }
  function restart() {
    if (Date.now() - busy < 1500) return; // прошлый перезапуск еще идет
    busy = Date.now();
    doubt = false;
    function go() {
      busy = 0;
      if (enabled && !ended && !hidden) { wake(); startMusic(); mark(); }
    }
    try { var p = ctx.suspend(); if (p && p.then) p.then(go, go); else go(); } catch (e) { go(); }
  }
  // Спит - будим сразу, пока действует нажатие (первый раз телефон иначе не разрешит). Паузу в состоянии interrupted не
  // просим: айфон может на нее так и не ответить.
  function check(tap) {
    if (!ctx || !enabled || ended || hidden) return;
    if (ctx.state !== "running") { wake(); startMusic(); mark(); }
    else if (stuck() || (tap && doubt)) restart();
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!ctx || ended) return;
    volume(enabled ? 1 : 0);
    if (enabled) begin();
    else try { ctx.suspend(); } catch (e) { /* нет */ }
  }

  // Короткие звуки: шаги (step), вход в здание (enter), открытие карточки (open), «Пройдено» (done).
  function sfx(name) {
    if (name === "step") play("step" + (stepNo++ % STEPS + 1), LEVEL.step);
    else if (LEVEL[name] && name !== "music") play(name, LEVEL[name]);
  }

  // Финал: музыка затихает за 2 с и больше не возобновляется.
  function finish() {
    if (ended) return;
    ended = true;
    if (!ctx || !enabled) return;
    try {
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(1, now);
      master.gain.linearRampToValueAtTime(0.0001, now + 2);
      if (music) music.stop(now + 2.1);
    } catch (e) { /* нет */ }
  }

  // Первый экран уже виден - загружаем записи.
  function later() { setTimeout(load, 300); }
  if (document.readyState === "complete") later(); else window.addEventListener("load", later);

  // Телефон разрешает звук, только когда палец отпустили, а после звонка или другого приложения может усыпить его сам.
  // Поэтому при каждом нажатии проверяем, что звук не спит.
  ["touchend", "click", "keydown"].forEach(function (name) {
    document.addEventListener(name, function () { check(true); }, true);
  });

  // Вкладка скрыта - пауза, вернулись - продолжаем (если звук включен и игра не закончена).
  document.addEventListener("visibilitychange", function () {
    hidden = document.hidden === true || document.visibilityState === "hidden";
    if (!ctx) return;
    try {
      if (hidden) ctx.suspend();
      else if (enabled && !ended) {
        wake();
        startMusic();
        mark();
        doubt = true;
        setTimeout(function () { check(false); }, 1000);
      }
    } catch (e) { /* нет */ }
  });

  window.M2_AUDIO = {
    begin: begin, setEnabled: setEnabled, sfx: sfx, finish: finish,
    // Для тестов: только чтение.
    debug: function () {
      return {
        context: !!ctx, state: ctx ? ctx.state : null, enabled: enabled, ended: ended, hidden: hidden, made: made, ready: Object.keys(ready).sort(),
        playing: !!music && ctx.state === "running" && enabled && !ended, limit: LEVEL.music + Math.max(LEVEL.step, LEVEL.enter, LEVEL.open, LEVEL.done)
      };
    }
  };
})();
