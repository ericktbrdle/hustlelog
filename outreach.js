// Feature 2: the outreach tracker.
(() => {
  const { h, today, niceDate, field, openForm } = App;
  let filter = 'All';

  function edit(prospect) {
    const p = prospect || { dateContacted: today(), outcome: Store.OUTCOMES[0] };
    const input = (type, key, extra = {}) => h('input', { type, value: p[key] || '', ...extra });
    const name = input('text', 'name', { required: true, pattern: '.*\\S.*', autocomplete: 'off' });
    const contact = input('text', 'contact', { autocomplete: 'off', autocapitalize: 'none' });
    const contacted = input('date', 'dateContacted');
    const outcome = h('select', {}, Store.OUTCOMES.map(o => h('option', { value: o }, o)));
    outcome.value = p.outcome;
    const objection = input('text', 'objection');
    const notes = h('textarea', { value: p.notes || '' });
    const followUp = input('date', 'followUpDate');

    openForm(prospect ? 'Edit prospect' : 'New prospect', [
      field('Name', name),
      field('Phone or email', contact),
      field('Date contacted', contacted),
      field('Outcome', outcome),
      field('Objection given', objection),
      field('Notes', notes),
      field('Next follow-up date', followUp),
      p.followUpDate && h('button', {
        type: 'button', className: 'small wide',
        onclick: () => { followUp.value = ''; },
      }, 'Clear follow-up date'),
    ], () => {
      const entry = {
        id: prospect ? prospect.id : Store.newId(),
        name: name.value.trim(),
        contact: contact.value.trim(),
        dateContacted: contacted.value,
        outcome: outcome.value,
        objection: objection.value.trim(),
        notes: notes.value.trim(),
        followUpDate: followUp.value,
      };
      return Store.update(data => {
        const i = data.prospects.findIndex(x => x.id === entry.id);
        if (i < 0) data.prospects.push(entry); else data.prospects[i] = entry;
      });
    }, prospect && (() => Store.update(data => {
      data.prospects = data.prospects.filter(x => x.id !== prospect.id);
    })));
  }

  // A Call or Email button, if the contact looks like a phone number or email.
  function contactLink(contact) {
    let href = '';
    let label = '';
    if (/^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/.test(contact)) {
      href = 'mailto:' + contact;
      label = 'Email';
    } else if (/^\+?[\d\s().-]+$/.test(contact) && contact.replace(/\D/g, '').length >= 7) {
      href = 'tel:' + contact.replace(/[^\d+]/g, '');
      label = 'Call';
    }
    return href && h('a', { href, className: 'action' }, `${label} ${contact}`);
  }

  function card(p) {
    const due = p.followUpDate && p.followUpDate <= today();
    const overdue = due && p.followUpDate < today();
    const details = h('button', { type: 'button', className: due ? 'card due' : 'card', onclick: () => edit(p) },
      h('span', { className: 'top' }, h('span', {}, p.name), h('span', { className: 'badge' }, p.outcome)),
      p.contact && h('span', { className: 'sub' }, p.contact),
      p.objection && h('span', { className: 'sub' }, 'Objection: ' + p.objection),
      p.followUpDate && h('span', { className: due ? 'sub warn' : 'sub' },
        (overdue ? 'Overdue: ' : 'Follow up: ') + niceDate(p.followUpDate)));
    return h('div', { className: 'prospect' }, details, contactLink(p.contact));
  }

  function render(root) {
    const all = Store.data.prospects;
    const due = all.filter(p => p.followUpDate && p.followUpDate <= today())
      .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
    const shown = all.filter(p => filter === 'All' || p.outcome === filter)
      .sort((a, b) => b.dateContacted.localeCompare(a.dateContacted));

    const select = h('select', {
      onchange: e => { filter = e.target.value; App.render(); },
    }, ['All', ...Store.OUTCOMES].map(o => h('option', { value: o }, o)));
    select.value = filter;

    root.replaceChildren(
      h('h2', {}, `Follow up today (${due.length})`),
      ...(due.length ? due.map(card) : [h('p', { className: 'muted' }, 'Nothing due. Nice.')]),
      h('button', { type: 'button', className: 'primary wide', onclick: () => edit() }, '+ Add prospect'),
      h('h2', {}, `All prospects (${shown.length})`),
      field('Filter by outcome', select),
      ...(shown.length ? shown.map(card)
        : [h('p', { className: 'muted' }, all.length ? 'No prospects with that outcome.' : 'No prospects yet.')]));
  }

  App.screens.outreach = { title: 'Outreach', render, reset: () => { filter = 'All'; } };
})();
