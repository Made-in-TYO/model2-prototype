/*
  Содержание карточек университета: из текстов content.js собирает подзаголовки, списки и абзацы.
  Перенесено из app.js версии v5: порядок и оформление одинаковы для высокого и низкого уровня, отличается только текст.
  25.12 в подробную карточку «Правила верификации ИИ» (тогда «Проверка ответов ИИ») добавлен абзац о нарушении (part.violation).
  Какой уровень показать, решает app.js по группе участника.
*/
(function () {
  "use strict";

  var C = window.M2_CONTENT, tag = window.M2_UI.tag;
  var KEYS = ["program", "tr", "pvr", "ta"]; // порядок карточек в каждом университете

  function list(name, cls, items) {
    var n = tag(name, cls);
    items.forEach(function (t) { n.appendChild(tag("li", "", t)); });
    return n;
  }
  function programBody(showPrice) {
    var p = C.cards.program, facts = p.facts.text.slice();
    if (showPrice) facts.push(p.priceFact.text);
    return [tag("p", "card__name", p.name.text), list("ul", "facts", facts),
      tag("h3", "", p.aboutTitle.text), tag("p", "", p.about.text),
      tag("h3", "", p.defenseTitle.text), tag("p", "", p.defense.text)];
  }
  function stepsBody(part) {
    var out = [tag("p", "", part.lead.text)];
    if (part.steps) out.push(list("ol", "steps", part.steps.map(function (x) { return x.text; })), tag("p", "", part.after.text));
    if (part.violation) out.push(tag("p", "", part.violation.text));
    return out;
  }
  function sections(parts) {
    var out = [];
    parts.forEach(function (s) {
      out.push(tag("h3", "", s.h.text));
      if (s.list) out.push(list("ul", "crit", s.list.text));
      if (s.p) out.push(tag("p", "", s.p.text));
    });
    return out;
  }
  // key - карточка, level - high, low или none (none бывает только при включенном C_NO_INFO).
  function body(key, level, showPrice) {
    if (key === "program") return programBody(showPrice);
    if (level === "none") return [tag("p", "", C.cards.noInfo.text)];
    return key === "pvr" ? stepsBody(C.cards.pvr[level]) : sections(C.cards[key][level]);
  }
  function title(key) { return C.cards[key].title.text; }

  window.M2_CARDS = { KEYS: KEYS, body: body, title: title };
})();
