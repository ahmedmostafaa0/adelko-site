/* Adelko demo storefront: catalog, cart, checkout (simulated payments). */
(function () {
  'use strict';

  var WA_NUMBER = '201040277277';
  var DELIVERY_FEE = 50;
  var STORE_KEY = 'adelko_cart_v1';

  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString('en-US'); };

  var catalog = [];   // flat list: {uid, cat, name, price, old, image}
  var cart = {};      // uid -> qty
  var shipMethod = 'delivery';
  var step = 1;
  var lastOrder = null;

  /* ---------- storage ---------- */
  function loadCart() {
    try { cart = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { cart = {}; }
  }
  function saveCart() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- catalog ---------- */
  function itemByUid(uid) {
    for (var i = 0; i < catalog.length; i++) if (catalog[i].uid === uid) return catalog[i];
    return null;
  }

  function renderTabs(cats, activeId) {
    var tabs = $('tabs');
    tabs.innerHTML = '';
    var all = [{ id: 'all', name: 'الكل' }].concat(cats.map(function (c) { return { id: c.id, name: c.name }; }));
    all.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = c.name;
      b.dataset.id = c.id;
      b.setAttribute('role', 'tab');
      b.classList.toggle('on', c.id === activeId);
      b.onclick = function () { state.cat = c.id; renderTabs(cats, c.id); renderGrid(); };
      tabs.appendChild(b);
    });
  }

  var state = { cat: 'all', q: '' };

  function renderGrid() {
    var grid = $('pgrid');
    grid.innerHTML = '';
    var q = state.q.trim();
    var items = catalog.filter(function (i) {
      if (state.cat !== 'all' && i.cat !== state.cat) return false;
      if (q && i.name.indexOf(q) === -1) return false;
      return true;
    });
    if (!items.length) {
      var em = document.createElement('div');
      em.className = 'empty-msg';
      em.textContent = 'لا توجد نتائج مطابقة للبحث.';
      grid.appendChild(em);
      return;
    }
    items.forEach(function (i) {
      var a = document.createElement('article');
      a.className = 'prod';

      if (i.old && i.old > i.price) {
        var off = document.createElement('span');
        off.className = 'badge-off';
        off.textContent = 'خصم ' + Math.round((1 - i.price / i.old) * 100) + '%';
        a.appendChild(off);
      }

      var img = document.createElement('img');
      img.src = i.image; img.alt = i.name; img.loading = 'lazy';

      var h = document.createElement('h3');
      h.textContent = i.name;

      var pr = document.createElement('div');
      pr.className = 'price-row';
      var p = document.createElement('span');
      p.className = 'price';
      p.textContent = i.price ? ('ج.م ' + fmt(i.price)) : 'اسأل عن السعر';
      pr.appendChild(p);
      if (i.old && i.old > i.price) {
        var o = document.createElement('span');
        o.className = 'old';
        o.textContent = fmt(i.old);
        pr.appendChild(o);
      }

      var row = document.createElement('div');
      row.className = 'row';
      var add = document.createElement('button');
      add.className = 'btn btn-primary small';
      add.type = 'button';
      add.textContent = 'أضف للسلة';
      add.disabled = !i.price;
      add.onclick = function () { addToCart(i.uid); };
      var wa = document.createElement('a');
      wa.className = 'btn btn-wa small';
      wa.target = '_blank'; wa.rel = 'noopener';
      wa.textContent = 'اسأل';
      wa.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent('السلام عليكم، عايز أسأل عن: ' + i.name);
      row.appendChild(add); row.appendChild(wa);

      a.appendChild(img); a.appendChild(h); a.appendChild(pr); a.appendChild(row);
      grid.appendChild(a);
    });
  }

  /* ---------- cart ---------- */
  function cartEntries() {
    return Object.keys(cart).map(function (uid) {
      return { item: itemByUid(uid), qty: cart[uid] };
    }).filter(function (e) { return e.item && e.qty > 0; });
  }
  function cartCount() {
    return cartEntries().reduce(function (s, e) { return s + e.qty; }, 0);
  }
  function subTotal() {
    return cartEntries().reduce(function (s, e) { return s + e.item.price * e.qty; }, 0);
  }
  function shipCost() {
    return shipMethod === 'delivery' ? DELIVERY_FEE : 0;
  }

  function addToCart(uid) {
    cart[uid] = (cart[uid] || 0) + 1;
    saveCart();
    renderCart();
    toast('تمت الإضافة للسلة');
  }
  function setQty(uid, qty) {
    if (qty <= 0) delete cart[uid]; else cart[uid] = qty;
    saveCart();
    renderCart();
  }

  function renderCart() {
    var n = cartCount();
    var cc = $('cartCount');
    cc.textContent = n;
    cc.dataset.n = n;

    var body = $('cartBody');
    var foot = $('cartFoot');
    body.innerHTML = '';
    var entries = cartEntries();
    if (!entries.length) {
      foot.hidden = true;
      var em = document.createElement('div');
      em.className = 'cart-empty';
      em.textContent = 'السلة فاضية. ضيف أجهزة من المنتجات.';
      body.appendChild(em);
      return;
    }
    foot.hidden = false;
    entries.forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'citem';

      var img = document.createElement('img');
      img.src = e.item.image; img.alt = e.item.name;

      var meta = document.createElement('div');
      meta.className = 'meta';
      var h = document.createElement('h4');
      h.textContent = e.item.name;
      var p = document.createElement('div');
      p.className = 'price';
      p.textContent = 'ج.م ' + fmt(e.item.price * e.qty);

      var qty = document.createElement('div');
      qty.className = 'qty';
      var minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−';
      minus.onclick = function () { setQty(e.item.uid, e.qty - 1); };
      var sp = document.createElement('span');
      sp.textContent = e.qty;
      var plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+';
      plus.onclick = function () { setQty(e.item.uid, e.qty + 1); };
      qty.appendChild(minus); qty.appendChild(sp); qty.appendChild(plus);

      var rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'rm'; rm.textContent = 'حذف';
      rm.onclick = function () { setQty(e.item.uid, 0); };

      meta.appendChild(h); meta.appendChild(p); meta.appendChild(qty); meta.appendChild(rm);
      d.appendChild(img); d.appendChild(meta);
      body.appendChild(d);
    });

    $('subTotal').textContent = 'ج.م ' + fmt(subTotal());
    $('shipCost').textContent = shipMethod === 'delivery' ? ('ج.م ' + fmt(DELIVERY_FEE)) : 'مجانًا';
    $('grandTotal').textContent = 'ج.م ' + fmt(subTotal() + shipCost());
  }

  /* ---------- drawer ---------- */
  function openCart() { $('drawer').classList.add('open'); $('overlay').classList.add('open'); }
  function closeCart() { $('drawer').classList.remove('open'); $('overlay').classList.remove('open'); }

  /* ---------- checkout ---------- */
  function openCheckout() {
    if (!cartCount()) return;
    closeCart();
    step = 1;
    lastOrder = null;
    $('coFlow').hidden = false;
    $('coDone').hidden = true;
    showStep(1);
    $('checkout').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCheckout() {
    $('checkout').classList.remove('open');
    document.body.style.overflow = '';
  }

  function showStep(n) {
    step = n;
    $('step1').hidden = n !== 1;
    $('step2').hidden = n !== 2;
    $('step3').hidden = n !== 3;
    $('st1').className = n >= 1 ? 'on' : '';
    $('st2').className = n >= 2 ? 'on' : '';
    $('st3').className = n >= 3 ? 'on' : '';
    $('coBack').hidden = n === 1;
    $('coNext').textContent = n === 3 ? 'تأكيد الطلب' : 'متابعة';
    $('addrWrap').style.display = shipMethod === 'delivery' ? '' : 'none';
    if (n === 3) renderReview();
    window.scrollTo(0, 0);
    $('.modal-card') && 0;
  }

  function validPhone(v) { return /^01[0-9]{9}$/.test(v.replace(/[\s-]/g, '')); }

  function validateStep1() {
    var ok = true;
    var name = $('coName').value.trim();
    var phone = $('coPhone').value.trim();
    var addr = $('coAddr').value.trim();
    var e1 = '', e2 = '';
    if (name.length < 3) { e1 = 'اكتب الاسم بالكامل.'; ok = false; }
    else if (!validPhone(phone)) { e1 = 'اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01).'; ok = false; }
    if (shipMethod === 'delivery' && addr.length < 8) { e2 = 'اكتب العنوان بالتفصيل للتوصيل.'; ok = false; }
    $('err1a').textContent = e1;
    $('err1b').textContent = e2;
    return ok;
  }

  function payMethod() {
    var r = document.querySelector('input[name="pay"]:checked');
    return r ? r.value : 'cod';
  }
  var PAY_NAMES = { cod: 'الدفع عند الاستلام', vf: 'فودافون كاش', ip: 'انستاباي', card: 'بطاقة بنكية' };

  function validateStep2() {
    var m = payMethod();
    var err = '';
    if (m === 'vf') {
      var w = $('vfWallet').value.trim();
      if (!validPhone(w)) err = 'اكتب رقم المحفظة اللي حوّلت منها (11 رقم يبدأ بـ 01).';
    } else if (m === 'ip') {
      var r = $('ipRef').value.trim();
      if (r.length < 6) err = 'اكتب رقم العملية المرجعي من تطبيق انستاباي.';
    } else if (m === 'card') {
      var num = $('ccNum').value.replace(/\s/g, '');
      var nm = $('ccName').value.trim();
      var ex = $('ccExp').value.trim();
      var cv = $('ccCvv').value.trim();
      if (!/^[0-9]{13,19}$/.test(num)) err = 'رقم البطاقة غير مكتمل.';
      else if (nm.length < 3) err = 'اكتب الاسم على البطاقة.';
      else if (!/^(0[1-9]|1[0-2])\/[0-9]{2}$/.test(ex)) err = 'تاريخ الانتهاء بصيغة MM/YY.';
      else if (!/^[0-9]{3,4}$/.test(cv)) err = 'اكتب رمز CVV.';
    }
    $('err2').textContent = err;
    return !err;
  }

  function renderReview() {
    var box = $('reviewBox');
    box.innerHTML = '';
    cartEntries().forEach(function (e) {
      var d = document.createElement('div');
      d.className = 'sitem';
      var l = document.createElement('span');
      l.textContent = e.item.name + ' × ' + e.qty;
      var r = document.createElement('span');
      r.textContent = 'ج.م ' + fmt(e.item.price * e.qty);
      d.appendChild(l); d.appendChild(r);
      box.appendChild(d);
    });
    var rows = [
      ['المنتجات', 'ج.م ' + fmt(subTotal())],
      [shipMethod === 'delivery' ? 'التوصيل' : 'الاستلام', shipMethod === 'delivery' ? 'ج.م ' + fmt(DELIVERY_FEE) : 'من المعرض (مجانًا)'],
      ['طريقة الدفع', PAY_NAMES[payMethod()]],
      ['الاسم', $('coName').value.trim()],
      ['الموبايل', $('coPhone').value.trim()]
    ];
    if (shipMethod === 'delivery') rows.push(['العنوان', $('coAddr').value.trim()]);
    rows.forEach(function (pair) {
      var d = document.createElement('div');
      d.className = 'sitem';
      var l = document.createElement('span'); l.textContent = pair[0];
      var r = document.createElement('span'); r.textContent = pair[1];
      d.appendChild(l); d.appendChild(r);
      box.appendChild(d);
    });
    var t = document.createElement('div');
    t.className = 'trow total';
    var tl = document.createElement('span'); tl.textContent = 'الإجمالي';
    var tr = document.createElement('span'); tr.textContent = 'ج.م ' + fmt(subTotal() + shipCost());
    t.appendChild(tl); t.appendChild(tr);
    box.appendChild(t);
  }

  function confirmOrder() {
    var no = 'ADL-' + Date.now().toString(36).toUpperCase();
    var m = payMethod();
    var lines = ['طلب جديد رقم ' + no, ''];
    cartEntries().forEach(function (e) {
      lines.push('- ' + e.item.name + ' × ' + e.qty + ' = ' + fmt(e.item.price * e.qty) + ' ج.م');
    });
    lines.push('');
    lines.push('المنتجات: ' + fmt(subTotal()) + ' ج.م');
    lines.push(shipMethod === 'delivery' ? ('التوصيل: ' + DELIVERY_FEE + ' ج.م') : 'الاستلام من المعرض');
    lines.push('الإجمالي: ' + fmt(subTotal() + shipCost()) + ' ج.م');
    lines.push('طريقة الدفع: ' + PAY_NAMES[m]);
    if (m === 'vf') lines.push('محفظة العميل: ' + $('vfWallet').value.trim());
    if (m === 'ip') lines.push('رقم عملية انستاباي: ' + $('ipRef').value.trim());
    lines.push('');
    lines.push('الاسم: ' + $('coName').value.trim());
    lines.push('الموبايل: ' + $('coPhone').value.trim());
    if (shipMethod === 'delivery') lines.push('العنوان: ' + $('coAddr').value.trim());
    var notes = $('coNotes').value.trim();
    if (notes) lines.push('ملاحظات: ' + notes);

    lastOrder = { no: no, text: lines.join('\n') };
    $('orderNo').textContent = no;
    $('doneWa').href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lastOrder.text);
    $('coFlow').hidden = true;
    $('coDone').hidden = false;
    cart = {};
    saveCart();
    renderCart();
  }

  /* ---------- card input formatting ---------- */
  function bindCardInputs() {
    $('ccNum').addEventListener('input', function () {
      var v = this.value.replace(/\D/g, '').slice(0, 19);
      this.value = v.replace(/(.{4})/g, '$1 ').trim();
    });
    $('ccExp').addEventListener('input', function () {
      var v = this.value.replace(/\D/g, '').slice(0, 4);
      this.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v;
    });
    $('ccCvv').addEventListener('input', function () {
      this.value = this.value.replace(/\D/g, '').slice(0, 4);
    });
  }

  /* ---------- init ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    loadCart();
    bindCardInputs();

    $('cartOpen').onclick = openCart;
    $('cartClose').onclick = closeCart;
    $('overlay').onclick = closeCart;
    $('goCheckout').onclick = openCheckout;

    $('shipOpts').addEventListener('change', function (e) {
      if (e.target.name === 'ship') { shipMethod = e.target.value; renderCart(); }
    });

    $('coNext').onclick = function () {
      if (step === 1 && validateStep1()) showStep(2);
      else if (step === 2 && validateStep2()) showStep(3);
      else if (step === 3) confirmOrder();
    };
    $('coBack').onclick = function () { if (step > 1) showStep(step - 1); };
    $('coCancel').onclick = closeCheckout;
    $('doneClose').onclick = function () { closeCheckout(); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeCart(); if (!lastOrder) closeCheckout(); }
    });

    $('search').addEventListener('input', function () { state.q = this.value; renderGrid(); });

    $('f').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = 'السلام عليكم، أنا ' + $('n').value + '. بدور على: ' + $('p').value + ($('m').value ? ('\n' + $('m').value) : '');
      window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(t), '_blank');
    });

    fetch('products.json').then(function (r) { return r.json(); }).then(function (d) {
      var cats = d.categories;
      var sample = cats.some(function (c) { return c.items.some(function (i) { return i.sample; }); });
      $('demoNote').hidden = !sample;
      catalog = [];
      cats.forEach(function (c) {
        c.items.forEach(function (i, idx) {
          catalog.push({
            uid: c.id + ':' + idx,
            cat: c.id,
            name: i.name,
            price: i.price || 0,
            old: i.old || 0,
            image: (d.images && d.images[i.image]) || i.image
          });
        });
      });
      renderTabs(cats, 'all');
      renderGrid();
      renderCart();
    }).catch(function () {
      $('pgrid').innerHTML = '<div class="empty-msg">تعذر تحميل المنتجات.</div>';
      renderCart();
    }).then(function () {
      /* dev-only screenshot hook: renders UI states for visual checks */
      var h = location.hash || '';
      if (h.indexOf('#__shot') !== 0) return;
      if (!catalog.length) return;
      addToCart(catalog[0].uid); addToCart(catalog[0].uid); addToCart(catalog[4].uid);
      if (h === '#__shot_cart') { openCart(); }
      if (h === '#__shot_pay' || h === '#__shot_review' || h === '#__shot_done') {
        $('coName').value = 'أحمد محمد';
        $('coPhone').value = '01012345678';
        $('coAddr').value = 'شارع الروضة، عمارة 5، الدور الثالث';
        openCheckout();
        if (h === '#__shot_pay') showStep(2);
        if (h === '#__shot_review') showStep(3);
        if (h === '#__shot_done') { showStep(3); confirmOrder(); }
      }
    });
  });
})();
