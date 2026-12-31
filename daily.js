// Feature 1: the daily log.
(() => {
  const { h, today, addDays, niceDate, field, toast } = App;
  let picked = '';   // a date you chose; empty means "today"
  let selected = ''; // the date shown in the form
  let draft = null;  // what's in the form
  let unsaved = false;

  // Remember typed values, and keep them on the same date even past midnight.
  function type(key, value) {
    draft[key] = value;
    unsaved = true;
    picked = selected;
  }
  function clear() { unsaved = false; draft = null; }

  // Days in a row, counting back from today (or yesterday, if today isn't logged yet).
  function streak(days) {
    let day = today();
    if (!days.has(day)) day = addDays(day, -1);
    let count = 0;
    while (days.has(day)) { count++; day = addDays(day, -1); }
    return count;
  }

  // Totals for this week, Monday up to today.
  function week(logs) {
    const [y, m, d] = today().split('-').map(Number);
    const monday = addDays(today(), -((new Date(y, m - 1, d).getDay() + 6) % 7));
    const days = logs.filter(log => log.date >= monday && log.date <= today());
    const sum = key => days.reduce((total, log) => total + log[key], 0);
    const made = sum('callsMade');
    const rate = made ? Math.round(sum('callsAnswered') / made * 100) + '%' : '–';
    const stat = (value, label) => h('div', { className: 'stat' }, h('b', {}, String(value)), h('span', {}, label));
    return [
      h('h2', {}, `This week (since ${niceDate(monday)})`),
      h('div', { className: 'stats', id: 'week' }, stat(made, 'calls'), stat(rate, 'answer rate'), stat(sum('yeses'), 'yeses')),
    ];
  }

  function stepper(label, key) {
    const input = h('input', {
      type: 'number', inputMode: 'numeric', min: '0', step: '1', placeholder: '0',
      value: draft[key], 'aria-label': label,
      oninput: e => type(key, e.target.value),
    });
    const bump = n => {
      input.value = String(Math.max(0, (Number(input.value) || 0) + n));
      type(key, input.value);
    };
    return h('div', {},
      h('label', {}, label),
      h('div', { className: 'stepper' },
        h('button', { type: 'button', 'aria-label': 'One less: ' + label, onclick: () => bump(-1) }, '−'),
        input,
        h('button', { type: 'button', 'aria-label': 'One more: ' + label, onclick: () => bump(1) }, '+')));
  }

  function choose(day) {
    picked = day === today() ? '' : day;
    clear();
    App.render();
  }

  function render(root) {
    const logs = Store.data.daily;
    selected = picked || today();
    const saved = logs.find(d => d.date === selected);
    if (!unsaved) {
      draft = {};
      for (const key of ['callsMade', 'callsAnswered', 'yeses', 'learned']) {
        draft[key] = saved ? String(saved[key]) : '';
      }
    }

    const month = today().slice(0, 7);
    const inMonth = logs.filter(d => d.date.startsWith(month) && d.date <= today()).length;

    const form = h('form', {
      onsubmit: e => {
        e.preventDefault();
        const entry = {
          date: selected,
          callsMade: Number(draft.callsMade) || 0,
          callsAnswered: Number(draft.callsAnswered) || 0,
          yeses: Number(draft.yeses) || 0,
          learned: draft.learned.trim(),
        };
        if (entry.callsAnswered > entry.callsMade) {
          alert("Calls answered can't be more than calls made.");
          return;
        }
        const ok = Store.update(data => {
          data.daily = data.daily.filter(d => d.date !== selected).concat(entry);
        });
        if (ok) { clear(); App.render(); toast('Day saved'); }
      },
    },
      field('Date', h('input', {
        type: 'date', value: selected, max: today(), required: true,
        onchange: e => { if (e.target.value) choose(e.target.value); },
      })),
      stepper('Calls made', 'callsMade'),
      stepper('Calls answered', 'callsAnswered'),
      stepper('Yeses', 'yeses'),
      field('What I learned', h('input', {
        type: 'text', maxLength: 200, value: draft.learned,
        placeholder: 'One line', oninput: e => type('learned', e.target.value),
      })),
      h('button', { type: 'submit', className: 'primary wide' }, saved ? 'Update this day' : 'Save this day'),
      saved && h('div', { className: 'row' }, h('button', {
        type: 'button', className: 'danger',
        onclick: () => {
          if (!confirm(`Delete the log for ${niceDate(selected)}?`)) return;
          if (Store.update(data => { data.daily = data.daily.filter(d => d.date !== selected); })) {
            clear(); App.render(); toast('Deleted');
          }
        },
      }, 'Delete this day')));

    const history = [...logs].sort((a, b) => b.date.localeCompare(a.date));

    root.replaceChildren(
      h('div', { className: 'stats' },
        h('div', { className: 'stat' }, h('b', {}, String(streak(new Set(logs.map(d => d.date))))), h('span', {}, 'day streak')),
        h('div', { className: 'stat' }, h('b', {}, String(inMonth)), h('span', {}, 'days logged this month'))),
      ...week(logs),
      form,
      h('h2', {}, 'History'),
      ...(history.length ? history.map(d => h('button', {
        type: 'button', className: 'card',
        onclick: () => { choose(d.date); scrollTo(0, 0); },
      },
        h('span', { className: 'top' }, niceDate(d.date)),
        h('span', { className: 'sub' }, `${d.callsMade} made · ${d.callsAnswered} answered · ${d.yeses} yes`),
        d.learned && h('span', { className: 'sub' }, d.learned)))
        : [h('p', { className: 'muted' }, 'No days logged yet.')]));
  }

  App.screens.daily = { title: 'Daily log', render, reset: () => { picked = ''; clear(); } };
})();
