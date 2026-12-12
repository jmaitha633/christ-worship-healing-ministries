// The admin portal must run on the Worker origin. This preserves the
// HttpOnly, Secure, SameSite session cookie and same-origin API protection.
const workerBase = String((window.CHURCH_CONFIG || {}).workerBaseUrl || '').replace(/\/+$/, '');
if (workerBase && window.location.origin !== workerBase) {
  window.location.replace(workerBase + '/admin.html');
} else {
  const $ = s => document.querySelector(s);
  const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  async function api(path, opts = {}) {
    const headers = {
      ...(opts.body instanceof FormData ? {} : { 'content-type': 'application/json' }),
      ...(opts.headers || {})
    };
    const r = await fetch(path, { ...opts, headers, credentials: 'same-origin' });
    let j = {};
    try { j = await r.json(); } catch (_) {}
    if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
    return j;
  }

  function loginView() { $('#loginPanel').hidden = false; $('#dashboard').hidden = true; }
  function dashView() { $('#loginPanel').hidden = true; $('#dashboard').hidden = false; loadDashboard(); }

  async function check() {
    try { await api('/api/admin/me'); dashView(); }
    catch (_) { loginView(); }
  }

  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    $('#loginStatus').textContent = 'Signing in…';
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify(f) });
      e.target.reset();
      dashView();
    } catch (err) { $('#loginStatus').textContent = err.message; }
  });

  $('#logoutBtn').addEventListener('click', async () => {
    try { await api('/api/admin/logout', { method: 'POST' }); }
    finally { loginView(); }
  });

  function bindForm(selector, path) {
    $(selector).addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, status = f.querySelector('.form-status');
      status.textContent = 'Saving…';
      try {
        await api(path, { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
        f.reset(); status.textContent = 'Saved successfully.'; loadDashboard();
      } catch (err) { status.textContent = err.message; }
    });
  }

  bindForm('#eventForm', '/api/admin/events');
  bindForm('#announcementForm', '/api/admin/announcements');
  bindForm('#verseForm', '/api/admin/verse');
  bindForm('#liveForm', '/api/admin/live');

  $('#uploadForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, status = f.querySelector('.form-status'), file = f.elements.file.files[0];
    if (!file) return;
    if (file.size > (file.type.startsWith('video/') ? 100 : 10) * 1024 * 1024) {
      status.textContent = 'File exceeds the allowed size.'; return;
    }
    status.textContent = 'Preparing secure upload…';
    try {
      const resource = file.type.startsWith('video/') ? 'video' : 'image';
      const sig = await api('/api/admin/cloudinary-signature', {
        method: 'POST', body: JSON.stringify({ resource_type: resource })
      });
      const data = new FormData();
      for (const [key, value] of Object.entries({
        api_key: sig.apiKey, timestamp: sig.timestamp, folder: sig.folder,
        public_id: sig.public_id, signature: sig.signature
      })) data.append(key, value);
      data.append('file', file);
      status.textContent = 'Uploading to Cloudinary…';
      const up = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resource_type}/upload`, {
        method: 'POST', body: data
      });
      const result = await up.json();
      if (!up.ok) throw new Error(result.error?.message || 'Cloudinary upload failed');
      await api('/api/admin/media', {
        method: 'POST',
        body: JSON.stringify({
          public_id: result.public_id, secure_url: result.secure_url,
          resource_type: result.resource_type, format: result.format, bytes: result.bytes,
          title: f.elements.title.value, description: f.elements.description.value
        })
      });
      f.reset(); status.textContent = 'Upload complete and published.'; loadDashboard();
    } catch (err) { status.textContent = err.message; }
  });

  async function remove(kind, id) {
    if (!confirm('Delete this item? This cannot be undone.')) return;
    try { await api(`/api/admin/${kind}/${id}`, { method: 'DELETE' }); loadDashboard(); }
    catch (e) { alert(e.message); }
  }

  function list(id, items, kind, render) {
    $(id).innerHTML = items.length ? items.map(x =>
      `<div class="admin-row">${render(x)}<div class="row-actions">
      <button class="mini" data-edit="${kind}" data-id="${x.id}">Edit / status</button>
      <button class="mini danger" data-delete="${kind}" data-id="${x.id}">Delete</button>
      </div></div>`
    ).join('') : '<p class="muted">No records yet.</p>';
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-delete]');
    if (b) remove(b.dataset.delete, b.dataset.id);
    const edit = e.target.closest('[data-edit]');
    if (edit) editRecord(edit.dataset.edit, edit.dataset.id);
  });

  async function editRecord(kind, id) {
    try {
      const d = await api('/api/admin/dashboard');
      const key = { events: 'events', announcements: 'announcements', media: 'media',
        prayers: 'prayers', members: 'members' }[kind];
      const item = d[key].find(x => String(x.id) === String(id));
      if (!item) return;
      const patch = {};
      if (kind === 'events') {
        for (const [field, label] of [['title','Event title'],['event_date','Event date (YYYY-MM-DD)'],
          ['event_time','Event time'],['location','Location'],['description','Description']]) {
          patch[field] = prompt(label, item[field] || '');
          if (patch[field] === null) return;
        }
        patch.published = confirm('Keep this event published? Choose Cancel to unpublish.');
      } else if (kind === 'announcements') {
        patch.title = prompt('Announcement title', item.title);
        if (patch.title === null) return;
        patch.body = prompt('Announcement text', item.body);
        if (patch.body === null) return;
        patch.published = confirm('Keep this announcement published? Choose Cancel to unpublish.');
      } else if (kind === 'media') {
        patch.title = prompt('Media title', item.title || '');
        if (patch.title === null) return;
        patch.description = prompt('Description', item.description || '');
        if (patch.description === null) return;
        patch.published = confirm('Keep this media published? Choose Cancel to unpublish.');
      } else {
        patch.status = prompt('Status', item.status || 'new');
        if (patch.status === null) return;
      }
      await api(`/api/admin/${kind}/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      loadDashboard();
    } catch (e) { alert(e.message); }
  }

  async function loadDashboard() {
    try {
      const d = await api('/api/admin/dashboard');
      list('#prayerAdmin', d.prayers, 'prayers', x =>
        `<b>${safe(x.name || 'Anonymous')}</b><p>${safe(x.contact)} · ${safe(x.status)}</p><p>${safe(x.message)}</p>`);
      list('#memberAdmin', d.members, 'members', x =>
        `<b>${safe(x.full_name)}</b><p>${safe(x.phone)} · ${safe(x.email)} · ${safe(x.status)}</p><p>${safe(x.message)}</p>`);
      list('#eventAdmin', d.events, 'events', x =>
        `<b>${safe(x.title)}</b><p>${safe(x.event_date)} ${safe(x.event_time)} · ${safe(x.location)}</p>`);
      list('#announcementAdmin', d.announcements, 'announcements', x =>
        `<b>${safe(x.title)}</b><p>${safe(x.body)}</p>`);
      list('#mediaAdmin', d.media, 'media', x =>
        `<b>${safe(x.title || x.public_id)}</b><p>${safe(x.resource_type)} · ${Math.round((x.bytes || 0) / 1024)} KB</p>
        <a href="${safe(x.secure_url)}" target="_blank" rel="noopener">View media</a>`);
    } catch (e) {
      for (const id of ['#prayerAdmin','#memberAdmin','#eventAdmin','#announcementAdmin','#mediaAdmin'])
        if ($(id)) $(id).textContent = e.message;
    }
  }

  check();
}
