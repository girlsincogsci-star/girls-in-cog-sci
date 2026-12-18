/* ==========================================================================
   Girls in Cog Sci — Interactive Scripts
   Handles mobile nav, scroll reveals, and rendering/filtering opportunities.
   ========================================================================== */

(function () {
  'use strict';

  // 0. Hydrate Editable Site Content from js/site-content.js
  if (window.GICS_CONTENT && typeof window.GICS_CONTENT === 'object') {
    const content = window.GICS_CONTENT;
    document.querySelectorAll('[data-content]').forEach((el) => {
      const key = el.getAttribute('data-content');
      if (key && typeof content[key] === 'string' && content[key].trim() !== '') {
        el.textContent = content[key];
      }
    });
    document.querySelectorAll('[data-href]').forEach((el) => {
      const key = el.getAttribute('data-href');
      if (key && typeof content[key] === 'string' && content[key].trim() !== '') {
        let val = content[key].trim();
        if (key === 'contactEmail' && !val.startsWith('mailto:')) {
          val = 'mailto:' + val;
        }
        el.setAttribute('href', val);
      }
    });
  }

  // 1. Mobile Navigation Toggle
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    // Close menu when clicking a link
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Scroll Reveal Animation (with immediate reveal for visible/deep-linked sections)
  const revealEls = document.querySelectorAll('.reveal');
  function revealInViewport() {
    const vh = window.innerHeight || 900;
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 120) {
        el.classList.add('is-visible');
      }
    });
  }

  if ('IntersectionObserver' in window && revealEls.length > 0) {
    revealInViewport();
    window.addEventListener('hashchange', () => setTimeout(revealInViewport, 60));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '80px 0px 80px 0px' }
    );
    revealEls.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        observer.observe(el);
      }
    });
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 3. Helper: Build Opportunity Card HTML
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeUrl(raw) {
    const val = String(raw || '').trim();
    if (!val) return '#';
    if (/^(https?:\/\/|mailto:|#)/i.test(val)) return val;
    return 'https://' + val;
  }

  function createOpportunityCard(item) {
    const tagsHtml = (item.tags || [])
      .map((tag) => `<span class="opp-tag">${escapeHtml(tag)}</span>`)
      .join('');

    const deadlineHtml =
      item.deadline && item.deadline.trim() !== ''
        ? `<span class="opp-deadline">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            ${escapeHtml(item.deadline)}
          </span>`
        : '';

    const locationText =
      item.location && item.location.trim() !== '' ? escapeHtml(item.location) : '';

    return `
      <article class="opportunity-card">
        <div class="opp-top">
          <span class="opp-category" data-cat="${escapeHtml(item.category)}">
            ${escapeHtml(item.category)}
          </span>
          ${deadlineHtml}
        </div>
        <h3 class="opp-title">${escapeHtml(item.title)}</h3>
        <p class="opp-org">${escapeHtml(item.organization)}</p>
        <p class="opp-desc">${escapeHtml(item.description)}</p>
        ${tagsHtml ? `<div class="opp-tags">${tagsHtml}</div>` : ''}
        <div class="opp-footer">
          <span class="opp-location">${locationText}</span>
          <a class="opp-link" href="${escapeHtml(normalizeUrl(item.link))}" target="_blank" rel="noopener noreferrer">
            View Opportunity
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="7" y1="17" x2="17" y2="7"></line>
              <polyline points="7 7 17 7 17 17"></polyline>
            </svg>
          </a>
        </div>
      </article>
    `;
  }

  // 4. Home Page: Render Featured Opportunities
  const featuredContainer = document.getElementById('featured-opportunities');
  if (featuredContainer && Array.isArray(window.GICS_OPPORTUNITIES)) {
    const featured = window.GICS_OPPORTUNITIES.filter((o) => o.featured).slice(0, 3);
    const list = featured.length > 0 ? featured : window.GICS_OPPORTUNITIES.slice(0, 3);
    if (list.length === 0) {
      featuredContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p style="margin: 0;">New featured opportunities coming soon — check our Resources page for updates!</p>
        </div>
      `;
    } else {
      featuredContainer.innerHTML = list.map(createOpportunityCard).join('');
    }
  }

  // 5. Resources Page: Render, Search & Filter Opportunities
  const resourcesGrid = document.getElementById('opportunities-grid');
  const searchInput = document.getElementById('opportunity-search');
  const filterButtons = document.querySelectorAll('.filter-pill');
  const resultsCount = document.getElementById('results-count');

  if (resourcesGrid && Array.isArray(window.GICS_OPPORTUNITIES)) {
    let activeCategory = 'All';
    let searchQuery = '';

    function renderOpportunities() {
      const q = searchQuery.trim().toLowerCase();
      const total = window.GICS_OPPORTUNITIES.length;
      const filtered = window.GICS_OPPORTUNITIES.filter((item) => {
        const matchesCat = activeCategory === 'All' || item.category === activeCategory;
        if (!matchesCat) return false;
        if (!q) return true;
        const haystack = [
          item.title,
          item.organization,
          item.category,
          item.location,
          item.description,
          ...(item.tags || []),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });

      if (resultsCount) {
        const label = filtered.length === 1 ? 'opportunity' : 'opportunities';
        resultsCount.textContent = `Showing ${filtered.length} ${label}`;
      }

      if (filtered.length === 0) {
        if (total === 0) {
          resourcesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
              <h3>New opportunities are being added soon</h3>
              <p style="margin: 0;">Check back shortly for curated research, internship, and scholarship postings!</p>
            </div>
          `;
        } else {
          resourcesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
              <h3>No matching opportunities found</h3>
              <p style="margin: 0;">Try clearing your search or switching to another category filter.</p>
            </div>
          `;
        }
        return;
      }

      resourcesGrid.innerHTML = filtered.map(createOpportunityCard).join('');
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        activeCategory = btn.dataset.category || 'All';
        renderOpportunities();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderOpportunities();
      });
    }

    renderOpportunities();
  }
})();
