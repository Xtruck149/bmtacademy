/* ---- Service Worker (mise en cache hors-ligne) ----
   sw.js vit à la racine du site (et non dans assets/) car GitHub
   Pages ne permet pas d'envoyer l'en-tête Service-Worker-Allowed :
   un SW enregistré depuis assets/ ne pourrait pas contrôler les
   pages HTML situées à la racine ou dans les sous-dossiers. */
const mainScriptSrc = document.currentScript ? document.currentScript.src : '';
if ('serviceWorker' in navigator && mainScriptSrc) {
  window.addEventListener('load', () => {
    const siteRoot = mainScriptSrc.replace(/assets\/js\/main\.js(\?.*)?$/, '');
    navigator.serviceWorker.register(siteRoot + 'sw.js').catch(() => {});
  });
}

document.addEventListener('DOMContentLoaded', () => {

  /* ---- Mobile navigation ---- */
  const burger = document.querySelector('.burger');
  const navLinks = document.querySelector('.nav-links');
  const overlay = document.querySelector('.nav-mobile-overlay');

  function closeNav() {
    if (!navLinks || !navLinks.classList.contains('open')) return;
    navLinks.classList.remove('open');
    if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Ouvrir le menu'); }
    if (overlay) overlay.classList.remove('visible');
    document.body.style.overflow = '';
  }
  function openNav() {
    if (navLinks) navLinks.classList.add('open');
    if (burger) { burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Fermer le menu'); }
    if (overlay) { overlay.classList.add('visible'); overlay.style.display = 'block'; }
    document.body.style.overflow = 'hidden';
  }

  if (burger) {
    burger.addEventListener('click', () => {
      const isOpen = navLinks && navLinks.classList.contains('open');
      isOpen ? closeNav() : openNav();
    });
  }
  if (overlay) overlay.addEventListener('click', closeNav);
  // Échap ferme le menu mobile et rend le focus au bouton (clavier / lecteurs d'écran)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navLinks && navLinks.classList.contains('open')) {
      closeNav();
      if (burger) burger.focus();
    }
  });
  if (navLinks) {
    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));
  }

  /* ---- Défilement : en-tête, barre de progression, retour en haut ----
     Un seul écouteur, regroupé dans requestAnimationFrame : les lectures de
     position (scrollY, scrollHeight) ne forcent plus de recalcul de mise en page
     à chaque évènement ni au chargement (≈ 200 ms gagnés sur mobile). */
  const header = document.querySelector('.site-header');

  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);
  // La barre est animée en CSS (animation-timeline) quand le navigateur sait le faire
  const cssProgress = window.CSS && CSS.supports('animation-timeline', 'scroll()');

  const toTop = document.createElement('button');
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Retour en haut');
  toTop.innerHTML = '&#8593;';
  toTop.type = 'button';
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: scrollBehavior }));
  document.body.appendChild(toTop);

  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 20);
    toTop.classList.toggle('visible', y > 600);
    if (!cssProgress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    }
  };
  const onScroll = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

  /* ---- Smooth scroll for anchor links ---- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const id = this.getAttribute('href');
      if (!id || id.length < 2) return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        const headerH = header ? header.offsetHeight : 0;
        const top = target.getBoundingClientRect().top + window.scrollY - headerH - 20;
        window.scrollTo({ top, behavior: scrollBehavior });
        // Déplace aussi le focus clavier (sinon le lien d'évitement ne sert qu'aux yeux)
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });

  /* ---- Hero floating orbs ---- */
  const hero = document.querySelector('.hero');
  if (hero && !hero.querySelector('.hero-orb')) {
    ['o1', 'o2', 'o3'].forEach(cls => {
      const orb = document.createElement('span');
      orb.className = 'hero-orb ' + cls;
      hero.appendChild(orb);
    });
  }

  /* ---- Pole-block accordion ---- */
  document.querySelectorAll('.pole-block-head').forEach(head => {
    head.setAttribute('role', 'button');
    head.setAttribute('aria-expanded', String(head.closest('.pole-block').classList.contains('is-open')));
    head.setAttribute('tabindex', '0');
    head.addEventListener('click', () => {
      const block = head.closest('.pole-block');
      const isOpen = block.classList.contains('is-open');
      block.classList.toggle('is-open');
      head.setAttribute('aria-expanded', String(!isOpen));
    });
    head.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); }
    });
  });

  /* ---- Accordion (FAQ & modules style Instruire) ---- */
  document.querySelectorAll('.accordion-trigger, .ins-acc-trigger').forEach(trigger => {
    const item = trigger.closest('.accordion-item, .ins-acc-item');
    const body = item ? item.querySelector('.accordion-body, .ins-acc-body') : null;
    if (!item || !body) return;
    const initialOpen = item.classList.contains('is-open');
    trigger.setAttribute('aria-expanded', String(initialOpen));
    if (initialOpen) body.style.maxHeight = body.scrollHeight + 'px';
    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      item.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(!isOpen));
      body.style.maxHeight = !isOpen ? body.scrollHeight + 'px' : '0';
    });
  });

  /* ---- Tab filtering ---- */
  document.querySelectorAll('.tabs').forEach(tabGroup => {
    const tabs = tabGroup.querySelectorAll('.tab');
    const targetSelector = tabGroup.dataset.target;
    const items = targetSelector ? document.querySelectorAll(targetSelector) : [];
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const filter = tab.dataset.filter;
        items.forEach(item => {
          if (filter === 'all' || item.dataset.category === filter) {
            item.style.display = '';
            item.style.opacity = '0';
            requestAnimationFrame(() => { item.style.opacity = '1'; });
          } else {
            item.style.display = 'none';
          }
        });
      });
    });
  });

  /* ---- Scroll reveal observer ---- */
  const autoReveal = document.querySelectorAll(
    '.pillars, .poles-list, .atouts-grid, .featured-grid, .parcours-steps, .team-grid, .partner-grid, .name-cloud, .grid-3, .grid-4, .value-cards, .stats-row, .logo-grid'
  );
  autoReveal.forEach(el => el.classList.add('reveal-stagger'));

  const soloReveal = document.querySelectorAll(
    '.section-header, .about-grid, .founder-card, .hero-quote, .accred-badge, .notice-box, .quote-block, .split-layout, .form-grid, .contact-split'
  );
  soloReveal.forEach(el => el.classList.add('reveal'));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('.reveal, .reveal-stagger, .reveal-left, .reveal-right, .reveal-scale').forEach(el => io.observe(el));
  } else {
    document.querySelectorAll('.reveal, .reveal-stagger, .reveal-left, .reveal-right, .reveal-scale').forEach(el => el.classList.add('is-visible'));
  }

  /* ---- Animated counters ---- */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.dataset.count, 10);
          const suffix = el.dataset.suffix || '';
          const prefix = el.dataset.prefix || '';
          let current = 0;
          const step = Math.max(1, Math.floor(target / 60));
          const timer = setInterval(() => {
            current += step;
            if (current >= target) { current = target; clearInterval(timer); }
            el.textContent = prefix + current.toLocaleString('fr-FR') + suffix;
          }, 20);
          cio.unobserve(el);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(el => cio.observe(el));
  }

  /* ---- Contact form: build a prefilled WhatsApp message ---- */
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = contactForm.name.value.trim();
      const email = contactForm.email.value.trim();
      const subject = contactForm.subject.value;
      const message = contactForm.message.value.trim();
      const text = `Bonjour \u00e9quipe BMT Green Academy,\n\nNom : ${name}\nEmail : ${email}\nSujet : ${subject}\n\n${message}`;
      window.open('https://wa.me/2250101736812?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  /* ---- Pré-inscription (accueil) : message WhatsApp pré-rempli ---- */
  const applyForm = document.getElementById('apply-form');
  if (applyForm) {
    applyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nom = applyForm.nom.value.trim();
      const tel = applyForm.whatsapp.value.trim();
      if (!nom || !tel) {
        (nom ? applyForm.whatsapp : applyForm.nom).focus();
        applyForm.querySelectorAll('[required]').forEach(f => f.setAttribute('aria-invalid', String(!f.value.trim())));
        return;
      }
      const lignes = [
        'Bonjour \u00e9quipe BMT Green Academy,',
        '',
        'Je souhaite me pr\u00e9-inscrire.',
        `Nom : ${nom}`,
        `WhatsApp : ${tel}`,
        `Pays : ${applyForm.pays.value.trim() || '\u2014'}`,
        `Formation : ${applyForm.formation.value}`,
      ];
      const msg = applyForm.message.value.trim();
      if (msg) lignes.push('', msg);
      window.open('https://wa.me/2250101736812?text=' + encodeURIComponent(lignes.join('\n')), '_blank', 'noopener');
    });
  }

  /* ---- Prochaine rentrée (accueil) : n'affiche qu'une date réelle (non placeholder) ---- */
  const nextDate = document.getElementById('home-next-date');
  if (nextDate) {
    fetch('assets/data/sessions.json')
      .then(r => r.json())
      .then(data => {
        const today = new Date().toISOString().slice(0, 10);
        const next = (data.sessions || []).filter(s => !s.placeholder && s.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
        if (next) {
          nextDate.textContent = new Date(next.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
        }
      })
      .catch(() => {});
  }

  /* ---- Magnetic tilt on elevated cards (fine pointer + motion allowed only) ---- */
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (finePointer && !prefersReducedMotion) {
    document.querySelectorAll('.card--elevated, .formation-card, .founder-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-6px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });

    /* ---- Magnetic pull on primary CTA buttons ---- */
    document.querySelectorAll('.btn-primary, .btn-outline').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.3;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.3;
        btn.style.transform = `translate(${(dx - 2).toFixed(1)}px, ${(dy - 2).toFixed(1)}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---- Active nav link based on current page ---- */
  document.querySelectorAll('.nav-links a').forEach(link => {
    const hashMatches = link.hash ? link.hash === window.location.hash : true;
    if (link.pathname === window.location.pathname && hashMatches) {
      link.classList.add('active');
    }
  });

  /* ---- Visionneuse des galeries (<dialog> natif) : flèches, clavier, glisser, compteur.
     Sans JavaScript, chaque vignette ouvre simplement l'image en grand. ---- */
  const lbLinks = [...document.querySelectorAll('a[data-lightbox]')];
  if (lbLinks.length && typeof HTMLDialogElement === 'function') {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-label', 'Visionneuse d’images');
    dlg.innerHTML = '<button type="button" class="lightbox-close" aria-label="Fermer">&times;</button>'
      + '<button type="button" class="lightbox-nav prev" aria-label="Image précédente">&#8249;</button>'
      + '<button type="button" class="lightbox-nav next" aria-label="Image suivante">&#8250;</button>'
      + '<img alt=""><p><span class="cap"></span><span class="count"></span></p>';
    document.body.appendChild(dlg);
    const img = dlg.querySelector('img');
    const cap = dlg.querySelector('.cap');
    const count = dlg.querySelector('.count');
    let group = [];
    let idx = 0;
    const show = (i) => {
      idx = (i + group.length) % group.length;
      const a = group[idx];
      const thumb = a.querySelector('img');
      img.src = a.href;
      img.alt = thumb ? thumb.alt : '';
      cap.textContent = thumb ? thumb.alt : '';
      count.textContent = group.length > 1 ? `${idx + 1} / ${group.length}` : '';
      dlg.querySelectorAll('.lightbox-nav').forEach((b) => { b.hidden = group.length < 2; });
      const next = group[(idx + 1) % group.length];
      if (next) new Image().src = next.href; // préchargement de l'image suivante
    };
    dlg.querySelector('.lightbox-close').addEventListener('click', () => dlg.close());
    dlg.querySelector('.prev').addEventListener('click', () => show(idx - 1));
    dlg.querySelector('.next').addEventListener('click', () => show(idx + 1));
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    // Glisser (mobile)
    let x0 = null;
    img.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    img.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    });
    // Repli « clic sur le fond » pour les navigateurs sans l'attribut closedby
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    lbLinks.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const scope = a.closest('.gallery-grid, section') || document;
      group = lbLinks.filter((l) => scope.contains(l));
      show(group.indexOf(a));
      dlg.showModal();
    }));
  }

  /* ---- Filtre instantané d'une liste (ex. glossaire) ---- */
  document.querySelectorAll('[data-filter-input]').forEach((input) => {
    const scope = document.querySelector(input.dataset.filterInput) || document;
    const items = [...scope.querySelectorAll('[data-filter-item]')];
    const counter = input.parentElement.querySelector('[data-filter-count]');
    const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const texts = items.map((it) => norm(it.textContent));
    const run = () => {
      const terms = norm(input.value.trim()).split(/\s+/).filter(Boolean);
      let n = 0;
      items.forEach((it, i) => {
        const ok = terms.every((t) => texts[i].includes(t));
        it.hidden = !ok;
        if (ok) n++;
      });
      scope.querySelectorAll('section').forEach((sec) => {
        const has = sec.querySelector('[data-filter-item]:not([hidden])');
        sec.hidden = !has && sec.querySelector('[data-filter-item]') !== null;
      });
      if (counter) counter.textContent = terms.length ? `${n} matière${n > 1 ? 's' : ''} trouvée${n > 1 ? 's' : ''}` : '';
    };
    input.addEventListener('input', run);
  });

  /* ---- Footer copyright year (never needs manual updating again) ---- */
  const copyrightYear = document.getElementById('copyright-year');
  if (copyrightYear) copyrightYear.textContent = new Date().getFullYear();

});
