const $ = s => document.querySelector(s);
const cfg = window.CHURCH_CONFIG || {};
const API = String(cfg.workerBaseUrl || '').replace(/\/+$/, '');

$('#year').textContent = new Date().getFullYear();
$('#contactInfo').textContent = [cfg.location, cfg.phone, cfg.email].filter(Boolean).join(' · ');
const wa = (cfg.whatsappNumber || '').replace(/\D/g, '');
if (wa) $('#whatsappLink').href = `https://wa.me/${wa}`;
if (cfg.youtubeChannelUrl) $('#channelLink').href = cfg.youtubeChannelUrl;

$('#menuBtn').addEventListener('click', () => $('#nav').classList.toggle('open'));
$('#nav').addEventListener('click', e => {
  if (e.target.closest('a')) $('#nav').classList.remove('open');
});

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

async function request(path, options) {
  const response = await fetch(`${API}${path}`, options);
  let data = {};
  try { data = await response.json(); } catch (_) {}
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function showError(selector, message) {
  const el = $(selector);
  if (el) el.innerHTML = `<p class="muted">${esc(message)}</p>`;
}

async function loadPublicContent() {
  try {
    const d = await request('/api/public');
    if (d.verse) {
      $('#dailyVerse').textContent = `“${d.verse.verse_text}”`;
      $('#verseReference').textContent = d.verse.reference || '';
    }

    $('#eventsList').innerHTML = (d.events || []).map(x =>
      `<article class="item-card"><span class="date">${esc(x.event_date)} ${esc(x.event_time)}</span>
      <h3>${esc(x.title)}</h3><p>${esc(x.description)}</p><small>${esc(x.location)}</small></article>`
    ).join('') || '<p class="muted">New events will be announced here.</p>';

    $('#announcementsList').innerHTML = (d.announcements || []).map(x =>
      `<article class="update"><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></article>`
    ).join('') || '<p class="muted">No announcements at the moment.</p>';

    const media = d.media || [];
    const images = media.filter(x => x.media_type === 'image' && x.url);
    const videos = media.filter(x => x.media_type === 'video' && x.url);

    $('#galleryList').innerHTML = images.map(x =>
      `<article class="media-card"><a href="${esc(x.url)}" target="_blank" rel="noopener">
      <img loading="lazy" src="${esc(x.url)}" alt="${esc(x.title || 'Church photograph')}"></a>
      <h3>${esc(x.title || 'Church photograph')}</h3><p>${esc(x.description)}</p>
      <a class="text-link" href="${esc(x.url)}" download>Open / download photo</a></article>`
    ).join('') || '<p class="muted">Photos will appear here.</p>';

    $('#videoList').innerHTML = videos.map(x =>
      `<article class="media-card"><video controls preload="metadata" src="${esc(x.url)}"></video>
      <h3>${esc(x.title || 'Church video')}</h3><p>${esc(x.description)}</p>
      <a class="text-link" href="${esc(x.url)}" target="_blank" rel="noopener">Open / download video</a></article>`
    ).join('') || '<p class="muted">Sermons and teachings will appear here.</p>';

    if (d.liveUrl) {
      $('#liveLink').href = d.liveUrl;
      $('#liveLink').textContent = 'Watch the live service';
      const match = d.liveUrl.match(/[?&]v=([^&]+)/) || d.liveUrl.match(/youtu\.be\/([^?]+)/);
      if (match) {
        $('#liveBox').innerHTML =
          `<iframe class="live-frame" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(match[1])}"
          title="Church live stream" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope;
          picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>
          <p><a class="btn gold" href="${esc(d.liveUrl)}" target="_blank" rel="noopener">Open live stream</a></p>`;
      }
    } else if (cfg.youtubeChannelUrl) {
      $('#liveLink').href = cfg.youtubeChannelUrl;
    }
  } catch (error) {
    showError('#eventsList', 'Church events are temporarily unavailable. Please check again soon.');
    showError('#announcementsList', 'Announcements are temporarily unavailable.');
    showError('#galleryList', 'Photos are temporarily unavailable.');
    showError('#videoList', 'Videos are temporarily unavailable.');
    console.error('Unable to load church public content:', error);
  }
}

async function submitForm(form, path, statusSelector) {
  const status = $(statusSelector);
  const data = Object.fromEntries(new FormData(form));
  status.textContent = 'Sending…';
  try {
    await request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data)
    });
    status.textContent = 'Thank you. Your information has been received.';
    form.reset();
  } catch (error) {
    status.textContent = error.message || 'Unable to send your request. Please try again.';
  }
}

$('#prayerForm').addEventListener('submit', e => {
  e.preventDefault();
  submitForm(e.target, '/api/prayer', '#prayerStatus');
});
$('#memberForm').addEventListener('submit', e => {
  e.preventDefault();
  submitForm(e.target, '/api/membership', '#memberStatus');
});

loadPublicContent();
