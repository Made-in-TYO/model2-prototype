/*
  Связь с сервером (Google Apps Script). Как в игре модели 5: POST с типом text/plain, чтобы браузер
  не делал предварительный запрос CORS; сервер отвечает JSON { ok: true, ... } или { ok: false, error }.
  Два действия: enroll (получить группу при нажатии «Начать») и record (отправить запись в конце).
  Если адрес сервера не задан (прототип и демо), этот файл ничего не делает: игра его не вызывает.
*/
window.M2_NET = (function () {
  "use strict";

  // Один запрос. Через timeoutMs без ответа считается ошибкой. keep - браузер доведет запрос до конца, даже если страницу закрыли.
  function call(url, payload, timeoutMs, keep) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctrl = null;
      try { ctrl = new AbortController(); } catch (e) { ctrl = null; }
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        try { if (ctrl) ctrl.abort(); } catch (e) { /* старый браузер */ }
        reject(new Error("timeout"));
      }, timeoutMs);
      var opts = {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow"
      };
      if (ctrl) opts.signal = ctrl.signal;
      if (keep) opts.keepalive = true;
      var req;
      try { req = window.fetch(url, opts); } catch (e) { req = Promise.reject(e); }
      req.then(function (res) {
        if (!res.ok) throw new Error("http " + res.status);
        return res.text();
      }).then(function (text) {
        var data = JSON.parse(text);
        if (!data || data.ok !== true) throw new Error((data && data.error) || "bad answer");
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(data);
      }).catch(function (err) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  // Группы сервер выдает по одному, а Google принимает не больше 30 запросов сразу. Если вся аудитория нажала «Начать»
  // одновременно, часть запросов не проходит, поэтому игра повторяет запрос сама, с растущими паузами, RETRY_SEC секунд (config.js),
  // и только потом показывает ошибку. Если телефон знает, что интернета нет, ошибка видна сразу.
  // Повтор безопасен: enroll с тем же кодом и record с тем же участником новых строк не создают.
  var WAIT_MS = 30000;
  function again(send) {
    var t0 = Date.now(), pause = 1000, limit = 1000 * (Number((window.M2_CONFIG || {}).RETRY_SEC) || 0);
    function attempt(first) {
      return send(first === true).catch(function (err) {
        var wait = pause * (0.7 + Math.random() * 0.6);
        if (navigator.onLine === false || Date.now() - t0 + wait > limit) throw err;
        pause = Math.min(pause * 1.6, 8000);
        return new Promise(function (next) { setTimeout(next, wait); }).then(attempt);
      });
    }
    return attempt(true);
  }

  return {
    // Получить группу и код участника. record - то, что известно на старте (возраст, ширина окна и т. п.).
    // requestId одинаковый при повторном нажатии: сервер отдаст ту же группу, если первый ответ потерялся.
    enroll: function (url, record, requestId) {
      return again(function () { return call(url, { action: "enroll", request_id: requestId, record: record }, WAIT_MS); });
    },
    // Отправить запись целиком. Повторная отправка той же записи новой строки не создает и готовую не меняет.
    record: function (url, participantId, record) {
      return again(function (first) { return call(url, { action: "record", participant_id: participantId, record: record }, WAIT_MS, first); });
    }
  };
})();
