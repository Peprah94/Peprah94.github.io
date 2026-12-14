// Tabs, publication filters and blog for the site. No jQuery needed.
{
  const views = [...document.querySelectorAll('.view')];
  const tabs = [...document.querySelectorAll('.tabs a')];
  const ALIASES = { home: 'about', interests: 'research' }; // keeps old links working
  let posts = null;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = d => {
    const [y, m, day] = String(d).split('-').map(Number);
    return new Date(y, (m || 1) - 1, day || 1).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // ---------- Blog ----------
  async function loadPosts() {
    if (posts) return posts;
    try {
      const res = await fetch('posts/posts.json', { cache: 'no-cache' });
      posts = (await res.json()).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    } catch (e) {
      posts = [];
    }
    return posts;
  }

  async function showList() {
    const box = document.getElementById('post-list');
    const list = await loadPosts();
    box.innerHTML = list.length
      ? list.map(p => `
        <a class="post-item" href="#post-${esc(p.slug)}">
          <div class="meta">${esc(fmtDate(p.date))}${p.tags ? ' · ' + p.tags.map(esc).join(', ') : ''}</div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.summary || '')}</p>
        </a>`).join('')
      : '<p class="muted">No posts yet. Check back soon.</p>';
  }

  async function showPost(slug) {
    const box = document.getElementById('post-body');
    const list = await loadPosts();
    const p = list.find(x => x.slug === slug);
    if (!p) { box.innerHTML = '<p>Sorry, that post could not be found.</p>'; return; }
    document.title = p.title + ' · Kwaku Peprah Adjei';
    let body = '';
    try {
      const res = await fetch('posts/' + encodeURIComponent(p.slug) + '.md', { cache: 'no-cache' });
      const md = await res.text();
      body = window.marked ? marked.parse(md) : '<p>' + esc(md).replace(/\n{2,}/g, '</p><p>') + '</p>';
    } catch (e) {
      body = '<p>Sorry, this post could not be loaded.</p>';
    }
    box.innerHTML = `<div class="meta">${esc(fmtDate(p.date))}${p.tags ? ' · ' + p.tags.map(esc).join(', ') : ''}</div><h1>${esc(p.title)}</h1>${body}`;
  }

  // ---------- Tabs (routing on the #name in the address) ----------
  function route() {
    let name = (location.hash.slice(1) || 'about').toLowerCase();
    name = ALIASES[name] || name;
    let view = name, slug = null;
    if (name.startsWith('post-')) { view = 'post'; slug = name.slice(5); }
    if (!document.getElementById(view)) view = 'about';

    views.forEach(v => v.classList.toggle('on', v.id === view));
    const tabName = view === 'post' ? 'blog' : view;
    tabs.forEach(t => {
      const on = t.getAttribute('href') === '#' + tabName;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });

    if (view !== 'post') document.title = 'Kwaku Peprah Adjei';
    if (view === 'blog') showList();
    if (view === 'post') showPost(slug);
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', route);
  route();

  // ---------- Publication filters ----------
  const buttons = [...document.querySelectorAll('.filters button')];
  buttons.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll('.pubs li').forEach(li => { li.hidden = f !== 'all' && li.dataset.type !== f; });
  }));

  document.getElementById('yr').textContent = new Date().getFullYear();
}
