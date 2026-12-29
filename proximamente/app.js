// Próximamente en Canvas: calcula las próximas 3 semanas (21 días) desde eventos.json (zona America/Mexico_City).
(function (root) {
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var LUGAR = 'Canvas 90, C. 1 Sur 330, Col. Juan Fernández Albarrán, Metepec';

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
    dias = dias || 21;
    var out = [];
    for (var i = 0; i < dias; i++) {
      var f = sumaDias(ahora.fecha, i), items = [];
      (data.recurrentes || []).forEach(function (r) {
        if (r.dias_semana.indexOf(diaSemana(f)) < 0 || f < r.desde) return;
        if (r.hasta && f > r.hasta) return;
        if ((r.excepciones || []).indexOf(f) >= 0) return;
        items.push(r);
      });
      (data.eventos || []).forEach(function (e) { if (e.fecha === f) items.push(e); });
      if (i === 0) items = items.filter(function (x) { return (x.fin ? minutos(x.fin) : minutos(x.inicio) + 120) > ahora.min; });
      if (!items.length) continue;
      items.sort(function (a, b) { return minutos(a.inicio) - minutos(b.inicio); });
      out.push({ fecha: f, items: items });
    }
    return out;
  }

  function etiquetaDia(fecha, hoy) {
    var d = new Date(fecha + 'T00:00:00Z');
    var rel = fecha === hoy ? 'Hoy' : fecha === sumaDias(hoy, 1) ? 'Mañana' : '';
    return { rel: rel, sem: DIAS[d.getUTCDay()], corto: DIAS_C[d.getUTCDay()], num: d.getUTCDate(), mes: MESES[d.getUTCMonth()] };
  }
  function hora12(h) {
    var m = minutos(h), hh = Math.floor(m / 60), mm = m % 60;
    return (hh % 12 || 12) + (mm ? ':' + ('0' + mm).slice(-2) : '') + (hh < 12 ? ' am' : ' pm');
  }

  // .ics de una actividad en hora local de Ciudad de México (UTC-6 todo el año desde 2022).
  function ics(x, fecha, url, ahora) {
    var esc = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\n/g, '\\n'); };
    var dt = function (h) { return fecha.replace(/-/g, '') + 'T' + h.replace(':', '') + '00'; };
    var uid = (fecha + '-' + x.titulo).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-') + '@canvas90.mx';
    var desc = [x.nota, 'Organiza: ' + x.organizador, url].filter(Boolean).join('\n');
    var lineas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Canvas 90//Proximamente//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VTIMEZONE', 'TZID:America/Mexico_City', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'END:STANDARD', 'END:VTIMEZONE',
      'BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + (ahora || new Date()).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART;TZID=America/Mexico_City:' + dt(x.inicio)]
      .concat(x.fin ? ['DTEND;TZID=America/Mexico_City:' + dt(x.fin)] : [])
      .concat(['SUMMARY:' + esc(x.titulo), 'DESCRIPTION:' + esc(desc), 'LOCATION:' + esc(LUGAR)], url ? ['URL:' + url] : [], ['END:VEVENT', 'END:VCALENDAR']);
    return lineas.map(dobla).join('\r\n') + '\r\n';
  }
  // RFC 5545: líneas de máximo 75 octetos, continuación con espacio.
  function dobla(l) {
    var out = [], cur = '', n = 0;
    Array.from(l).forEach(function (c) {
      var b = encodeURIComponent(c).replace(/%../g, '.').length;
      if (n + b > 75) { out.push(cur); cur = ' '; n = 1; }
      cur += c; n += b;
    });
    return out.concat(cur).join('\r\n');
  }

  function waEnlace(x, fecha) {
    if (!/^(52\d{10}|1\d{10})$/.test(x.whatsapp || "")) return null;
    var l = etiquetaDia(fecha, fecha);
    var t = x.whatsapp_texto || 'Hola, vi en Próximamente en Canvas: ' + x.titulo + ', el ' + l.sem + ' ' + l.num + ' de ' + l.mes + ' a las ' + hora12(x.inicio) + '. Quiero más información.';
    return 'https://wa.me/' + x.whatsapp + '?text=' + encodeURIComponent(t);
  }

  var api = { ahoraMX: ahoraMX, proximos: proximos, sumaDias: sumaDias, ics: ics, waEnlace: waEnlace };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---- Navegador ----
  var $ = function (id) { return document.getElementById(id); };
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COLORES = ['#167E8C', '#E8644F', '#E0A51E'];
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function link(href, cls, txt) {
    var a = el('a', cls, txt); a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function icono(d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = d; return s;
  }
  var IC = {
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
    comp: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12v7.5h14V12"/>',
    wa: '<path d="M20.4 11.8a8.4 8.4 0 0 1-12.4 7.4L4 20.3l1.1-3.9A8.4 8.4 0 1 1 20.4 11.8Z"/>',
    nota: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>'
  };
  function boton(cls, ic, txt) { var b = el('button', cls); b.type = 'button'; b.appendChild(icono(ic)); b.appendChild(el('span', null, txt)); return b; }
  function slug(s) { return s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function color(x) {
    if (x.color) return x.color;
    for (var h = 0, i = 0; i < x.organizador.length; i++) h = (h * 31 + x.organizador.charCodeAt(i)) >>> 0;
    return COLORES[h % COLORES.length];
  }
  function iniciales(n) { return n.split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p[0]; }).join('').toUpperCase(); }
  function absoluta(h) { return new URL(h, location.href).href; }

  function tarjeta(x, fecha, hoy, ahoraMin, repetida) {
    var id = slug(fecha + '-' + x.titulo), c = color(x);
    var li = el('li', 'act'); li.id = id; li.setAttribute('data-cat', x.categoria); li.style.setProperty('--org', c);
    if (c.toUpperCase() === '#167E8C') li.classList.add('oscuro');
    var cab = el('div', 'cab');
    cab.appendChild(el('span', 'hora', hora12(x.inicio) + (x.fin ? ' – ' + hora12(x.fin) : '')));
    if (x.cancelado) { li.classList.add('cancelado'); cab.appendChild(el('span', 'ahora', 'Cancelado')); }
    else if (fecha === hoy) {
      var vivo = minutos(x.inicio) <= ahoraMin;
      cab.appendChild(el('span', 'ahora', vivo ? 'Ya empezó' : minutos(x.inicio) >= 18 * 60 ? 'Esta noche' : 'Hoy'));
    }
    cab.appendChild(el('span', 'cat', x.categoria));
    li.appendChild(cab);
    li.appendChild(el('h3', null, x.titulo));
    var org = el('div', 'org');
    if (x.logo) { var lg = el('img', 'ava logo'); lg.src = x.logo; lg.alt = ''; lg.width = 36; lg.height = 36; org.appendChild(lg); }
    else { var av = el('span', 'ava', iniciales(x.organizador)); av.setAttribute('aria-hidden', 'true'); org.appendChild(av); }
    org.appendChild(el('span', null, x.organizador));
    li.appendChild(org);
    if (x.imagen && !repetida) {
      var fig = el('div', 'flyer'), im = el('img');
      im.src = x.imagen; im.alt = 'Cartel: ' + x.titulo; var primero = !tarjeta.hayImg; tarjeta.hayImg = true; im.loading = primero ? 'eager' : 'lazy'; if (primero) im.fetchPriority = 'high'; im.decoding = 'async';
      fig.appendChild(im); li.appendChild(fig);
    }
    var cuerpo = el('div', 'cuerpo');
    if (x.nota && !repetida) cuerpo.appendChild(el('p', 'nota', x.nota));
    if (x.cancelado) { li.appendChild(cuerpo); return li; }  // sin apartar, WhatsApp ni calendario
    var acc = el('div', 'acc');
    acc.appendChild(link(x.enlace, 'btn', x.boton || 'Ver a ' + x.organizador));
    // whatsapp2: segundo número del responsable; con dos, el botón dice el país.
    [x.whatsapp, x.whatsapp2].forEach(function (n, i) {
      if (!n) return;
      var wa = waEnlace(Object.assign({}, x, { whatsapp: n }), fecha);
      if (!wa) return;
      var txt = x.whatsapp2 ? 'WhatsApp ' + (n.charAt(0) === '1' ? 'EE. UU.' : 'México') : 'WhatsApp de ' + (x.whatsapp_nombre || x.organizador);
      var w = link(wa, 'btn wa'); w.appendChild(icono(IC.wa)); w.appendChild(el('span', null, txt)); acc.appendChild(w);
    });
    cuerpo.appendChild(acc);
    var mas = el('div', 'mas');
    var bc = boton('min', IC.cal, 'Agregar a mi calendario');
    bc.addEventListener('click', function () {
      var a = el('a'); a.href = URL.createObjectURL(new Blob([ics(x, fecha, absoluta(x.noticia || x.enlace))], { type: 'text/calendar;charset=utf-8' }));
      a.download = id + '.ics'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
    var bs = boton('min', IC.comp, 'Compartir');
    bs.addEventListener('click', function () {
      var url = location.origin + location.pathname + '#' + id, txt = bs.lastChild;
      if (navigator.share) { navigator.share({ title: x.titulo, text: x.titulo + ' en Canvas 90', url: url }).catch(function () {}); return; }
      var ok = function () { txt.textContent = 'Enlace copiado'; setTimeout(function () { txt.textContent = 'Compartir'; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { prompt('Copia el enlace:', url); });
      else prompt('Copia el enlace:', url);
    });
    mas.appendChild(bc); mas.appendChild(bs);
    if (x.mapa) { var m = link(x.mapa, 'min'); m.appendChild(el('span', null, 'Cómo llegar')); mas.appendChild(m); }
    if (x.noticia && x.noticia !== x.enlace) { var n = link(x.noticia, 'min'); n.appendChild(icono(IC.nota)); n.appendChild(el('span', null, 'Leer la noticia')); mas.appendChild(n); }
    cuerpo.appendChild(mas);
    li.appendChild(cuerpo);
    return li;
  }

  function pinta(dias, ahora) {
    var hoy = ahora.fecha, lista = $('lista'), chips = $('chips'), vacio = $('vacio'), tira = $('tira');
    lista.textContent = ''; chips.textContent = ''; tira.textContent = '';
    var porFecha = {}; dias.forEach(function (d) { porFecha[d.fecha] = d; });
    // Tira de días: hoy + 20 (3 semanas), con scroll horizontal.
    for (var i = 0; i < 21; i++) {
      var f = sumaDias(hoy, i), l = etiquetaDia(f, hoy), d = porFecha[f];
      var b = el('button', 'dt'); b.type = 'button'; b.setAttribute('data-fecha', f);
      b.appendChild(el('span', 'dc', i === 0 ? 'hoy' : l.corto));
      var dn = el('span', 'dn', String(l.num)); if (l.num === 1) dn.appendChild(el('small', null, l.mes.slice(0, 3))); b.appendChild(dn);
      b.appendChild(el('span', 'pt'));
      b.setAttribute('aria-label', l.sem + ' ' + l.num + ' de ' + l.mes + (d ? ', ' + d.items.length + (d.items.length > 1 ? ' actividades' : ' actividad') : ', sin actividades'));
      b.disabled = !d;
      b.addEventListener('click', function () {
        var s = $('dia-' + this.getAttribute('data-fecha'));
        if (s) s.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
      });
      tira.appendChild(b);
    }
    if (!dias.length) { vacio.hidden = false; chips.hidden = true; return; }
    vacio.hidden = true;
    var cats = [], vistos = {};  // actividad ya mostrada con su flyer: las siguientes fechas van compactas
    dias.forEach(function (d) {
      var l = etiquetaDia(d.fecha, hoy);
      var sec = el('section', 'dia'); sec.id = 'dia-' + d.fecha; sec.setAttribute('data-fecha', d.fecha);
      var h = el('h2', 'fecha' + (l.rel === 'Hoy' ? ' es-hoy' : ''));
      h.appendChild(el('span', 'rel', l.rel || (l.sem[0].toUpperCase() + l.sem.slice(1))));
      h.appendChild(el('span', 'sem', (l.rel ? l.sem + ' ' : '') + l.num + ' ' + l.mes.slice(0, 3)));
      sec.appendChild(h);
      var ul = el('ul', 'acts');
      d.items.forEach(function (x) {
        if (cats.indexOf(x.categoria) < 0) cats.push(x.categoria);
        var rep = !!x.imagen && vistos[x.titulo]; vistos[x.titulo] = true;
        ul.appendChild(tarjeta(x, d.fecha, hoy, ahora.min, rep));
      });
      sec.appendChild(ul); lista.appendChild(sec);
    });
    // Día visible marcado en la tira; al cargar, el primero con actividad.
    tira.querySelector('[data-fecha="' + dias[0].fecha + '"]').setAttribute('aria-current', 'true');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          Array.prototype.forEach.call(tira.children, function (b) {
            var on = b.getAttribute('data-fecha') === e.target.getAttribute('data-fecha');
            b.setAttribute('aria-current', String(on));
            if (on && window.scrollY > 40) tira.scrollTo({ left: b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' });
          });
        });
      }, { rootMargin: '-30% 0px -65% 0px' });
      Array.prototype.forEach.call(lista.children, function (s) { io.observe(s); });
    }
    if (cats.length >= 2) {
      chips.hidden = false;
      var filtra = function (c, btn) {
        Array.prototype.forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        Array.prototype.forEach.call(document.querySelectorAll('.act'), function (li) { li.hidden = !!c && li.getAttribute('data-cat') !== c; });
        Array.prototype.forEach.call(document.querySelectorAll('.dia'), function (s) {
          s.hidden = !s.querySelector('.act:not([hidden])');
          var t = tira.querySelector('[data-fecha="' + s.getAttribute('data-fecha') + '"]');
          if (t) t.disabled = s.hidden;
        });
      };
      [null].concat(cats).forEach(function (c) {
        var b = el('button', null, c || 'Todo'); b.type = 'button'; b.setAttribute('aria-pressed', String(!c));
        b.addEventListener('click', function () { filtra(c, b); }); chips.appendChild(b);
      });
    }
    if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
  }

  fetch('eventos.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (data) { var a = ahoraMX(); pinta(proximos(data, a), a); })
    .catch(function () { $('vacio').hidden = false; });
})(this);
