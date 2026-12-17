/* XSYSTEM · interacción de la página */
(function () {
  'use strict';

  var WHATSAPP = '528719676251'; // Número que recibe los formularios

  document.documentElement.classList.add('js');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  $('#year').textContent = new Date().getFullYear();

  /* Encabezado y menú */
  var header = $('.site-header');
  var nav = $('#nav');
  var toggle = $('.nav-toggle');
  function onScroll() { header.classList.toggle('is-stuck', window.scrollY > 12); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setNav(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    $('use', toggle).setAttribute('href', open ? '#i-close' : '#i-bars');
    if (open) header.classList.add('is-stuck'); else onScroll();
  }
  toggle.addEventListener('click', function () { setNav(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });

  /* Aparición al hacer scroll */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(function (el) { revealIO.observe(el); });

  /* Logos en movimiento: se duplican para que el ciclo no tenga cortes */
  if (!reduced) {
    $$('[data-marquee] .marquee__track').forEach(function (track) {
      $$('li', track).forEach(function (li) {
        var c = li.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        $('img', c).alt = '';
        track.appendChild(c);
      });
    });
  }

  /* Video del caso principal: en silencio mientras está en pantalla */
  (function video() {
    var v = $('#caseVideo');
    var btn = $('#soundBtn');
    var saveData = navigator.connection && navigator.connection.saveData;
    var withSound = false;

    if (!reduced && !saveData) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) {
          if (!withSound) { var p = v.play(); if (p) p.catch(function () {}); }
        } else {
          v.pause();
        }
      }, { threshold: .3 }).observe(v);
    }

    btn.addEventListener('click', function () {
      withSound = true;
      v.currentTime = 0;
      v.muted = false;
      v.controls = true;
      btn.hidden = true;
      v.play();
      v.focus();
    });
  })();

  /* Diálogos: visor de imágenes y aviso de privacidad */
  (function dialogs() {
    var box = $('#lightbox'), img = $('#lightboxImg'), cap = $('#lightboxCap'), priv = $('#privacy');
    $$('[data-lightbox]').forEach(function (b) {
      b.addEventListener('click', function () {
        img.src = b.getAttribute('data-lightbox');
        img.alt = $('img', b).alt;
        cap.textContent = b.getAttribute('data-caption');
        box.showModal();
      });
    });
    $$('[data-open-privacy]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); priv.showModal(); });
    });
    [box, priv].forEach(function (d) {
      d.addEventListener('click', function (e) {
        if (e.target === d || e.target.closest('[data-close]')) d.close();
      });
    });
  })();

  /* Formulario de diagnóstico que termina en WhatsApp */
  (function wizard() {
    var form = $('#diagForm');
    var steps = $$('.step', form);
    var bars = $$('.progress li', form);
    var prev = $('#prev'), next = $('#next'), send = $('#send');
    var statusEl = $('#stepStatus');
    var done = $('#done'), navEl = $('#wizNav'), again = $('#waAgain');
    var previewEl = $('#preview');
    var current = 0;

    function val(name) {
      var el = form.elements[name];
      return el && typeof el.value === 'string' ? el.value.trim() : '';
    }
    function checked(name) {
      return $$('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; });
    }
    function digits() {
      var d = val('tel').replace(/\D/g, '');
      if (d.length === 12 && d.indexOf('52') === 0) d = d.slice(2);
      if (d.length === 13 && d.indexOf('521') === 0) d = d.slice(3);
      return d;
    }

    function setErr(id, msg) {
      var e = $('#e-' + id);
      if (!e) return;
      e.textContent = msg || '';
      var field = e.closest('.field');
      if (field) field.classList.toggle('is-invalid', !!msg);
      var input = form.elements[id];
      if (input && input.setAttribute) {
        if (msg) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'e-' + id); }
        else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      }
    }

    function validate(step) {
      var firstBad = null;
      function check(id, ok, msg, focusEl) {
        setErr(id, ok ? '' : msg);
        if (!ok && !firstBad) firstBad = focusEl;
      }
      if (step === 0) {
        check('negocio', !!val('negocio'), 'Escribe el nombre de tu empresa o negocio.', form.elements.negocio);
        check('giro', checked('giro').length > 0, 'Elige el giro.', $('input[name="giro"]', form));
      }
      if (step === 1) {
        check('retos', checked('retos').length > 0, 'Elige al menos una opción.', $('input[name="retos"]', form));
      }
      if (step === 2) {
        check('nombre', !!val('nombre'), 'Escribe tu nombre.', form.elements.nombre);
        check('tel', digits().length === 10, 'Escribe un número de 10 dígitos.', form.elements.tel);
        check('aviso', form.elements.aviso.checked, 'Necesitamos que aceptes el aviso de privacidad.', form.elements.aviso);
      }
      if (firstBad) firstBad.focus();
      return !firstBad;
    }

    function message() {
      var giro = checked('giro')[0] || '';
      if (giro === 'Otro' && val('giroOtro')) giro = val('giroOtro');
      var contacto = val('nombre') + (val('cargo') ? ' (' + val('cargo') + ')' : '') + ', ' + digits();
      var lines = [
        'Hola XSYSTEM, solicito un diagnóstico:',
        '',
        '*Empresa:* ' + val('negocio'),
        '*Giro:* ' + giro,
        '*Equipo:* ' + val('tamano'),
        '*Ciudad:* ' + val('ciudad'),
        '',
        '*Retos:*'
      ];
      checked('retos').forEach(function (r) { lines.push('• ' + r); });
      if (val('detalle')) lines.push('', '*Detalle:* ' + val('detalle'));
      lines.push(
        '',
        '*Operan con:* ' + val('usa'),
        '*Servicio de interés:* ' + val('busca'),
        '*Para cuándo:* ' + val('cuando'),
        '',
        '*Contacto:* ' + contacto
      );
      return lines.join('\n');
    }
    function waUrl() { return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message()); }

    function show(n, focus) {
      current = n;
      steps.forEach(function (s, i) { s.hidden = i !== n; s.classList.toggle('is-on', i === n); });
      bars.forEach(function (b, i) { b.classList.toggle('is-on', i <= n); });
      prev.hidden = n === 0;
      next.hidden = n === steps.length - 1;
      send.hidden = n !== steps.length - 1;
      statusEl.textContent = 'Paso ' + (n + 1) + ' de ' + steps.length;
      if (n === steps.length - 1) previewEl.textContent = message();
      if (focus) {
        $('legend', steps[n]).focus({ preventScroll: true });
        var top = form.closest('.wizard').getBoundingClientRect().top;
        if (top < 70) window.scrollBy({ top: top - 90, behavior: reduced ? 'auto' : 'smooth' });
      }
    }

    next.addEventListener('click', function () { if (validate(current)) show(current + 1, true); });
    prev.addEventListener('click', function () { show(current - 1, true); });

    form.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio') {
        e.preventDefault();
        if (current < steps.length - 1) next.click(); else send.click();
      }
    });

    form.addEventListener('change', function (e) {
      if (e.target.name === 'giro') {
        var extra = $('#f-giro-otro');
        extra.hidden = e.target.value !== 'Otro';
        if (!extra.hidden) extra.focus();
        setErr('giro', '');
      }
      if (e.target.name === 'retos') setErr('retos', '');
      if (e.target.name === 'aviso') setErr('aviso', '');
      if (current === steps.length - 1) previewEl.textContent = message();
    });
    form.addEventListener('input', function (e) {
      if (e.target.name === 'negocio' || e.target.name === 'nombre' || e.target.name === 'tel') setErr(e.target.name, '');
      if (current === steps.length - 1) previewEl.textContent = message();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (current !== steps.length - 1) { next.click(); return; }
      if (!validate(current)) return;
      var url = waUrl();
      again.href = url;
      window.open(url, '_blank', 'noopener');
      steps.forEach(function (s) { s.hidden = true; });
      $('.progress', form).hidden = true;
      navEl.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
      statusEl.textContent = 'Formulario listo. Presiona enviar en WhatsApp.';
    });

    $('#restart').addEventListener('click', function () {
      form.reset();
      $('#f-giro-otro').hidden = true;
      done.hidden = true;
      navEl.hidden = false;
      $('.progress', form).hidden = false;
      show(0, true);
    });

    show(0, false);
  })();

  /* El botón flotante solo aparece fuera del inicio y del formulario */
  (function floatCta() {
    var cta = $('#floatCta');
    var seen = { hero: true, diagnostico: false };
    function update() { cta.classList.toggle('is-hidden', seen.hero || seen.diagnostico); }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id] = en.isIntersecting; });
      update();
    }, { threshold: .15 });
    io.observe($('#hero'));
    io.observe($('#diagnostico'));
    update();
  })();
})();
