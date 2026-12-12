// Central configuration for the public site and admin portal.
// Keep this file free of passwords, API keys and other secrets.
window.CHURCH_CONFIG = {
  churchName: 'Christ Worship and Healing Ministries',
  whatsappNumber: '254743410685',
  location: 'Kenya',
  phone: '+254 743 410 685',
  email: '',
  facebookUrl: '',
  youtubeChannelUrl: 'https://www.youtube.com/@Jkitsao',
  workerBaseUrl: 'https://christ-worship-healing-ministries.jmaitha633.workers.dev'
};

// GitHub Pages is retained as a legacy address, but the Worker must serve
// both the website and admin portal so same-origin API requests and secure
// admin session cookies work correctly.
(function () {
  var worker = String(window.CHURCH_CONFIG.workerBaseUrl || '').replace(/\/+$/, '');
  if (!worker) return;
  var host = window.location.hostname;
  var isLegacyPages = host === 'jmaitha633.github.io';
  var isAdmin = /\/admin\.html$/.test(window.location.pathname);
  if (isLegacyPages) {
    var targetPath = window.location.pathname.replace(
      /^\/christ-worship-healing-ministries\/?/,
      '/'
    );
    if (!targetPath || targetPath === '/') targetPath = '/';
    window.location.replace(worker + targetPath + window.location.search + window.location.hash);
  }
})();
