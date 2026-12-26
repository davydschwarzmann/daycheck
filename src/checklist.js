// 4. Checklist, calendar navigation and task editor
async function notice(title, message) {
  const alert = new Alert()
  alert.title = title
  alert.message = String(message)
  alert.addAction('OK')
  await alert.presentAlert()
}

async function runDayCheck() {
  const { today, date, key, shift, score, win } = calendar()
  const table = new UITable()
  table.showSeparators = true
  const orange = new Color('F97835')
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  const label = id => weekdays[date(id).getDay()] + ' · ' + id.split('-').reverse().join('.')
  let day = today()
  let month = null
  let editing = false
  let busy = false

  // Keep the table open during taps. Ignore repeat taps while a dialog is open.
  function row(title, subtitle, action, accent = false, height = 60) {
    const entry = new UITableRow()
    entry.height = height
    entry.dismissOnSelect = false
    const cell = subtitle ? entry.addText(title, subtitle) : entry.addText(title)
    cell.titleFont = Font.boldSystemFont(accent ? 19 : 16)
    if (accent) cell.titleColor = orange
    if (action) entry.onSelect = async () => {
      if (busy) return
      busy = true
      try {
        await action()
        render()
        table.reload()
      } catch (error) {
        await notice('DayCheck · Error', error)
      } finally {
        busy = false
      }
    }
    table.addRow(entry)
  }

  function select(id) {
    day = id
    month = null
    editing = false
  }

  // Check again after dialogs in case midnight passed. Apply edits to a copy
  // so a failed write cannot leave unsaved changes on screen.
  function commit(change) {
    if (day < today()) return select(today())
    const next = JSON.parse(JSON.stringify(data))
    const list = next[day] || []
    change(list)
    if (list.length) next[day] = list
    else delete next[day]
    save(next)
    if (!list.length) editing = false
  }

  async function edit(index) {
    const item = index === undefined ? null : data[day][index]
    const alert = new Alert()
    alert.title = item ? 'Edit task' : 'New task'
    alert.message = label(day)
    alert.addTextField('What needs doing?', item ? item.text : '')
    alert.addAction(item ? 'Save' : 'Add')
    if (item) alert.addDestructiveAction('Delete')
    alert.addCancelAction('Cancel')
    const choice = await alert.presentAlert()
    if (choice === 1 && item) {
      const confirm = new Alert()
      confirm.title = 'Delete task?'
      confirm.message = item.text
      confirm.addDestructiveAction('Delete')
      confirm.addCancelAction('Cancel')
      if (await confirm.presentAlert() === 0) commit(list => list.splice(index, 1))
    } else if (choice === 0) {
      const text = alert.textFieldValue(0).trim()
      if (!text) return
      commit(list => {
        if (item) list[index].text = text
        else list.push({ text, done: false })
      })
    }
  }

  function moveMonth(offset) {
    const d = date(month)
    d.setMonth(d.getMonth() + offset)
    month = key(d)
  }

  function renderMonth(current) {
    row('‹  Back to today', 'Today · ' + label(current), () => select(today()), true)
    row(months[date(month).getMonth()] + ' ' + month.slice(0, 4), 'Choose a day', null, true)
    row('‹  Previous month', '', () => moveMonth(-1), false, 44)
    row('Next month  ›', '', () => moveMonth(1), false, 44)
    for (let id = month; id.slice(0, 7) === month.slice(0, 7); id = shift(id, 1)) {
      const list = data[id] || []
      const title = (win(list) ? '🔥  ' : '') + label(id) + (id === current ? '  ·  Today' : '')
      const subtitle = list.length ? 'Completed ' + progress(list).done + ' of ' + list.length : ''
      row(title, subtitle, () => select(id), id === current, 52)
    }
  }

  function renderDay(current) {
    const stats = score(data, current)
    const tasks = data[day] || []
    const { done, pct } = progress(tasks)
    const summary = 'Best · ' + stats.best + '     Days completed · ' + stats.count
    row('🔥  Streak · ' + stats.now, summary, null, true, 74)
    row((day === current ? 'Today  ·  ' : '') + label(day), 'Open calendar  ›', () => {
      month = day.slice(0, 7) + '-01'
    })
    if (day !== current) row('Back to today', '', () => select(today()), false, 46)
    if (day >= current) {
      const status = win(tasks) ? 'All done!' : done + ' of ' + tasks.length + ' done  ·  ' + pct + '%'
      row('＋  Add a task', status, () => edit(), true, 68)
    }
    if (day === current && tasks.length) {
      const hint = editing ? 'Tap a task to edit or delete it' : 'Tap a task to check it off'
      row(editing ? 'Done  ✓' : 'Edit list', hint, () => { editing = !editing })
    }
    if (day > current && tasks.length) row('Upcoming tasks', 'Tap a task to edit it', null)

    // Past days are read-only. Future tasks can be planned but not checked off.
    tasks.forEach((item, index) => {
      const title = (item.done ? '🟩  ' : '⬜️  ') + item.text
      const height = Math.max(58, 28 + 22 * Math.ceil(item.text.length / 26))
      row(title, '', day < current ? null : () => {
        if (day < today()) return select(today())
        if (day !== today() || editing) return edit(index)
        commit(list => { list[index].done = !list[index].done })
      }, false, height)
    })

    if (!tasks.length) {
      const previous = data[shift(day, -1)]
      if (day >= current && previous && previous.length) {
        row("Copy previous day's tasks", 'Start with all tasks unchecked', () => {
          commit(list => previous.forEach(task => list.push({ text: task.text, done: false })))
        })
      }
      row(day < current ? 'No tasks that day' : 'No tasks yet',
          'Finish all tasks by midnight to earn a streak day.', null, false, 74)
    }
  }

  function render() {
    table.removeAllRows()
    if (month) renderMonth(today())
    else renderDay(today())
  }

  render()
  await table.present(false)
}
