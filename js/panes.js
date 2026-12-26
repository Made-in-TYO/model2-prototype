/*
  Экраны с текстом, версия v6: пергаментная панель поверх сцены. Содержание прокручивается внутри панели,
  а главная кнопка закреплена внизу панели и видна всегда, на любом окне.
  На телефоне панель прижата к низу окна (кнопка всегда на одном месте), на компьютере стоит по центру, шириной до 640 px.
  Фон - та же сцена: кампус или площадка у университета, приглушенные. На старте и в финале сцена светлая,
  на телефоне кампус виден над панелью.
  Здесь же окно поверх экрана («Напомнить, что было в карточках»): устроено так же, кнопка закреплена снизу.
*/
(function () {
  "use strict";

  var UI = window.M2_UI, tag = UI.tag, focusOn = UI.focusOn, scroller = UI.scroller, SC = window.M2_SCENE;

  // ---------- Фон ----------
  // Рисунок фона один на размер окна: при переходе между экранами анкеты сцена не рисуется заново, а копируется.
  var ready = { key: "", canvas: null };
  function backdrop(kind, w, h, top, flags) {
    var dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1)), key = [kind, w, h, dpr, top, !!flags].join();
    if (ready.key !== key) {
      UI.free(ready.canvas);
      ready = { key: key, canvas: tag("canvas") };
      if (kind === "yard") window.M2_UNI.picture(ready.canvas, w, h, dpr);
      else window.M2_MAP.picture(ready.canvas, w, h, dpr, top, flags);
    }
    return ready;
  }
  // У каждого экрана свой холст: движок Safari не показывает холст, который вынули из страницы и вставили снова.
  function copy(pic, w, h) {
    var c = tag("canvas", "backdrop"), ctx;
    c.setAttribute("aria-hidden", "true");
    c.width = pic.width;
    c.height = pic.height;
    c.style.width = w + "px";
    c.style.height = h + "px";
    ctx = c.getContext("2d");
    if (ctx) ctx.drawImage(pic, 0, 0);
    return c;
  }

  /*
    Экран. o: kids - содержание (узлы), foot - низ панели с кнопками (узел или null), cls - класс экрана,
      top - строка над прокруткой, видна всегда (название университета на экранах со шкалами);
      scene - "campus" или "yard", open - светлая сцена, на телефоне видна над панелью; flags - флажки на зданиях.
    Возвращает { node, scroll, cue, rest, layout, destroy }. layout вызвать после вставки в страницу; если экрану нужно
    что-то пересчитать вместе с размерами, он кладет функцию в onLayout.
  */
  function screen(o) {
    var node = tag("section", "view view--pane" + (o.open ? " view--open" : "") + (o.cls ? " " + o.cls : ""));
    var api, pane = tag("div", "pane"), paper = tag("div", "pane__paper"), s = scroller("pane__scroll", o.kids), shade = tag("div", "shade"), gone = false, back = null, shown = "";
    shade.setAttribute("aria-hidden", "true");
    if (o.top) paper.appendChild(o.top);
    paper.appendChild(s.box);
    if (o.foot) paper.appendChild(o.foot);
    pane.appendChild(paper);
    node.appendChild(shade);
    node.appendChild(pane);
    function paint() {
      var w = Math.round(node.clientWidth), h = Math.round(node.clientHeight);
      if (gone || !w || !h || !SC.ready()) return;
      // На телефоне над короткой панелью виден кампус: здания ставим в середину свободного места (над ними могут быть флажки),
      // а если места мало, видна их верхняя часть. На компьютере флажков на фоне нет: панель закрывала бы их наполовину, они есть в ней самой.
      var phone = w < 768 && h > w, strip = h - paper.offsetHeight - 8, flags = !!o.flags && phone;
      var top = phone && strip > 40 ? Math.max(flags ? 42 : 16, Math.round((strip - 0.4 * w) * 0.5)) : undefined;
      var pic = backdrop(o.scene || "campus", w, h, top, flags);
      if (pic.key === shown) return;
      if (back) { node.removeChild(back); UI.free(back); }
      back = copy(pic.canvas, w, h);
      shown = pic.key;
      node.insertBefore(back, node.firstChild);
      node.classList.add("view--ready");
    }
    function layout() {
      node.style.height = Math.max(280, UI.winHeight() - node.offsetTop) + "px";
      s.cue();
      paint();
      if (api.onLayout) api.onLayout();
    }
    window.addEventListener("resize", layout);
    SC.whenReady(paint);
    api = { node: node, scroll: s.box, cue: s.cue, rest: s.rest, layout: layout, onLayout: null,
      destroy: function () { gone = true; window.removeEventListener("resize", layout); UI.free(back); } };
    return api;
  }

  /*
    Окно поверх экрана. o: host - экран, поверх которого оно открывается; label - id заголовка; kids - содержание;
      close - подпись кнопки, onClose - вызвать после закрытия. Кнопка закреплена внизу окна.
  */
  function modal(o) {
    var box = tag("div", "sheet"), paper = tag("div", "sheet__paper sheet__paper--foot"), s = scroller("sheet__scroll", o.kids), foot = tag("div", "pane__foot"), b = tag("button", "btn", o.close);
    var behind = Array.prototype.slice.call(o.host.children), from = document.activeElement;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", o.label);
    b.type = "button";
    foot.appendChild(b);
    paper.appendChild(s.box);
    paper.appendChild(foot);
    box.appendChild(paper);
    behind.forEach(function (n) { n.inert = true; });
    o.host.appendChild(box);
    s.cue();
    focusOn(document.getElementById(o.label));
    b.addEventListener("click", function () {
      behind.forEach(function (n) { n.inert = false; });
      if (box.parentNode) box.parentNode.removeChild(box);
      focusOn(from);
      if (o.onClose) o.onClose();
    });
    return box;
  }

  window.M2_PANES = { screen: screen, modal: modal };
})();
