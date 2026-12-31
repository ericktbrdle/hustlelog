// Tabs, shared helpers, and the backup panel.
const App = (() => {
  const screens = {}; // each feature registers { title, render }
  let current = 'daily';

  // Builds an HTML element. Text is always added as plain text, never as HTML.
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else if (key in el && key !== 'list') el[key] = value;
      else el.setAttribute(key, value);
    }
    el.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
    return el;
  }

  // Dates are stored as "YYYY-MM-DD" in your local time zone.
  const toDay = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')].join('-');
  const today = () => toDay(new Date());
  const addDays = (day, n) => {
    const [y, m, d] = day.split('-').map(Number);
    return toDay(new Date(y, m - 1, d + n));
  };
  const niceDate = day => {
    if (!day) return 'no date';
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined,
      { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const money = n => '$' + n.toLocaleString('en-US',
    { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

  const field = (label, input) => h('label', {}, label, input);

  let toastTimer;
  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // The slide-up panel used for adding and editing.
  const sheet = () => document.getElementById('sheet');
  const closeSheet = () => sheet().close();
  function openSheet(title, ...content) {
    sheet().replaceChildren(h('h2', {}, title), ...content);
    sheet().showModal();
    sheet().scrollTop = 0;
  }

  // A form with Save and Cancel, plus Delete when editing something.
  function openForm(title, fields, onSave, onDelete) {
    const form = h('form', {
      onsubmit: e => {
        e.preventDefault();
        if (onSave() !== false) { closeSheet(); render(); toast('Saved'); }
      },
    },
      ...fields,
      h('div', { className: 'row' },
        h('button', { type: 'button', onclick: closeSheet }, 'Cancel'),
        h('button', { type: 'submit', className: 'primary' }, 'Save')),
      onDelete && h('div', { className: 'row' },
        h('button', {
          type: 'button', className: 'danger',
          onclick: () => {
            if (confirm('Delete this for good?') && onDelete() !== false) {
              closeSheet(); render(); toast('Deleted');
            }
          },
        }, 'Delete')));
    openSheet(title, form);
  }

  // Backup reminder. The date of the last backup is kept apart from your data.
  const BACKUP_KEY = 'hustle-log-last-backup'; // day of the last JSON export or import
  const SINCE_KEY = 'hustle-log-first-used';   // used until there's been a backup
  const REMIND_AFTER = 7; // days

  function remember(key, day) {
    try { localStorage.setItem(key, day); } catch (err) { /* storage blocked */ }
  }

  function updateReminder() {
    const banner = document.getElementById('reminder');
    const hasData = Object.values(Store.data).some(list => list.length);
    const backup = localStorage.getItem(BACKUP_KEY);
    let since = backup || localStorage.getItem(SINCE_KEY);
    if (hasData && !since) remember(SINCE_KEY, since = today());
    banner.hidden = !(hasData && since <= addDays(today(), -REMIND_AFTER));
    banner.textContent = (backup ? `Last backup: ${niceDate(backup)}.` : 'No backup yet.') + ' Tap to back up.';
  }

  function backedUp() {
    remember(BACKUP_KEY, today());
    updateReminder();
  }

  function download(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = h('a', { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    file.text().then(fileText => {
      let next;
      try {
        next = Store.parseBackup(fileText);
      } catch (err) {
        alert("That file isn't a Hustle Log backup. Nothing was changed.");
        return;
      }
      const summary = `${next.daily.length} daily logs, ${next.prospects.length} prospects, ` +
        `${next.decisions.length} decisions`;
      if (!confirm(`Replace everything in the app with this backup (${summary})?`)) return;
      if (Store.replaceAll(next)) { closeSheet(); backedUp(); reset(); toast('Backup imported'); }
    });
  }

  function openBackup() {
    const picker = h('input', { type: 'file', accept: '.json,application/json', onchange: importFile, hidden: true });
    openSheet('Backup',
      h('p', { className: 'muted' }, 'Your data lives only in this browser. Export often and keep the file somewhere safe.'),
      h('div', { className: 'stack' },
        h('button', {
          type: 'button', className: 'primary wide',
          onclick: () => {
            download(`hustle-log-backup-${today()}.json`, Store.exportJSON(), 'application/json');
            backedUp();
          },
        }, 'Export all data (JSON)'),
        h('button', {
          type: 'button', className: 'wide',
          onclick: () => download(`outreach-${today()}.csv`, '\ufeff' + Store.prospectsCSV(), 'text/csv'),
        }, 'Export outreach (CSV)'),
        h('button', { type: 'button', className: 'wide', onclick: () => picker.click() }, 'Import backup (JSON)'),
        picker,
        h('button', { type: 'button', className: 'wide', onclick: closeSheet }, 'Close')));
  }

  function render() {
    const screen = screens[current];
    document.getElementById('title').textContent = screen.title;
    for (const name of Object.keys(screens)) {
      document.getElementById('screen-' + name).hidden = name !== current;
    }
    for (const button of document.querySelectorAll('nav button')) {
      button.classList.toggle('active', button.dataset.tab === current);
    }
    screen.render(document.getElementById('screen-' + current));
    updateReminder();
  }

  // Redraws every screen from scratch, for when all the data has changed.
  function reset() {
    for (const screen of Object.values(screens)) screen.reset?.();
    render();
  }

  function start() {
    const problem = Store.load();
    for (const button of document.querySelectorAll('nav button')) {
      button.addEventListener('click', () => { current = button.dataset.tab; render(); scrollTo(0, 0); });
    }
    document.getElementById('backup-btn').addEventListener('click', openBackup);
    document.getElementById('reminder').addEventListener('click', openBackup);
    render();
    if (problem) alert(problem);

    // If the app stays open past midnight, or is open in two tabs, stay up to date.
    let day = today();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && day !== today()) { day = today(); render(); }
    });
    addEventListener('storage', () => { Store.load(); render(); });

    // Ask the browser not to clear our data when the device runs low on space.
    navigator.storage?.persist?.().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  return { screens, h, today, addDays, niceDate, money, field, toast, openForm, render, start };
})();
