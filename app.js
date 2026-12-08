const MAX_PRODUCT_IMAGES = 10;
let products = [];
let cart = [];
let currentFilter = "الكل";
let cardImageIndex = {};
let selectedColorMap = {};
let galleryState = { id: null, index: 0 };
let toastTimer = null;

const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

const money = n => n.toLocaleString("ar-EG") + " ج.م";

const getProductImages = p => {
  if (Array.isArray(p?.images) && p.images.length) {
    return p.images.filter(Boolean).slice(0, MAX_PRODUCT_IMAGES);
  }
  return p?.image ? [p.image] : [];
};

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
}

function openDrawer() {
  document.getElementById("sideDrawer").classList.add("show");
}

function closeDrawer() {
  document.getElementById("sideDrawer").classList.remove("show");
}

function pickCategoryFromDrawer(cat) {
  closeDrawer();
  setFilter(cat);
}

function getSelectedColor(p) {
  if (!Array.isArray(p?.colors) || !p.colors.length) return "";
  return selectedColorMap[p.id] || p.colors[0];
}

function selectColor(id, color) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  selectedColorMap[id] = color;
  renderProducts();
  if (galleryState.id === id) {
    renderGalleryColors(p);
  }
}

function setCardImage(id, idx) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const imgs = getProductImages(p);
  if (!imgs.length) return;
  cardImageIndex[id] = Math.max(0, Math.min(idx, imgs.length - 1));
  renderProducts();
}

function stepCardImage(id, delta) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const imgs = getProductImages(p);
  if (imgs.length < 2) return;
  cardImageIndex[id] = ((cardImageIndex[id] || 0) + delta + imgs.length) % imgs.length;
  renderProducts();
}

function renderProducts() {
  const q = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const sort = document.getElementById("sortSelect")?.value || "newest";
  let list = products.filter(p => {
    const catOk = currentFilter === "الكل" || p.cat === currentFilter;
    const searchOk = !q ||
      (p.name || "").toLowerCase().includes(q) ||
      (p.desc || "").toLowerCase().includes(q) ||
      (p.cat || "").toLowerCase().includes(q);
    return catOk && searchOk;
  });

  if (sort === "price-asc") {
    list = [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  } else if (sort === "price-desc") {
    list = [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  } else {
    list = [...list].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  }

  document.getElementById("productsCount").textContent = products.length
    ? `عرض ${list.length} من ${products.length}`
    : "0 منتج";

  document.getElementById("productGrid").innerHTML = list.map(p => {
    const imgs = getProductImages(p);
    const idx = Math.min(cardImageIndex[p.id] || 0, Math.max(0, imgs.length - 1));
    cardImageIndex[p.id] = idx;
    const activeColor = getSelectedColor(p);

    const art = imgs.length
      ? `<img src="${escapeHTML(imgs[idx])}" alt="${escapeHTML(p.name)}" loading="lazy" onclick="openGallery(${Number(p.id)},${idx})">${
          imgs.length > 1
            ? `<span class="img-badge">${idx + 1} / ${imgs.length}</span>
               <button type="button" class="card-nav prev" onclick="event.stopPropagation();stepCardImage(${Number(p.id)},-1)" aria-label="الصورة السابقة">‹</button>
               <button type="button" class="card-nav next" onclick="event.stopPropagation();stepCardImage(${Number(p.id)},1)" aria-label="الصورة التالية">›</button>`
            : ""
        }`
      : escapeHTML(p.icon || "✦");

    const thumbs = imgs.length > 1
      ? `<div class="card-thumbs">${imgs.map((src, i) =>
          `<button type="button" class="card-thumb ${i === idx ? "active" : ""}" onclick="setCardImage(${Number(p.id)},${i})" aria-label="صورة ${i + 1}"><img src="${escapeHTML(src)}" alt="صورة ${i + 1}" loading="lazy"></button>`
        ).join("")}</div>`
      : "";

    const colorsHtml = Array.isArray(p.colors) && p.colors.length
      ? `<div class="color-chips">${p.colors.map(c =>
          `<button type="button" class="color-chip ${c === activeColor ? "active" : ""}" onclick="selectColor(${Number(p.id)},'${escapeHTML(c)}')">${escapeHTML(c)}</button>`
        ).join("")}</div>`
      : "";

    return `<article class="product">
      <div class="product-art">${art}</div>
      ${thumbs}
      <div class="product-info">
        <span class="prod-cat-tag">${escapeHTML(p.cat || "منتج")}</span>
        <h3>${escapeHTML(p.name)}</h3>
        <p>${escapeHTML(p.desc || "")}</p>
        ${colorsHtml}
        <div class="product-bottom">
          <span class="price">${money(Number(p.price) || 0)}</span>
          <button type="button" class="add" onclick="addToCart(${Number(p.id)})">أضف للسلة</button>
        </div>
      </div>
    </article>`;
  }).join("");

  const emptyEl = document.getElementById("emptyNote");
  if (!products.length) {
    emptyEl.textContent = "لا توجد منتجات متاحة حالياً.";
    emptyEl.style.display = "block";
  } else if (!list.length) {
    emptyEl.textContent = "مفيش منتجات مطابقة للبحث أو القسم المختار.";
    emptyEl.style.display = "block";
  } else {
    emptyEl.style.display = "none";
  }
}

function renderGalleryColors(p) {
  const container = document.getElementById("galleryColors");
  if (!container) return;
  if (!Array.isArray(p.colors) || !p.colors.length) {
    container.innerHTML = "";
    return;
  }
  const activeColor = getSelectedColor(p);
  container.innerHTML = p.colors.map(c =>
    `<button type="button" class="color-chip ${c === activeColor ? "active" : ""}" onclick="selectColor(${Number(p.id)},'${escapeHTML(c)}')">${escapeHTML(c)}</button>`
  ).join("");
}

function openGallery(id, startIdx = 0) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const imgs = getProductImages(p);
  if (!imgs.length) return;
  galleryState = { id, index: Math.max(0, Math.min(startIdx, imgs.length - 1)) };
  document.getElementById("galleryTitle").textContent = p.name;
  document.getElementById("galleryDesc").textContent = p.desc || "";
  document.getElementById("galleryPrice").textContent = money(Number(p.price) || 0);
  renderGalleryColors(p);
  document.getElementById("galleryAddBtn").onclick = () => {
    closeGallery();
    addToCart(p.id);
  };
  renderGallery();
  document.getElementById("galleryModal").classList.add("show");
}

function closeGallery() {
  document.getElementById("galleryModal").classList.remove("show");
}

function stepGallery(delta) {
  const p = products.find(x => x.id === galleryState.id);
  if (!p) return;
  const imgs = getProductImages(p);
  if (imgs.length < 2) return;
  galleryState.index = (galleryState.index + delta + imgs.length) % imgs.length;
  renderGallery();
}

function renderGallery() {
  const p = products.find(x => x.id === galleryState.id);
  if (!p) return;
  const imgs = getProductImages(p);
  if (!imgs.length) return;
  const idx = galleryState.index;
  document.getElementById("galleryMainImg").src = imgs[idx];
  document.getElementById("galleryMainImg").alt = p.name;
  const multi = imgs.length > 1;
  document.getElementById("galleryPrev").style.display = multi ? "grid" : "none";
  document.getElementById("galleryNext").style.display = multi ? "grid" : "none";
  document.getElementById("galleryCounter").style.display = multi ? "inline-block" : "none";
  document.getElementById("galleryCounter").textContent = `${idx + 1} / ${imgs.length}`;
  document.getElementById("galleryThumbs").innerHTML = multi
    ? imgs.map((src, i) =>
        `<button type="button" class="gallery-thumb ${i === idx ? "active" : ""}" onclick="galleryState.index=${i};renderGallery()"><img src="${escapeHTML(src)}" alt="صورة ${i + 1}"></button>`
      ).join("")
    : "";
}

function setFilter(cat, btn) {
  currentFilter = cat;
  const btns = Array.from(document.querySelectorAll(".filter"));
  btns.forEach(x => x.classList.remove("active"));
  if (btn) {
    btn.classList.add("active");
  } else {
    const m = btns.find(x => x.textContent.trim() === cat);
    if (m) m.classList.add("active");
  }
  renderProducts();
  document.getElementById("products").scrollIntoView({ behavior: "smooth" });
}

function syncCartCount() {
  document.getElementById("cartCount").textContent = cart.reduce((s, x) => s + x.qty, 0);
}

function addToCart(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const color = getSelectedColor(p);
  const key = color ? `${id}::${color}` : String(id);
  const existing = cart.find(x => x._key === key);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      _key: key,
      id: p.id,
      name: p.name,
      price: p.price,
      color: color,
      qty: 1
    });
  }
  syncCartCount();
  openCart();
}

function openCart() {
  document.getElementById("cartModal").classList.add("show");
  renderCart();
}

function closeCart() {
  document.getElementById("cartModal").classList.remove("show");
}

function changeQty(key, delta) {
  const item = cart.find(x => x._key === key);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(x => x._key !== key);
  }
  syncCartCount();
  renderCart();
}

function removeItem(key) {
  cart = cart.filter(x => x._key !== key);
  syncCartCount();
  renderCart();
}

function renderCart() {
  const el = document.getElementById("cartItems");
  el.innerHTML = cart.length
    ? cart.map(x => {
        const title = x.color ? `${x.name} (${x.color})` : x.name;
        const safeKey = escapeHTML(x._key).replace(/'/g, "\'");
        return `<div class="cartline">
          <div>
            <b>${escapeHTML(title)}</b><br>
            <small class="notice">${money((Number(x.price) || 0) * x.qty)}</small>
          </div>
          <div class="qty-box">
            <button type="button" class="qty-btn" onclick="changeQty('${safeKey}',-1)" aria-label="تقليل الكمية">-</button>
            <span>${x.qty}</span>
            <button type="button" class="qty-btn" onclick="changeQty('${safeKey}',1)" aria-label="زيادة الكمية">+</button>
            <button type="button" class="add" onclick="removeItem('${safeKey}')">حذف</button>
          </div>
        </div>`;
      }).join("")
    : "السلة فارغة";

  const subtotal = cart.reduce((s, x) => s + (Number(x.price) || 0) * x.qty, 0);
  document.getElementById("cartTotal").textContent = cart.length
    ? `إجمالي المنتجات: ${money(subtotal)} • تكلفة الشحن تُحدَّد وتُؤكَّد عبر واتساب.`
    : "الإجمالي النهائي وتكلفة الشحن يتم تأكيدهما عبر واتساب.";
}

function checkout() {
  if (!cart.length) {
    showToast("السلة فارغة");
    return;
  }
  closeCart();
  document.getElementById("checkoutModal").classList.add("show");
}

function closeCheckout() {
  document.getElementById("checkoutModal").classList.remove("show");
}

const egyptLocations = {
  "القاهرة": ["مدينة نصر","مصر الجديدة","المعادي","حلوان","شبرا","عين شمس","المطرية","المرج","التجمع الأول","التجمع الخامس","الشروق","بدر","15 مايو","وسط البلد","الزيتون","السلام"],
  "الجيزة": ["الجيزة","الدقي","المهندسين","العجوزة","الهرم","فيصل","6 أكتوبر","الشيخ زايد","حدائق الأهرام","البدرشين","الحوامدية","أوسيم","إمبابة","كرداسة","أبو النمرس","الصف","أطفيح"],
  "الإسكندرية": ["وسط الإسكندرية","المنتزه","شرق الإسكندرية","سيدي جابر","سموحة","محرم بك","الجمرك","العجمي","العامرية","برج العرب","الدخيلة"],
  "الشرقية": ["الزقازيق","بلبيس","منيا القمح","أبو حماد","فاقوس","أبو كبير","ههيا","ديرب نجم","الإبراهيمية","الحسينية","كفر صقر","أولاد صقر","مشتول السوق","الصالحية الجديدة","القنايات","القرين"],
  "الدقهلية": ["المنصورة","طلخا","ميت غمر","أجا","السنبلاوين","دكرنس","منية النصر","بلقاس","شربين","نبروه","تمي الأمديد","بني عبيد","المنزلة","المطرية","الجمالية","ميت سلسيل","الكردي"],
  "البحر الأحمر": ["الغردقة","رأس غارب","سفاجا","القصير","مرسى علم","الشلاتين","حلايب"],
  "البحيرة": ["دمنهور","كفر الدوار","رشيد","إدكو","أبو حمص","أبو المطامير","الدلنجات","المحمودية","الرحمانية","إيتاي البارود","حوش عيسى","شبراخيت","كوم حمادة","وادي النطرون","النوبارية"],
  "الفيوم": ["الفيوم","سنورس","إطسا","طامية","أبشواي","يوسف الصديق"],
  "الغربية": ["طنطا","المحلة الكبرى","كفر الزيات","زفتى","سمنود","قطور","بسيون","السنطة"],
  "الإسماعيلية": ["الإسماعيلية","فايد","القنطرة شرق","القنطرة غرب","التل الكبير","أبو صوير","القصاصين الجديدة"],
  "المنوفية": ["شبين الكوم","منوف","أشمون","الباجور","قويسنا","بركة السبع","تلا","الشهداء","سرس الليان"],
  "المنيا": ["المنيا","ملوي","مغاغة","بني مزار","أبو قرقاص","سمالوط","مطاي","دير مواس","العدوة"],
  "القليوبية": ["بنها","شبرا الخيمة","قليوب","القناطر الخيرية","الخانكة","كفر شكر","طوخ","قها","العبور","الخصوص","شبين القناطر"],
  "الوادي الجديد": ["الخارجة","الداخلة","الفرافرة","باريس","بلاط"],
  "السويس": ["السويس","عتاقة","الجناين","الأربعين"],
  "أسوان": ["أسوان","دراو","كوم أمبو","نصر النوبة","إدفو","أبو سمبل"],
  "أسيوط": ["أسيوط","ديروط","القوصية","منفلوط","أبنوب","أبو تيج","الغنايم","ساحل سليم","البداري","صدفا"],
  "بني سويف": ["بني سويف","الواسطى","ناصر","إهناسيا","ببا","سمسطا","الفشن"],
  "بورسعيد": ["بورسعيد","بورفؤاد","حي الشرق","حي العرب","حي الضواحي","حي الزهور","حي الجنوب"],
  "دمياط": ["دمياط","دمياط الجديدة","رأس البر","فارسكور","الزرقا","كفر سعد","كفر البطيخ","عزبة البرج"],
  "جنوب سيناء": ["الطور","شرم الشيخ","دهب","نويبع","طابا","سانت كاترين","أبو رديس","أبو زنيمة","رأس سدر"],
  "كفر الشيخ": ["كفر الشيخ","دسوق","فوه","مطوبس","بلطيم","الحامول","بيلا","سيدي سالم","قلين","الرياض","برج البرلس"],
  "مطروح": ["مرسى مطروح","الحمام","العلمين","الضبعة","النجيلة","سيدي براني","السلوم","سيوة"],
  "الأقصر": ["الأقصر","إسنا","أرمنت","القرنة","البياضية","الزينية","الطود"],
  "قنا": ["قنا","نجع حمادي","دشنا","أبو تشت","فرشوط","قفط","قوص","نقادة","الوقف"],
  "شمال سيناء": ["العريش","بئر العبد","الشيخ زويد","رفح","الحسنة","نخل"],
  "سوهاج": ["سوهاج","أخميم","جرجا","طهطا","المراغة","المنشأة","البلينا","دار السلام","جهينة","ساقلتة","طما"]
};

const governorateSelect = document.getElementById("custGovernorate");
const citySelect = document.getElementById("custCity");
governorateSelect.innerHTML = '<option value="">اختر المحافظة</option>';
Object.keys(egyptLocations).forEach(g => governorateSelect.add(new Option(g, g)));
governorateSelect.addEventListener("change", () => {
  citySelect.innerHTML = '<option value="">اختر المدينة / المركز</option>';
  citySelect.disabled = !governorateSelect.value;
  (egyptLocations[governorateSelect.value] || []).forEach(c => citySelect.add(new Option(c, c)));
});

function sendOrder() {
  const n = document.getElementById("custName").value.trim();
  const p = document.getElementById("custPhone").value.trim();
  const g = governorateSelect.value;
  const c = citySelect.value;
  const a = document.getElementById("custAddress").value.trim();
  if (!n || !p || !g || !c || !a) {
    showToast("من فضلك أكمل كل بيانات التوصيل واختار المحافظة والمدينة.");
    return;
  }
  const phone = p.replace(/[^\d+]/g, "");
  if (!/^(\+?20)?01[0125]\d{8}$/.test(phone)) {
    showToast("اكتب رقم موبايل مصري صحيح مكوّن من 11 رقم.");
    return;
  }
  const orderId = "MN" + Date.now().toString().slice(-8);
  const itemLines = cart.map(x => {
    const label = x.color ? `${x.name} (${x.color})` : x.name;
    return `• ${label} × ${x.qty}`;
  }).join("\n");
  const message = `طلب جديد من M&N Store\nرقم الطلب: ${orderId}\nالاسم: ${n}\nالهاتف: ${p}\nالمحافظة: ${g}\nالمدينة/المركز: ${c}\nالعنوان بالتفصيل: ${a}\nالمنتجات:\n${itemLines}\nبرجاء تأكيد الطلب وتكلفة الشحن.`;
  closeCheckout();
  window.open("https://wa.me/201035627806?text=" + encodeURIComponent(message), "_blank", "noopener");
  showToast("تم تجهيز بيانات طلبك. اضغط إرسال داخل واتساب لإرسال الطلب للمتجر.");
}

async function initStore() {
  try {
    const res = await fetch("products.json");
    if (res.ok) {
      products = await res.json();
    }
  } catch (err) {
    console.warn("Could not fetch products.json, using fallback if available.", err);
  }
  if (!products.length && Array.isArray(window.FALLBACK_PRODUCTS)) {
    products = window.FALLBACK_PRODUCTS;
  }
  renderProducts();
}

initStore();
