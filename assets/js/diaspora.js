/* ==========================================================
   Carte interactive Afrique & Diaspora — 100% côté client.
   Charge assets/data/diaspora.json, dessine les pôles interactifs
   et synchronise les pastilles de navigation rapide.
   ========================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  const svg = document.getElementById('diaspora-map');
  if (!svg) return;

  const group = document.getElementById('diaspora-points');
  const detail = document.getElementById('diaspora-detail');
  const chipsWrap = document.getElementById('diaspora-chips');
  const svgNS = 'http://www.w3.org/2000/svg';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let activeId = null;
  const dotMap = new Map();
  const chipMap = new Map();

  function selectPoint(point) {
    activeId = point.id;
    dotMap.forEach((el, id) => el.classList.toggle('is-active', id === activeId));
    chipMap.forEach((el, id) => {
      el.classList.toggle('is-active', id === activeId);
      el.setAttribute('aria-pressed', id === activeId ? 'true' : 'false');
    });

    const badgeText = point.hub
      ? 'Siège mondial · Côte d’Ivoire'
      : (point.diaspora ? 'Diaspora internationale' : (point.region || 'Pôle panafricain'));

    detail.innerHTML = `
      <span class="eyebrow">${esc(badgeText)}</span>
      <h3 class="h4">${esc(point.ville)}</h3>
      <p class="diaspora-country">${esc(point.pays)}</p>
      <p class="diaspora-count">${esc(point.etudiants)} étudiants &amp; alumni</p>
      <p class="form-note">Communauté active en formation hybride &amp; e-learning certifiant (données indicatives).</p>
    `;
  }

  try {
    const res = await fetch('assets/data/diaspora.json', { cache: 'no-store' });
    const data = await res.json();
    const points = data.points || [];

    points.forEach(point => {
      const isHub = Boolean(point.hub);
      const isDiaspora = Boolean(point.diaspora);
      const radius = isHub ? 11 : (isDiaspora ? 8.5 : 5.8 + Math.sqrt(point.etudiants) * 0.45);

      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', `diaspora-pin${isHub ? ' is-hub' : ''}${isDiaspora ? ' is-diaspora' : ''}`);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `${point.ville}, ${point.pays} — ${point.etudiants} étudiants`);

      if (isHub) {
        const pulse = document.createElementNS(svgNS, 'circle');
        pulse.setAttribute('cx', point.x);
        pulse.setAttribute('cy', point.y);
        pulse.setAttribute('r', radius + 9);
        pulse.setAttribute('class', 'diaspora-pulse');
        g.appendChild(pulse);
      }

      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', point.x);
      dot.setAttribute('cy', point.y);
      dot.setAttribute('r', radius);
      dot.setAttribute('class', 'diaspora-point');
      g.appendChild(dot);

      const label = document.createElementNS(svgNS, 'text');
      const offsetY = isHub ? radius + 16 : (point.id === 'casablanca' ? -12 : radius + 14);
      label.setAttribute('x', point.x);
      label.setAttribute('y', point.y + offsetY);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('class', 'diaspora-label');
      label.textContent = isHub ? 'Abidjan' : point.ville.replace(' & Europe', '').replace(' & Amérique', '');
      g.appendChild(label);

      const title = document.createElementNS(svgNS, 'title');
      title.textContent = `${point.ville} (${point.pays}) — ${point.etudiants} étudiants`;
      g.appendChild(title);

      g.addEventListener('mouseenter', () => selectPoint(point));
      g.addEventListener('focus', () => selectPoint(point));
      g.addEventListener('click', () => selectPoint(point));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPoint(point); }
      });

      group.appendChild(g);
      dotMap.set(point.id, g);

      if (chipsWrap) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `diaspora-chip${isHub ? ' is-hub' : ''}`;
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = isHub ? 'Abidjan ★' : point.ville.replace(' & Europe', '').replace(' & Amérique', '');
        btn.addEventListener('click', () => selectPoint(point));
        chipsWrap.appendChild(btn);
        chipMap.set(point.id, btn);
      }
    });

    if (points.length > 0) {
      selectPoint(points.find(p => p.hub) || points[0]);
    }
  } catch (err) {
    detail.innerHTML = '<p class="form-note">Impossible de charger les données de la carte pour le moment.</p>';
  }
});
