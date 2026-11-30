(function () {
  'use strict';

  var state = { page: 1, pageSize: 50, q: '', status: 'all', matched: 0 };
  var $ = function (id) { return document.getElementById(id); };
  var headers = { 'Content-Type': 'application/json', 'X-TSC-Admin': '1' };

  var bstate = { page: 1, pageSize: 25, q: '', artist: 'all', matched: 0, loaded: false };

  function show(view) {
    ['login-view', 'setup-view', 'app-view', 'bookings-view'].forEach(function (id) { $(id).hidden = id !== view; });
    var signedIn = view === 'app-view' || view === 'bookings-view';
    $('logout').hidden = !signedIn;
    $('tabs').hidden = !signedIn;
    $('tab-newsletter').setAttribute('aria-pressed', view === 'app-view' ? 'true' : 'false');
    $('tab-bookings').setAttribute('aria-pressed', view === 'bookings-view' ? 'true' : 'false');
  }

  function fmtDateTime(value) {
    if (!value) return '';
    var d = new Date(value);
    return isNaN(d) ? '' : d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderBookings(data) {
    var c = data.counts || {};
    $('b-total').textContent = c.total != null ? c.total : '–';
    $('b-30').textContent = c.last30 != null ? c.last30 : '–';
    var chips = $('b-artists');
    chips.textContent = '';
    var select = $('b-artist');
    (c.byArtist || []).forEach(function (a) {
      chips.appendChild(el('li', 'chip', a.name + ': ' + a.count));
      if (a.slug && !select.querySelector('option[value="' + a.slug + '"]')) {
        var o = el('option', null, a.name);
        o.value = a.slug;
        select.appendChild(o);
      }
    });
    bstate.matched = data.matched || 0;
    var list = $('b-rows');
    list.textContent = '';
    (data.items || []).forEach(function (b) {
      var li = el('li', 'card');
      var top = el('div', 'card__top');
      top.appendChild(el('strong', 'card__artist', b.artist || 'Not specified'));
      top.appendChild(el('span', 'muted', fmtDateTime(b.createdAt)));
      li.appendChild(top);
      li.appendChild(el('p', 'card__who', [b.name, b.organization].filter(Boolean).join(' · ')));
      var dl = el('dl', 'card__facts');
      [['Email', b.email], ['Phone', b.phone], ['Event', b.eventType], ['Ticketing', b.ticketing], ['Date', b.eventDate], ['Where', b.city], ['Audience', b.audience], ['Budget', b.budget], ['Message', b.message], ['Page', b.sourcePage]]
        .forEach(function (pair) {
          if (!pair[1]) return;
          var row = el('div');
          row.appendChild(el('dt', null, pair[0]));
          var dd = el('dd');
          if (pair[0] === 'Email' || pair[0] === 'Phone') {
            var a = el('a', null, pair[1]);
            a.href = (pair[0] === 'Email' ? 'mailto:' : 'tel:') + pair[1];
            dd.appendChild(a);
          } else {
            dd.textContent = pair[1];
          }
          row.appendChild(dd);
          dl.appendChild(row);
        });
      li.appendChild(dl);
      var flags = el('p', 'card__flags muted');
      flags.textContent = 'Taskmaster: ' + (b.taskmasterOk == null ? '–' : (b.taskmasterOk ? 'received' : 'failed')) +
        ' · Email alert: ' + (b.emailAlertOk == null ? '–' : (b.emailAlertOk ? 'sent' : 'not sent'));
      li.appendChild(flags);
      list.appendChild(li);
    });
    $('b-empty').hidden = (data.items || []).length > 0;
    var pages = Math.max(1, Math.ceil(bstate.matched / bstate.pageSize));
    $('b-page-info').textContent = 'Page ' + bstate.page + ' of ' + pages + ' · ' + bstate.matched + ' shown by filter';
    $('b-prev').disabled = bstate.page <= 1;
    $('b-next').disabled = bstate.page >= pages;
    $('b-export').href = '/api/admin/enquiries?' + new URLSearchParams({ format: 'csv', q: bstate.q, artist: bstate.artist }).toString();
  }

  function loadBookings() {
    $('b-error').hidden = true;
    var params = new URLSearchParams({ q: bstate.q, artist: bstate.artist, page: String(bstate.page), pageSize: String(bstate.pageSize) });
    return api('/api/admin/enquiries?' + params.toString()).then(function (r) {
      if (r.status === 401) { show('login-view'); return; }
      if (r.status !== 200) { $('b-error').textContent = r.body.error || 'Could not load booking requests.'; $('b-error').hidden = false; return; }
      bstate.loaded = true;
      renderBookings(r.body);
    }).catch(function () { $('b-error').textContent = 'Network error. Try again.'; $('b-error').hidden = false; });
  }

  function api(path, options) {
    return fetch(path, Object.assign({ credentials: 'same-origin', cache: 'no-store' }, options || {})).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) { return { status: res.status, body: body }; });
    });
  }

  function fmtDate(value) {
    if (!value) return '';
    var d = new Date(value);
    return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function cell(text, className) {
    var td = document.createElement('td');
    if (className) td.className = className;
    td.textContent = text;
    return td;
  }

  function render(data) {
    var c = data.counts || {};
    $('stat-total').textContent = c.total != null ? c.total : '–';
    $('stat-active').textContent = c.active != null ? c.active : '–';
    $('stat-unsub').textContent = c.unsubscribed != null ? c.unsubscribed : '–';
    $('stat-30').textContent = c.last30 != null ? c.last30 : '–';
    state.matched = data.matched || 0;

    var tbody = $('rows');
    tbody.textContent = '';
    (data.items || []).forEach(function (row) {
      var tr = document.createElement('tr');
      tr.appendChild(cell(row.email, 'email'));
      tr.appendChild(cell(row.source || '—'));
      tr.appendChild(cell(fmtDate(row.subscribedAt), 'when'));
      var statusTd = document.createElement('td');
      var pill = document.createElement('span');
      pill.className = 'pill ' + (row.unsubscribed ? 'pill--off' : 'pill--on');
      pill.textContent = row.unsubscribed ? 'Unsubscribed' : 'Subscribed';
      statusTd.appendChild(pill);
      tr.appendChild(statusTd);
      var actionTd = document.createElement('td');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--ghost row-btn';
      btn.textContent = row.unsubscribed ? 'Resubscribe' : 'Unsubscribe';
      btn.setAttribute('aria-label', btn.textContent + ' ' + row.email);
      btn.addEventListener('click', function () { toggle(row, btn); });
      actionTd.appendChild(btn);
      tr.appendChild(actionTd);
      tbody.appendChild(tr);
    });
    $('empty').hidden = (data.items || []).length > 0;
    var pages = Math.max(1, Math.ceil(state.matched / state.pageSize));
    $('page-info').textContent = 'Page ' + state.page + ' of ' + pages + ' · ' + state.matched + ' shown by filter';
    $('prev').disabled = state.page <= 1;
    $('next').disabled = state.page >= pages;
    var params = new URLSearchParams({ format: 'csv', q: state.q, status: state.status });
    $('export').href = '/api/admin/subscribers?' + params.toString();
  }

  function load() {
    $('app-error').hidden = true;
    var params = new URLSearchParams({ q: state.q, status: state.status, page: String(state.page), pageSize: String(state.pageSize) });
    return api('/api/admin/subscribers?' + params.toString()).then(function (r) {
      if (r.status === 401) { show('login-view'); return; }
      if (r.status !== 200) { $('app-error').textContent = r.body.error || 'Could not load subscribers.'; $('app-error').hidden = false; return; }
      render(r.body);
    }).catch(function () { $('app-error').textContent = 'Network error. Try again.'; $('app-error').hidden = false; });
  }

  function toggle(row, btn) {
    btn.disabled = true;
    api('/api/admin/subscribers', { method: 'PATCH', headers: headers, body: JSON.stringify({ id: row.id, unsubscribed: !row.unsubscribed }) })
      .then(function (r) {
        if (r.status === 401) { show('login-view'); return; }
        if (r.status !== 200) { $('app-error').textContent = r.body.error || 'Update failed.'; $('app-error').hidden = false; btn.disabled = false; return; }
        load();
      });
  }

  function boot() {
    api('/api/admin/session').then(function (r) {
      if (!r.body.configured) { show('setup-view'); return; }
      if (r.body.authenticated) { show('app-view'); load(); } else { show('login-view'); $('password').focus(); }
    });

    $('login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('login-error');
      err.hidden = true;
      var submit = e.target.querySelector('button[type="submit"]');
      submit.disabled = true;
      api('/api/admin/login', { method: 'POST', headers: headers, body: JSON.stringify({ password: $('password').value }) })
        .then(function (r) {
          submit.disabled = false;
          if (r.status === 200) { $('password').value = ''; show('app-view'); load(); return; }
          err.textContent = r.body.error || 'Sign in failed.';
          err.hidden = false;
        });
    });

    $('logout').addEventListener('click', function () {
      api('/api/admin/logout', { method: 'POST', headers: headers }).then(function () { show('login-view'); });
    });

    var timer;
    $('q').addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = $('q').value; state.page = 1; load(); }, 250);
    });
    $('filters').addEventListener('submit', function (e) { e.preventDefault(); });
    $('status').addEventListener('change', function () { state.status = $('status').value; state.page = 1; load(); });
    $('prev').addEventListener('click', function () { if (state.page > 1) { state.page -= 1; load(); } });
    $('next').addEventListener('click', function () { state.page += 1; load(); });

    $('tab-newsletter').addEventListener('click', function () { show('app-view'); load(); });
    $('tab-bookings').addEventListener('click', function () { show('bookings-view'); loadBookings(); });
    var btimer;
    $('b-q').addEventListener('input', function () {
      clearTimeout(btimer);
      btimer = setTimeout(function () { bstate.q = $('b-q').value; bstate.page = 1; loadBookings(); }, 250);
    });
    $('b-filters').addEventListener('submit', function (e) { e.preventDefault(); });
    $('b-artist').addEventListener('change', function () { bstate.artist = $('b-artist').value; bstate.page = 1; loadBookings(); });
    $('b-prev').addEventListener('click', function () { if (bstate.page > 1) { bstate.page -= 1; loadBookings(); } });
    $('b-next').addEventListener('click', function () { bstate.page += 1; loadBookings(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
