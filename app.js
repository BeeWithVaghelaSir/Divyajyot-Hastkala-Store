(() => {
  'use strict';
  const phone = '919106465665';
  const year = document.getElementById('year');
  const ORDER_SHEET_URL ='https://script.google.com/macros/s/AKfycbxZt-FCxq_iC5_tDpyholxinAszfvvgNN3HUqGKMhkQ73rj7YeB2XyAKcPbycEqY5q2/exec';
  const menuButton = document.querySelector('.menu');
  const nav = document.getElementById('site-nav');
  const filterButtons = [...document.querySelectorAll('.filter')];
  let productCards = [...document.querySelectorAll('.product-card')];
  const noResults = document.querySelector('.no-results');
  const collectionCount = document.querySelector('.collection-count');
  const modal = document.getElementById('product-modal');
  const cartPanel = document.getElementById('cart-panel');
  const cartBackdrop = document.querySelector('.cart-backdrop');
  const cartItems = document.getElementById('cart-items');
  const cartCount = document.querySelector('.cart-count');
  const quantityInput = document.getElementById('detail-quantity');
  let activeProduct = null;
  const pricingById = new Map();
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('divyajyot-cart-v1') || '[]'); if (!Array.isArray(cart)) cart = []; } catch (_) { cart = []; }
  if (year) year.textContent = String(new Date().getFullYear());
  const updateCount = (count) => { if (collectionCount) collectionCount.textContent = `${count} હસ્તકલા ડિઝાઇન`; if (noResults) noResults.hidden = count !== 0; };
  const whatsapp = (message) => window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  const formatPrice = value => new Intl.NumberFormat('en-IN', {maximumFractionDigits: 0}).format(Number(value));
const parsePrice = value => Number(String(value ?? '').replace(/[₹,\s]/g, '')) || 0;
  const activePrice = product => product && product.priceStatus === 'Active' && Number(product.sellingPrice) > 0;
  const priceLabel = product => activePrice(product) ? `₹${formatPrice(product.sellingPrice)}` : 'કિંમત WhatsApp પર કન્ફર્મ થશે';
  const updateDetailPrice = () => {
    const priceNode = modal?.querySelector('.detail-price');
    if (!priceNode || !activeProduct) return;
    if (activePrice(activeProduct)) {
      const selling = Number(activeProduct.sellingPrice);
      const original = Number(activeProduct.originalPrice);
      priceNode.textContent = original > selling ? `₹${formatPrice(selling)}  (મૂળ કિંમત ₹${formatPrice(original)})` : `₹${formatPrice(selling)}`;
    } else {
      priceNode.textContent = 'કિંમત જાણવા માટે WhatsApp પર સંપર્ક કરો';
    }
  };
  const productGrid = document.querySelector('.product-grid');
  // GA4 ecommerce tracking: send product events without collecting customer-identifying data.
  const trackGA4 = (eventName, params) => {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, params);
  };
  const analyticsItem = (product, quantity = 1) => {
    const item = {
      item_id: String(product.productId || product.id || ''),
      item_name: String(product.name || ''),
      item_category: String(product.category || 'handmade'),
      quantity
    };
    if (activePrice(product)) item.price = Number(product.sellingPrice);
    return item;
  };
  const staticProductFallbacks = new Map(productCards.map(card => [card.dataset.productId, {
    image: card.querySelector('img')?.getAttribute('src') || '',
    description: card.querySelector('.product-info p')?.textContent.trim() || '',
    tag: card.querySelector('.tag')?.textContent.trim() || 'Handmade'
  }]));
  const websiteProductsById = new Map();
  const PRODUCT_CACHE_KEY = 'divyajyot-website-products-v3';
  const PRODUCT_CACHE_TTL = 30 * 1000; // 30 seconds; live Sheets data refreshes in the background.
  const categoryForWebsite = category => ({
    'Jhula Collection': 'swing',
    'Door Decor': 'toran',
    'Decor Hanging': 'hanging',
    'Wall Decor': 'hanging',
    'Handmade Bags': 'bags'
  })[String(category || '').trim()] || 'hanging';
  const makeProductCard = item => {
    const id = String(item.productId || '').trim();
    const fallback = staticProductFallbacks.get(id) || {};
    const name = String(item.nameGujarati || item.nameEnglish || 'હસ્તકલા પ્રોડક્ટ').trim();
    const category = categoryForWebsite(item.category);
    const imageUrl = String(item.mainImageUrl || '').trim() || fallback.image || '';
    const description = String(item.shortDescription || '').trim() || fallback.description || 'હાથથી બનાવેલી Divyajyot Hastkala ડિઝાઇન.';
    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.productId = id;
    card.dataset.category = category;
    card._websiteProduct = item;

    const imageWrap = document.createElement('div');
    imageWrap.className = 'product-image';
    imageWrap.dataset.placeholder = name;
    const image = document.createElement('img');
    image.alt = name;
    image.loading = 'lazy';
    image.decoding = 'async';
    if (imageUrl) image.src = imageUrl;
    image.addEventListener('error', () => imageWrap.classList.add('image-missing'), {once:true});
    imageWrap.appendChild(image);
    const tagText = item.featuredProduct === 'Yes' ? 'Featured' : (fallback.tag || 'Handmade');
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = tagText;
    imageWrap.appendChild(tag);

    const info = document.createElement('div');
    info.className = 'product-info';
    const categoryLabel = document.createElement('small');
    categoryLabel.textContent = String(item.category || 'HANDMADE').toUpperCase();
    const heading = document.createElement('h3');
    heading.textContent = name;
    const summary = document.createElement('p');
    summary.textContent = description;

    // Display the live selling price from Product Master on every product card.
    const price = document.createElement('div');
    price.className = 'product-price';
    const priceData = pricingById.get(id);
    if (activePrice(priceData)) {
      const selling = document.createElement('strong');
      selling.textContent = `₹${formatPrice(priceData.sellingPrice)}`;
      price.appendChild(selling);
      const original = Number(priceData.originalPrice);
      if (original > Number(priceData.sellingPrice)) {
        const oldPrice = document.createElement('del');
        oldPrice.textContent = `₹${formatPrice(original)}`;
        price.appendChild(oldPrice);
      }
    } else {
      price.classList.add('price-on-request');
      price.textContent = 'કિંમત WhatsApp પર કન્ફર્મ થશે';
    }

    const details = document.createElement('button');
    details.type = 'button';
    details.className = 'details-btn';
    details.dataset.product = name;
    details.setAttribute('aria-label', `વિગતો જુઓ: ${name}`);
    details.textContent = 'વિગતો જુઓ ↗';
    details.addEventListener('click', () => openDetails(card));
    info.append(categoryLabel, heading, summary, price, details);
    card.append(imageWrap, info);
    return card;
  };
  // Homepage Product Display Management V2.
  // Product Master controls:
  // Q Show on Homepage; N Featured Product; R New Arrival; S Best Seller;
  // T Homepage Display Order. Only Published products arrive from the API.
  function ensureHomepageProductSections() {
    const productsSection = document.getElementById('products');
    if (!productsSection) return null;
    let wrapper = document.getElementById('homepage-product-sections');
    if (wrapper) return wrapper;

    wrapper = document.createElement('div');
    wrapper.id = 'homepage-product-sections';
    wrapper.className = 'homepage-product-sections';
    wrapper.innerHTML = `
      <section class="homepage-product-section" id="homepage-picks" hidden>
        <div class="homepage-product-heading">
          <span class="eyebrow">CURATED FOR YOU</span>
          <h2>અમારી ખાસ <em>પસંદગી</em></h2>
          <p>તમારા માટે પસંદ કરેલી ખાસ હસ્તકલા ડિઝાઇન્સ.</p>
        </div>
        <div class="homepage-product-grid" id="homepage-picks-grid"></div>
        <div class="homepage-product-actions"><a class="homepage-product-view-all" href="#products">બધા પ્રોડક્ટ્સ જુઓ →</a></div>
      </section>
      <section class="homepage-product-section" id="homepage-featured" hidden>
        <div class="homepage-product-heading">
          <span class="eyebrow">FEATURED COLLECTION</span>
          <h2>ખાસ <em>Featured Products</em></h2>
        </div>
        <div class="homepage-product-grid" id="homepage-featured-grid"></div>
        <div class="homepage-product-actions"><a class="homepage-product-view-all" href="#products">બધા પ્રોડક્ટ્સ જુઓ →</a></div>
      </section>
      <section class="homepage-product-section" id="homepage-new-arrivals" hidden>
        <div class="homepage-product-heading">
          <span class="eyebrow">JUST ARRIVED</span>
          <h2>નવી <em>આવક</em></h2>
        </div>
        <div class="homepage-product-grid" id="homepage-new-arrivals-grid"></div>
        <div class="homepage-product-actions"><a class="homepage-product-view-all" href="#products">બધા પ્રોડક્ટ્સ જુઓ →</a></div>
      </section>
      <section class="homepage-product-section" id="homepage-best-sellers" hidden>
        <div class="homepage-product-heading">
          <span class="eyebrow">CUSTOMER FAVOURITES</span>
          <h2>સૌથી વધુ પસંદગીના <em>Best Sellers</em></h2>
        </div>
        <div class="homepage-product-grid" id="homepage-best-sellers-grid"></div>
        <div class="homepage-product-actions"><a class="homepage-product-view-all" href="#products">બધા પ્રોડક્ટ્સ જુઓ →</a></div>
      </section>`;
    productsSection.parentNode.insertBefore(wrapper, productsSection);

    if (!document.getElementById('homepage-product-management-styles')) {
      const style = document.createElement('style');
      style.id = 'homepage-product-management-styles';
      style.textContent = `
        .homepage-product-section{padding:clamp(42px,5vw,70px) clamp(16px,5vw,6%);background:linear-gradient(180deg,#fffdf7 0%,#f3f6ef 100%)}
        .homepage-product-section:nth-child(even){background:#fff}
        .homepage-product-heading{max-width:760px;margin:0 auto 26px;text-align:center}
        .homepage-product-heading h2{margin:9px 0;color:var(--dh-teal,var(--teal,#064A45));font-size:clamp(26px,3vw,39px);line-height:1.25}
        .homepage-product-heading h2 em{color:#a77e39;font-style:normal}
        .homepage-product-heading p{margin:0;color:#75817b;font-size:15px;line-height:1.7}
        .homepage-product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,2vw,24px);max-width:1240px;margin:0 auto}
        .homepage-product-grid .product-card{min-width:0}
        .homepage-product-actions{display:flex;justify-content:center;margin-top:24px}
        .homepage-product-view-all{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 22px;border:1px solid #064A45;border-radius:999px;background:#064A45;color:#fff;text-decoration:none;font:600 14px 'Hind Vadodara',sans-serif}
        @media(max-width:760px){.homepage-product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.homepage-product-section{padding:42px 16px}.homepage-product-heading p{font-size:13px}}
      `;
      document.head.appendChild(style);
    }
    return wrapper;
  }

  function renderHomepageProductSection(sectionId, gridId, items, limit) {
    const section = document.getElementById(sectionId);
    const grid = document.getElementById(gridId);
    if (!section || !grid) return [];
    const selected = items.slice(0, limit);
    section.hidden = selected.length === 0;
    grid.replaceChildren(...selected.map(makeProductCard));
    return selected;
  }

  function homepageSort(items) {
    return [...items].sort((a, b) => {
      const ao = Number(a.homepageDisplayOrder);
      const bo = Number(b.homepageDisplayOrder);
      const aOrder = Number.isFinite(ao) && ao > 0 ? ao : 999;
      const bOrder = Number.isFinite(bo) && bo > 0 ? bo : 999;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return (Number(a.displayOrder) || 999) - (Number(b.displayOrder) || 999);
    });
  }

  function renderHomepageProducts(items) {
    ensureHomepageProductSections();
    const eligible = items.filter(item =>
      String(item.showOnHomepage || '').trim().toLowerCase() === 'yes'
    );
    const picks = renderHomepageProductSection(
      'homepage-picks', 'homepage-picks-grid', homepageSort(eligible), 8
    );
    const featured = renderHomepageProductSection(
      'homepage-featured', 'homepage-featured-grid',
      homepageSort(eligible.filter(item => String(item.featuredProduct || '').trim().toLowerCase() === 'yes')), 4
    );
    const arrivals = renderHomepageProductSection(
      'homepage-new-arrivals', 'homepage-new-arrivals-grid',
      homepageSort(eligible.filter(item => String(item.newArrival || '').trim().toLowerCase() === 'yes')), 4
    );
    const bestSellers = renderHomepageProductSection(
      'homepage-best-sellers', 'homepage-best-sellers-grid',
      homepageSort(eligible.filter(item => String(item.bestSeller || '').trim().toLowerCase() === 'yes')), 4
    );

    [
      ['homepage_picks', 'Homepage Picks', picks],
      ['homepage_featured', 'Featured Products', featured],
      ['homepage_new_arrivals', 'New Arrivals', arrivals],
      ['homepage_best_sellers', 'Best Sellers', bestSellers]
    ].forEach(([listId, listName, selected]) => {
      if (!selected.length) return;
      trackGA4('view_item_list', {
        item_list_id: listId,
        item_list_name: listName,
        items: selected.map((item, index) => {
          const productId = String(item.productId || '').trim();
          const product = {
            productId,
            name: String(item.nameGujarati || item.nameEnglish || 'હસ્તકલા પ્રોડક્ટ').trim(),
            category: categoryForWebsite(item.category),
            ...(pricingById.get(productId) || {})
          };
          return {...analyticsItem(product), index};
        })
      });
    });
  }

  function renderWebsiteProducts(items) {
    if (!productGrid || !Array.isArray(items)) return false;
    // Apps Script returns every Published product for the separate All Products catalogue.
    const published = items;
    published.forEach(item => websiteProductsById.set(String(item.productId), item));
    productGrid.replaceChildren(...published.map(makeProductCard));
    trackGA4('view_item_list', {
      item_list_id: 'all_products',
      item_list_name: 'All Products',
      items: published.map((item, index) => {
        const productId = String(item.productId || '').trim();
        const product = {
          productId,
          name: String(item.nameGujarati || item.nameEnglish || 'હસ્તકલા પ્રોડક્ટ').trim(),
          category: categoryForWebsite(item.category),
          ...(pricingById.get(productId) || {})
        };
        return {...analyticsItem(product), index};
      })
    });
    renderHomepageProducts(published);
    productCards = [...productGrid.querySelectorAll('.product-card')];
    const activeFilter = document.querySelector('.filter.active')?.dataset.filter || 'all';
    let visible = 0;
    productCards.forEach(card => {
      const show = activeFilter === 'all' || card.dataset.category === activeFilter;
      card.hidden = !show;
      if (show) visible++;
    });
    updateCount(visible);
    return true;
  }

  function applyProductData(data, fromCache = false) {
    if (!data || !Array.isArray(data.products) || !Array.isArray(data.websiteProducts)) return false;
    pricingById.clear();
    data.products.forEach(item => {
      if (!item.productId) return;
      pricingById.set(item.productId, {
        sellingPrice: parsePrice(item.sellingPrice),
originalPrice: parsePrice(item.originalPrice),
        customisation: String(item.customisation || ''),
        pricingType: String(item.pricingType || ''),
        priceStatus: String(item.priceStatus || 'Pending')
      });
    });
    const productsRendered = renderWebsiteProducts(data.websiteProducts);
    if (productsRendered && productGrid) productGrid.style.visibility = 'visible';
    populateReviewProducts();
    cart = cart.map(item => ({...item, ...(pricingById.get(item.productId || item.id) || {})}));
    if (activeProduct) Object.assign(activeProduct, pricingById.get(activeProduct.productId) || {});
    updateDetailPrice();
    renderCart();
    return true;
  }

  function loadProductPricing() {
    // Load the live Google Sheets data first. Use the saved snapshot only if the live request fails.
    if (productGrid) productGrid.style.visibility = 'hidden';
    let cached = null;
    try {
      const raw = localStorage.getItem(PRODUCT_CACHE_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch (_) { cached = null; }
    const cacheAge = cached && Number.isFinite(cached.savedAt) ? Date.now() - cached.savedAt : Infinity;
    const hasUsableCache = Boolean(cached && cacheAge >= 0 && cacheAge <= PRODUCT_CACHE_TTL && cached.data);
    let cacheApplied = false;
    const applyCachedFallback = () => {
      if (cacheApplied || !hasUsableCache) return;
      cacheApplied = true;
      applyProductData(cached.data, true);
    };

    const callbackName = 'divyajyotProductPricingCallback';
    const script = document.createElement('script');
    let finished = false;
    const cleanup = () => {
      script.remove();
      try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
    };
    const timeout = window.setTimeout(() => {
      if (!finished) {
        finished = true;
        cleanup();
        applyCachedFallback();
      }
    }, 30000);
    const finish = () => { window.clearTimeout(timeout); cleanup(); };
    window[callbackName] = data => {
      if (finished) return;
      finished = true;
      if (data && data.success && Array.isArray(data.products) && Array.isArray(data.websiteProducts)) {
        applyProductData(data, false);
        try {
          localStorage.setItem(PRODUCT_CACHE_KEY, JSON.stringify({savedAt: Date.now(), data}));
        } catch (_) { /* Storage may be unavailable or full; live data still works. */ }
      } else {
        applyCachedFallback();
      }
      finish();
    };
    script.onerror = () => {
      if (!finished) {
        finished = true;
        finish();
        applyCachedFallback();
      }
    };
    script.src = `${ORDER_SHEET_URL}?callback=${callbackName}&_=${Date.now()}`;
    document.head.appendChild(script);
  }
  document.querySelectorAll('img').forEach(image => image.addEventListener('error', () => image.closest('.product-image, .hero-art, .about-photo-frame, .detail-photo')?.classList.add('image-missing'), {once:true}));

  // The complete catalogue stays off the homepage until the visitor chooses Products.
  const allProductsSection = document.getElementById('products');
  document.addEventListener('click', event => {
    const productsLink = event.target.closest && event.target.closest('a[href="#products"]');
    if (productsLink && allProductsSection) allProductsSection.hidden = false;
  }, true);

  filterButtons.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.filter || 'all';
    filterButtons.forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
    let visible = 0;
    productCards.forEach(card => { const show = category === 'all' || card.dataset.category === category; card.hidden = !show; if (show) visible++; });
    updateCount(visible);
  }));

  // Column M: pipe-separated additional image URLs (e.g. url1|url2|url3).
  const parseAdditionalImageUrls = value => {
    if (Array.isArray(value)) return value.map(url => String(url || '').trim()).filter(Boolean);
    const raw = String(value || '').trim();
    if (!raw) return [];
    return raw.split('|').map(url => url.trim()).filter(Boolean);
  };

  const productFromCard = card => {
    const sheetProduct = card._websiteProduct || websiteProductsById.get(card.dataset.productId) || {};
    return {
      id: card.dataset.productId || card.querySelector('h3')?.textContent.trim(),
      productId: card.dataset.productId || '',
      name: card.querySelector('h3')?.textContent.trim() || 'હસ્તકલા પ્રોડક્ટ',
      description: String(sheetProduct.fullDescription || sheetProduct.shortDescription || card.querySelector('.product-info p')?.textContent.trim() || 'હાથથી બનાવેલી Divyajyot Hastkala ડિઝાઇન.'),
      image: String(sheetProduct.mainImageUrl || card.querySelector('img')?.getAttribute('src') || ''),
      additionalImages: parseAdditionalImageUrls(sheetProduct.additionalImageUrls),
      category: card.dataset.category || 'handmade',
      productStory: String(sheetProduct.productStory || ''),
      productSize: String(sheetProduct.productSize || ''),
      weightCapacity: String(sheetProduct.weightCapacity || ''),
      actualProductWeight: String(sheetProduct.actualProductWeight || ''),
      mainMaterial: String(sheetProduct.mainMaterial || ''),
      cushionFabricMaterial: String(sheetProduct.cushionFabricMaterial || ''),
      packageIncludes: String(sheetProduct.packageIncludes || ''),
      careInstructions: String(sheetProduct.careInstructions || ''),
      preparationTime: String(sheetProduct.preparationTime || ''),
      productDeliveryNote: String(sheetProduct.productDeliveryNote || ''),
      warrantyGuarantee: String(sheetProduct.warrantyGuarantee || ''),
      qualityCheckDetails: String(sheetProduct.qualityCheckDetails || ''),
      specialFeatures: String(sheetProduct.specialFeatures || ''),
      productFaq: String(sheetProduct.productFaq || ''),
      ...(pricingById.get(card.dataset.productId || '') || {})
    };
  };

  // Upgrade any previously saved cart entries with the new stable Product IDs.
  const productByName = new Map(productCards.map(card => {
    const product = productFromCard(card);
    return [product.name, product];
  }));
  cart = cart.map(item => {
    const match = productByName.get(item.name);
    return match ? {...item, id: match.id, productId: match.productId, category: match.category} : item;
  });
  const renderDetailGallery = product => {
    const gallery = document.getElementById('detail-gallery');
    const mainImage = document.getElementById('detail-image');
    if (!gallery || !mainImage) return;
    gallery.replaceChildren();

    const urls = [...new Set((product.additionalImages || []).filter(url => url && url !== product.image))];
    if (!urls.length) {
      gallery.hidden = true;
      return;
    }

    const allImages = [product.image, ...urls].filter(Boolean);
    allImages.slice(1).forEach((url, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'detail-gallery-thumb';
      button.setAttribute('aria-label', `વધારાનો ફોટો ${index + 1} જુઓ`);
      button.setAttribute('aria-pressed', 'false');

      const thumb = document.createElement('img');
      thumb.src = url;
      thumb.alt = `${product.name} – ફોટો ${index + 2}`;
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.addEventListener('error', () => button.remove(), {once:true});

      button.appendChild(thumb);
      button.addEventListener('click', () => {
        mainImage.src = url;
        mainImage.alt = thumb.alt;
        gallery.querySelectorAll('.detail-gallery-thumb').forEach(item => {
          item.classList.remove('is-active');
          item.setAttribute('aria-pressed', 'false');
        });
        button.classList.add('is-active');
        button.setAttribute('aria-pressed', 'true');
      });
      gallery.appendChild(button);
    });

    gallery.hidden = gallery.children.length === 0;
  };

  const renderProductExtraSections = product => {
    const host = document.getElementById('detail-extra-sections');
    if (!host) return;
    host.replaceChildren();
    const makeSection = (title, value, id) => {
      const clean = String(value || '').trim();
      if (!clean) return;
      const details = document.createElement('details');
      details.className = 'dh-detail-accordion';
      const summary = document.createElement('summary');
      summary.textContent = title;
      const body = document.createElement('div');
      body.className = 'dh-detail-accordion-body';
      clean.split(/\r?\n|\s*\|\s*/).map(line => line.trim()).filter(Boolean).forEach(line => {
        const p = document.createElement('p'); p.textContent = line; body.appendChild(p);
      });
      details.append(summary, body); host.appendChild(details);
    };
    const specRows = [
      ['Product Size', product.productSize],
      ['Weight Capacity', product.weightCapacity],
      ['Actual Product Weight', product.actualProductWeight]
    ].filter(row => String(row[1] || '').trim());
    if (specRows.length) {
      const details = document.createElement('details'); details.className = 'dh-detail-accordion';
      const summary = document.createElement('summary'); summary.textContent = 'Specifications';
      const table = document.createElement('div'); table.className = 'dh-spec-table';
      specRows.forEach(([label, value]) => { const row = document.createElement('div'); row.className = 'dh-spec-row'; const a = document.createElement('strong'); a.textContent = label; const b = document.createElement('span'); b.textContent = value; row.append(a,b); table.appendChild(row); });
      details.append(summary, table); host.appendChild(details);
    }
    makeSection('Materials & Package Includes', [product.mainMaterial && `Main Material: ${product.mainMaterial}`, product.cushionFabricMaterial && `Cushion / Fabric: ${product.cushionFabricMaterial}`, product.packageIncludes && `Package Includes: ${product.packageIncludes}`].filter(Boolean).join('\n'), 'materials');
    makeSection('Care Instructions', product.careInstructions, 'care');
    makeSection('Delivery Information', [product.preparationTime && `Preparation Time: ${product.preparationTime}`, product.productDeliveryNote].filter(Boolean).join('\n'), 'delivery');
    makeSection('Warranty & Guarantee', product.warrantyGuarantee, 'guarantee');
    makeSection('Quality Check Details', product.qualityCheckDetails, 'quality');
    makeSection('Special Features', product.specialFeatures, 'features');
    makeSection('Product FAQ', product.productFaq, 'faq');
    host.hidden = host.children.length === 0;
  };

  const openDetails = card => {
    const selectedProduct = productFromCard(card);
    const alreadyOpenForSameProduct = Boolean(modal && !modal.hidden && activeProduct?.productId === selectedProduct.productId);
    if (!alreadyOpenForSameProduct) {
      const item = analyticsItem(selectedProduct);
      trackGA4('select_item', {
        item_list_id: 'all_products',
        item_list_name: 'All Products',
        items: [item]
      });
      trackGA4('view_item', {
        currency: 'INR',
        ...(activePrice(selectedProduct) ? {value: Number(selectedProduct.sellingPrice)} : {}),
        items: [item]
      });
    }
    activeProduct = selectedProduct;
    document.getElementById('detail-title').textContent = activeProduct.name;
    document.getElementById('detail-description').textContent = activeProduct.productStory || activeProduct.description;
    renderProductExtraSections(activeProduct);
    const defaultCare = document.getElementById('detail-default-care');
    if (defaultCare) defaultCare.hidden = Boolean(String(activeProduct.careInstructions || '').trim());
    const image = document.getElementById('detail-image');
    image.src = activeProduct.image;
    image.alt = activeProduct.name;
    renderDetailGallery(activeProduct);
    updateDetailPrice();
    quantityInput.value = '1'; const customizationInput = document.getElementById('detail-customization'); if (customizationInput) customizationInput.value = ''; modal.hidden = false; document.body.classList.add('store-modal-open');
  };
  const closeDetails = () => { modal.hidden = true; document.body.classList.remove('store-modal-open'); };
  productCards.forEach(card => card.querySelector('.details-btn')?.addEventListener('click', () => openDetails(card)));
  modal?.querySelector('.modal-close')?.addEventListener('click', closeDetails);
  modal?.addEventListener('click', event => { if (event.target === modal) closeDetails(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeDetails(); closeCart(); } });
  modal?.querySelectorAll('[data-quantity]').forEach(button => button.addEventListener('click', () => { const n = Math.max(1, Math.min(20, Number(quantityInput.value) || 1)); quantityInput.value = String(button.dataset.quantity === 'plus' ? Math.min(20,n+1) : Math.max(1,n-1)); }));
  quantityInput?.addEventListener('change', () => quantityInput.value = String(Math.max(1,Math.min(20,Number(quantityInput.value)||1))));

  const kariyavarColor = document.getElementById('kariyavar-color');
  const kariyavarCustomColor = document.getElementById('kariyavar-custom-color');
  const kariyavarCustomLabel = document.getElementById('kariyavar-custom-label');
  kariyavarColor?.addEventListener('change', () => {
    const custom = kariyavarColor.value === 'Other Custom Color Combination';
    if (kariyavarCustomColor) { kariyavarCustomColor.hidden = !custom; kariyavarCustomColor.required = custom; if (!custom) kariyavarCustomColor.value = ''; }
    if (kariyavarCustomLabel) kariyavarCustomLabel.hidden = !custom;
  });
  document.getElementById('add-kariyavar-combo')?.addEventListener('click', () => {
    const color = String(kariyavarColor?.value || '').trim();
    const custom = String(kariyavarCustomColor?.value || '').trim();
    if (!color) { alert('કૃપા કરીને કલર કોમ્બિનેશન પસંદ કરો.'); kariyavarColor?.focus(); return; }
    if (color === 'Other Custom Color Combination' && !custom) { alert('કસ્ટમ કલર કોમ્બિનેશન લખો.'); kariyavarCustomColor?.focus(); return; }
    const colorText = color === 'Other Custom Color Combination' ? `Custom: ${custom}` : color;
    const item = {id:'DH-021',productId:'DH-021',name:'Royal Wedding Kariyavar Full Combo (9 Pieces)',description:'Toran Set (3), Jummar Set (2), Napkin Stand, Teddy Jhulo, Mobile Hanger, Matuki',image:'https://raw.githubusercontent.com/BeeWithVaghelaSir/Divyajyot-Hastkala-Store/main/images/banners/Royal-Wedding-Kariyavar-Collection-Final.png',priceStatus:'Active',sellingPrice:3333,originalPrice:3333,quantity:1,customization:`Color Combination: ${colorText}`};
    addToCart(item);
    openCart();
  });

  const saveCart = () => { try { localStorage.setItem('divyajyot-cart-v1', JSON.stringify(cart)); } catch (_) {} renderCart(); };
  const addToCart = product => { const customizationKey = String(product.customization || '').trim(); const found = cart.find(item => item.id === product.id && String(item.customization || '').trim() === customizationKey); if (found) found.quantity = Math.min(20,found.quantity+product.quantity); else cart.push({...product,customization:customizationKey}); saveCart(); };
  modal?.querySelector('.add-cart-btn')?.addEventListener('click', () => {
    if (!activeProduct) return;
    const quantity = Math.max(1,Math.min(20,Number(quantityInput.value)||1));
    const item = analyticsItem(activeProduct, quantity);
    trackGA4('add_to_cart', {
      currency: 'INR',
      ...(activePrice(activeProduct) ? {value: Number(activeProduct.sellingPrice) * quantity} : {}),
      items: [item]
    });
    const customization = String(document.getElementById('detail-customization')?.value || '').trim().slice(0,300);
    addToCart({...activeProduct,quantity,customization});
    closeDetails();
    openCart();
  });
  modal?.querySelector('.detail-whatsapp')?.addEventListener('click', () => { if (activeProduct) whatsapp(`નમસ્તે Divyajyot Hastkala, મને ${activeProduct.name} વિશે કિંમત અને ઉપલબ્ધતાની માહિતી જોઈએ છે.${document.getElementById('detail-customization')?.value.trim() ? `\nમારી પસંદગી: ${document.getElementById('detail-customization').value.trim()}` : ''}`); });

  
function renderCart() {
  const total = cart.reduce((sum, item) => sum + item.quantity, 0);
  if (cartCount) cartCount.textContent = String(total);

  const checkout = document.querySelector('.checkout-btn');
  if (checkout) checkout.disabled = cart.length === 0;

  if (!cartItems) return;

  if (!cart.length) {
    cartItems.innerHTML = '<p class="cart-empty">હજુ સુધી કાર્ટમાં કોઈ પ્રોડક્ટ ઉમેરાઈ નથી.</p>';
    return;
  }

  const grandTotal = cart.reduce((sum, item) => {
    return sum + (activePrice(item) ? parsePrice(item.sellingPrice) * item.quantity : 0);
  }, 0);

  const allPricesAvailable = cart.every(item => activePrice(item));

  cartItems.innerHTML = cart.map((item, index) => `
    <article class="cart-row">
      <img src="${escapeAttr(item.image)}" alt="${escapeAttr(item.name)}">
      <div>
        <h3>${escapeHtml(item.name)}</h3>
        <small>${escapeHtml(priceLabel(item))}${item.customization ? `<br>તમારી પસંદગી: ${escapeHtml(item.customization)}` : ''}</small>
        ${activePrice(item) ? `<div class="cart-line-total">જથ્થા મુજબ: ₹${formatPrice(parsePrice(item.sellingPrice) * item.quantity)}</div>` : ''}
        <div class="cart-row-actions">
          <button type="button" data-cart-action="minus" data-index="${index}">−</button>
          <b>${item.quantity}</b>
          <button type="button" data-cart-action="plus" data-index="${index}">+</button>
          <button class="cart-remove" type="button" data-cart-action="remove" data-index="${index}">દૂર કરો</button>
        </div>
      </div>
    </article>
  `).join('') + `
    <div class="cart-total">
      <strong>પ્રોડક્ટ સબટોટલ</strong>
      <strong>${allPricesAvailable ? `₹${formatPrice(grandTotal)}` : 'કિંમત WhatsApp પર કન્ફર્મ થશે'}</strong>
    </div>
    <p class="cart-delivery-note">Delivery Charge અંતિમ સરનામા અને પિનકોડ મુજબ Admin દ્વારા કન્ફર્મ થશે. અંતિમ કુલ રકમ કન્ફર્મ થયા પહેલાં Payment ન કરો.</p>
  `;
}

  function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function escapeAttr(value){return escapeHtml(value);}
  cartItems?.addEventListener('click',event=>{const button=event.target.closest('[data-cart-action]');if(!button)return;const i=Number(button.dataset.index);if(!cart[i])return;const action=button.dataset.cartAction;if(action==='remove')cart.splice(i,1);else if(action==='plus')cart[i].quantity=Math.min(20,cart[i].quantity+1);else cart[i].quantity=Math.max(1,cart[i].quantity-1);saveCart();});
  function openCart(){cartPanel?.classList.add('is-open');cartPanel?.setAttribute('aria-hidden','false');if(cartBackdrop)cartBackdrop.hidden=false;}
  function closeCart(){cartPanel?.classList.remove('is-open');cartPanel?.setAttribute('aria-hidden','true');if(cartBackdrop)cartBackdrop.hidden=true;}
  document.querySelector('.cart-trigger')?.addEventListener('click',openCart);document.querySelector('.cart-close')?.addEventListener('click',closeCart);cartBackdrop?.addEventListener('click',closeCart);
  const checkoutForm=document.getElementById('checkout-form');
  const paymentOverlay = document.getElementById('payment-overlay');
  const paymentOrderRef = document.getElementById('payment-order-ref');
  const paymentWhatsAppButton = document.getElementById('payment-whatsapp-button');
  const paymentRefreshButton = document.getElementById('payment-refresh-button');
  const paymentStatusText = document.getElementById('payment-status-text');
  const paymentAmountBox = document.getElementById('payment-amount-box');
  const paymentProofForm = document.getElementById('payment-proof-form');
  const paymentProofMessage = document.getElementById('payment-proof-message');
  let currentPaymentOrder = '';
  let currentPaymentCustomer = null;
  let currentPaymentData = null;
  let checkoutBusy = false;
  let purchaseTrackedForCurrentOrder = false;
  let currentPaymentItems = [];

  function jsonpRequest(params, timeoutMs=12000) {
    return new Promise((resolve,reject)=>{
      const callbackName='dhPaymentCb_'+Date.now()+'_'+Math.floor(Math.random()*100000);
      const script=document.createElement('script'); let settled=false;
      const timer=setTimeout(()=>finish(new Error('Server response timeout')),timeoutMs);
      function finish(error,data){if(settled)return;settled=true;clearTimeout(timer);script.remove();try{delete window[callbackName];}catch(_){window[callbackName]=undefined;}error?reject(error):resolve(data);}
      window[callbackName]=data=>finish(null,data);
      script.onerror=()=>finish(new Error('Server connection failed'));
      const query=new URLSearchParams({...params,callback:callbackName,_:String(Date.now())});
      script.src=`${ORDER_SHEET_URL}?${query.toString()}`;document.head.appendChild(script);
    });
  }
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function waitForOrderSaved(orderId,mobile){
    for(let i=0;i<12;i++){
      try{const result=await jsonpRequest({action:'paymentStatus',orderId,mobile});if(result&&result.success&&result.found)return result;}catch(_){ }
      await delay(1800);
    }
    throw new Error('ઓર્ડર સેવ થયાની ખાતરી મળી નથી. કૃપા કરીને WhatsApp પર સંપર્ક કરો; હાલ Payment કરશો નહીં.');
  }
  async function refreshPaymentStatus(){
    if(!currentPaymentOrder||!currentPaymentCustomer)return;
    if(paymentStatusText)paymentStatusText.textContent='તમારી ચુકવણીની વિગતો તપાસી રહ્યા છીએ...';
    try{
      const status=await jsonpRequest({action:'paymentStatus',orderId:currentPaymentOrder,mobile:currentPaymentCustomer.phone});
      if(!status||!status.success||!status.found)throw new Error('ઓર્ડરની માહિતી મળી નથી.');
      currentPaymentData=status;
if(status.paymentStatus==='Rejected'){
    if(paymentStatusText) paymentStatusText.textContent='તમારું અગાઉનું Payment Rejected થયું છે. કૃપા કરીને ફરીથી યોગ્ય UTR અને Screenshot Submit કરો.';
    const amountNode=document.getElementById('payment-final-amount');
    if(amountNode) amountNode.textContent=`₹${formatPrice(status.totalAmount)}`;
    if(paymentAmountBox) paymentAmountBox.hidden=false;
    if(paymentProofForm) paymentProofForm.hidden=false;
      }else if(status.paymentStatus==='Verified'){
        if(!purchaseTrackedForCurrentOrder){
          trackGA4('purchase',{transaction_id:currentPaymentOrder,currency:'INR',value:Number(status.totalAmount)||0,shipping:Number(status.deliveryCharge)||0,items:cart.map(item=>analyticsItem(item,item.quantity))});
          purchaseTrackedForCurrentOrder=true;
        }
        if(paymentStatusText)paymentStatusText.textContent='તમારું Payment Admin દ્વારા Verified થયું છે. આભાર!';
        if(paymentAmountBox)paymentAmountBox.hidden=true;
        if(paymentProofForm)paymentProofForm.hidden=true;
      }else if(status.proofSubmitted){
        if(paymentStatusText)paymentStatusText.textContent='તમારો UTR અને Screenshot મળ્યો છે. બેંક ચકાસણી પછી Admin Payment Verified કરશે.';
        if(paymentAmountBox)paymentAmountBox.hidden=true;
        if(paymentProofForm)paymentProofForm.hidden=true;
      }else if(status.amountReady){
        if(paymentStatusText)paymentStatusText.textContent='Admin દ્વારા અંતિમ રકમ કન્ફર્મ થઈ છે. નીચેની રકમ ચૂકવો.';
        const amountNode=document.getElementById('payment-final-amount');
        if(amountNode)amountNode.textContent=`₹${formatPrice(status.totalAmount)}`;
        if(paymentAmountBox)paymentAmountBox.hidden=false;
        if(paymentProofForm)paymentProofForm.hidden=false;
      }else{
        if(paymentStatusText)paymentStatusText.textContent='Admin WhatsApp પર અંતિમ રકમ અને Delivery Charge કન્ફર્મ કરી રહ્યા છે. હજી Payment કરશો નહીં.';
        if(paymentAmountBox)paymentAmountBox.hidden=true;
        if(paymentProofForm)paymentProofForm.hidden=true;
      }
    }catch(err){if(paymentStatusText)paymentStatusText.textContent=err.message||'હાલ સ્થિતિ તપાસી શકાતી નથી. ફરી પ્રયાસ કરો.';}
  }
  checkoutForm?.addEventListener('submit',async event=>{
    event.preventDefault();
    if(checkoutBusy||!cart.length||!checkoutForm.reportValidity())return;
    const submitButton=checkoutForm.querySelector('.checkout-btn');
    const data=new FormData(checkoutForm);
    const customer={name:String(data.get('customerName')||'').trim(),phone:String(data.get('customerPhone')||'').trim(),city:String(data.get('customerCity')||'').trim(),pincode:String(data.get('customerPincode')||'').trim(),address:String(data.get('customerAddress')||'').trim()};
    const phoneInput=document.getElementById('customer-phone');
    if(!/^[6-9][0-9]{9}$/.test(customer.phone)){phoneInput.setCustomValidity('કૃપા કરીને સાચો 10 અંકનો મોબાઇલ નંબર દાખલ કરો.');phoneInput.reportValidity();phoneInput.setCustomValidity('');return;}
    const pinInput=document.getElementById('customer-pincode');
    if(!/^[0-9]{6}$/.test(customer.pincode)){pinInput.setCustomValidity('કૃપા કરીને 6 અંકનો પિનકોડ દાખલ કરો.');pinInput.reportValidity();pinInput.setCustomValidity('');return;}
    const checkoutValue=cart.reduce((sum,item)=>sum+(activePrice(item)?Number(item.sellingPrice)*item.quantity:0),0);
    trackGA4('begin_checkout',{currency:'INR',...(checkoutValue>0?{value:checkoutValue}:{}),items:cart.map(item=>analyticsItem(item,item.quantity))});
    const now=new Date();const stamp=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0'),String(now.getHours()).padStart(2,'0'),String(now.getMinutes()).padStart(2,'0')].join('');
    const orderId=`DJC-${stamp}-${String(Math.floor(Math.random()*900)+100)}`;
    const lines=cart.map((item,i)=>`${i+1}. ${item.name} — જથ્થો: ${item.quantity}${item.customization ? `\n   ${item.customization}` : ''}`).join('\n');
    const allPricesAvailable=cart.every(item=>activePrice(item));
    const indicativeSubtotal=allPricesAvailable?cart.reduce((sum,item)=>sum+Number(item.sellingPrice)*item.quantity,0):0;
    const orderData={orderId,customerName:customer.name,customerPhone:customer.phone,address:customer.address,city:customer.city,pincode:customer.pincode,indicativeSubtotal,products:cart.map(item=>({productId:item.productId||item.id,name:item.name,quantity:item.quantity,customization:String(item.customization||'').trim()}))};
    checkoutBusy=true;
    // Open a blank tab during the direct user gesture so the later WhatsApp redirect is not blocked.
    const whatsappTab = window.open('about:blank', '_blank');
    if(submitButton){submitButton.disabled=true;submitButton.textContent='ઓર્ડર સેવ થઈ રહ્યો છે...';}
    try{
      // Apps Script POST is opaque in browsers; confirm the saved Payments row through JSONP before showing the order state.
      await fetch(ORDER_SHEET_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(orderData)});
      await waitForOrderSaved(orderId,customer.phone);
      currentPaymentOrder=orderId;currentPaymentCustomer=customer;currentPaymentItems=cart.map(item=>({...item}));purchaseTrackedForCurrentOrder=false;
      if(paymentOrderRef)paymentOrderRef.textContent=orderId;
      const subtotalText=allPricesAvailable?`વેબસાઇટ મુજબ પ્રોડક્ટ સબટોટલ: ₹${formatPrice(indicativeSubtotal)} (ડિલિવરી ચાર્જ બાકી)`:'પ્રોડક્ટની કિંમત Admin દ્વારા કન્ફર્મ કરવાની બાકી';
      const message=`નમસ્તે Divyajyot Hastkala, મારો ઓર્ડર સફળતાપૂર્વક નોંધાયો છે.\n\nઓર્ડર રેફરન્સ: ${orderId}\nગ્રાહક: ${customer.name}\nમોબાઇલ: ${customer.phone}\nસરનામું: ${customer.address}, ${customer.city} - ${customer.pincode}\n\nપ્રોડક્ટ્સ:\n${lines}\n\n${subtotalText}\n\nકૃપા કરીને ઉપલબ્ધતા, અંતિમ કિંમત અને Delivery Charge કન્ફર્મ કરશો. Admin દ્વારા અંતિમ રકમ જણાવ્યા પછી જ UPI Payment કરીશ.`;
      trackGA4('order_registered',{currency:'INR',...(indicativeSubtotal>0?{value:indicativeSubtotal}:{}),transaction_id:orderId,items:cart.map(item=>analyticsItem(item,item.quantity))});
      const whatsappUrl=`https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      if(whatsappTab && !whatsappTab.closed){whatsappTab.location.href=whatsappUrl;trackGA4('whatsapp_order_opened',{order_id:orderId});}
      else { alert('ઓર્ડર નોંધાઈ ગયો છે. WhatsApp ખોલવા માટે OK દબાવો.'); window.location.href=whatsappUrl; }
      showPaymentInstructions(orderId,customer);
      cart=[];saveCart();closeCart();
      await refreshPaymentStatus();
    }catch(err){if(whatsappTab && !whatsappTab.closed)whatsappTab.close();alert(err.message||'ઓર્ડર સેવ કરવામાં સમસ્યા આવી. કૃપા કરીને WhatsApp પર સંપર્ક કરો.');}
    finally{checkoutBusy=false;if(submitButton){submitButton.disabled=cart.length===0;submitButton.textContent='WhatsApp પર ઓર્ડર મોકલો ↗';}}
  });
  function showPaymentInstructions(orderId,customer){currentPaymentOrder=orderId;currentPaymentCustomer=customer;if(paymentOrderRef)paymentOrderRef.textContent=orderId;if(paymentOverlay){paymentOverlay.hidden=false;document.body.classList.add('payment-open');}}
  function closePaymentInstructions(){if(paymentOverlay)paymentOverlay.hidden=true;document.body.classList.remove('payment-open');}
  document.getElementById('payment-close')?.addEventListener('click',closePaymentInstructions);
  document.getElementById('payment-close-secondary')?.addEventListener('click',closePaymentInstructions);
  paymentOverlay?.addEventListener('click',event=>{if(event.target===paymentOverlay)closePaymentInstructions();});
  paymentRefreshButton?.addEventListener('click',refreshPaymentStatus);
  paymentProofForm?.addEventListener('submit',async event=>{
    event.preventDefault();if(!currentPaymentOrder||!currentPaymentCustomer||!currentPaymentData?.amountReady||!paymentProofForm.reportValidity())return;
    const utrInput=document.getElementById('payment-utr');const fileInput=document.getElementById('payment-screenshot');const file=fileInput?.files?.[0];
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>1300000){if(paymentProofMessage)paymentProofMessage.textContent='JPG, PNG અથવા WEBP Screenshot પસંદ કરો (મહત્તમ 1.3 MB).';return;}
    const submit=paymentProofForm.querySelector('button[type="submit"]');if(submit)submit.disabled=true;
    try{
      const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');reader.onerror=()=>reject(new Error('Screenshot વાંચી શકાયો નથી.'));reader.readAsDataURL(file);});
      const payload={action:'submitPaymentProof',orderId:currentPaymentOrder,mobile:currentPaymentCustomer.phone,utr:String(utrInput.value||'').trim(),screenshotBase64:base64,screenshotMimeType:file.type};
      await fetch(ORDER_SHEET_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
      await delay(1800);await refreshPaymentStatus();
      if(paymentProofMessage)paymentProofMessage.textContent='તમારી માહિતી મોકલાઈ છે. થોડી ક્ષણમાં સ્થિતિ Refresh કરો; Admin બેંકમાં ચકાસણી કરશે.';
    }catch(err){if(paymentProofMessage)paymentProofMessage.textContent=err.message||'માહિતી મોકલી શકાઈ નથી.';}
    finally{if(submit)submit.disabled=false;}
  });


  // DJ BUSINESS CONNECT — separate wholesale enquiry flow; retail orders and payments remain unchanged.
  const djbcForm = document.getElementById('djbc-enquiry-form');
  const djbcProductSelect = document.getElementById('djbc-product-select');
  const djbcAddButton = document.getElementById('djbc-add-product');
  const djbcItemsWrap = document.getElementById('djbc-selected-items');
  const djbcProductsStatus = document.getElementById('djbc-products-status');
  const djbcFormMessage = document.getElementById('djbc-form-message');
  const djbcProducts = new Map();
  const djbcSelectedItems = new Map();
  const DJBC_API_URL = ORDER_SHEET_URL;

  function djbcText(value) { return String(value ?? '').trim(); }
  function loadDjbcProducts() {
    if (!djbcProductSelect) return;
    const callbackName = 'divyajotWholesaleProductsCallback';
    const script = document.createElement('script');
    let finished = false;
    const cleanup = () => {
      script.remove();
      try { delete window[callbackName]; } catch (_) { window[callbackName] = undefined; }
    };
    const timer = window.setTimeout(() => {
      if (finished) return;
      finished = true; cleanup();
      djbcProductsStatus.textContent = 'પ્રોડક્ટ્સ લોડ થઈ શક્યા નથી. કૃપા કરીને થોડી વાર પછી ફરી પ્રયાસ કરો.';
      djbcProductSelect.replaceChildren(new Option('પ્રોડક્ટ્સ હાલમાં ઉપલબ્ધ નથી', ''));
    }, 20000);
    window[callbackName] = data => {
      if (finished) return;
      finished = true; window.clearTimeout(timer); cleanup();
      const products = data && data.success && Array.isArray(data.products) ? data.products : [];
      products.forEach(item => {
        const id = djbcText(item.productId);
        if (id) djbcProducts.set(id, item);
      });
      djbcProductSelect.replaceChildren(new Option('પ્રોડક્ટ પસંદ કરો', ''));
      [...djbcProducts.values()].forEach(item => {
        const id = djbcText(item.productId);
        const name = djbcText(item.nameGujarati || item.nameEnglish || id);
        djbcProductSelect.add(new Option(name, id));
      });
      djbcProductsStatus.textContent = products.length
        ? `${products.length} Active પ્રોડક્ટ્સ ઉપલબ્ધ છે.`
        : 'હાલમાં Active પ્રોડક્ટ ઉપલબ્ધ નથી.';
    };
    script.onerror = () => {
      if (finished) return;
      finished = true; window.clearTimeout(timer); cleanup();
      djbcProductsStatus.textContent = 'પ્રોડક્ટ્સ લોડ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો.';
    };
    script.src = `${DJBC_API_URL}?action=wholesaleProducts&callback=${callbackName}&_=${Date.now()}`;
    document.head.appendChild(script);
  }

  function renderDjbcItems() {
    if (!djbcItemsWrap) return;
    djbcItemsWrap.replaceChildren();
    if (!djbcSelectedItems.size) {
      const empty = document.createElement('p');
      empty.className = 'djbc-empty';
      empty.textContent = 'હજુ કોઈ પ્રોડક્ટ પસંદ કરી નથી.';
      djbcItemsWrap.appendChild(empty);
      return;
    }
    djbcSelectedItems.forEach((entry, id) => {
      const card = document.createElement('article');
      card.className = 'djbc-item-card';
      const top = document.createElement('div');
      top.className = 'djbc-item-top';
      const title = document.createElement('strong');
      title.textContent = entry.name;
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'djbc-remove-item';
      remove.textContent = 'દૂર કરો ×'; remove.setAttribute('aria-label', `${entry.name} દૂર કરો`);
      remove.addEventListener('click', () => { djbcSelectedItems.delete(id); renderDjbcItems(); });
      top.append(title, remove);
      const fields = document.createElement('div');
      fields.className = 'djbc-item-fields';
      const quantityLabel = document.createElement('label');
      quantityLabel.textContent = 'જથ્થો *';
      const quantity = document.createElement('input');
      quantity.type = 'number'; quantity.min = '1'; quantity.max = '10000'; quantity.step = '1';
      quantity.value = String(entry.quantity); quantity.required = true;
      quantity.addEventListener('change', () => { entry.quantity = Math.max(1, Math.min(10000, Number(quantity.value) || 1)); quantity.value = String(entry.quantity); });
      quantityLabel.appendChild(quantity);
      const colourLabel = document.createElement('label');
      colourLabel.textContent = 'કલર';
      const colour = document.createElement('input');
      colour.type = 'text'; colour.maxLength = 120; colour.placeholder = 'પસંદગીનો કલર';
      colour.value = entry.colour;
      colour.addEventListener('input', () => { entry.colour = colour.value; });
      colourLabel.appendChild(colour);
      const customLabel = document.createElement('label');
      customLabel.textContent = 'Customization';
      const custom = document.createElement('input');
      custom.type = 'text'; custom.maxLength = 250; custom.placeholder = 'ડિઝાઇન / કસ્ટમ વિગતો';
      custom.value = entry.customization;
      custom.addEventListener('input', () => { entry.customization = custom.value; });
      customLabel.appendChild(custom);
      fields.append(quantityLabel, colourLabel, customLabel);
      card.append(top, fields);
      djbcItemsWrap.appendChild(card);
    });
  }

  djbcAddButton?.addEventListener('click', () => {
    const id = djbcProductSelect?.value;
    const product = djbcProducts.get(id);
    if (!product) { djbcProductsStatus.textContent = 'કૃપા કરીને પહેલાં પ્રોડક્ટ પસંદ કરો.'; return; }
    if (djbcSelectedItems.has(id)) { djbcProductsStatus.textContent = 'આ પ્રોડક્ટ પહેલેથી ઉમેરેલી છે.'; return; }
    djbcSelectedItems.set(id, {
      productId: id,
      productName: djbcText(product.nameGujarati || product.nameEnglish || id),
      name: djbcText(product.nameGujarati || product.nameEnglish || id),
      quantity: 1, colour: '', customization: '', notes: ''
    });
    renderDjbcItems();
    djbcProductsStatus.textContent = 'પ્રોડક્ટ ઉમેરાઈ ગઈ છે.';
    djbcProductSelect.value = '';
  });

  djbcForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!djbcForm.reportValidity()) return;
    if (!djbcSelectedItems.size) {
      djbcFormMessage.textContent = 'કૃપા કરીને ઓછામાં ઓછી એક પ્રોડક્ટ ઉમેરો.';
      djbcProductSelect?.focus(); return;
    }
    const formData = new FormData(djbcForm);
    const mobile = djbcText(formData.get('mobile'));
    const whatsappNumber = djbcText(formData.get('whatsapp'));
    if (!/^[6-9][0-9]{9}$/.test(mobile)) {
      djbcForm.elements.mobile.setCustomValidity('સાચો 10 અંકનો મોબાઇલ નંબર દાખલ કરો.');
      djbcForm.elements.mobile.reportValidity(); djbcForm.elements.mobile.setCustomValidity(''); return;
    }
    if (whatsappNumber && !/^[6-9][0-9]{9}$/.test(whatsappNumber)) {
      djbcForm.elements.whatsapp.setCustomValidity('સાચો 10 અંકનો WhatsApp નંબર દાખલ કરો.');
      djbcForm.elements.whatsapp.reportValidity(); djbcForm.elements.whatsapp.setCustomValidity(''); return;
    }
    const items = [...djbcSelectedItems.values()].map(item => ({
      productId: item.productId, quantity: Number(item.quantity),
      colour: djbcText(item.colour), customization: djbcText(item.customization),
      notes: djbcText(item.notes)
    }));
    if (items.some(item => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10000)) {
      djbcFormMessage.textContent = 'દરેક પ્રોડક્ટનો જથ્થો 1 થી 10000 વચ્ચે દાખલ કરો.'; return;
    }
    const payload = {
      action: 'submitWholesaleEnquiry',
      customerName: djbcText(formData.get('customerName')),
      businessName: djbcText(formData.get('businessName')),
      mobile,
      whatsapp: whatsappNumber || mobile,
      email: djbcText(formData.get('email')),
      city: djbcText(formData.get('city')),
      state: djbcText(formData.get('state')),
      businessType: djbcText(formData.get('businessType')),
      additionalMessage: djbcText(formData.get('additionalMessage')),
      items
    };
    const submit = djbcForm.querySelector('.djbc-submit');
    if (submit) { submit.disabled = true; submit.textContent = 'પૂછપરછ મોકલાઈ રહી છે...'; }
    djbcFormMessage.textContent = 'તમારી પૂછપરછ નોંધાઈ રહી છે. કૃપા કરીને રાહ જુઓ.';
    try {
      await fetch(DJBC_API_URL, {
        method: 'POST', mode: 'no-cors',
        headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify(payload)
      });
      const summary = items.map((item, index) => {
        const product = djbcSelectedItems.get(item.productId);
        return `${index + 1}. ${product?.name || item.productId} — Qty: ${item.quantity}${item.colour ? `, Colour: ${item.colour}` : ''}${item.customization ? `, Custom: ${item.customization}` : ''}`;
      }).join('\n');
      const message = `નમસ્તે Divyajyot Hastkala,\nમેં DJ Business Connect દ્વારા બિઝનેસ પૂછપરછ મોકલી છે.\nનામ: ${payload.customerName}\nબિઝનેસ: ${payload.businessName}\nમોબાઇલ: ${payload.mobile}\nશહેર: ${payload.city}, ${payload.state}\n\nપ્રોડક્ટ્સ:\n${summary}\n\nકૃપા કરીને મારી પૂછપરછ કન્ફર્મ કરશો.`;
      djbcFormMessage.textContent = 'પૂછપરછ મોકલવાનો પ્રયાસ થયો છે. WhatsApp પર વિગતો મોકલીને અમારી ટીમ સાથે કન્ફર્મ કરો.';
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
      trackGA4('wholesale_enquiry_submitted', {items: items.map(item => ({item_id:item.productId, quantity:item.quantity}))});
      djbcForm.reset();
      djbcSelectedItems.clear(); renderDjbcItems();
    } catch (error) {
      djbcFormMessage.textContent = 'પૂછપરછ મોકલી શકાઈ નથી. કૃપા કરીને WhatsApp પર સીધો સંપર્ક કરો.';
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = 'Business Enquiry મોકલો ↗'; }
    }
  });
  loadDjbcProducts();

  // CUSTOMER REVIEWS V2 — separate API; existing Order Management remains untouched.
  const REVIEW_API_URL = 'https://script.google.com/macros/s/AKfycby9OnYrx3rh1wR_jA7_5A4BCRXTIUUlW1A9T4mkXCclIxvUzxTHP87QRocQykk_S7LJ0Q/exec';
  const reviewList=document.getElementById('reviews-list'), reviewForm=document.getElementById('customer-review-form');
  const reviewMessage=document.getElementById('review-form-message'), reviewProductSelect=document.getElementById('review-product');
  const reviewMobileInput=document.getElementById('review-mobile'), reviewPhotoInput=document.getElementById('review-photo');
  const reviewPhotoConsent=document.getElementById('review-photo-consent');
  let reviewPopupTimer=null, reviewPopupInterval=null;
  let currentReviewPopupItem=null, reviewFormInView=false, reviewPopupDismissed=false;

  function reviewAvatar(item){
    const wrap=document.createElement('div'); wrap.className='review-avatar';
    if(item.photoUrl){
      const img=document.createElement('img'); img.src=item.photoUrl; img.alt=(item.customerName||'ગ્રાહક')+' નો ફોટો';
      img.loading='lazy'; img.referrerPolicy='no-referrer';
      img.onerror=()=>{wrap.replaceChildren();wrap.textContent=(item.customerName||'ગ્રાહક').trim().charAt(0)||'ગ્રા';wrap.classList.add('review-avatar-fallback');};
      wrap.appendChild(img);
    }else{wrap.textContent=(item.customerName||'ગ્રાહક').trim().charAt(0)||'ગ્રા';wrap.classList.add('review-avatar-fallback');}
    return wrap;
  }
  function reviewIdentity(item,popup=false){
    const box=document.createElement('div');box.className=popup?'review-popup-identity':'review-identity';box.appendChild(reviewAvatar(item));
    const meta=document.createElement('div');meta.className='review-identity-details';
    const name=document.createElement('strong');name.textContent=item.customerName||'ગ્રાહક';meta.appendChild(name);
    if(item.district){const district=document.createElement('small');district.textContent=item.district;meta.appendChild(district);}
    box.appendChild(meta);return box;
  }
  function reviewStars(item){const stars=document.createElement('div');stars.className='review-card-stars';const n=Math.max(0,Math.min(5,Number(item.rating)||0));stars.textContent='★'.repeat(n)+'☆'.repeat(5-n);return stars;}
  function renderReviewCard(item){
    const card=document.createElement('article');card.className='review-card';
    const top=document.createElement('div');top.className='review-card-top';top.appendChild(reviewIdentity(item));
    const verified=document.createElement('span');verified.className='review-verified';verified.textContent='✓ ખરીદી ચકાસેલ';top.appendChild(verified);
    const product=document.createElement('small');product.className='review-product-name';product.textContent=item.productName||'ખરીદેલી પ્રોડક્ટ';
    const body=document.createElement('p');body.textContent=item.reviewText||'';
    card.append(top,reviewStars(item),product,body);return card;
  }
  function stopReviewPopup(){if(reviewPopupTimer)clearTimeout(reviewPopupTimer);if(reviewPopupInterval)clearInterval(reviewPopupInterval);reviewPopupTimer=reviewPopupInterval=null;}
  function showReviewPopup(item){
    currentReviewPopupItem=item;
    let popup=document.getElementById('customer-review-popup');
    if(!popup){popup=document.createElement('aside');popup.id='customer-review-popup';popup.className='customer-review-popup';popup.setAttribute('aria-live','polite');
      popup.innerHTML='<button type="button" class="review-popup-close" aria-label="બંધ કરો">×</button><div class="review-popup-content"></div>';document.body.appendChild(popup);
      popup.querySelector('.review-popup-close').addEventListener('click',()=>{reviewPopupDismissed=true;popup.hidden=true;stopReviewPopup();});}
    const content=popup.querySelector('.review-popup-content');content.replaceChildren();
    const product=document.createElement('small');product.className='review-product-name';product.textContent=item.productName||'ખરીદેલી પ્રોડક્ટ';
    const body=document.createElement('p');body.className='review-popup-text';body.textContent=item.reviewText||'';
    content.append(reviewIdentity(item,true),reviewStars(item),product,body);
    const isMobile=window.matchMedia('(max-width: 560px)').matches;
    popup.hidden=reviewPopupDismissed || (isMobile && reviewFormInView);
  }
  function startReviewPopup(items){stopReviewPopup();if(!items.length)return;let i=0;
    reviewPopupTimer=setTimeout(()=>{showReviewPopup(items[i]);reviewPopupInterval=setInterval(()=>{i=(i+1)%items.length;showReviewPopup(items[i]);},3000);},3000);}
  function loadApprovedReviews(){
    if(!reviewList)return;
    if(reviewForm && 'IntersectionObserver' in window){
      const formCard=reviewForm.closest('.review-form-card') || reviewForm;
      const formObserver=new IntersectionObserver(entries=>{
        reviewFormInView=entries.some(entry=>entry.isIntersecting);
        if(!window.matchMedia('(max-width: 560px)').matches)return;
        const popup=document.getElementById('customer-review-popup');
        if(reviewFormInView){if(popup)popup.hidden=true;}
        else if(currentReviewPopupItem && !reviewPopupDismissed){showReviewPopup(currentReviewPopupItem);}
      },{threshold:0.01});
      formObserver.observe(formCard);
    }const callbackName='divyajyotApprovedReviewsCallback',script=document.createElement('script');let done=false;
    const cleanup=()=>{script.remove();try{delete window[callbackName];}catch(_){window[callbackName]=undefined;}};
    const timeout=setTimeout(()=>{if(done)return;done=true;cleanup();reviewList.innerHTML='<p class="reviews-empty">Reviews હાલમાં લોડ થઈ શક્યા નથી. કૃપા કરીને થોડી વાર પછી ફરી પ્રયાસ કરો.</p>';},15000);
    window[callbackName]=data=>{if(done)return;done=true;clearTimeout(timeout);cleanup();
      if(!data||!data.success||!Array.isArray(data.reviews)){reviewList.innerHTML='<p class="reviews-empty">Reviews લોડ કરવામાં સમસ્યા આવી.</p>';return;}
      const reviews=data.reviews,count=document.getElementById('reviews-count'),avg=document.getElementById('reviews-average'),stars=document.getElementById('reviews-average-stars');
      if(count)count.textContent=`${reviews.length} ગ્રાહક Reviews`;
      if(reviews.length){const mean=reviews.reduce((s,x)=>s+(Number(x.rating)||0),0)/reviews.length;
        if(avg)avg.textContent=mean.toFixed(1);if(stars)stars.textContent='★'.repeat(Math.round(mean))+'☆'.repeat(5-Math.round(mean));
        reviewList.replaceChildren(...reviews.slice(0,12).map(renderReviewCard));startReviewPopup(reviews.slice(0,3));
      }else{if(avg)avg.textContent='—';if(stars)stars.textContent='☆☆☆☆☆';reviewList.innerHTML='<p class="reviews-empty">હજુ સુધી કોઈ Approved Review નથી. તમારો અનુભવ સૌપ્રથમ શેર કરો!</p>';}
    };
    script.onerror=()=>{if(done)return;done=true;clearTimeout(timeout);cleanup();reviewList.innerHTML='<p class="reviews-empty">Reviews લોડ કરવામાં સમસ્યા આવી.</p>';};
    script.src=`${REVIEW_API_URL}?callback=${callbackName}&_=${Date.now()}`;document.head.appendChild(script);
  }
  function populateReviewProducts(){
    if(!reviewProductSelect)return;const products=[...productCards].map(card=>({id:String(card.dataset.productId||'').trim(),name:card.querySelector('h3')?.textContent.trim()||card.dataset.productId})).filter(x=>/^DH-\d{3}$/.test(x.id));
    reviewProductSelect.replaceChildren(new Option('ખરીદેલી પ્રોડક્ટ પસંદ કરો',''));products.forEach(x=>reviewProductSelect.add(new Option(x.name,x.id)));
  }
  reviewPhotoInput?.addEventListener('change',()=>{
    const file=reviewPhotoInput.files?.[0],has=Boolean(file);
    if(reviewPhotoConsent){reviewPhotoConsent.disabled=!has;reviewPhotoConsent.required=has;if(!has)reviewPhotoConsent.checked=false;}
    if(has&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>1500000)){
      alert('JPG, PNG અથવા WEBP ફોટો પસંદ કરો. મહત્તમ સાઇઝ 1.5 MB છે.');reviewPhotoInput.value='';
      reviewPhotoConsent.disabled=true;reviewPhotoConsent.required=false;reviewPhotoConsent.checked=false;
    }
  });
  function readReviewPhoto(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>{const s=String(r.result||'');resolve(s.split(',')[1]||s);};r.onerror=()=>reject(new Error('ફોટો વાંચી શકાયો નથી.'));r.readAsDataURL(file);});}
  reviewForm?.addEventListener('submit',async event=>{
    event.preventDefault();if(!reviewForm.reportValidity())return;const f=new FormData(reviewForm);
    const payload={orderId:String(f.get('orderId')||'').trim(),mobile:String(f.get('mobile')||'').replace(/\D/g,''),productId:String(f.get('productId')||'').trim(),
      rating:Number(f.get('rating')),reviewText:String(f.get('reviewText')||'').trim(),district:String(f.get('district')||'').trim(),photoConsent:Boolean(reviewPhotoConsent?.checked)};
    if(!/^[6-9][0-9]{9}$/.test(payload.mobile)){reviewMobileInput.setCustomValidity('સાચો 10 અંકનો મોબાઇલ નંબર દાખલ કરો.');reviewMobileInput.reportValidity();reviewMobileInput.setCustomValidity('');return;}
    const photo=reviewPhotoInput?.files?.[0];
    if(photo){if(!payload.photoConsent){reviewPhotoConsent?.setCustomValidity('ફોટો અપલોડ કરવા માટે જાહેર દર્શાવવાની મંજૂરી જરૂરી છે.');reviewPhotoConsent?.reportValidity();reviewPhotoConsent?.setCustomValidity('');return;}
      try{payload.photoBase64=await readReviewPhoto(photo);payload.photoMimeType=photo.type;}catch(err){if(reviewMessage)reviewMessage.textContent=err.message;return;}}
    if(reviewMessage)reviewMessage.textContent='તમારો Review મોકલાઈ રહ્યો છે...';const btn=reviewForm.querySelector('.review-submit-btn');if(btn)btn.disabled=true;
    try{await fetch(REVIEW_API_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
      if(reviewMessage)reviewMessage.textContent='તમારી Review Request મોકલાઈ છે. Admin ચકાસણી અને Approval પછી જ Review વેબસાઇટ પર દેખાશે.';reviewForm.reset();
      if(reviewPhotoConsent){reviewPhotoConsent.disabled=true;reviewPhotoConsent.required=false;}
    }catch(_){if(reviewMessage)reviewMessage.textContent='Review મોકલવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયાસ કરો અથવા WhatsApp પર સંપર્ક કરો.';}
    finally{if(btn)btn.disabled=false;}
  });
  populateReviewProducts();loadApprovedReviews();

  document.querySelectorAll('[data-quick-filter]').forEach(categoryLink => {
    categoryLink.addEventListener('click', () => {
      const category = categoryLink.dataset.quickFilter || 'all';
      const matchingFilter = filterButtons.find(button => button.dataset.filter === category);
      if (matchingFilter) matchingFilter.click();
      else {
        const allFilter = filterButtons.find(button => button.dataset.filter === 'all');
        if (allFilter) allFilter.click();
      }
    });
  });

  const closeMenu=()=>{if(!menuButton||!nav)return;nav.classList.remove('is-open');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','મેનૂ ખોલો');};
  if(menuButton&&nav){menuButton.addEventListener('click',()=>{const opening=!nav.classList.contains('is-open');nav.classList.toggle('is-open',opening);menuButton.setAttribute('aria-expanded',String(opening));menuButton.setAttribute('aria-label',opening?'મેનૂ બંધ કરો':'મેનૂ ખોલો');});nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));document.addEventListener('click',event=>{if(!event.target.closest('.topbar'))closeMenu();});document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});window.addEventListener('resize',()=>{if(window.innerWidth>820)closeMenu();});}
  renderCart();

const myOrdersForm = document.getElementById('my-orders-form');
const myOrdersResult = document.getElementById('my-orders-result');

myOrdersForm?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const orderId = document.getElementById('lookup-order-id').value.trim();
  const mobile = document.getElementById('lookup-mobile').value.replace(/\D/g, '');

  myOrdersResult.textContent = 'તમારો Order શોધી રહ્યા છીએ...';

  try {
    if (!/^[6-9][0-9]{9}$/.test(mobile)) {
      throw new Error('યોગ્ય 10 અંકનો Mobile Number દાખલ કરો.');
    }

    const result = await jsonpRequest({
      action: 'customerOrders',
      orderId,
      mobile
    });

    if (!result || !result.success || !result.found) {
      throw new Error('Order મળ્યો નથી. Order ID અને Mobile Number તપાસો.');
    }

    const order = result.order;
    myOrdersResult.replaceChildren();

    const details = document.createElement('div');
    details.className = 'my-order-card';

    const heading = document.createElement('h3');
    heading.textContent = 'તમારા Order ની વિગતો';

    const info = document.createElement('p');
    info.textContent =
      `Order ID: ${order.orderId} | Order Status: ${order.orderStatus} | Payment: ${order.paymentStatus} | કુલ રકમ: ₹${order.finalAmount + order.deliveryCharge}`;

    details.append(heading, info);

    // Cancelled orders must never expose a payment action, even when the
    // payment record is still Pending. The server remains the source of truth.
    const normalizedOrderStatus = String(order.orderStatus || '').trim().toLowerCase();
    const isCancelledOrder = ['cancelled', 'canceled'].includes(normalizedOrderStatus);

    if (isCancelledOrder) {
      const cancelledNotice = document.createElement('p');
      cancelledNotice.className = 'my-order-cancelled-notice';
      cancelledNotice.textContent = 'આ Order Cancelled છે. આ ઓર્ડર માટે Payment કરવાની જરૂર નથી. વધુ માહિતી માટે Divyajyot Hastkala નો સંપર્ક કરો.';
      details.append(cancelledNotice);
    }

    // Active orders can be paid from this page. Cancelled orders are excluded
    // even if their payment status is still Pending or Rejected.
    if (!isCancelledOrder && order.paymentStatus !== 'Verified') {
      const payButton = document.createElement('button');
      payButton.type = 'button';
      payButton.className = 'btn primary my-order-pay-button';
      payButton.textContent = order.paymentStatus === 'Rejected'
        ? 'Pay Again / ફરી Payment કરો'
        : 'Pay Now / Payment Details';

      payButton.addEventListener('click', async () => {
        const customer = { name: order.customerName, phone: mobile };
        showPaymentInstructions(order.orderId, customer);
        await refreshPaymentStatus();
      });
      details.append(payButton);
    }

    const continueShopping = document.createElement('a');
    continueShopping.className = 'btn my-order-continue-shopping';
    continueShopping.href = '#products';
    continueShopping.textContent = '🛍️ Continue Shopping';
    continueShopping.addEventListener('click', () => {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    details.append(continueShopping);

    // A receipt is available only after the server confirms Verified status.
    if (order.paymentStatus === 'Verified') {
      const receiptButton = document.createElement('button');
      receiptButton.type = 'button';
      receiptButton.className = 'btn primary';
      receiptButton.textContent = 'Download Payment Receipt (PDF)';
      receiptButton.addEventListener('click', async () => {
        receiptButton.disabled = true;
        receiptButton.textContent = 'Receipt તૈયાર થઈ રહી છે...';
        try {
          const receipt = await jsonpRequest({
            action: 'downloadReceipt',
            orderId: order.orderId,
            mobile
          });
          if (!receipt || !receipt.success || !receipt.pdfBase64) {
            throw new Error(receipt && receipt.error ? receipt.error : 'Receipt બનાવી શકાયું નથી.');
          }
          const binary = atob(receipt.pdfBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = receipt.fileName || `Divyajyot-Receipt-${order.orderId}.pdf`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
          alert(error.message || 'Receipt download કરવામાં સમસ્યા આવી.');
        } finally {
          receiptButton.disabled = false;
          receiptButton.textContent = 'Download Payment Receipt (PDF)';
        }
      });
      details.append(receiptButton);
    }

    myOrdersResult.append(details);

  } catch (error) {
    myOrdersResult.textContent = error.message || 'Order શોધવામાં સમસ્યા આવી.';
  }
});

  // FAQ accordion: accessible, one answer open at a time.
  document.querySelectorAll('.faq-question').forEach(button => {
    button.addEventListener('click', () => {
      const willOpen = button.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('.faq-question').forEach(other => {
        other.setAttribute('aria-expanded', 'false');
        const panel = document.getElementById(other.getAttribute('aria-controls'));
        if (panel) panel.hidden = true;
      });
      button.setAttribute('aria-expanded', String(willOpen));
      const answer = document.getElementById(button.getAttribute('aria-controls'));
      if (answer) answer.hidden = !willOpen;
    });
  });

 renderCart();
updateCount(productCards.length); loadProductPricing();
})();
