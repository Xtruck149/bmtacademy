/* Catalogue des formations : lit assets/data/formations.json, affiche des tuiles
   visuelles par catégorie (façon instruire.com) + cartes BMT (pilule prix orange
   + bandeau olive + écusson), filtre par catégorie (?cat=...), et recherche live.
   Les formations "masque" ne sont jamais affichées. */
(function () {
  'use strict';
  const grid = document.getElementById('catalogue-grid');
  const filters = document.getElementById('catalogue-filters');
  const tileFilters = document.getElementById('catalogue-tiles');
  const search = document.getElementById('catalogue-search');
  const status = document.getElementById('catalogue-status');
  if (!grid || !filters) return;

  const CAT_IMAGES = {
    toutes: '../assets/img/bmt-hero-heritage.jpg',
    'arts-therapies': '../assets/img/cours/musicotherapie.jpg',
    habitat: '../assets/img/cours/feng-shui.jpg',
    cuisine: '../assets/img/cours/mystere-sacre-des-epices.jpg',
    leadership: '../assets/img/cours/art-de-la-paix.jpg',
    'metiers-verts': '../assets/img/cours/chauffeur-eco-responsable.jpg',
    inclusion: '../assets/img/cours/therapie-art-handicap.jpg',
    relations: '../assets/img/cours/sexotherapie.jpg',
  };

  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FCFA';
  let data = null;
  let active = new URLSearchParams(window.location.search).get('cat') || 'toutes';

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };

  function card(f, catName) {
    const art = el('article', 'course-card');

    const thumb = el('div', 'course-card-thumb');
    const pillText = f.prix_fcfa
      ? fmt(f.prix_fcfa)
      : (f.nouveau ? 'Nouveau' : (f.statut === 'bientot' ? 'Bientôt' : 'Certifiante'));
    const pillCls = f.prix_fcfa
      ? 'course-price-pill'
      : (f.nouveau ? 'course-price-pill course-price-pill--green' : 'course-price-pill course-price-pill--teal');
    thumb.append(el('span', pillCls, pillText));

    const imgBase = f.illustration || f.couverture;
    if (imgBase) {
      if (!f.illustration && f.couverture) thumb.classList.add('is-cover');
      const pic = document.createElement('picture');
      const src = el('source');
      src.type = 'image/webp';
      src.srcset = '../' + imgBase + '.webp';
      const img = document.createElement('img');
      img.src = '../' + imgBase + '.jpg';
      img.alt = f.titre;
      img.loading = 'lazy';
      img.width = 800;
      img.height = 533;
      pic.append(src, img);
      thumb.append(pic);
    } else {
      const img = document.createElement('img');
      img.src = '../assets/img/logo-216.webp';
      img.alt = '';
      img.loading = 'lazy';
      img.width = 108;
      img.height = 104;
      img.className = 'catalogue-logo';
      thumb.append(img);
    }

    const olive = el('div', 'course-olive-strip');
    const crest = document.createElement('img');
    crest.src = '../assets/img/logo-216.webp';
    crest.alt = '';
    crest.width = 28;
    crest.height = 28;
    crest.loading = 'lazy';
    olive.append(crest, el('span', null, f.titre));

    const body = el('div', 'course-card-body');
    body.append(el('span', 'course-card-cat', catName));

    const h = el('h3');
    if (f.page) {
      const a = el('a', null, f.titre);
      a.href = f.page;
      h.append(a);
    } else {
      h.textContent = f.titre;
    }
    body.append(h, el('p', null, f.resume));

    const foot = el('div', 'course-card-foot');
    const metaText = f.modules ? f.modules + ' modules' : (f.statut === 'bientot' ? 'Ouverture prochaine' : 'Formation certifiante');
    foot.append(el('span', 'meta', metaText));

    const cta = el('a');
    if (f.page) {
      cta.href = f.page;
      cta.textContent = 'Découvrir \u203A';
    } else {
      cta.href = 'https://wa.me/2250101736812?text=' +
        encodeURIComponent("Bonjour, je m'intéresse à la formation " + f.titre + '.');
      cta.textContent = 'Être informé(e) \u203A';
    }
    foot.append(cta);
    body.append(foot);

    art.append(thumb, olive, body);
    return art;
  }

  function syncPressed() {
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === active)));
    if (tileFilters) {
      tileFilters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === active)));
    }
  }

  function selectCategory(id, shouldScroll) {
    active = id;
    syncPressed();
    render();
    if (shouldScroll) {
      const target = document.getElementById('catalogue-formations');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function render() {
    const q = (search ? search.value : '').trim().toLowerCase();
    const names = Object.fromEntries(data.categories.map(c => [c.id, c.titre]));
    const list = data.formations.filter(f => f.statut !== 'masque' &&
      (active === 'toutes' || f.categorie === active) &&
      (!q || (f.titre + ' ' + f.resume).toLowerCase().includes(q)));
    grid.replaceChildren(...list.map(f => card(f, names[f.categorie] || '')));
    status.textContent = list.length + (list.length > 1 ? ' formations affichées' : ' formation affichée');
  }

  function buildFilters() {
    const visible = new Set(data.formations.filter(f => f.statut !== 'masque').map(f => f.categorie));
    const all = [{ id: 'toutes', titre: 'Toutes les formations' }, ...data.categories.filter(c => visible.has(c.id))];
    if (!all.some(c => c.id === active)) active = 'toutes';

    all.forEach(c => {
      const b = el('button', 'catalogue-chip', c.titre);
      b.type = 'button';
      b.dataset.cat = c.id;
      b.setAttribute('aria-pressed', String(c.id === active));
      b.addEventListener('click', () => selectCategory(c.id, false));
      filters.append(b);

      if (tileFilters) {
        const tile = el('button', 'cat-tile');
        tile.type = 'button';
        tile.dataset.cat = c.id;
        tile.setAttribute('aria-pressed', String(c.id === active));
        const img = document.createElement('img');
        img.src = CAT_IMAGES[c.id] || '../assets/img/bmt-hero-heritage.jpg';
        img.alt = '';
        img.loading = 'lazy';
        img.width = 400;
        img.height = 400;
        tile.append(img, el('span', 'cat-tile-ribbon', c.titre));
        tile.addEventListener('click', () => selectCategory(c.id, true));
        tileFilters.append(tile);
      }
    });
  }

  fetch('../assets/data/formations.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { data = d; buildFilters(); render(); if (search) search.addEventListener('input', render); })
    .catch(() => { status.textContent = 'Le catalogue est momentanément indisponible. Consultez la page Les 9 pôles.'; });
})();
