(() => {
  'use strict';

  const WHATSAPP_PHONE = '919106465665';
  const yearElement = document.getElementById('year');
  const menuButton = document.querySelector('.menu');
  const navigation = document.getElementById('primary-navigation');
  const filterButtons = document.querySelectorAll('.filter');
  const productCards = document.querySelectorAll('.product-card');

  // Keep the copyright year current.
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  // Accessible mobile navigation. CSS controls the layout; JS only toggles state.
  const closeMenu = () => {
    if (!menuButton || !navigation) return;
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'મેનુ ખોલો');
  };

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      navigation.classList.toggle('is-open', !isOpen);
      menuButton.setAttribute('aria-expanded', String(!isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'મેનુ ખોલો' : 'મેનુ બંધ કરો');
    });

    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.matchMedia('(min-width: 681px)').matches) closeMenu();
    });
  }

  // Product category filters.
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const selectedCategory = button.dataset.filter || 'all';

      filterButtons.forEach((filterButton) => {
        const selected = filterButton === button;
        filterButton.classList.toggle('active', selected);
        filterButton.setAttribute('aria-pressed', String(selected));
      });

      productCards.forEach((card) => {
        const shouldShow = selectedCategory === 'all' || card.dataset.category === selectedCategory;
        card.hidden = !shouldShow;
      });
    });
  });

  // Open a pre-filled WhatsApp enquiry for the selected product.
  document.querySelectorAll('.order-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const productName = button.dataset.product;
      if (!productName) return;

      const message = `નમસ્તે Divyajyot Hastkala, મને ${productName} વિશે કિંમત અને ઉપલબ્ધતાની માહિતી જોઈએ છે.`;
      const whatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    });
  });
})();
