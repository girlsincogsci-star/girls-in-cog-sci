/* ==========================================================================
   Girls in Cog Sci — Private Owner Admin Dashboard Logic
   Authenticates strictly via GitHub Fine-Grained Personal Access Token
   verified against repository push permissions on GitHub's servers.
   No passwords or secrets are stored in the repository.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'gics_owner_session_v1';

  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');
  const loginForm = document.getElementById('login-form');
  const loginBtn = document.getElementById('login-btn');
  const loginStatus = document.getElementById('login-status');
  const dashStatus = document.getElementById('dash-status');
  const logoutBtn = document.getElementById('logout-btn');

  const ownerInput = document.getElementById('gh-owner');
  const repoInput = document.getElementById('gh-repo');
  const tokenInput = document.getElementById('gh-token');
  const rememberCheckbox = document.getElementById('remember-token');

  // Opportunities UI
  const oppForm = document.getElementById('opp-form');
  const oppFormHeading = document.getElementById('opp-form-heading');
  const oppEditIndex = document.getElementById('opp-edit-index');
  const oppSaveLocalBtn = document.getElementById('opp-save-local-btn');
  const oppCancelEditBtn = document.getElementById('opp-cancel-edit-btn');
  const oppListEl = document.getElementById('admin-opp-list');
  const oppCountLabel = document.getElementById('opp-count-label');
  const oppDirtyMsg = document.getElementById('opp-dirty-msg');
  const publishOppsBtn = document.getElementById('publish-opps-btn');

  // Content UI
  const contentForm = document.getElementById('content-form');
  const publishContentBtn = document.getElementById('publish-content-btn');

  let session = null; // { owner, repo, token, branch }
  let opportunities = Array.isArray(window.GICS_OPPORTUNITIES)
    ? JSON.parse(JSON.stringify(window.GICS_OPPORTUNITIES))
    : [];
  let siteContent = window.GICS_CONTENT
    ? JSON.parse(JSON.stringify(window.GICS_CONTENT))
    : {};
  let oppsDirty = false;

  // Helpers
  function showBanner(el, type, msg) {
    el.className = 'status-banner show ' + type;
    el.textContent = msg;
  }

  function clearBanner(el) {
    el.className = 'status-banner';
    el.textContent = '';
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = b64.replace(/\s/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // GitHub API Helpers
  async function ghRequest(path, options) {
    const url = `https://api.github.com${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${session.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options && options.headers ? options.headers : {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `GitHub request failed (${res.status})`);
    }
    return data;
  }

  async function verifyOwnerAccess(owner, repo, token) {
    const cleanToken = token.trim();
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cleanToken}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('GitHub rejected this key (401 Bad credentials). Make sure you copied the full token starting with "github_pat_" (or click Regenerate token on GitHub and copy the new one).');
      }
      if (res.status === 404) {
        throw new Error(`Repository "${owner}/${repo}" not found for this token (404). Make sure the token has Repository access set to "${repo}".`);
      }
      throw new Error(`GitHub error (${res.status}): ${data.message || 'Access denied.'}`);
    }
    if (!data.permissions || !data.permissions.push) {
      throw new Error('This token only has read-only access. On GitHub, set Repository permissions → Contents to "Read and write" and click Save.');
    }
    return data.default_branch || 'main';
  }

  async function readFileFromGitHub(filePath) {
    try {
      const data = await ghRequest(
        `/repos/${encodeURIComponent(session.owner)}/${encodeURIComponent(session.repo)}/contents/${filePath}?ref=${encodeURIComponent(session.branch)}`
      );
      return { sha: data.sha, text: base64ToUtf8(data.content) };
    } catch (e) {
      return null;
    }
  }

  async function writeFileToGitHub(filePath, fileText, commitMessage) {
    const existing = await readFileFromGitHub(filePath);
    const body = {
      message: commitMessage,
      content: utf8ToBase64(fileText),
      branch: session.branch,
    };
    if (existing && existing.sha) {
      body.sha = existing.sha;
    }
    return ghRequest(
      `/repos/${encodeURIComponent(session.owner)}/${encodeURIComponent(session.repo)}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );
  }

  // Parse latest live JSON from GitHub files so admin always edits fresh data
  function extractAssignedJson(jsText, varName) {
    const idx = jsText.indexOf(varName);
    if (idx === -1) return null;
    const eqIdx = jsText.indexOf('=', idx);
    if (eqIdx === -1) return null;
    const raw = jsText.slice(eqIdx + 1).trim().replace(/;\s*$/, '');
    try {
      return new Function('return (' + raw + ')')();
    } catch (e) {
      return null;
    }
  }

  async function syncFromGitHub() {
    showBanner(dashStatus, 'info', 'Loading your latest live website data from GitHub…');
    try {
      const [oppsFile, contentFile] = await Promise.all([
        readFileFromGitHub('js/opportunities.js'),
        readFileFromGitHub('js/site-content.js'),
      ]);

      if (oppsFile) {
        const parsedOpps = extractAssignedJson(oppsFile.text, 'window.GICS_OPPORTUNITIES');
        if (Array.isArray(parsedOpps)) opportunities = parsedOpps;
      }
      if (contentFile) {
        const parsedContent = extractAssignedJson(contentFile.text, 'window.GICS_CONTENT');
        if (parsedContent && typeof parsedContent === 'object') {
          siteContent = { ...siteContent, ...parsedContent };
        }
      }

      renderOppList();
      populateContentForm();
      clearBanner(dashStatus);
    } catch (err) {
      showBanner(dashStatus, 'error', 'Loaded local defaults (could not sync from GitHub: ' + err.message + ')');
      renderOppList();
      populateContentForm();
    }
  }

  // Tabs
  document.querySelectorAll('.admin-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const targetId = tab.getAttribute('data-tab');
      document.getElementById('opportunities-tab').classList.toggle('hidden', targetId !== 'opportunities-tab');
      document.getElementById('content-tab').classList.toggle('hidden', targetId !== 'content-tab');
    });
  });

  // Opportunities CRUD
  function markOppsDirty(dirty) {
    oppsDirty = dirty;
    oppDirtyMsg.textContent = dirty
      ? 'You have unpublished changes — click Publish to update your live website!'
      : 'All changes synced with GitHub.';
    oppDirtyMsg.style.color = dirty ? 'var(--purple)' : 'var(--ink-muted)';
  }

  function resetOppForm() {
    oppForm.reset();
    oppEditIndex.value = '-1';
    oppFormHeading.textContent = 'Add a New Opportunity';
    oppSaveLocalBtn.textContent = '+ Add to List';
    oppCancelEditBtn.classList.add('hidden');
  }

  function renderOppList() {
    oppCountLabel.textContent = String(opportunities.length);
    if (opportunities.length === 0) {
      oppListEl.innerHTML = '<div class="empty-state"><p>No opportunities yet. Add your first one above!</p></div>';
      return;
    }

    oppListEl.innerHTML = opportunities
      .map(
        (item, idx) => `
      <div class="admin-opp-row">
        <div class="admin-opp-meta">
          <h4>${escapeHtml(item.title)} ${item.featured ? '<span class="placeholder-tag">Featured</span>' : ''}</h4>
          <p>${escapeHtml(item.organization)} · <strong>${escapeHtml(item.category)}</strong> · ${escapeHtml(item.deadline || 'No deadline')}</p>
        </div>
        <div class="admin-opp-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-edit="${idx}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete="${idx}">Delete</button>
        </div>
      </div>
    `
      )
      .join('');

    oppListEl.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-edit'));
        const item = opportunities[idx];
        if (!item) return;
        oppEditIndex.value = String(idx);
        document.getElementById('opp-title').value = item.title || '';
        document.getElementById('opp-org').value = item.organization || '';
        document.getElementById('opp-category').value = item.category || 'Research';
        document.getElementById('opp-deadline').value = item.deadline || '';
        document.getElementById('opp-location').value = item.location || '';
        document.getElementById('opp-link').value = item.link || '';
        document.getElementById('opp-tags').value = (item.tags || []).join(', ');
        document.getElementById('opp-desc').value = item.description || '';
        document.getElementById('opp-featured').checked = Boolean(item.featured);
        oppFormHeading.textContent = 'Edit Opportunity';
        oppSaveLocalBtn.textContent = 'Save Edits to List';
        oppCancelEditBtn.classList.remove('hidden');
        oppForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    oppListEl.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-delete'));
        if (!confirm('Remove this opportunity from your list?')) return;
        opportunities.splice(idx, 1);
        renderOppList();
        markOppsDirty(true);
      });
    });
  }

  oppCancelEditBtn.addEventListener('click', resetOppForm);

  oppForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawTags = document.getElementById('opp-tags').value;
    const tags = rawTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const entry = {
      title: document.getElementById('opp-title').value.trim(),
      organization: document.getElementById('opp-org').value.trim(),
      category: document.getElementById('opp-category').value,
      deadline: document.getElementById('opp-deadline').value.trim() || 'Rolling',
      location: document.getElementById('opp-location').value.trim() || 'Online',
      description: document.getElementById('opp-desc').value.trim(),
      link: document.getElementById('opp-link').value.trim(),
      tags,
      featured: document.getElementById('opp-featured').checked,
    };

    const idx = Number(oppEditIndex.value);
    if (idx >= 0 && idx < opportunities.length) {
      opportunities[idx] = entry;
    } else {
      opportunities.unshift(entry);
    }

    resetOppForm();
    renderOppList();
    markOppsDirty(true);
    showBanner(dashStatus, 'info', 'Updated list! Click "Publish Opportunities to Live Site" below to push it live.');
  });

  publishOppsBtn.addEventListener('click', async () => {
    publishOppsBtn.disabled = true;
    publishOppsBtn.textContent = 'Publishing…';
    try {
      const fileContent =
        '/**\n' +
        ' * Girls in Cog Sci — Opportunities & Resources Data\n' +
        ' * Managed via Owner Admin Dashboard (admin.html)\n' +
        ' */\n\n' +
        'window.GICS_OPPORTUNITIES = ' +
        JSON.stringify(opportunities, null, 2) +
        ';\n';

      await writeFileToGitHub(
        'js/opportunities.js',
        fileContent,
        'Update opportunities via Admin Dashboard'
      );
      markOppsDirty(false);
      showBanner(
        dashStatus,
        'success',
        'Published! Your live Resources & Home pages will update automatically in ~1 minute.'
      );
    } catch (err) {
      showBanner(dashStatus, 'error', 'Could not publish: ' + err.message);
    } finally {
      publishOppsBtn.disabled = false;
      publishOppsBtn.textContent = 'Publish Opportunities to Live Site';
    }
  });

  // Page Content Editor
  function populateContentForm() {
    contentForm.querySelectorAll('[data-key]').forEach((field) => {
      const key = field.getAttribute('data-key');
      if (key && typeof siteContent[key] === 'string') {
        field.value = siteContent[key];
      }
    });
  }

  contentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    publishContentBtn.disabled = true;
    publishContentBtn.textContent = 'Publishing…';

    contentForm.querySelectorAll('[data-key]').forEach((field) => {
      const key = field.getAttribute('data-key');
      if (key) siteContent[key] = field.value.trim();
    });

    try {
      const fileContent =
        '/**\n' +
        ' * Girls in Cog Sci — Editable Site Content\n' +
        ' * Managed via Owner Admin Dashboard (admin.html)\n' +
        ' */\n\n' +
        'window.GICS_CONTENT = ' +
        JSON.stringify(siteContent, null, 2) +
        ';\n';

      await writeFileToGitHub(
        'js/site-content.js',
        fileContent,
        'Update website text via Admin Dashboard'
      );
      showBanner(
        dashStatus,
        'success',
        'Published page text! Your live website will update automatically in ~1 minute.'
      );
    } catch (err) {
      showBanner(dashStatus, 'error', 'Could not publish page text: ' + err.message);
    } finally {
      publishContentBtn.disabled = false;
      publishContentBtn.textContent = 'Publish Page Text to Live Site';
    }
  });

  // Sign In / Sign Out
  async function enterDashboard(owner, repo, token, saveLocally) {
    loginBtn.disabled = true;
    loginBtn.textContent = 'Verifying owner access…';
    clearBanner(loginStatus);

    try {
      const branch = await verifyOwnerAccess(owner, repo, token);
      session = { owner, repo, token, branch };
      if (saveLocally) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ owner, repo, token }));
      }
      loginView.classList.add('hidden');
      dashboardView.classList.remove('hidden');
      await syncFromGitHub();
    } catch (err) {
      showBanner(loginStatus, 'error', err.message);
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = 'Unlock Owner Dashboard';
    }
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    enterDashboard(
      ownerInput.value.trim(),
      repoInput.value.trim(),
      tokenInput.value.trim(),
      rememberCheckbox.checked
    );
  });

  logoutBtn.addEventListener('click', () => {
    session = null;
    localStorage.removeItem(STORAGE_KEY);
    tokenInput.value = '';
    dashboardView.classList.add('hidden');
    loginView.classList.remove('hidden');
    clearBanner(dashStatus);
    showBanner(loginStatus, 'info', 'Signed out. Your access key has been cleared from this browser.');
  });

  // Auto-restore saved owner session on this device
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.owner && saved.repo && saved.token) {
      ownerInput.value = saved.owner;
      repoInput.value = saved.repo;
      enterDashboard(saved.owner, saved.repo, saved.token, true);
    }
  } catch (e) {
    localStorage.removeItem(STORAGE_KEY);
  }
})();
