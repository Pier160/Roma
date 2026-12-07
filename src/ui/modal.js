import { esc, uiError } from '../state/store.js';
import { I } from './icons.js';

const closeAllSelects = () => {
  document.querySelectorAll('.cs.open').forEach((x) => x.classList.remove('open'));
  document.querySelectorAll('body > .cs-l').forEach((x) => {
    x.classList.remove('show');
    setTimeout(() => {
      if (!x.classList.contains('show')) x.remove();
    }, 220);
  });
};

export function enhanceSelect(sel) {
  if (!sel || sel.dataset.cs) return;
  sel.dataset.cs = '1';
  sel.style.display = 'none';

  const w = document.createElement('div');
  const b = document.createElement('button');
  const l = document.createElement('ul');
  w.className = 'cs';
  w.style.maxWidth = sel.style.maxWidth;
  b.type = 'button';
  b.className = 'inp cs-b';
  b.setAttribute('aria-haspopup', 'listbox');
  l.className = 'cs-l';
  l.setAttribute('role', 'listbox');

  const sync = () => {
    const opt = sel.options[sel.selectedIndex];
    b.innerHTML = `<span>${esc(opt ? opt.text : '')}</span>${I('down')}`;
    [...l.children].forEach((li, i) => li.classList.toggle('on', i === sel.selectedIndex));
  };

  const place = () => {
    const r = b.getBoundingClientRect();
    const below = innerHeight - r.bottom - 12;
    const up = below < 180 && r.top > below;
    l.style.left = `${r.left}px`;
    l.style.width = `${r.width}px`;
    l.style.maxHeight = `${Math.max(120, Math.min(260, up ? r.top - 12 : below))}px`;
    if (up) {
      l.style.top = 'auto';
      l.style.bottom = `${innerHeight - r.top + 6}px`;
    } else {
      l.style.bottom = 'auto';
      l.style.top = `${r.bottom + 6}px`;
    }
  };

  [...sel.options].forEach((o, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'option');
    li.textContent = o.text;
    li.onclick = () => {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
      closeAllSelects();
    };
    l.append(li);
  });

  b.onclick = (e) => {
    e.stopPropagation();
    const was = w.classList.contains('open');
    closeAllSelects();
    if (!was) {
      document.body.append(l);
      place();
      requestAnimationFrame(() => {
        w.classList.add('open');
        l.classList.add('show');
      });
    }
  };

  sel.after(w);
  w.append(b);
  sync();
}

export function initSelectObserver() {
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('.cs, .cs-l')) closeAllSelects();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllSelects();
  });
  addEventListener('resize', closeAllSelects);
  addEventListener(
    'scroll',
    (e) => {
      if (!e.target.closest?.('.cs-l')) closeAllSelects();
    },
    true
  );

  const scan = () => document.querySelectorAll('select.inp:not([data-cs])').forEach(enhanceSelect);
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
}

export function form(fields, row = {}, onSave, title = 'Editar') {
  const o = document.createElement('div');
  o.className = 'modal';
  o.setAttribute('role', 'dialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-label', title);

  o.innerHTML = `<form class="card box">
    <h2>${esc(title)}</h2>
    ${fields
      .map(([k, l, t, opt, req]) => {
        if (t === 'chk') {
          return `<label style="display:flex;align-items:center;gap:.55rem;cursor:pointer;color:var(--ink)"><input type="checkbox" name="${k}" ${row[k] ? 'checked' : ''}><span>${esc(l)}</span></label>`;
        }
        return `<label>${esc(l)}${
          t === 'area'
            ? `<textarea class="inp" name="${k}" rows="6" ${req ? 'required' : ''}>${esc(row[k])}</textarea>`
            : t === 'sel'
              ? `<select class="inp" name="${k}">${opt.map((x) => `<option ${x === row[k] ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`
              : `<input class="inp" type="${t}" name="${k}" value="${esc(row[k])}" ${req ? 'required' : ''}>`
        }</label>`;
      })
      .join('')}
    <p class="err" id="fe" role="alert"></p>
    <div class="row end" style="margin:0">
      <button type="button" class="btn2" data-x>Cancelar</button>
      <button type="submit" class="btn" id="fs">Guardar</button>
    </div>
  </form>`;

  const cleanup = () => {
    removeEventListener('keydown', onKey);
    closeAllSelects();
    o.remove();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') cleanup();
  };
  addEventListener('keydown', onKey);

  o.onclick = (e) => {
    if (e.target === o || e.target.dataset.x !== undefined) cleanup();
  };

  o.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = o.querySelector('#fs');
    const err = o.querySelector('#fe');
    err.textContent = '';
    btn.disabled = true;
    btn.textContent = 'Guardando…';
    const fd = new FormData(e.target);
    const v = {};
    if (row.id) v.id = row.id;
    fields.forEach(([k, , t]) => {
      v[k] = t === 'chk' ? fd.has(k) : fd.get(k) || null;
    });
    try {
      await onSave(v);
      cleanup();
    } catch (x) {
      err.textContent = uiError(x, 'Ocurrió un error.');
      btn.disabled = false;
      btn.textContent = 'Guardar';
    }
  };

  document.body.append(o);
  const firstInput = o.querySelector('input:not([type="checkbox"]), textarea');
  firstInput?.focus();
}

export function confirmDialog({
  title = 'Confirmar acción',
  message = '¿Estás segura de continuar?',
  confirmText = 'Eliminar',
  cancelText = 'Cancelar',
} = {}) {
  return new Promise((resolve) => {
    const o = document.createElement('div');
    o.className = 'modal';
    o.setAttribute('role', 'alertdialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-label', title);

    o.innerHTML = `<div class="card box" style="max-width:420px">
      <h2>${esc(title)}</h2>
      <p class="soft" style="margin:0">${esc(message)}</p>
      <div class="row end" style="margin:0">
        <button type="button" class="btn2" data-cancel>${esc(cancelText)}</button>
        <button type="button" class="btn" data-ok>${esc(confirmText)}</button>
      </div>
    </div>`;

    const finish = (val) => {
      removeEventListener('keydown', onKey);
      o.remove();
      resolve(val);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') finish(false);
    };
    addEventListener('keydown', onKey);

    o.onclick = (e) => {
      if (e.target === o || e.target.closest('[data-cancel]')) finish(false);
      else if (e.target.closest('[data-ok]')) finish(true);
    };

    document.body.append(o);
    o.querySelector('[data-cancel]')?.focus();
  });
}
