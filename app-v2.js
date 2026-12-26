(function () {
'use strict';
var BUILD = '2026.12.26';
var D = document, PAGE = D.body.getAttribute('data-page') || 'static';
var CATS = {
  warehouse: { name: 'Warehouse', title: 'Warehouse Jobs', desc: 'Packing, loading, forklift and shipping jobs.' },
  remote: { name: 'Remote', title: 'Remote Jobs', desc: 'Work from home jobs.' },
  noexp: { name: 'No Experience', title: 'No Experience Jobs', desc: 'Jobs that train you on the first day.' }
};
var CAT_KEYS = ['warehouse', 'remote', 'noexp'];
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
var STATES = {AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',DC:'Washington, DC'};
var DEFAULT_SETTINGS = {
  siteName: 'JobNest USA', tagline: 'Find Your Dream Job',
  introLine: 'Discover the latest job opportunities across the United States. Apply easily and build your future.',
  contactEmail: 'jobnestusa@gmail.com',
  menu: [{label:'Home',url:'./index.html'},{label:'Warehouse Jobs',url:'./category.html?c=warehouse'},{label:'Remote Jobs',url:'./category.html?c=remote'},{label:'No Experience Jobs',url:'./category.html?c=noexp'}],
  pageSize: 8, popular: ['Warehouse','Remote','Cashier','Driver']
};
var S = { settings: DEFAULT_SETTINGS, jobs: [], ads: null, updated: '', jobsOk: false };

/* ---------- helpers ---------- */
function q(s, r) { return (r || D).querySelector(s); }
function qa(s, r) { return [].slice.call((r || D).querySelectorAll(s)); }
function el(tag, attrs, kids) {
  var e = D.createElement(tag), k;
  if (attrs) for (k in attrs) {
    if (k === 'text') e.textContent = attrs[k];
    else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k]);
  }
  (kids || []).forEach(function (c) { if (c == null) return; e.appendChild(typeof c === 'string' ? D.createTextNode(c) : c); });
  return e;
}
function setText(sel, t) { var n = q(sel); if (n) n.textContent = t; }
function clear(n) { while (n && n.firstChild) n.removeChild(n.firstChild); }
function param(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } }
function getJSON(u) {
  return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return null; });
}
function isHttps(u) { try { return new URL(u).protocol === 'https:'; } catch (e) { return false; } }
function isNum(n) { return typeof n === 'number' && isFinite(n); }
function dayNum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; }
var TODAY = (function () { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5; })();
function fmtDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? MONTHS[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1] : ''; }
function effDay(j) {
  var d = dayNum(j.postedDate);
  if (isNaN(d)) return NaN;
  if (j.sample) { var u = dayNum(S.updated); if (!isNaN(u)) return TODAY - Math.max(0, u - d); }
  return d;
}
function age(j) { return isNaN(j._day) ? NaN : Math.max(0, TODAY - j._day); }
function ageText(j) {
  var n = age(j); if (isNaN(n)) return '';
  if (n === 0) return 'Posted today';
  if (n === 1) return 'Posted 1 day ago';
  if (n < 60) return 'Posted ' + n + ' days ago';
  return 'Posted on ' + fmtDate(j.postedDate);
}
var MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function dayStr(n, yr) { if (isNaN(n)) return ''; var d = new Date(n * 864e5); return MS[d.getUTCMonth()] + ' ' + d.getUTCDate() + (yr ? ', ' + d.getUTCFullYear() : ''); }
function shiftDay(j, field) {
  var d = dayNum(j[field]); if (isNaN(d)) return NaN;
  if (j.sample) { var u = dayNum(S.updated); if (!isNaN(u)) return d + (TODAY - u); }
  return d;
}
function openings(j) { return isNum(j.openings) && j.openings > 0 ? (j.openings === 1 ? '1 opening' : j.openings + ' openings') : ''; }
function windowInfo(j) {
  var st = j._start, en = j._end, o = { range: '', left: '', urgent: false };
  if (!isNaN(st) && !isNaN(en)) o.range = 'Apply ' + dayStr(st) + ' \u2013 ' + dayStr(en);
  else if (!isNaN(en)) o.range = 'Apply by ' + dayStr(en);
  if (!isNaN(st) && st > TODAY) { var w = st - TODAY; o.left = 'Opens in ' + w + (w === 1 ? ' day' : ' days'); }
  else if (!isNaN(en)) {
    var n = en - TODAY;
    o.left = n <= 0 ? 'Closes today' : (n === 1 ? '1 day left' : n + ' days left');
    o.urgent = n <= 3;
  }
  return o;
}
function isNew(j) { var n = age(j); return !isNaN(n) && n <= 3; }
function payBig(j) {
  if (isNum(j.payMin) && isNum(j.payMax)) return j.payMin === j.payMax ? '$' + j.payMin : '$' + j.payMin + '\u2013$' + j.payMax;
  return j.pay || 'See details';
}
function payUnit(j) {
  var p = j.pay || '';
  if (/hour/i.test(p)) return 'an hour';
  if (/year|salary/i.test(p)) return 'a year';
  if (/week/i.test(p)) return 'a week';
  if (/month/i.test(p)) return 'a month';
  return '';
}
function payNum(j) { return isNum(j.payMax) ? j.payMax : (isNum(j.payMin) ? j.payMin : 0); }
function loc(j) { return j.city && j.state ? j.city + ', ' + j.state : (j.city || j.state || ''); }
function catTitle(j) { return CATS[j.category] ? CATS[j.category].title : 'Jobs'; }
function jobUrl(j) { return './job.html?id=' + encodeURIComponent(j.id); }
function validJob(j) {
  return j && j.status === 'published' && typeof j.id === 'string' && j.id && typeof j.title === 'string' && j.title &&
    typeof j.company === 'string' && j.company && isHttps(j.apply);
}

/* ---------- ads ---------- */
function slot(id) {
  var a = S.ads && S.ads.slots && S.ads.slots[id];
  return a && a.enabled === true && typeof a.code === 'string' && a.code.trim() ? a : null;
}
function newBox(id, extra) {
  var a = slot(id); if (!a || a.type === 'sticky') return null;
  return el('div', { 'class': 'ad' + (a.type === 'rect300x250' ? ' r' : '') + (extra ? ' ' + extra : ''), 'data-slot': id },
    [el('span', { 'class': 'al', text: 'Advertisement' }), el('div', { 'class': 'ad-body' })]);
}
function prepStaticAds() {
  qa('[data-ad]').forEach(function (p) {
    var id = p.getAttribute('data-ad'), a = slot(id);
    if (!a) { p.parentNode.removeChild(p); return; }
    if (a.type === 'sticky') { registerSticky(id); p.parentNode.removeChild(p); return; }
    var b = newBox(id, p.getAttribute('class') || '');
    p.parentNode.replaceChild(b, p);
  });
}
function fresh(old, ctl) {
  var s = D.createElement('script'), i;
  for (i = 0; i < old.attributes.length; i++) s.setAttribute(old.attributes[i].name, old.attributes[i].value);
  s.text = old.text || old.textContent || '';
  if (s.getAttribute('src')) {
    ctl.pending++; s.async = false;
    s.onload = s.onerror = function () { ctl.pending--; if (!ctl.pending) ctl.done(); };
  }
  return s;
}
function mountOne(box, cb) {
  var a = slot(box.getAttribute('data-slot'));
  box.setAttribute('data-done', '1');
  if (!a) { if (box.parentNode) box.parentNode.removeChild(box); return cb(); }
  var body = q('.ad-body', box), fin = false;
  var ctl = { pending: 0, done: function () { if (!fin) { fin = true; cb(); } } };
  var t = D.createElement('template'); t.innerHTML = a.code;
  [].slice.call(t.content.childNodes).forEach(function (n) {
    if (n.nodeName === 'SCRIPT') { body.appendChild(fresh(n, ctl)); return; }
    var c = D.importNode(n, true);
    body.appendChild(c);
    if (c.querySelectorAll) qa('script', c).forEach(function (o) { o.parentNode.replaceChild(fresh(o, ctl), o); });
  });
  if (!ctl.pending) setTimeout(ctl.done, 0);
  setTimeout(ctl.done, 4000);
}
var mountTimer, running = false;
function dedupeAds() {
  qa('.ad').forEach(function (b) {
    var p = b.previousElementSibling;
    if (p && p.classList.contains('ad') && b.parentNode) b.parentNode.removeChild(b);
  });
}
function runQueue() {
  if (running) return;
  var next = q('.ad[data-slot]:not([data-done])');
  if (!next) return;
  running = true;
  mountOne(next, function () { running = false; runQueue(); });
}
function refreshAds() {
  clearTimeout(mountTimer);
  mountTimer = setTimeout(function () { dedupeAds(); runQueue(); }, 400);
}
var bar = null;
function registerSticky(id) {
  if (bar) return;
  bar = el('div', { 'class': 'sticky-ad', 'data-slot': id }, [
    el('button', { 'class': 'x', type: 'button', 'aria-label': 'Close advertisement', text: '\u00D7' }),
    el('span', { 'class': 'al small', text: 'Advertisement' }),
    el('div', { 'class': 'ad-body' })]);
  q('.x', bar).addEventListener('click', function () { bar.setAttribute('data-closed', '1'); bar.classList.remove('show'); D.body.classList.remove('has-sticky'); });
  D.body.appendChild(bar);
  function onScroll() {
    if (bar.getAttribute('data-closed') || window.scrollY < window.innerHeight) return;
    if (!window.matchMedia('(max-width:767px)').matches) return;
    bar.classList.add('show'); D.body.classList.add('has-sticky');
    if (!bar.getAttribute('data-done')) mountOne(bar, function () {});
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if (/^[AKPMD]4$/.test(id)) setTimeout(function () {
    if (!window.matchMedia('(max-width:767px)').matches) return;
    bar.classList.add('show'); D.body.classList.add('has-sticky'); mountOne(bar, function () {});
  }, 1000);
}

/* ---------- shared UI ---------- */
function applySettings() {
  var st = S.settings;
  qa('.site-name').forEach(function (n) { n.textContent = st.siteName; });
  qa('[data-tagline]').forEach(function (n) { n.textContent = st.tagline; });
  qa('[data-intro]').forEach(function (n) { n.textContent = st.introLine; });
  qa('[data-contact]').forEach(function (n) {
    if (st.contactEmail) { n.textContent = st.contactEmail; n.setAttribute('href', 'mailto:' + st.contactEmail); }
  });
  var nav = q('#nav');
  if (nav && st.menu && st.menu.length) {
    clear(nav);
    st.menu.forEach(function (m) {
      if (!m || !m.label || !m.url) return;
      if (/^\s*(javascript|data):/i.test(m.url)) return;
      nav.appendChild(el('a', { href: m.url, text: m.label }));
    });
  }
}
function initMenu() {
  var b = q('#menu-btn'), n = q('#nav');
  if (!b || !n) return;
  b.addEventListener('click', function () { var o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
}
function loadError(msg) {
  var box = q('[data-load-error]');
  var m = el('div', { 'class': 'msg', role: 'alert' }, [
    el('b', { text: msg || "We couldn't load the job list right now." }),
    el('p', { text: 'Please refresh the page or try again in a few minutes.' }),
    el('a', { 'class': 'btn btn-p', href: './index.html', text: 'Back to home' })]);
  if (box) { clear(box); box.appendChild(m); box.hidden = false; }
}
function cardWindow(j) {
  var w = windowInfo(j), op = openings(j);
  if (!op && !w.range && !w.left) return null;
  var l1 = el('div', { 'class': 'dl' }, [op ? el('b', { text: op }) : null, op && w.range ? ' \u00B7 ' : null, w.range || null]);
  var kids = [l1];
  if (w.left) kids.push(el('div', { 'class': 'dl' + (w.urgent ? ' urgent' : ''), text: w.left }));
  return el('div', null, kids);
}
function card(j, compact) {
  var unit = payUnit(j);
  var t = el('h3', null, [j.title]);
  if (isNew(j)) t.appendChild(el('span', { 'class': 'badge', text: 'New' }));
  var co = el('div', { 'class': 'co' }, [j.company]);
  if (j.sample === true) co.appendChild(el('span', { 'class': 'tag', text: 'Sample' }));
  var top = el('div', { 'class': 'ct' }, [el('span', { 'class': 'av', 'aria-hidden': 'true', text: (j.company.charAt(0) || '?').toUpperCase() }), el('div', null, [t, co])]);
  var meta = [loc(j), j.jobType].filter(Boolean).join(' \u00B7 ');
  return el('a', { 'class': 'card' + (compact ? ' compact' : ''), href: jobUrl(j) }, [top,
    el('div', { 'class': 'pay2' }, [payBig(j), unit ? el('small', { text: ' ' + unit }) : null]),
    meta ? el('div', { 'class': 'loc', text: meta }) : null,
    ageText(j) ? el('div', { 'class': 'posted', text: ageText(j) }) : null,
    cardWindow(j),
    compact ? null : el('span', { 'class': 'btn btn-p', text: 'View job' })]);
}
function pagerHtml(box, total, page, size, hrefFor, go) {
  clear(box);
  var pages = Math.ceil(total / size);
  if (pages <= 1) return;
  function link(label, n, cur, off) {
    var a = el('a', { 'class': 'pg' + (off ? ' off' : ''), href: hrefFor(n), 'aria-current': cur ? 'page' : null, 'aria-label': /^\d+$/.test(label) ? 'Page ' + label : label, text: label });
    a.addEventListener('click', function (e) { e.preventDefault(); if (!off) go(n); });
    return a;
  }
  box.appendChild(link('Previous', page - 1, false, page <= 1));
  var list = [], i;
  if (pages <= 7) for (i = 1; i <= pages; i++) list.push(i);
  else {
    list.push(1);
    var s = Math.max(2, page - 1), e = Math.min(pages - 1, page + 1);
    if (s > 2) list.push(0);
    for (i = s; i <= e; i++) list.push(i);
    if (e < pages - 1) list.push(0);
    list.push(pages);
  }
  list.forEach(function (n) {
    if (!n) box.appendChild(el('span', { 'class': 'small', text: '\u2026' }));
    else box.appendChild(link(String(n), n, n === page, false));
  });
  var nx = link('Next', page + 1, false, page >= pages);
  if (page < pages) { nx.classList.add('next'); nx.textContent = 'Next '; nx.appendChild(el('span', { 'class': 'arr', 'aria-hidden': 'true', text: '\u203A' })); }
  box.appendChild(nx);
  box.appendChild(el('div', { 'class': 'small pgx', text: 'Page ' + page + ' of ' + pages }));
}

/* ---------- list browser (home + category) ---------- */
function initBrowser(fixedCat) {
  var size = Math.max(1, parseInt(S.settings.pageSize, 10) || 10);
  var feedAds = fixedCat ? [['C7', 0], ['C2', 3], ['C3', 6], ['C4', 10]] : [['H2', 2], ['H3', 4], ['H9', 6], ['H4', 10]];
  var st;
  function readState() {
    var c = fixedCat || param('cat');
    return {
      cat: CATS[c] ? c : 'all', q: param('q') || '', st: param('st') || '',
      type: ['Full-time', 'Part-time'].indexOf(param('type')) > -1 ? param('type') : 'all',
      shift: SHIFTS.indexOf(param('shift') || param('type')) > -1 ? (param('shift') || param('type')) : 'all',
      days: [1, 3, 7].indexOf(+param('days')) > -1 ? +param('days') : 0,
      min: parseInt(param('min'), 10) || 0, sort: param('sort') === 'pay' ? 'pay' : 'new',
      p: Math.max(1, parseInt(param('p'), 10) || 1)
    };
  }
  function qs(s, p) {
    var o = [];
    if (!fixedCat && s.cat !== 'all') o.push('cat=' + s.cat);
    if (fixedCat) o.push('c=' + fixedCat);
    if (s.q) o.push('q=' + encodeURIComponent(s.q));
    if (s.st) o.push('st=' + encodeURIComponent(s.st));
    if (s.type !== 'all') o.push('type=' + encodeURIComponent(s.type));
    if (s.shift !== 'all') o.push('shift=' + s.shift);
    if (s.days) o.push('days=' + s.days);
    if (s.min) o.push('min=' + s.min);
    if (s.sort !== 'new') o.push('sort=' + s.sort);
    if (p > 1) o.push('p=' + p);
    return '?' + o.join('&');
  }
  function matches(j) {
    if (st.cat !== 'all' && j.category !== st.cat) return false;
    if (st.st && j.state !== st.st) return false;
    if (st.type !== 'all' && j.jobType !== st.type) return false;
    if (st.shift !== 'all' && (j.schedule || []).indexOf(st.shift) < 0) return false;
    if (st.days && !(age(j) <= st.days)) return false;
    if (st.min && payNum(j) < st.min) return false;
    if (st.q) {
      var hay = [j.title, j.company, j.city, j.state, CATS[j.category] ? CATS[j.category].name : '', j.jobType].join(' ').toLowerCase();
      var words = st.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }
  function sync() {
    var f = q('#q'); if (f) f.value = st.q;
    var s = q('#st'); if (s) s.value = st.st;
    var m = q('#min'); if (m) m.value = String(st.min);
    var o = q('#sort'); if (o) o.value = st.sort;
    qa('#types .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-v') === st.type ? 'true' : 'false'); });
    qa('#shifts .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-v') === st.shift ? 'true' : 'false'); });
    var fs = q('#fst'); if (fs) fs.value = st.st;
    var dy = q('#days'); if (dy) dy.value = String(st.days);
    qa('#catbar .cbtn').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-v') === st.cat ? 'true' : 'false'); });
  }
  function render(push) {
    var list = S.jobs.filter(matches);
    if (st.sort === 'pay') list = list.slice().sort(function (a, b) { return payNum(b) - payNum(a); });
    var total = list.length, pages = Math.max(1, Math.ceil(total / size));
    if (st.p > pages) st.p = pages;
    var items = list.slice((st.p - 1) * size, st.p * size);
    var title = q('#feed-title');
    if (title) title.textContent = (fixedCat ? CATS[fixedCat].title : (st.cat === 'all' ? 'All jobs' : CATS[st.cat].title)) + ' (' + total + ')';
    updatePanel(total);
    var sh = q('#showing'); if (sh) sh.hidden = !S.jobs.length; if (sh) sh.textContent = 'Showing ' + items.length + ' of ' + total + ' jobs';
    var feed = q('#feed'); clear(feed);
    if (!items.length) {
      var reset = el('button', { 'class': 'btn btn-o', type: 'button', text: 'Clear filters' });
      reset.addEventListener('click', function () { clearAll(); });
      if (!S.jobs.length) feed.appendChild(el('div', { 'class': 'msg' }, [el('b', { text: 'New jobs coming soon' })]));
      else feed.appendChild(el('div', { 'class': 'msg' }, [el('b', { text: 'No jobs match your search.' }), el('p', { text: 'Try a different word or clear the filters.' }), reset]));
    } else {
      var at = {};
      feedAds.forEach(function (fa) {
        var cfg = S.ads && S.ads.slots && S.ads.slots[fa[0]], pos = cfg && isNum(cfg.afterCard) ? cfg.afterCard : fa[1];
        pos = Math.max(0, Math.min(pos, items.length));
        if (slot(fa[0]) && at[pos] === undefined) at[pos] = fa[0];
      });
      if (at[0]) { var b0 = newBox(at[0]); if (b0) feed.appendChild(b0); }
      items.forEach(function (j, i) {
        feed.appendChild(card(j, false));
        if (at[i + 1]) { var b = newBox(at[i + 1]); if (b) feed.appendChild(b); }
      });
    }
    pagerHtml(q('#pager'), total, st.p, size, function (n) { return qs(st, n); }, function (n) {
      st.p = n; render(true);
      var top = q(fixedCat ? '#cat-top' : '#feed-top'); if (top) top.scrollIntoView();
    });
    var url = qs(st, st.p); if (url === '?') url = location.pathname;
    try { history[push ? 'pushState' : 'replaceState'](null, '', url + location.hash); } catch (e) {}
    refreshAds();
  }
  var SHIFTS = ['Mornings', 'Evenings', 'Weekends'];
  var panelUi = null;
  function clearAll() { st = { cat: fixedCat || 'all', q: '', st: '', type: 'all', shift: 'all', days: 0, min: 0, sort: 'new', p: 1 }; sync(); render(); }
  function updatePanel(total) {
    var fs = q('#fst'); if (fs) fs.value = st.st;
    if (!panelUi) return;
    var n = [!fixedCat && st.cat !== 'all', st.st, st.type !== 'all', st.shift !== 'all', st.days, st.min].filter(Boolean).length;
    panelUi.open.textContent = 'Filter' + (n ? ' (' + n + ')' : '');
    panelUi.count.textContent = n ? String(n) : '';
    panelUi.show.textContent = 'Show ' + total + (total === 1 ? ' job' : ' jobs');
  }
  function buildPanel() {
    var mark = q(fixedCat ? '#cat-top' : '#feed-top'), pager = q('#pager');
    if (!mark || !pager) return;
    function head(t) { return el('p', { 'class': 'fh', text: t }); }
    var openBtn = el('button', { 'class': 'chip fopen', type: 'button', 'aria-expanded': 'false', text: 'Filter' });
    var toggle = el('button', { 'class': 'ftog', type: 'button' }), count = el('span', { 'class': 'fn' });
    var x = el('button', { 'class': 'fx', type: 'button', 'aria-label': 'Close filters', text: '\u00D7' });
    var clr = el('button', { 'class': 'chip', type: 'button', text: 'Clear all' });
    var show = el('button', { 'class': 'btn btn-p', type: 'button' });
    var states = el('select', { id: 'fst', 'class': 'sel', 'aria-label': 'State' });
    qa('#st option').forEach(function (o) { states.appendChild(o.cloneNode(true)); });
    var shifts = el('div', { 'class': 'row', id: 'shifts', role: 'group', 'aria-label': 'Shift' }, ['all'].concat(SHIFTS).map(function (v) {
      return el('button', { 'class': 'chip', type: 'button', 'data-v': v, text: v === 'all' ? 'Any shift' : v.slice(0, -1) + (v === 'Weekends' ? 's' : '') });
    }));
    var types = q('#types'); qa('.chip', types).forEach(function (c) { if (SHIFTS.indexOf(c.getAttribute('data-v')) > -1) types.removeChild(c); });
    var days = el('select', { id: 'days', 'class': 'sel', 'aria-label': 'Date posted' }, [['0', 'Any time'], ['1', 'Last 24 hours'], ['3', 'Last 3 days'], ['7', 'Last 7 days']].map(function (d) { return el('option', { value: d[0], text: d[1] }); }));
    var cats = q('#catbar') || el('div', { 'class': 'catbar' }, CAT_KEYS.map(function (k) { return el('a', { 'class': 'cbtn', href: './category.html?c=' + k, 'aria-current': k === fixedCat ? 'page' : null, text: CATS[k].name }); }));
    var minLabel = q('label[for=min]'); if (minLabel) minLabel.parentNode.removeChild(minLabel);
    var body = el('div', { 'class': 'fbody' }, [head('Category'), cats, head('State'), states, head('Job type'), types, head('Shift'), shifts, head('Minimum pay'), q('#min'), head('Date posted'), days]);
    var aside = el('aside', { 'class': 'fp', 'aria-label': 'Filters' }, [el('div', { 'class': 'ftop' }, [el('b', { text: 'Filters' }), count, toggle, x]), body, el('div', { 'class': 'ffoot' }, [clr, show])]);
    var shade = el('div', { 'class': 'fshade' });
    var main = el('div', { 'class': 'fr' }), layout = el('div', { 'class': 'fl' }, [aside, main]);
    mark.parentNode.insertBefore(layout, mark);
    var n = mark; while (n) { var next = n.nextSibling; main.appendChild(n); if (n === pager) break; n = next; }
    main.insertBefore(openBtn, mark.nextSibling);
    layout.appendChild(shade);
    function sheet(on) { aside.classList.toggle('open', on); shade.classList.toggle('open', on); D.body.classList.toggle('noscroll', on); openBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); (on ? x : openBtn).focus({ preventScroll: true }); }
    function collapse(off) { layout.classList.toggle('closed', off); toggle.textContent = off ? '\u25B6' : '\u25C0'; toggle.setAttribute('aria-label', off ? 'Show filters' : 'Hide filters'); toggle.setAttribute('aria-expanded', off ? 'false' : 'true'); }
    var saved = false; try { saved = localStorage.getItem('jn-filters') === '1'; } catch (e) {}
    collapse(saved);
    toggle.addEventListener('click', function () { var off = !layout.classList.contains('closed'); collapse(off); try { localStorage.setItem('jn-filters', off ? '1' : '0'); } catch (e) {} });
    openBtn.addEventListener('click', function () { sheet(true); });
    [x, shade, show].forEach(function (b) { b.addEventListener('click', function () { sheet(false); }); });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aside.classList.contains('open')) sheet(false); });
    window.matchMedia('(min-width:900px)').addListener(function () { if (aside.classList.contains('open')) sheet(false); });
    clr.addEventListener('click', clearAll);
    states.addEventListener('change', function () { st.st = states.value; st.p = 1; sync(); render(); });
    days.addEventListener('change', function () { st.days = +days.value; st.p = 1; render(); });
    qa('.chip', shifts).forEach(function (c) { c.addEventListener('click', function () { st.shift = c.getAttribute('data-v'); st.p = 1; sync(); render(); }); });
    panelUi = { open: openBtn, count: count, show: show };
  }
  st = readState();
  var sel = q('#st');
  if (sel) {
    var counts = {};
    S.jobs.forEach(function (j) { if (j.state && j.state !== 'US') counts[j.state] = (counts[j.state] || 0) + 1; });
    Object.keys(counts).sort().forEach(function (s) { sel.appendChild(el('option', { value: s, text: (STATES[s] || s) })); });
  }
  var form = q('#search');
  if (form) form.addEventListener('submit', function (e) { e.preventDefault(); st.q = q('#q').value.trim(); st.p = 1; render(); });
  var qi = q('#q'); if (qi) qi.addEventListener('input', function () { st.q = qi.value.trim(); st.p = 1; render(); });
  if (sel) sel.addEventListener('change', function () { st.st = sel.value; st.p = 1; render(); });
  var mn = q('#min'); if (mn) mn.addEventListener('change', function () { st.min = parseInt(mn.value, 10) || 0; st.p = 1; render(); });
  var so = q('#sort'); if (so) so.addEventListener('change', function () { st.sort = so.value; st.p = 1; render(); });
  qa('#types .chip').forEach(function (c) { c.addEventListener('click', function () { st.type = c.getAttribute('data-v'); st.p = 1; sync(); render(); }); });
  var pop = q('#popular');
  if (pop) (S.settings.popular || []).forEach(function (w) {
    var b = el('button', { 'class': 'chip', type: 'button', text: w });
    b.addEventListener('click', function () { st.q = w; st.p = 1; sync(); render(); });
    pop.appendChild(b);
  });
  var cb = q('#catbar');
  if (cb) {
    var defs = [['all', 'All jobs', S.jobs.length]].concat(CAT_KEYS.map(function (k) {
      return [k, CATS[k].name, S.jobs.filter(function (j) { return j.category === k; }).length];
    }));
    defs.forEach(function (d) {
      var b = el('button', { 'class': 'cbtn', type: 'button', 'data-v': d[0], 'aria-pressed': 'false' }, [el('b', { text: String(d[2]) }), el('span', { text: d[1] })]);
      b.addEventListener('click', function () { st.cat = d[0]; st.p = 1; sync(); render(); var t = q('#feed-top'); if (t) t.scrollIntoView(); });
      cb.appendChild(b);
    });
  }
  window.addEventListener('popstate', function () { st = readState(); sync(); render(); });
  buildPanel();
  sync(); render();
  if (location.hash === '#feed-top') { var ft = q('#feed-top'); if (ft) ft.scrollIntoView(); }
}

/* ---------- pages ---------- */
function homeExtras() {
  var n = S.jobs.length, today = S.jobs.filter(function (j) { return age(j) === 0; }).length;
  var cos = {}, sts = {};
  S.jobs.forEach(function (j) { cos[j.company] = 1; if (j.state && j.state !== 'US') sts[j.state] = 1; });
  setText('#st-jobs', String(n)); setText('#st-co', String(Object.keys(cos).length));
  setText('#st-states', String(Object.keys(sts).length)); setText('#st-new', String(today));
  var box = q('#cat-sections');
  box.appendChild(el('h2', { text: 'Browse by category' }));
  CAT_KEYS.forEach(function (k, idx) {
    var cnt = S.jobs.filter(function (j) { return j.category === k; }).length;
    box.appendChild(el('a', { 'class': 'catlink', href: './category.html?c=' + k }, [
      el('b', { text: CATS[k].title }), el('span', { text: CATS[k].desc }), el('em', { text: cnt + ' jobs \u203A' })]));
    if (idx === 1) box.appendChild(el('div', { 'data-ad': 'H7' }));
  });
  box.appendChild(el('div', { 'data-ad': 'H10' }));
  var states = q('#states'), counts = {};
  S.jobs.forEach(function (j) { if (j.state && j.state !== 'US') counts[j.state] = (counts[j.state] || 0) + 1; });
  Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || (a < b ? -1 : 1); }).forEach(function (s) {
    states.appendChild(el('a', { href: './index.html?st=' + s + '#feed-top', text: (STATES[s] || s) + ' (' + counts[s] + ')' }));
  });
}
function categoryPage() {
  var c = param('c');
  if (!CATS[c]) { loadError('We could not find that job category.'); q('#cat-main').hidden = true; return false; }
  var C = CATS[c];
  document.title = C.title + ' | ' + S.settings.siteName;
  q('#c-title').textContent = C.title; q('#c-desc').textContent = C.desc;
  q('#c-crumb').textContent = C.title;
  return c;
}
function jobPage() {
  var j = null, id = param('id');
  S.jobs.forEach(function (x) { if (x.id === id) j = x; });
  if (!j) { q('#job-body').hidden = true; q('#job-missing').hidden = false; return; }
  document.title = j.title + ' at ' + j.company + ' | ' + S.settings.siteName;
  var md = q('meta[name=description]'); if (md) md.setAttribute('content', j.title + ' at ' + j.company + (loc(j) ? ' in ' + loc(j) : '') + '. Check the pay and apply on the official company site.');
  var cr = q('#crumbs'); clear(cr);
  cr.appendChild(el('a', { href: './index.html', text: 'Home' })); cr.appendChild(D.createTextNode(' > '));
  if (CATS[j.category]) { cr.appendChild(el('a', { href: './category.html?c=' + j.category, text: CATS[j.category].title })); cr.appendChild(D.createTextNode(' > ')); }
  cr.appendChild(D.createTextNode(j.title));
  var t = q('#j-title'); t.textContent = j.title;
  if (isNew(j)) t.appendChild(el('span', { 'class': 'badge', text: 'New' }));
  var co = q('#j-co'); co.textContent = j.company;
  if (j.sample === true) co.appendChild(el('span', { 'class': 'tag', text: 'Sample' }));
  q('#j-loc').textContent = [loc(j), j.jobType].filter(Boolean).join(' \u00B7 ');
  q('#j-pay').textContent = (isNum(j.payMin) ? payBig(j) : (j.pay || '')) + (payUnit(j) ? ' ' + payUnit(j) : '');
  q('#j-date').textContent = ageText(j) + (j.sample === true ? (ageText(j) ? ' \u00B7 ' : '') + 'Sample job' : '');
  q('#j-summary').textContent = j.summary || '';
  var wi = windowInfo(j), op = openings(j), cells = [];
  if (op) cells.push(['Openings', op.replace(' openings', '').replace(' opening', '')]);
  if (!isNaN(j._start)) cells.push(['Apply from', dayStr(j._start, true)]);
  if (!isNaN(j._end)) cells.push(['Apply until', dayStr(j._end, true)]);
  if (wi.left) cells.push(['Time left', wi.left]);
  var inf = q('#j-info');
  if (cells.length) cells.forEach(function (c) { inf.appendChild(el('div', wi.urgent && c[0] === 'Time left' ? { 'class': 'urgent' } : null, [el('small', { text: c[0] }), el('b', { text: c[1] })])); });
  else inf.hidden = true;
  var req = Array.isArray(j.requirements) ? j.requirements.filter(function (r) { return typeof r === 'string' && r; }) : [];
  var mid = Math.ceil(req.length / 2), r1 = q('#req1'), r2 = q('#req2');
  req.slice(0, mid).forEach(function (r) { r1.appendChild(el('li', { text: r })); });
  req.slice(mid).forEach(function (r) { r2.appendChild(el('li', { text: r })); });
  if (!req.length) { q('#req-wrap').hidden = true; }
  if (req.length < 2) r2.hidden = true;
  q('#check-btn').setAttribute('href', './check.html?id=' + encodeURIComponent(j.id));
  var ap = q('#apply-btn'); ap.setAttribute('href', j.apply);
  var sim = S.jobs.filter(function (x) { return x !== j; }).map(function (x) {
    return { j: x, s: (x.category === j.category ? 2 : 0) + (x.state === j.state ? 1 : 0) };
  }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
  var sb = q('#similar');
  sim.forEach(function (o) { sb.appendChild(card(o.j, true)); });
  if (!sim.length) { q('#similar-wrap').hidden = true; }
  var i = S.jobs.indexOf(j), pv = S.jobs[i - 1], nx = S.jobs[i + 1];
  var pn = q('#pn'); clear(pn);
  pn.appendChild(pv ? el('a', { href: jobUrl(pv), text: '\u2039 Previous job' }) : el('span'));
  pn.appendChild(nx ? el('a', { href: jobUrl(nx), text: 'Next job \u203A' }) : el('span'));
  var shareUrl = location.origin + location.pathname + '?id=' + encodeURIComponent(j.id), sm = q('#share-msg');
  q('#share-btn').addEventListener('click', function () {
    var label = j.title + ' at ' + j.company;
    if (navigator.share) { navigator.share({ title: label, text: label + (loc(j) ? ' in ' + loc(j) : '') + ' \u2013 ' + payBig(j) + (payUnit(j) ? ' ' + payUnit(j) : ''), url: shareUrl }).catch(function () {}); return; }
    function done(ok) { sm.textContent = ok ? 'Link copied.' : 'Could not copy. Copy the address from your browser.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareUrl).then(function () { done(true); }, function () { done(false); });
    else { var t = el('textarea', { 'aria-hidden': 'true' }); t.value = shareUrl; t.style.cssText = 'position:fixed;opacity:0'; D.body.appendChild(t); t.select(); var ok = false; try { ok = D.execCommand('copy'); } catch (e) {} D.body.removeChild(t); done(ok); }
  });
  q('#report-link').setAttribute('href', './safety.html?job=' + encodeURIComponent(j.id) + '#report');
}
function checkPage() {
  var j = null, id = param('id');
  S.jobs.forEach(function (x) { if (x.id === id) j = x; });
  if (!j) { q('#check-body').hidden = true; q('#job-missing').hidden = false; return; }
  document.title = 'Check requirements: ' + j.title + ' | ' + S.settings.siteName;
  q('#k-job').textContent = j.title + ' at ' + j.company;
  var cw = windowInfo(j), kw = [openings(j), cw.range, cw.left].filter(Boolean).join(' \u00B7 ');
  if (kw) q('#k-win').textContent = kw; else q('#k-win').hidden = true;
  var ul = q('#k-list');
  (Array.isArray(j.requirements) ? j.requirements : []).slice(0, 5).forEach(function (r) { if (typeof r === 'string' && r) ul.appendChild(el('li', { text: r })); });
  ul.appendChild(el('li', { text: 'I will apply only on the employer\u2019s official website.' }));
  ul.appendChild(el('li', { text: 'I will never pay to apply for a job.' }));
  var sl = S.ads && typeof S.ads.smartLink === 'string' ? S.ads.smartLink.trim() : '';
  var cont = q('#k-cont');
  if (sl && isHttps(sl)) cont.setAttribute('href', sl); else cont.hidden = true;
  q('#k-apply').setAttribute('href', j.apply);
  q('#k-back').setAttribute('href', jobUrl(j));
}
function safetyPage() {
  var id = param('job'), f = q('#r-what'), j = null;
  S.jobs.forEach(function (x) { if (x.id === id) j = x; });
  if (j && f) f.value = j.title + ' at ' + j.company + ' (' + location.origin + location.pathname.replace(/[^\/]*$/, '') + 'job.html?id=' + j.id + ')';
  var form = q('#report-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = 'Job: ' + f.value + '\n\nWhat looks wrong: ' + q('#r-why').value;
    location.href = 'mailto:' + S.settings.contactEmail + '?subject=' + encodeURIComponent('Job report') + '&body=' + encodeURIComponent(text);
    var m = q('#report-msg'); m.hidden = false;
    m.textContent = 'Press Send in your email app. If it did not open, email ' + S.settings.contactEmail + '.';
  });
}

/* ---------- start ---------- */
function banner(text) {
  var m = q('main') || D.body;
  var b = el('div', { 'class': 'warn', role: 'alert' }, [text]);
  m.insertBefore(b, m.firstChild);
}
function fatal(e) {
  if (window.console) console.error(e);
  banner('Something went wrong while loading this page. Please refresh. If it keeps happening, the site owner should re-upload all site files.');
}
function start() {
  initMenu();
  Promise.all([getJSON('./settings.json'), getJSON('./jobs.json'), getJSON('./ads.json')]).then(function (r) {
    var s = r[0], jd = r[1], ad = r[2];
    if (s && typeof s === 'object') {
      Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
        if (s[k] !== undefined && s[k] !== null && s[k] !== '' && !(Array.isArray(s[k]) && !s[k].length)) S.settings[k] = s[k];
      });
    }
    if (ad && typeof ad === 'object' && ad.slots) S.ads = ad;
    if (jd && Array.isArray(jd.jobs)) {
      S.jobsOk = true; S.updated = jd.updated || '';
      var seen = {};
      S.jobs = jd.jobs.filter(function (j) { if (!validJob(j) || seen[j.id]) return false; seen[j.id] = 1; return true; });
      S.jobs.forEach(function (j, i) { j._day = effDay(j); j._i = i; j._start = shiftDay(j, 'applyStart'); j._end = shiftDay(j, 'applyEnd'); });
      S.jobs = S.jobs.filter(function (j) { return isNaN(j._end) || j._end >= TODAY; });
      S.jobs.sort(function (a, b) {
        var x = isNaN(a._day) ? -1e9 : a._day, y = isNaN(b._day) ? -1e9 : b._day;
        return y - x || a._i - b._i;
      });
    }
    applySettings();
    if (D.body.getAttribute('data-build') !== BUILD) banner('Some site files are out of date. The site owner should re-upload all site files.');
    var needJobs = PAGE === 'home' || PAGE === 'category' || PAGE === 'job' || PAGE === 'check';
    if (needJobs && !S.jobsOk) { loadError(); qa('[data-needs-jobs]').forEach(function (n) { n.hidden = true; }); }
    else try {
      if (PAGE === 'home') { homeExtras(); initBrowser(null); }
      else if (PAGE === 'category') { var c = categoryPage(); if (c) initBrowser(c); }
      else if (PAGE === 'job') jobPage();
      else if (PAGE === 'check') checkPage();
      else if (PAGE === 'safety') safetyPage();
    } catch (e) { fatal(e); }
    prepStaticAds();
    refreshAds();
  });
}
start();
})();
