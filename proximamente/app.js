// Próximamente en Canvas: calcula los próximos 7 días desde eventos.json (zona America/Mexico_City).
(function (root) {
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function ahoraMX(d) {
    var p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(d || new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { fecha: p.year + '-' + p.month + '-' + p.day, min: +p.hour * 60 + +p.minute };
  }
  function sumaDias(fecha, n) {
    var d = new Date(fecha + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function diaSemana(fecha) { return new Date(fecha + 'T00:00:00Z').getUTCDay(); }
  function minutos(h) { var a = h.split(':'); return +a[0] * 60 + +a[1]; }

  // ahora = {fecha:'YYYY-MM-DD', min}. Devuelve [{fecha, items:[...]}], sin días vacíos ni pasados.
  function proximos(data, ahora, dias) {
    dias = dias || 7;
    var out = [];
    for (var i = 0; i <= dias; i++) {
      var f = sumaDias(ahora.fecha, i), items = [];
      (data.recurrentes || []).forEach(function (r) {
        if (r.dias_semana.indexOf(diaSemana(f)) < 0 || f < r.desde) return;
        if (r.hasta && f > r.hasta) return;
        if ((r.excepciones || []).indexOf(f) >= 0) return;
        items.push(r);
      });
      (data.eventos || []).forEach(function (e) { if (e.fecha === f) items.push(e); });
      if (i === 0) items = items.filter(function (x) { return minutos(x.fin || x.inicio) > ahora.min; });
      if (!items.length) continue;
      items.sort(function (a, b) { return minutos(a.inicio) - minutos(b.inicio); });
      out.push({ fecha: f, items: items });
    }
    return out;
  }

  function etiquetaDia(fecha, hoy) {
    var d = new Date(fecha + 'T00:00:00Z');
    var rel = fecha === hoy ? 'Hoy' : fecha === sumaDias(hoy, 1) ? 'Mañana' : '';
    return { rel: rel, sem: DIAS[d.getUTCDay()], num: d.getUTCDate(), mes: MESES[d.getUTCMonth()] };
  }
  function hora12(h) {
    var m = minutos(h), hh = Math.floor(m / 60), mm = m % 60;
    return (hh % 12 || 12) + (mm ? ':' + ('0' + mm).slice(-2) : '') + (hh < 12 ? ' am' : ' pm');
  }

  var api = { ahoraMX: ahoraMX, proximos: proximos, sumaDias: sumaDias };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---- Navegador ----
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function link(href, cls, txt) {
    var a = el('a', cls, txt); a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  function pinta(dias, hoy) {
    var lista = $('lista'), chips = $('chips'), vacio = $('vacio');
    lista.textContent = ''; chips.textContent = '';
    if (!dias.length) { vacio.hidden = false; chips.hidden = true; return; }
    vacio.hidden = true;
    var cats = [];
    dias.forEach(function (d) {
      var l = etiquetaDia(d.fecha, hoy);
      var sec = el('section', 'dia'); sec.setAttribute('aria-label', l.sem + ' ' + l.num + ' de ' + l.mes);
      var h = el('h2', 'fecha');
      if (l.rel) h.appendChild(el('span', 'rel', l.rel));
      h.appendChild(el('span', 'num', String(l.num)));
      h.appendChild(el('span', 'sem', l.sem + ' · ' + l.mes));
      sec.appendChild(h);
      var ul = el('ul', 'acts');
      d.items.forEach(function (x) {
        if (cats.indexOf(x.categoria) < 0) cats.push(x.categoria);
        var li = el('li', 'act'); li.setAttribute('data-cat', x.categoria);
        if (x.imagen) { var im = el('img'); im.src = x.imagen; im.alt = ''; im.loading = 'lazy'; im.width = 88; im.height = 88; li.appendChild(im); }
        var b = el('div', 'cuerpo');
        b.appendChild(el('div', 'hora', hora12(x.inicio) + (x.fin ? ' a ' + hora12(x.fin) : '')));
        b.appendChild(el('h3', null, x.titulo));
        var q = el('div', 'quien'); q.appendChild(el('span', 'cat', x.categoria)); q.appendChild(document.createTextNode(' ' + x.organizador));
        b.appendChild(q);
        if (x.nota) b.appendChild(el('p', 'nota', x.nota));
        var acc = el('div', 'acc');
        acc.appendChild(link(x.enlace, 'btn', x.boton || 'Ver a ' + x.organizador));
        if (x.noticia && x.noticia !== x.enlace) acc.appendChild(link(x.noticia, 'sec', 'Leer la noticia'));
        b.appendChild(acc); li.appendChild(b); ul.appendChild(li);
      });
      sec.appendChild(ul); lista.appendChild(sec);
    });
    if (cats.length < 2) { chips.hidden = true; return; }
    function filtra(c, btn) {
      Array.prototype.forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      Array.prototype.forEach.call(document.querySelectorAll('.act'), function (li) { li.hidden = !!c && li.getAttribute('data-cat') !== c; });
      Array.prototype.forEach.call(document.querySelectorAll('.dia'), function (s) { s.hidden = !s.querySelector('.act:not([hidden])'); });
    }
    [null].concat(cats).forEach(function (c) {
      var b = el('button', null, c || 'Todo'); b.type = 'button'; b.setAttribute('aria-pressed', String(!c));
      b.addEventListener('click', function () { filtra(c, b); }); chips.appendChild(b);
    });
  }

  fetch('eventos.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (data) { var a = ahoraMX(); pinta(proximos(data, a), a.fecha); })
    .catch(function () { $('vacio').hidden = false; });
})(this);
