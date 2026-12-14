// Builds the Publications tab from publications.bib (a Google Scholar BibTeX export).
// Duplicates (a preprint and its published version) are removed automatically.
// Titles listed in publications-hide.txt are left out.
(function () {
  const MY_SURNAMES = ['adjei', 'peprah adjei'];  // these authors are shown in bold
  const MY_NAME = 'Adjei, K. P.';                  // how your name is displayed

  // ---------- BibTeX parsing ----------
  function parseBib(text) {
    const out = [];
    let i = 0;
    while ((i = text.indexOf('@', i)) !== -1) {
      const m = /^@(\w+)\s*\{\s*([^,\s]*)\s*,/.exec(text.slice(i));
      if (!m) { i++; continue; }
      const entry = { type: m[1].toLowerCase(), key: m[2], f: {} };
      i += m[0].length;
      while (i < text.length) {
        while (/[\s,]/.test(text[i])) i++;
        if (text[i] === '}') { i++; break; }
        const nm = /^([\w-]+)\s*=\s*/.exec(text.slice(i));
        if (!nm) { i++; continue; }
        i += nm[0].length;
        let val = '';
        if (text[i] === '{') {
          let depth = 0, start = i;
          for (; i < text.length; i++) {
            if (text[i] === '{') depth++;
            else if (text[i] === '}' && --depth === 0) break;
          }
          val = text.slice(start + 1, i); i++;
        } else if (text[i] === '"') {
          const end = text.indexOf('"', i + 1);
          val = text.slice(i + 1, end); i = end + 1;
        } else {
          const bare = /^[^,}\s]+/.exec(text.slice(i));
          val = bare ? bare[0] : ''; i += val.length;
        }
        entry.f[nm[1].toLowerCase()] = val;
      }
      if (entry.type !== 'comment' && entry.type !== 'string') out.push(entry);
    }
    return out;
  }

  // Turn LaTeX accents like {\'a}, {\o}, {\aa} into real letters
  const MARKS = { "'": '́', '"': '̈', '`': '̀', '^': '̂', '~': '̃', 'c': '̧' };
  const LETTERS = { aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', o: 'ø', O: 'Ø', ss: 'ß', l: 'ł', L: 'Ł' };
  function tex(s) {
    return String(s || '')
      .replace(/\\(['"`^~c])\s*\{?\s*([a-zA-Z])\}?/g, (_, m, ch) => ch + MARKS[m])
      .replace(/\\(aa|AA|ae|AE|ss|o|O|l|L)(?![a-zA-Z])\s?/g, (_, k) => LETTERS[k])
      .replace(/\\&/g, '&').replace(/\\%/g, '%').replace(/\\_/g, '_')
      .replace(/--/g, '–').replace(/[{}]/g, '').replace(/\s+/g, ' ')
      .trim().normalize('NFC');
  }

  // "Peprah Adjei, Kwaku and Isaac, Nick JB and others" -> display names
  function initials(first) {
    return first.split(/\s+/).filter(Boolean).map(w => {
      if (/^[A-Z]{2,3}$/.test(w)) return w.split('').map(c => c + '.').join(' ');
      return w.split('-').map(p => p.replace(/\.$/, '')[0] + '.').join('-');
    }).join(' ');
  }
  function authors(raw) {
    const list = tex(raw).split(/\s+and\s+/);
    const names = list.map(a => {
      if (/^others$/i.test(a)) return '…';
      let last, first;
      if (a.includes(',')) [last, first] = a.split(',').map(s => s.trim());
      else { const p = a.split(' '); last = p.pop(); first = p.join(' '); }
      if (MY_SURNAMES.includes(last.toLowerCase())) return { me: true };
      return first ? `${last}, ${initials(first)}` : last;
    });
    const esc = names.map(n => n.me ? `<b>${MY_NAME}</b>` : escape(n));
    if (esc.length > 1 && names[names.length - 1] !== '…') esc[esc.length - 1] = '&amp; ' + esc[esc.length - 1];
    return esc.join(', ');
  }

  // ---------- Classifying ----------
  function classify(e) {
    const f = e.f, j = tex(f.journal), pub = tex(f.publisher), inst = tex(f.institution);
    if (f.sitetype) return f.sitetype.toLowerCase();           // manual override
    if (/thesis/.test(e.type)) return 'thesis';
    if (/zenodo|github/i.test(j + pub) || /software/i.test(e.type)) return 'software';
    if (/arxiv|biorxiv|e-?prints|preprint|ssrn/i.test(j) || /authorea|research square|biorxiv/i.test(pub)) return 'preprint';
    if (e.type === 'inproceedings' || /meeting|conference|congress|symposium/i.test(inst + j)) return 'talk';
    if (e.type === 'techreport') return 'report';
    if (e.type === 'article' && j) return 'article';
    if (e.type === 'misc') return 'misc';
    return 'report';
  }
  const RANK = { article: 6, report: 5, thesis: 4, preprint: 3, talk: 2, software: 2, misc: 0 };
  const LABEL = { article: 'Journal article', preprint: 'Preprint', report: 'Report', thesis: 'Thesis', talk: 'Conference', software: 'Software', misc: 'Other' };
  const FILTER = { article: 'article', preprint: 'preprint', report: 'report', thesis: 'thesis', talk: 'other', software: 'other', misc: 'other' };

  const norm = s => tex(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const same = (a, b) => a.length > 25 && b.length > 25 && (a.startsWith(b) || b.startsWith(a));

  function venue(e, kind) {
    const f = e.f;
    const j = tex(f.journal), vol = tex(f.volume), num = tex(f.number);
    let pages = tex(f.pages);
    if (kind === 'thesis') return `${e.type === 'phdthesis' ? 'PhD thesis' : "Master's thesis"}${f.school ? ', ' + escape(tex(f.school)) : ''}`;
    if (kind === 'preprint') {
      const id = /arxiv[:\s]*(\d{4}\.\d{4,5})/i.exec(j) || /arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5})/i.exec(f.url || '');
      return id ? 'arXiv:' + id[1] : escape(tex(f.publisher) || j || 'Preprint');
    }
    if (kind === 'article') {
      if (/arxiv/i.test(pages)) pages = '';
      let s = `<em>${escape(j)}</em>`;
      if (vol) s += ', ' + escape(vol) + (num ? `(${escape(num)})` : '');
      if (pages) s += ', ' + escape(pages);
      return s;
    }
    return escape(tex(f.institution) || j || tex(f.publisher) || tex(f.note) || '');
  }

  function link(e, title) {
    const f = e.f;
    if (f.url) return tex(f.url).replace(/\s/g, '');
    if (f.doi) return 'https://doi.org/' + tex(f.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
    const id = /arxiv[:\s]*(\d{4}\.\d{4,5})/i.exec(tex(f.journal) + ' ' + tex(f.eprint));
    if (id) return 'https://arxiv.org/abs/' + id[1];
    return 'https://scholar.google.com/scholar?q=' + encodeURIComponent('"' + title + '"');
  }

  function escape(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- Building the list ----------
  function build(bibText, hideText) {
    const hide = (hideText || '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#')).map(norm);
    const items = [];
    for (const e of parseBib(bibText)) {
      let title = tex(e.f.title);
      if (!title) continue;
      const kind = classify(e);
      // Scholar sometimes appends the citation to the title, e.g. "Title. iScience, 25 (12), 105512"
      if (kind === 'misc') title = title.replace(/\.\s+[^.]+,\s*\d+.*$/, '');
      const n = norm(title);
      if (hide.some(h => same(n, h))) continue;
      const item = { e, kind, title, n, year: parseInt(e.f.year, 10) || 0, score: RANK[kind] * 100 + Object.keys(e.f).length };
      const dup = items.findIndex(x => same(x.n, n));
      if (dup === -1) items.push(item);
      else if (item.score > items[dup].score) items[dup] = item;
    }
    items.sort((a, b) => b.year - a.year || RANK[b.kind] - RANK[a.kind] || a.title.localeCompare(b.title));
    return items;
  }

  function render(items) {
    return items.map(({ e, kind, title, year }) => `
        <li data-type="${FILTER[kind]}">
          <span class="year">${year || ''}</span>
          <div>
            <a class="title" href="${escape(link(e, title))}">${escape(title)}</a>
            <p class="authors">${authors(e.f.author)}</p>
            <p class="venue">${venue(e, kind)} <span class="tag">${LABEL[kind]}</span></p>
          </div>
        </li>`).join('');
  }

  // ---------- Run in the browser ----------
  async function load() {
    const box = document.getElementById('pubs');
    if (!box) return;
    try {
      const [bib, hide] = await Promise.all([
        fetch('publications.bib', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }),
        fetch('publications-hide.txt', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').catch(() => '')
      ]);
      const items = build(bib, hide);
      box.innerHTML = render(items);
      const active = document.querySelector('.filters button[aria-pressed=true]');
      if (active) active.click();
    } catch (err) {
      box.innerHTML = '<li><p class="muted">The publication list could not be loaded. See my <a href="https://scholar.google.com/citations?user=KajtQiUAAAAJ&amp;hl=en">Google Scholar profile</a>.</p></li>';
    }
  }

  if (typeof module !== 'undefined') module.exports = { parseBib, build, render, tex, authors };
  else load();
})();
