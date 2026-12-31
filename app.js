/* Hotel Billing — counter app */
(function () {
  'use strict';

  var DEFAULT_MENU = {
    main: {
      100: { name: 'Idly', price: 5 },
      101: { name: 'Dosa', price: 20 },
      102: { name: 'Chappati', price: 20 },
      103: { name: 'Parota', price: 10 }
    },
    side: {
      200: { name: 'Kadai', price: 110 },
      201: { name: 'Vegkurma', price: 100 },
      202: { name: 'Channa', price: 100 }
    }
  };
  var GROUP_LABEL = { main: 'Main dish', side: 'Side dish' };
  var DEFAULT_SHOP = { name: 'Hotel Billing', tagline: 'Pure veg \u00B7 Dine-in', note: 'Thank you. Visit again.', paper: '80' };
  var STORE_KEY = 'hotel-billing:v2';

  var ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 7v6"/><path d="M12 17h.01"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7 7.5 20h9l1-13"/><path d="M10 11v5M14 11v5"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="m13.5 7.5 3 3"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/></svg>'
  };

  var $ = function (id) { return document.getElementById(id); };

  var state = {
    menu: JSON.parse(JSON.stringify(DEFAULT_MENU)),
    tab: 'all',
    query: '',
    order: [],
    orderNo: 1,
    table: '',
    orderTime: new Date(),
    shop: JSON.parse(JSON.stringify(DEFAULT_SHOP))
  };
  var lastTotal = 0;

  var DATE_FMT = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  var SHORT_DATE = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' });
  var TIME_FMT = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

  var menuGroups = $('menuGroups');
  var emptyResults = $('emptyResults');
  var emptyResultsText = $('emptyResultsText');
  var searchInput = $('searchInput');
  var orderItems = $('orderItems');
  var tableInput = $('tableInput');
  var billModal = $('billModal');
  var editModal = $('editModal');

  /* ---------- helpers ---------- */
  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function titleName(s) {
    return s.replace(/\S+/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1); });
  }

  /* ---------- saved settings: menu + hotel ---------- */
  function loadStore() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { data = null; }
    if (!data || typeof data !== 'object') return;

    if (data.shop && typeof data.shop === 'object') {
      ['name', 'tagline', 'note'].forEach(function (k) {
        if (typeof data.shop[k] === 'string') state.shop[k] = data.shop[k].trim().slice(0, 60);
      });
      if (['80', '58', 'a4'].indexOf(data.shop.paper) !== -1) state.shop.paper = data.shop.paper;
      if (!state.shop.name) state.shop.name = DEFAULT_SHOP.name;
    }

    if (data.menu && data.menu.main && data.menu.side) {
      ['main', 'side'].forEach(function (g) {
        var src = data.menu[g];
        if (!src || typeof src !== 'object') return;
        var out = {};
        Object.keys(src).forEach(function (k) {
          var d = src[k];
          if (!/^[1-9]\d{0,5}$/.test(k)) return;
          if (!d || typeof d.name !== 'string' || !d.name.trim()) return;
          if (typeof d.price !== 'number' || !isFinite(d.price) || d.price <= 0) return;
          out[Number(k)] = { name: d.name.trim().slice(0, 40), price: Math.round(d.price) };
        });
        state.menu[g] = out;
      });
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ menu: state.menu, shop: state.shop }));
    } catch (e) { /* private mode: settings stay for this visit only */ }
  }

  function applyShop() {
    var s = state.shop;
    var nav = $('shopNameNav');
    if (nav) nav.textContent = s.name;

    var chip = document.querySelector('.hero-kicker .chip');
    if (chip) {
      chip.hidden = !s.tagline;
      if (s.tagline) $('shopTagline').textContent = s.tagline;
    }

    var foot = $('footShop');
    if (foot) foot.textContent = s.name + (s.tagline ? ' \u2014 ' + s.tagline : '');
    document.title = s.name + ' \u2014 Tap. Stack. Settle.';

    var bt = $('badgeText');
    if (bt) {
      var n = s.name.toUpperCase();
      var phrase = n.length <= 12
        ? n + ' \u00B7 FAST BILLING \u00B7 ' + n + ' \u00B7 '
        : (n.length <= 24 ? n + ' \u00B7 FAST BILLING \u00B7 ' : n + ' \u00B7 ');
      bt.textContent = phrase;
      bt.setAttribute('textLength', '276');
      bt.setAttribute('lengthAdjust', 'spacing');
    }

    document.documentElement.setAttribute('data-paper', s.paper);
    var ps = $('pageStyle');
    if (ps) {
      ps.textContent = s.paper === '58'
        ? '@page { size: 58mm auto; margin: 3mm; }'
        : (s.paper === 'a4' ? '@page { size: A4; margin: 12mm; }' : '@page { size: 80mm auto; margin: 4mm; }');
    }
  }

  /* ---------- menu data ---------- */
  function allDishes() {
    var out = [];
    ['main', 'side'].forEach(function (g) {
      Object.keys(state.menu[g]).map(Number).sort(function (a, b) { return a - b; }).forEach(function (code) {
        var d = state.menu[g][code];
        out.push({ group: g, code: code, name: d.name, price: d.price });
      });
    });
    return out;
  }

  function visibleDishes() {
    var q = state.query.trim().toLowerCase();
    return allDishes().filter(function (d) {
      if (state.tab !== 'all' && d.group !== state.tab) return false;
      if (!q) return true;
      return String(d.code).indexOf(q) !== -1 || d.name.toLowerCase().indexOf(q) !== -1;
    });
  }

  function lineMatches(l, d) {
    return l.group === d.group && l.code === d.code && l.name === d.name && l.price === d.price;
  }
  function qtyInOrder(d) {
    return state.order.reduce(function (s, l) { return s + (lineMatches(l, d) ? l.qty : 0); }, 0);
  }

  /* ---------- render: menu ---------- */
  function renderTabs() {
    $('nAll').textContent = allDishes().length;
    $('nMain').textContent = Object.keys(state.menu.main).length;
    $('nSide').textContent = Object.keys(state.menu.side).length;
    document.querySelectorAll('.tab').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.tab === state.tab ? 'true' : 'false');
    });
  }

  function dishCard(d, i) {
    var qty = qtyInOrder(d);
    return '<button type="button" class="dish' + (qty ? ' has-qty' : '') + '" data-group="' + d.group + '" data-code="' + d.code + '" style="--i:' + (i || 0) + '"' +
      ' aria-label="Add ' + esc(d.name) + ', ' + money(d.price) + '">' +
      '<span class="dish-head"><span class="dish-code">' + d.code + '</span>' +
      '<span class="dish-price"><i>\u20B9</i>' + d.price.toLocaleString('en-IN') + '</span></span>' +
      '<span class="dish-name">' + esc(d.name) + '</span>' +
      '<span class="dish-foot"><span class="dish-tag"><i></i>' + (d.group === 'main' ? 'Main' : 'Side') + '</span>' +
      '<span class="dish-badge">' + (qty || '+') + '</span></span>' +
      '</button>';
  }

  function renderMenu() {
    var list = visibleDishes();
    var q = state.query.trim();
    var html = '';
    ['main', 'side'].forEach(function (g) {
      var items = list.filter(function (d) { return d.group === g; });
      if (!items.length) return;
      html += '<section class="group" data-group="' + g + '">' +
        '<div class="group-head"><h2>' + GROUP_LABEL[g] + '</h2><span class="g-count">' + plural(items.length, 'dish', 'dishes') + '</span></div>' +
        '<div class="grid">' + items.map(function (d, i) { return dishCard(d, i); }).join('') + '</div>' +
        '</section>';
    });
    menuGroups.innerHTML = html;
    menuGroups.classList.toggle('instant', !!q.trim());
    emptyResults.classList.toggle('show', list.length === 0);
    if (!list.length) {
      emptyResultsText.textContent = q
        ? 'Nothing matches "' + q + '". Try another name or code.'
        : 'This group is empty. Add a dish in Edit menu.';
    }
  }

  function syncBadges(bumpCard) {
    menuGroups.querySelectorAll('.dish').forEach(function (card) {
      var g = card.dataset.group;
      var code = Number(card.dataset.code);
      var item = state.menu[g] && state.menu[g][code];
      if (!item) return;
      var badge = card.querySelector('.dish-badge');
      var qty = qtyInOrder({ group: g, code: code, name: item.name, price: item.price });
      card.classList.toggle('has-qty', qty > 0);
      badge.textContent = qty > 0 ? String(qty) : '+';
      if (bumpCard === card) {
        badge.classList.remove('bump');
        void badge.offsetWidth;
        badge.classList.add('bump');
      }
    });
  }

  /* ---------- order logic ---------- */
  function addDish(group, code, cardEl) {
    var item = state.menu[group] && state.menu[group][code];
    if (!item) return;
    var target = { group: group, code: code, name: item.name, price: item.price };
    var line = state.order.find(function (l) { return lineMatches(l, target); });
    var fresh = null;
    if (line) {
      line.qty += 1;
    } else {
      state.order.push({ group: group, code: code, name: item.name, price: item.price, qty: 1 });
      fresh = target;
    }
    var bump = cardEl || menuGroups.querySelector('.dish[data-group="' + group + '"][data-code="' + code + '"]');
    syncBadges(bump);
    renderOrder(fresh);
  }

  function renderOrder(fresh) {
    var count = state.order.reduce(function (s, l) { return s + l.qty; }, 0);
    var total = state.order.reduce(function (s, l) { return s + l.price * l.qty; }, 0);

    if (!state.order.length) {
      orderItems.innerHTML = '<div class="op-empty">' +
        '<div class="op-empty-icon">' + ICON.receipt + '</div>' +
        '<b>No items yet</b><span>Tap a dish to add it. Tap it again to add one more.</span></div>';
    } else {
      orderItems.innerHTML = state.order.map(function (l, i) {
        var isNew = fresh && lineMatches(l, fresh);
        return '<div class="line' + (isNew ? ' is-new' : '') + '" data-index="' + i + '">' +
          '<div class="line-top">' +
            '<span class="line-name">' + esc(l.name) + '</span>' +
            '<span class="line-amt">' + money(l.price * l.qty) + '</span>' +
            '<button type="button" class="line-rm" data-act="rm" aria-label="Remove ' + esc(l.name) + '">&times;</button>' +
          '</div>' +
          '<div class="line-bot">' +
            '<div class="stepper">' +
              '<button type="button" data-act="dec" aria-label="One less ' + esc(l.name) + '">&minus;</button>' +
              '<span class="qty">' + l.qty + '</span>' +
              '<button type="button" data-act="inc" aria-label="One more ' + esc(l.name) + '">+</button>' +
            '</div>' +
            '<span class="line-unit">' + money(l.price) + ' each</span>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    $('orderCount').textContent = count ? plural(count, 'item', 'items') : 'No items';
    var totalEl = $('orderTotal');
    totalEl.textContent = money(total);
    if (total !== lastTotal) {
      lastTotal = total;
      totalEl.classList.remove('pop');
      void totalEl.offsetWidth;
      totalEl.classList.add('pop');
    }
    $('billBtn').disabled = state.order.length === 0;
    $('clearBtn').disabled = state.order.length === 0;
    $('orderNoLabel').textContent = 'Order #' + pad3(state.orderNo);
    $('orderTimeLabel').textContent = SHORT_DATE.format(state.orderTime) + ' \u00B7 ' + TIME_FMT.format(state.orderTime);
    $('mbarCount').textContent = count;
    $('mbarItems').textContent = count ? plural(count, 'item', 'items') : 'No items yet';
    $('mbarTotal').textContent = money(total);
  }

  function changeQty(index, delta, focusAct) {
    var line = state.order[index];
    if (!line) return;
    var next = line.qty + delta;
    if (next < 1) { removeLine(index); return; }
    line.qty = next;
    renderOrder();
    syncBadges();
    var el = orderItems.querySelector('.line[data-index="' + index + '"] [data-act="' + focusAct + '"]');
    if (el) el.focus();
  }

  function removeLine(index) {
    var line = state.order[index];
    if (!line) return;
    state.order.splice(index, 1);
    renderOrder();
    syncBadges();
    toast(line.name + ' removed');
  }

  /* ---------- toasts ---------- */
  function toast(text, type) {
    var wrap = $('toasts');
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' err' : '');
    el.innerHTML = (type === 'error' ? ICON.alert : ICON.check) + '<span>' + esc(text) + '</span>';
    wrap.appendChild(el);
    while (wrap.children.length > 3) wrap.removeChild(wrap.firstElementChild);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 220);
    }, 2400);
  }

  /* ---------- modals ---------- */
  var lastFocus = null;
  function openModal(el) {
    lastFocus = document.activeElement;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }
  function closeModal(el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.open')) document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  /* ---------- bill ---------- */
  function receiptHTML() {
    var when = state.orderTime;
    var count = state.order.reduce(function (s, l) { return s + l.qty; }, 0);
    var total = state.order.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
    var table = state.table.trim() || '\u2014';
    var shop = state.shop;
    return '<div class="rc-head"><div class="rc-name">' + esc(shop.name) + '</div>' +
      (shop.tagline ? '<div class="rc-sub">' + esc(shop.tagline) + '</div>' : '') + '</div>' +
      '<div class="rc-meta">' +
        '<div><span>Order</span><b>#' + pad3(state.orderNo) + '</b></div>' +
        '<div><span>Table</span><b>' + esc(table) + '</b></div>' +
        '<div><span>Date</span><b>' + DATE_FMT.format(when) + '</b></div>' +
        '<div><span>Time</span><b>' + TIME_FMT.format(when) + '</b></div>' +
      '</div>' +
      '<div class="rc-rule"></div>' +
      '<table class="rc-table"><thead><tr>' +
        '<th class="c-item">Item</th><th class="c-qty">Qty</th><th class="c-rate">Rate</th><th class="c-amt">Amount</th>' +
      '</tr></thead><tbody>' +
      state.order.map(function (l) {
        return '<tr><td class="c-item">' + esc(l.name) + '</td><td class="c-qty">' + l.qty + '</td>' +
          '<td class="c-rate">' + money(l.price) + '</td><td class="c-amt">' + money(l.price * l.qty) + '</td></tr>';
      }).join('') +
      '</tbody></table>' +
      '<div class="rc-rule"></div>' +
      '<div class="rc-total"><span>Total</span><b>' + money(total) + '</b></div>' +
      '<div class="rc-count">' + plural(count, 'item', 'items') + '</div>' +
      (shop.note ? '<div class="rc-rule"></div><div class="rc-thanks">' + esc(shop.note) + '</div>' : '');
  }

  /* ---------- customise: dishes, hotel, bill ---------- */
  var editGroup = 'main';
  var editing = null; // { group, code } while changing an existing dish
  var etab = 'dishes';

  function syncSeg() {
    document.querySelectorAll('.seg button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.group === editGroup ? 'true' : 'false');
    });
  }
  function clearDishError() {
    var el = $('dishErr');
    el.textContent = '';
    el.classList.remove('show');
    document.querySelectorAll('#dishForm input').forEach(function (i) { i.classList.remove('bad'); });
  }
  function showDishError(msg, field) {
    var el = $('dishErr');
    el.textContent = msg;
    el.classList.add('show');
    document.querySelectorAll('#dishForm input').forEach(function (i) { i.classList.remove('bad'); });
    if (field) { field.classList.add('bad'); field.focus(); }
  }

  function clearHotelError() {
    var el = $('hotelErr');
    el.textContent = '';
    el.classList.remove('show');
    $('shopName').classList.remove('bad');
  }
  function showHotelError(msg, field) {
    var el = $('hotelErr');
    el.textContent = msg;
    el.classList.add('show');
    $('shopName').classList.remove('bad');
    if (field) { field.classList.add('bad'); field.focus(); }
  }

  function refreshEditFormUI() {
    var isEdit = !!editing;
    $('dishFormTitle').textContent = isEdit ? 'Edit dish' : 'Add a dish';
    $('addDishLabel').textContent = isEdit ? 'Save changes' : 'Add dish';
    $('cancelEditBtn').hidden = !isEdit;
  }

  function openEditDish(group, code) {
    var d = state.menu[group] && state.menu[group][code];
    if (!d) return;
    clearDishError();
    editing = { group: group, code: code };
    editGroup = group;
    syncSeg();
    $('dishCode').value = String(code);
    $('dishName').value = d.name;
    $('dishPrice').value = String(d.price);
    refreshEditFormUI();
    renderEditList();
    $('dishPrice').focus();
    $('dishPrice').select();
  }

  function renderEditList() {
    var html = '';
    ['main', 'side'].forEach(function (g) {
      var codes = Object.keys(state.menu[g]).map(Number).sort(function (a, b) { return a - b; });
      html += '<div class="edit-group-title">' + GROUP_LABEL[g] + ' <span>' + codes.length + '</span></div>';
      if (!codes.length) {
        html += '<div class="edit-empty">No dishes in this group.</div>';
        return;
      }
      html += codes.map(function (code) {
        var d = state.menu[g][code];
        var isEditing = editing && editing.group === g && editing.code === code;
        return '<div class="edit-row ' + g + (isEditing ? ' editing' : '') + '">' +
          '<span class="dot"></span>' +
          '<div class="edit-info"><span class="edit-name">' + esc(d.name) + '</span><span class="edit-code">Code ' + code + '</span></div>' +
          '<span class="edit-price">' + money(d.price) + '</span>' +
          '<button type="button" class="icon-edit" data-edit data-group="' + g + '" data-code="' + code + '" aria-label="Edit ' + esc(d.name) + '">' + ICON.pencil + '</button>' +
          '<button type="button" class="icon-trash" data-del data-group="' + g + '" data-code="' + code + '" aria-label="Delete ' + esc(d.name) + '">' + ICON.trash + '</button>' +
          '</div>';
      }).join('');
    });
    $('editList').innerHTML = html;
  }

  function fillHotelForm() {
    $('shopName').value = state.shop.name;
    $('shopTaglineInput').value = state.shop.tagline;
    $('shopNote').value = state.shop.note;
    $('paperSize').value = state.shop.paper;
    renderMiniBill();
  }

  function renderMiniBill() {
    var el = $('hotelMiniBill');
    if (!el) return;
    var name = $('shopName').value.trim() || DEFAULT_SHOP.name;
    var tagline = $('shopTaglineInput').value.trim();
    var note = $('shopNote').value.trim();
    var sample = allDishes().slice(0, 2);
    if (!sample.length) sample = [{ name: 'Dosa', price: 20 }, { name: 'Vegkurma', price: 100 }];
    var total = sample.reduce(function (s, d) { return s + d.price; }, 0);
    el.innerHTML =
      '<div class="mini-head"><div class="mini-name">' + esc(name) + '</div>' +
      (tagline ? '<div class="mini-sub">' + esc(tagline) + '</div>' : '') + '</div>' +
      '<div class="mini-rule"></div>' +
      sample.map(function (d) {
        return '<div class="mini-row"><span>1 &times; ' + esc(d.name) + '</span><b>' + money(d.price) + '</b></div>';
      }).join('') +
      '<div class="mini-rule"></div>' +
      '<div class="mini-total"><span>Total</span><b>' + money(total) + '</b></div>' +
      (note ? '<div class="mini-rule"></div><div class="mini-note">' + esc(note) + '</div>' : '');
  }

  function switchETab(name) {
    etab = name === 'hotel' ? 'hotel' : 'dishes';
    document.querySelectorAll('.etab').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.etab === etab ? 'true' : 'false');
    });
    $('paneDishes').hidden = etab !== 'dishes';
    $('paneHotel').hidden = etab !== 'hotel';
  }

  /* ---------- events: menu ---------- */
  menuGroups.addEventListener('click', function (e) {
    var card = e.target.closest('.dish');
    if (!card) return;
    addDish(card.dataset.group, Number(card.dataset.code), card);
  });

  document.querySelector('.tabs').addEventListener('click', function (e) {
    var btn = e.target.closest('.tab');
    if (!btn) return;
    state.tab = btn.dataset.tab;
    renderTabs();
    renderMenu();
  });

  searchInput.addEventListener('input', function () {
    state.query = searchInput.value;
    renderMenu();
  });
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      searchInput.value = '';
      state.query = '';
      renderMenu();
      searchInput.blur();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      var vis = visibleDishes();
      if (vis.length === 1) {
        var d = vis[0];
        addDish(d.group, d.code);
        toast(d.name + ' added');
        searchInput.select();
      }
    }
  });

  /* ---------- events: order ---------- */
  orderItems.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var row = btn.closest('.line');
    var index = Number(row.dataset.index);
    var act = btn.dataset.act;
    if (act === 'inc') changeQty(index, 1, 'inc');
    else if (act === 'dec') changeQty(index, -1, 'dec');
    else if (act === 'rm') removeLine(index);
  });

  $('clearBtn').addEventListener('click', function () {
    if (!state.order.length) return;
    state.order = [];
    renderOrder();
    syncBadges();
    toast('Order cleared');
  });

  tableInput.addEventListener('input', function () { state.table = tableInput.value; });

  $('openOrderBtn').addEventListener('click', function () { document.body.classList.add('order-open'); });
  $('closeOrderBtn').addEventListener('click', function () { document.body.classList.remove('order-open'); });

  $('billBtn').addEventListener('click', function () {
    if (!state.order.length) return;
    var html = receiptHTML();
    $('billPaper').innerHTML = html;
    $('printArea').innerHTML = '<div class="bill-wrap"><div class="bill-paper">' + html + '</div></div>';
    openModal(billModal);
    $('printBtn').focus();
  });
  $('closeBillBtn').addEventListener('click', function () { closeModal(billModal); });
  $('printBtn').addEventListener('click', function () { window.print(); });
  $('nextOrderBtn').addEventListener('click', function () {
    state.order = [];
    state.orderNo += 1;
    state.orderTime = new Date();
    state.table = '';
    tableInput.value = '';
    document.body.classList.remove('order-open');
    closeModal(billModal);
    renderOrder();
    syncBadges();
    toast('Order #' + pad3(state.orderNo) + ' started');
  });

  /* ---------- events: customise ---------- */
  $('editMenuBtn').addEventListener('click', function () {
    editing = null;
    clearDishError();
    clearHotelError();
    $('dishForm').reset();
    refreshEditFormUI();
    editGroup = 'main';
    syncSeg();
    fillHotelForm();
    switchETab('dishes');
    renderEditList();
    openModal(editModal);
    setTimeout(function () { $('dishCode').focus(); }, 60);
  });
  $('closeEditBtn').addEventListener('click', function () { closeModal(editModal); });

  document.querySelector('.edit-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('.etab');
    if (!b) return;
    switchETab(b.dataset.etab);
    if (etab === 'hotel') renderMiniBill();
  });

  document.querySelector('.seg').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    editGroup = b.dataset.group;
    syncSeg();
  });

  $('cancelEditBtn').addEventListener('click', function () {
    editing = null;
    $('dishForm').reset();
    clearDishError();
    refreshEditFormUI();
    renderEditList();
    $('dishCode').focus();
  });

  $('dishForm').addEventListener('input', clearDishError);
  $('dishForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var codeStr = $('dishCode').value.trim();
    var nameRaw = $('dishName').value.trim().replace(/\s+/g, ' ');
    var priceStr = $('dishPrice').value.trim();

    if (!/^[1-9]\d{0,5}$/.test(codeStr)) return showDishError('Enter a code with digits only, like 104.', $('dishCode'));
    var code = Number(codeStr);
    if (!nameRaw) return showDishError('Enter a dish name.', $('dishName'));
    if (!/^[1-9]\d{0,4}$/.test(priceStr)) return showDishError('Enter a price in whole rupees, like 30.', $('dishPrice'));

    var clash = state.menu.main[code] || state.menu.side[code];
    var isSelf = !!editing && editing.code === code;
    if (clash && !isSelf) return showDishError('Code ' + code + ' is already used. Pick another code.', $('dishCode'));

    var name = titleName(nameRaw);
    var price = Number(priceStr);
    var wasEditing = !!editing;
    if (wasEditing && (editing.group !== editGroup || editing.code !== code)) {
      delete state.menu[editing.group][editing.code];
    }
    state.menu[editGroup][code] = { name: name, price: price };
    saveStore();

    editing = null;
    $('dishForm').reset();
    clearDishError();
    refreshEditFormUI();
    $('dishCode').focus();
    renderTabs();
    renderMenu();
    renderEditList();
    renderMarquee();
    toast(name + (wasEditing ? ' updated' : ' added to menu'));
  });

  $('editList').addEventListener('click', function (e) {
    var editBtn = e.target.closest('[data-edit]');
    if (editBtn) { openEditDish(editBtn.dataset.group, Number(editBtn.dataset.code)); return; }

    var btn = e.target.closest('[data-del]');
    if (!btn) return;
    var g = btn.dataset.group;
    var code = Number(btn.dataset.code);
    var dish = state.menu[g][code];
    if (!dish) return;
    if (editing && editing.group === g && editing.code === code) {
      editing = null;
      $('dishForm').reset();
      clearDishError();
      refreshEditFormUI();
    }
    delete state.menu[g][code];
    saveStore();
    renderTabs();
    renderMenu();
    renderEditList();
    renderMarquee();
    toast(dish.name + ' deleted from menu');
  });

  /* ---------- events: hotel details ---------- */
  $('hotelForm').addEventListener('input', function () {
    clearHotelError();
    renderMiniBill();
  });
  $('hotelForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('shopName').value.trim().replace(/\s+/g, ' ');
    if (!name) return showHotelError('Enter a hotel name. It goes on the bill.', $('shopName'));
    state.shop = {
      name: name,
      tagline: $('shopTaglineInput').value.trim().replace(/\s+/g, ' '),
      note: $('shopNote').value.trim().replace(/\s+/g, ' '),
      paper: $('paperSize').value
    };
    saveStore();
    applyShop();
    renderMarquee();
    renderMiniBill();
    toast('Hotel details saved');
  });

  var resetArmed = false;
  var resetTimer = null;
  $('resetBtn').addEventListener('click', function () {
    var btn = $('resetBtn');
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = 'Tap again to reset everything';
      btn.classList.add('armed');
      resetTimer = setTimeout(function () {
        resetArmed = false;
        btn.textContent = 'Reset menu & hotel to demo';
        btn.classList.remove('armed');
      }, 3500);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    btn.textContent = 'Reset menu & hotel to demo';
    btn.classList.remove('armed');

    state.menu = JSON.parse(JSON.stringify(DEFAULT_MENU));
    state.shop = JSON.parse(JSON.stringify(DEFAULT_SHOP));
    try { localStorage.removeItem(STORE_KEY); } catch (err) {}
    editing = null;
    $('dishForm').reset();
    clearDishError();
    refreshEditFormUI();
    editGroup = 'main';
    syncSeg();
    fillHotelForm();
    clearHotelError();
    applyShop();
    renderTabs();
    renderMenu();
    renderMarquee();
    renderEditList();
    renderOrder();
    toast('Reset to the demo menu and hotel');
  });

  /* ---------- global keys & overlay clicks ---------- */
  [billModal, editModal].forEach(function (m) {
    m.addEventListener('mousedown', function (e) { if (e.target === m) closeModal(m); });
  });

  function isTyping(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = document.querySelector('.modal.open');
      if (open) { closeModal(open); return; }
      if (document.body.classList.contains('order-open')) document.body.classList.remove('order-open');
      return;
    }
    if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal.open')) return;
    var key = e.key.toLowerCase();
    if (key === '/') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (key === 'c') {
      e.preventDefault();
      $('editMenuBtn').click();
    } else if (key === 'b') {
      e.preventDefault();
      if (state.order.length) $('billBtn').click();
      else toast('Add a dish first', 'error');
    }
  });

  /* ---------- marquee ---------- */
  var SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.9 5.4 4.1 8.6 9.5 9.5-5.4.9-8.6 4.1-9.5 9.5-.9-5.4-4.1-8.6-9.5-9.5 5.4-.9 8.6-4.1 9.5-9.5z"/></svg>';

  function renderMarquee() {
    var track = $('marqueeTrack');
    if (!track) return;
    var items = allDishes();
    var parts = items.map(function (d) {
      return '<span class="mq-item"><b>' + esc(d.name) + '</b><i>' + money(d.price) + '</i><em>' + SPARK + '</em></span>';
    });
    if (!parts.length) parts.push('<span class="mq-item"><b>Menu is empty</b><em>' + SPARK + '</em></span>');
    if (state.shop.note) parts.push('<span class="mq-item mq-end"><b>' + esc(state.shop.note) + '</b><em>' + SPARK + '</em></span>');
    var half = '<div class="mq-half">' + parts.join('') + '</div>';
    track.innerHTML = half + half;
    track.style.animationDuration = Math.max(26, items.length * 4.2) + 's';
  }

  /* ---------- motion, clock, extras ---------- */
  document.addEventListener('pointermove', function (e) {
    var card = e.target && e.target.closest ? e.target.closest('.dish') : null;
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: .08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  function tickClock() {
    var el = $('navClock');
    if (el) el.textContent = TIME_FMT.format(new Date());
  }
  tickClock();
  setInterval(tickClock, 30000);

  var yearEl = $('footYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var heroEdit = $('heroEditBtn');
  if (heroEdit) heroEdit.addEventListener('click', function () { $('editMenuBtn').click(); });

  /* ---------- start ---------- */
  loadStore();
  applyShop();
  renderTabs();
  renderMenu();
  renderMarquee();
  renderOrder();
  renderEditList();
})();
