// Feature 3: the decision log.
(() => {
  const { h, today, niceDate, money, field, openForm } = App;

  const amount = (value, extra = {}) => h('input', {
    type: 'number', inputMode: 'decimal', min: '0', step: '0.01', placeholder: '0.00',
    value: value ?? '', ...extra,
  });

  function save(entry) {
    return Store.update(data => {
      const i = data.decisions.findIndex(x => x.id === entry.id);
      if (i < 0) data.decisions.push(entry); else data.decisions[i] = entry;
    });
  }

  const remove = id => () => Store.update(data => {
    data.decisions = data.decisions.filter(x => x.id !== id);
  });

  // The details of a bet or purchase (new or existing).
  function edit(decision) {
    const d = decision || { date: today(), status: 'open' };
    const closed = d.status === 'closed';
    const date = h('input', { type: 'date', value: d.date, required: true });
    const spent = amount(d.amountSpent, { required: true });
    const expectation = h('textarea', { value: d.expectation || '', required: true });
    const stopLoss = amount(decision ? d.stopLoss : '', { required: true });
    const checkBack = h('input', { type: 'date', value: d.checkBackDate || '', required: true });
    const result = closed && h('textarea', { value: d.result, required: true });
    const returned = closed && amount(d.amountReturned, { required: true });

    openForm(decision ? 'Edit decision' : 'New decision', [
      field('Date', date),
      field('Amount spent ($)', spent),
      field('What I expect', expectation),
      field('Stop-loss: the most I will lose ($)', stopLoss),
      field('Check-back date', checkBack),
      closed && field('What happened', result),
      closed && field('Amount returned ($)', returned),
      closed && h('button', {
        type: 'button', className: 'small wide',
        onclick: () => {
          if (!confirm('Reopen this decision? Its result and amount returned will be removed.')) return;
          if (save({ ...d, status: 'open', result: '', amountReturned: 0, closedDate: '' })) {
            document.getElementById('sheet').close(); App.render(); App.toast('Reopened');
          }
        },
      }, 'Reopen'),
    ], () => save({
      ...d,
      id: d.id || Store.newId(),
      date: date.value,
      amountSpent: Number(spent.value),
      expectation: expectation.value.trim(),
      stopLoss: Number(stopLoss.value),
      checkBackDate: checkBack.value,
      result: closed ? result.value.trim() : '',
      amountReturned: closed ? Number(returned.value) : 0,
      closedDate: d.closedDate || '',
    }), decision && remove(d.id));
  }

  // Record what happened and close the decision.
  function close(d) {
    const result = h('textarea', { required: true });
    const returned = amount('', { required: true });
    openForm('Close out', [
      h('p', { className: 'muted' }, `Spent ${money(d.amountSpent)}. Expected: ${d.expectation}`),
      field('What happened', result),
      field('Amount returned ($), 0 if nothing', returned),
    ], () => save({
      ...d, status: 'closed', result: result.value.trim(),
      amountReturned: Number(returned.value), closedDate: today(),
    }));
  }

  function card(d) {
    const open = d.status === 'open';
    const due = open && d.checkBackDate && d.checkBackDate <= today();
    const body = h('button', { type: 'button', className: due ? 'card due' : 'card', onclick: () => edit(d) },
      h('span', { className: 'top' }, h('span', {}, money(d.amountSpent)), h('span', { className: 'muted' }, niceDate(d.date))),
      h('span', { className: 'sub' }, 'Expect: ' + d.expectation),
      h('span', { className: 'sub' }, 'Stop-loss: ' + money(d.stopLoss)),
      open
        ? h('span', { className: due ? 'sub warn' : 'sub' },
            (due ? 'Time to check back: ' : 'Check back: ') + niceDate(d.checkBackDate))
        : [h('span', { className: 'sub' }, 'Result: ' + d.result),
           h('span', { className: 'sub badge' }, 'Returned ' + money(d.amountReturned))]);
    if (!open) return body;
    return h('div', {}, body,
      h('button', { type: 'button', className: 'small wide', style: 'margin-bottom:16px', onclick: () => close(d) }, 'Close out'));
  }

  function render(root) {
    const all = Store.data.decisions;
    // Adding in cents avoids results like 0.1 + 0.2 = 0.30000000000000004.
    const total = key => all.reduce((sum, d) => sum + Math.round(d[key] * 100), 0) / 100;
    const open = all.filter(d => d.status === 'open')
      .sort((a, b) => a.checkBackDate.localeCompare(b.checkBackDate));
    const closed = all.filter(d => d.status === 'closed')
      .sort((a, b) => b.closedDate.localeCompare(a.closedDate));

    root.replaceChildren(
      h('div', { className: 'stats' },
        h('div', { className: 'stat' }, h('b', {}, money(total('amountSpent'))), h('span', {}, 'total spent')),
        h('div', { className: 'stat' }, h('b', {}, money(total('amountReturned'))), h('span', {}, 'total returned'))),
      h('button', { type: 'button', className: 'primary wide', onclick: () => edit() }, '+ Add decision'),
      h('h2', {}, `Open (${open.length})`),
      ...(open.length ? open.map(card) : [h('p', { className: 'muted' }, 'No open decisions.')]),
      h('h2', {}, `Closed (${closed.length})`),
      ...(closed.length ? closed.map(card) : [h('p', { className: 'muted' }, 'Nothing closed yet.')]));
  }

  App.screens.decisions = { title: 'Decisions', render };
})();
