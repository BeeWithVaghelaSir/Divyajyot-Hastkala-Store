(() => {
  'use strict';

  // Keep the business WhatsApp number in one place for product enquiries.
  const phone = '919106465665';
  const year = document.getElementById('year');
  const menuButton = document.querySelector('.menu');
  const nav = document.getElementById('site-nav');
  const filterButtons = [...document.querySelectorAll('.filter')];
  const productCards = [...document.querySelectorAll('.product-card')];
  const noResults = document.querySelector('.no-results');
  const collectionCount = document.querySelector('.collection-count');

  if (year) year.textContent = String(new Date().getFullYear());

  const updateCount = (count) => {
    if (collectionCount) collectionCount.textContent = `${count} હસ્તકલા ડિઝાઇન`;
    if (noResults) noResults.hidden = count !== 0;
  };

  // Show a clean branded fallback if any site image cannot be loaded.
  document.querySelectorAll('img').forEach((image) => {
    image.addEventListener('error', () => {
      const frame = image.closest('.product-image, .hero-art, .about-photo-frame');
      frame?.classList.add('image-missing');
    }, { once: true });
  });

  // Product category filtering with a live visible-product count.
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter || 'all';
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });

      let visibleCount = 0;
      productCards.forEach((card) => {
        const visible = category === 'all' || card.dataset.category === category;
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      updateCount(visibleCount);
    });
  });

  // Each product opens WhatsApp with its own Gujarati inquiry message.
  document.querySelectorAll('.order-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const product = button.dataset.product || 'પ્રોડક્ટ';
      const message = `નમસ્તે Divyajyot Hastkala, મને ${product} વિશે કિંમત અને ઉપલબ્ધતાની માહિતી જોઈએ છે.`;
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  });

  // Accessible mobile navigation.
  const closeMenu = () => {
    if (!menuButton || !nav) return;
    nav.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'મેનૂ ખોલો');
  };

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const opening = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', opening);
      menuButton.setAttribute('aria-expanded', String(opening));
      menuButton.setAttribute('aria-label', opening ? 'મેનૂ બંધ કરો' : 'મેનૂ ખોલો');
    });
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

    // Close the mobile menu when the visitor taps outside the header.
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.topbar')) closeMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 820) closeMenu();
    });
  }

  updateCount(productCards.length);
})();
