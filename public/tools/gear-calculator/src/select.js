// Replaces a native <select> with a styled, accessible dropdown.
// The native <select> stays in the DOM (visually hidden) as the source of truth, so existing
// `value` reads and `change` listeners keep working.

let uid = 0;

export function enhanceSelect(select, labelId) {
  const id = `dd${++uid}`;
  const wrap = document.createElement('div');
  wrap.className = 'dd';
  select.after(wrap);
  wrap.append(select);
  select.classList.add('dd-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dd-btn';
  button.id = `${id}-btn`;
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', `${id}-list`);
  if (labelId) button.setAttribute('aria-labelledby', `${labelId} ${button.id}`);
  button.innerHTML =
    '<span class="dd-value"></span>' +
    '<svg class="dd-chevron" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">' +
    '<path d="M2 4.25 6 8l4-3.75" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  const list = document.createElement('ul');
  list.className = 'dd-list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  list.hidden = true;

  wrap.append(button, list);

  let open = false;
  let active = select.selectedIndex;
  let typed = '';
  let typedTimer;

  const options = () => [...select.options];

  function build() {
    list.innerHTML = '';
    options().forEach((o, i) => {
      const li = document.createElement('li');
      li.id = `${id}-o${i}`;
      li.setAttribute('role', 'option');
      li.textContent = o.textContent;
      li.dataset.index = i;
      list.append(li);
    });
    sync();
  }

  function sync() {
    const sel = select.selectedIndex;
    button.querySelector('.dd-value').textContent = options()[sel]?.textContent ?? '';
    [...list.children].forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === sel));
      li.classList.toggle('active', open && i === active);
    });
    if (open) button.setAttribute('aria-activedescendant', `${id}-o${active}`);
    else button.removeAttribute('aria-activedescendant');
  }

  function place() {
    const r = button.getBoundingClientRect();
    const below = innerHeight - r.bottom - 8;
    const above = r.top - 8;
    const want = Math.min(list.scrollHeight, 280);
    const up = below < want && above > below;
    wrap.classList.toggle('up', up);
    list.style.maxHeight = Math.max(96, Math.min(280, up ? above : below)) + 'px';
  }

  function show() {
    if (open) return;
    open = true;
    active = select.selectedIndex;
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    wrap.classList.add('open');
    place();
    sync();
    list.children[active]?.scrollIntoView({ block: 'nearest' });
  }

  function hide() {
    if (!open) return;
    open = false;
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    wrap.classList.remove('open', 'up');
    sync();
  }

  function choose(i) {
    if (i !== select.selectedIndex) {
      select.selectedIndex = i;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    hide();
    sync();
    button.focus();
  }

  function move(i) {
    const n = options().length;
    active = Math.max(0, Math.min(n - 1, i));
    sync();
    list.children[active]?.scrollIntoView({ block: 'nearest' });
  }

  button.addEventListener('click', () => (open ? hide() : show()));

  button.addEventListener('keydown', (e) => {
    const n = options().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) show();
      else move(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Home' || e.key === 'End') {
      if (!open) return;
      e.preventDefault();
      move(e.key === 'Home' ? 0 : n - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open) choose(active);
      else show();
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        hide();
      }
    } else if (e.key === 'Tab') {
      hide();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Type-ahead: jump to the first option that starts with what was typed.
      typed += e.key.toLowerCase();
      clearTimeout(typedTimer);
      typedTimer = setTimeout(() => (typed = ''), 600);
      const hit = options().findIndex((o) => o.textContent.trim().toLowerCase().startsWith(typed));
      if (hit >= 0) {
        if (!open) show();
        move(hit);
      }
    }
  });

  list.addEventListener('pointerdown', (e) => e.preventDefault()); // keep focus on the button
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) choose(+li.dataset.index);
  });
  list.addEventListener('pointermove', (e) => {
    const li = e.target.closest('li');
    if (li && +li.dataset.index !== active) {
      active = +li.dataset.index;
      sync();
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (open && !wrap.contains(e.target)) hide();
  });
  addEventListener('blur', hide);
  addEventListener('resize', () => open && place());

  select.addEventListener('change', sync);
  build();
}
