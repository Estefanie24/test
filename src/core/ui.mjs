// Tiny UI kit (Role 01): element builder, toast, confirm dialog, icons. No framework, no dependencies.
// Text is always set with textContent (never innerHTML with user data).

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v; // ONLY for trusted, code-authored SVG strings
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function svg(markup, cls = '') {
  const span = document.createElement('span');
  span.className = `svg ${cls}`.trim();
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = markup; // trusted, code-authored
  return span;
}

let toastTimer;
export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

export function confirmDialog({ title, body, ok, cancel, danger = false }) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'dlg-t' },
      h('h2', { id: 'dlg-t' }, title),
      body ? h('p', {}, body) : null,
      h('div', { class: 'row end' },
        h('button', { class: 'btn ghost', value: 'no', onclick: () => dlg.close('no') }, cancel),
        h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, value: 'yes', onclick: () => dlg.close('yes') }, ok)));
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'yes'); dlg.remove(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

export function field(label, input, { hint, error, id } = {}) {
  const fid = id ?? input.id ?? `f${Math.random().toString(36).slice(2, 8)}`;
  input.id = fid;
  const err = h('p', { class: 'field-error', id: `${fid}-err`, role: 'alert' }, error ?? '');
  input.setAttribute('aria-describedby', `${fid}-err${hint ? ` ${fid}-hint` : ''}`);
  return h('div', { class: 'field' }, h('label', { for: fid }, label), input, hint ? h('p', { class: 'hint', id: `${fid}-hint` }, hint) : null, err);
}

export function select(options, value, attrs = {}) {
  return h('select', attrs, options.map(([v, label]) => h('option', { value: v, selected: v === value }, label)));
}

export function downloadText(name, text, type = 'text/plain') {
  downloadBlob(name, new Blob([text], { type }));
}
export function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function card(...children) { return h('section', { class: 'card' }, ...children); }
export function pageHeader(title, sub) { return h('header', { class: 'page-head' }, h('h1', {}, title), sub ? h('p', { class: 'sub' }, sub) : null); }
