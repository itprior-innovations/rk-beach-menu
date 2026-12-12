(function () {
  var M = null, picks = [], SPICE = ['Mild', 'Regular', 'Spicy'];

  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function money(n) { return M.currency + Number(n).toLocaleString('en-IN'); }
  function itemById(id) { var f = null; M.sections.forEach(function (s) { s.items.forEach(function (i) { if (i.id === id) f = i; }); }); return f; }
  function pickOf(id) { for (var i = 0; i < picks.length; i++) if (picks[i].id === id) return picks[i]; return null; }
  function total() { return picks.reduce(function (t, p) { var it = itemById(p.id); return t + (it && it.p ? it.p : 0); }, 0); }

  var CHILLI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 4c3 0 5 2 5 5 0 4-3 7-6 9 0-3 0-6 1-9C4 8 3 6 6 4z"/><path d="M16 5c2 1 3 3 3 5"/></svg>';
  var HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 20.5s-7.2-4.6-7.2-10A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.2 2.9c0 5.4-7.2 10-7.2 10z"/></svg>';

  function card(it, eager) {
    var d = el('article', 'dish');
    d.setAttribute('data-id', it.id);
    var fig;
    if (it.img) {
      fig = el('figure', null,
        '<img src="' + esc(it.img) + '" alt="' + esc(it.n) + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">' +
        (it.tag ? '<span class="badge">' + CHILLI + esc(it.tag) + '</span>' : ''));
    } else {
      fig = el('div', 'noimg', '');
      fig.style.display = 'none';
    }
    var heart = el('button', 'heart' + (pickOf(it.id) ? ' on' : ''), HEART);
    heart.setAttribute('aria-label', 'Add ' + it.n + ' to my picks');
    heart.setAttribute('data-h', it.id);
    fig.appendChild(heart);
    var meta = el('div', 'dmeta',
      '<div class="l1"><h3>' + esc(it.n) + '</h3><p class="price">' + (it.p ? money(it.p) : '') + '</p></div>' +
      '<p class="desc">' + esc(it.d || '') + '</p>');
    d.appendChild(fig); d.appendChild(meta);
    d.addEventListener('click', function (e) {
      var h = e.target.closest('[data-h]');
      if (h) { e.stopPropagation(); toggle(it.id, h); return; }
      openDish(it.id);
    });
    return d;
  }

  function row(it) {
    var r = el('div', 'row',
      '<div class="rt"><h3>' + esc(it.n) + '</h3><p class="desc">' + esc(it.d || '') + '</p></div>' +
      '<p class="price">' + (it.p ? money(it.p) : '') + '</p>');
    r.addEventListener('click', function () { openDish(it.id); });
    return r;
  }

  function render() {
    var tabs = $('#tabs'), main = $('#menu');
    tabs.innerHTML = ''; main.innerHTML = '';
    M.sections.forEach(function (s, si) {
      var b = el('button', si === 0 ? 'on' : '', esc(s.title));
      b.setAttribute('data-go', s.id);
      b.addEventListener('click', function () {
        var t = document.getElementById('sec-' + s.id);
        if (t) window.scrollTo({ top: t.offsetTop - 104, behavior: 'smooth' });
      });
      tabs.appendChild(b);

      var sec = el('section', 'sec');
      sec.id = 'sec-' + s.id;
      sec.innerHTML = '<div class="shead"><h2>' + esc(s.title) + '</h2><span class="rule"></span></div>' +
        (s.blurb ? '<p class="sblurb">' + esc(s.blurb) + '</p>' : '');
      var withImg = s.items.filter(function (i) { return !!i.img; });
      var without = s.items.filter(function (i) { return !i.img; });
      if (withImg.length) {
        var g = el('div', 'grid');
        withImg.forEach(function (it, k) { g.appendChild(card(it, k === 0)); });
        sec.appendChild(g);
      }
      if (without.length) {
        var rl = el('div', 'rowlist');
        without.forEach(function (it) { rl.appendChild(row(it)); });
        sec.appendChild(rl);
      }
      main.appendChild(sec);
    });
  }

  /* scroll spy */
  function spy() {
    var secs = [].slice.call(document.querySelectorAll('.sec'));
    if (!secs.length) return;
    var y = window.scrollY + 140, cur = secs[0].id;
    secs.forEach(function (s) { if (s.offsetTop <= y) cur = s.id; });
    [].forEach.call(document.querySelectorAll('#tabs button'), function (b) {
      b.classList.toggle('on', 'sec-' + b.getAttribute('data-go') === cur);
    });
  }

  function syncHearts() {
    [].forEach.call(document.querySelectorAll('[data-h]'), function (b) {
      b.classList.toggle('on', !!pickOf(b.getAttribute('data-h')));
    });
  }

  function syncBar() {
    var bar = $('#bar');
    if (!picks.length) { bar.hidden = true; return; }
    bar.hidden = false;
    $('#barTotal').textContent = money(total());
  }

  function toggle(id, src) {
    var it = itemById(id), p = pickOf(id);
    if (p) picks = picks.filter(function (x) { return x.id !== id; });
    else picks.push({ id: id, spice: it.spice ? 'Regular' : '' });
    syncHearts(); syncBar(); syncDrawer(); syncAdd();
  }

  /* dish sheet */
  var openId = null;
  function openDish(id) {
    var it = itemById(id), sh = $('#dish');
    openId = id;
    var imgWrap = sh.querySelector('.dimg');
    if (it.img) { imgWrap.style.display = ''; $('#dImg').src = it.img; $('#dImg').alt = it.n; }
    else { imgWrap.style.display = 'none'; }
    $('#dName').textContent = it.n;
    $('#dPrice').textContent = it.p ? money(it.p) : '';
    $('#dDesc').textContent = it.long || it.d || '';
    var sp = $('#dSpice');
    if (it.spice) {
      var p = pickOf(id);
      var cur = (p && p.spice) || 'Regular';
      sp.innerHTML = '<small>How spicy?</small><div>' + SPICE.map(function (k) {
        return '<button data-sp="' + k + '" class="' + (k === cur ? 'on' : '') + '">' + k + '</button>';
      }).join('') + '</div>';
      [].forEach.call(sp.querySelectorAll('[data-sp]'), function (b) {
        b.addEventListener('click', function () {
          [].forEach.call(sp.querySelectorAll('[data-sp]'), function (x) { x.classList.toggle('on', x === b); });
          var p2 = pickOf(id);
          if (p2) { p2.spice = b.getAttribute('data-sp'); syncDrawer(); }
          else { sh.dataset.spice = b.getAttribute('data-sp'); }
        });
      });
    } else sp.innerHTML = '';
    sh.hidden = false; $('#scrim').hidden = false;
    syncAdd();
  }
  function syncAdd() {
    var b = $('#dAdd'); if (!b) return;
    var on = openId && pickOf(openId);
    b.classList.toggle('on', !!on);
    b.querySelector('span').textContent = on ? 'In my picks' : 'Add to my picks';
  }
  function closeSheets() {
    $('#dish').hidden = true; $('#drawer').hidden = true; $('#scrim').hidden = true; openId = null;
  }

  /* drawer */
  function syncDrawer() {
    var ul = $('#plist');
    ul.innerHTML = '';
    if (!picks.length) { ul.innerHTML = '<li class="empty">Nothing picked yet. Tap a dish to add it.</li>'; }
    picks.forEach(function (p) {
      var it = itemById(p.id); if (!it) return;
      var li = el('li', null,
        '<img src="' + esc(it.thumb || it.img || '') + '" alt="">' +
        '<span class="nm">' + esc(it.n) + (p.spice ? ' · <span style="color:#9db2ae">' + esc(p.spice) + '</span>' : '') + '</span>' +
        '<span class="pr">' + (it.p ? money(it.p) : '') + '</span>');
      var rm = el('button', 'rm', '&times;');
      rm.setAttribute('aria-label', 'Remove ' + it.n);
      rm.addEventListener('click', function () { toggle(it.id); });
      li.appendChild(rm);
      ul.appendChild(li);
    });
    $('#total').textContent = money(total());
  }

  function boot() {
    fetch('menu.json?v=1').then(function (r) { return r.json(); }).then(function (m) {
      M = m;
      document.title = m.brand + ' | ' + m.title;
      $('#kicker').textContent = m.place;
      $('#title').textContent = m.title;
      $('#intro').textContent = m.intro;
      $('#footnote').textContent = m.footnote;
      $('#placeLine').textContent = m.placeLine || '';
      var st = $('#strip');
      (m.placePhotos || []).forEach(function (p) {
        var f = el('figure', null, '<img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" loading="lazy" decoding="async">');
        st.appendChild(f);
      });
      render(); syncBar(); syncDrawer(); spy();
      var Q = new URLSearchParams((location.hash||'').replace(/^#/,''));
      if (Q.get('open')) setTimeout(function () { openDish(Q.get('open')); }, 60);
      if (Q.get('picks')) setTimeout(function () { picks = [{ id: 'muri-mixture', spice: 'Spicy' }, { id: 'peanut-masala', spice: 'Regular' }]; syncHearts(); syncBar(); syncDrawer(); $('#drawer').hidden = false; $('#scrim').hidden = false; }, 60);
      if (Q.get('shot')) setTimeout(function () { window.scrollTo(0, +Q.get('shot')); }, 80);
      window.addEventListener('scroll', spy, { passive: true });
    }).catch(function () {
      $('#menu').innerHTML = '<p style="padding:40px 16px;color:#9db2ae">Menu could not load. Please refresh.</p>';
    });

    $('#bar').addEventListener('click', function () { $('#drawer').hidden = false; $('#scrim').hidden = false; syncDrawer(); });
    $('#picksBtn').addEventListener('click', function () { $('#drawer').hidden = false; $('#scrim').hidden = false; syncDrawer(); });
    $('#scrim').addEventListener('click', closeSheets);
    [].forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', closeSheets); });
    $('#dAdd').addEventListener('click', function () {
      if (!openId) return;
      var p = pickOf(openId);
      if (p) { toggle(openId); }
      else {
        var sp = $('#dish').dataset.spice || 'Regular';
        picks.push({ id: openId, spice: itemById(openId).spice ? sp : '' });
        syncHearts(); syncBar(); syncDrawer(); syncAdd();
      }
    });
    $('#clear').addEventListener('click', function () { picks = []; syncHearts(); syncBar(); syncDrawer(); syncAdd(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheets(); });
  }

  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
