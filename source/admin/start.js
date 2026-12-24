/* global initCMS */
(async () => {
  const panel = document.getElementById('writing-status');
  const message = document.getElementById('writing-message');
  const siteIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

  try {
    const response = await fetch('./site.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Cannot load site configuration');
    const { siteId } = await response.json();
    if (typeof siteId !== 'string' || !siteIdPattern.test(siteId)) {
      message.textContent = '写作后台尚未开通 GitHub 登录。站长可按下方指南完成一次性授权。';
      return;
    }

    message.textContent = '正在加载编辑器……';
    window.CMS_MANUAL_INIT = true;
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/decap-cms@3.20.0/dist/decap-cms.js';
      script.integrity = 'sha384-HwuwUUFG7xQ+KVx/w3JXTR0f8lFB70dK+z1dLpZcbwrE2d8r6b18AxDgX4iuUl12';
      script.crossOrigin = 'anonymous';
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    initCMS({ config: { backend: { turbo_site_id: siteId } } });
    panel.hidden = true;
  } catch (error) {
    message.textContent = '暂时无法加载写作后台。请检查网络后刷新，或查看下方写作指南。';
    console.error('Writing desk initialization failed:', error);
  }
})();
