// Variables used by Scriptable.
// icon-color: orange; icon-glyph: fire;

// 1. Calendar and streaks
// Local dates keep late-night tasks on the correct day. Use noon for date
// arithmetic so daylight-saving changes do not shift a day by an hour.
function calendar() {
  const pad = value => String(value).padStart(2, '0')
  const key = d => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
  const date = id => new Date(id + 'T12:00:00')
  const today = () => key(new Date())

  function shift(id, days) {
    const d = date(id)
    d.setDate(d.getDate() + days)
    return key(d)
  }

  function win(tasks) {
    return Boolean(tasks && tasks.length && tasks.every(task => task.done))
  }

  function score(history, current) {
    let last = null
    let run = 0
    let best = 0
    let count = 0

    // ISO date keys sort chronologically. A gap between wins breaks the run.
    for (const id of Object.keys(history).sort()) {
      if (id > current || !win(history[id])) continue
      run = last && shift(last, 1) === id ? run + 1 : 1
      best = Math.max(best, run)
      last = id
      count++
    }

    // Yesterday's streak remains active while today is still in progress.
    const active = last === current || last === shift(current, -1)
    return { best, count, now: active ? run : 0 }
  }

  return { key, date, shift, today, win, score }
}

function progress(tasks) {
  const done = tasks.filter(task => task.done).length
  if (!tasks.length) return { done, pct: 0 }
  // With long lists, rounding alone could show 100% before the last task.
  const pct = done === tasks.length ? 100 : Math.min(99, Math.round(done * 100 / tasks.length))
  return { done, pct }
}

// 2. Local storage
// Keep the original filename so existing users retain tasks and history.
// Each entry maps a YYYY-MM-DD date to ordered { text, done } objects.
const fm = FileManager.local()
const path = fm.joinPath(fm.documentsDirectory(), 'Astra63-days.json')
const backup = path + '.bak'
let data

function read(file) {
  if (!fm.fileExists(file)) return null
  try {
    const history = JSON.parse(fm.readString(file))
    if (!history || typeof history !== 'object' || Array.isArray(history)) return null
    for (const [id, tasks] of Object.entries(history)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(id) || !Array.isArray(tasks)) return null
      if (!tasks.every(t => t && typeof t.text === 'string' && typeof t.done === 'boolean')) return null
    }
    return history
  } catch (error) {
    // Invalid JSON or an unreadable file triggers the backup path.
    return null
  }
}

function loadHistory() {
  const history = read(path) || read(backup)
  if (history) return history
  if (fm.fileExists(path) || fm.fileExists(backup)) {
    throw Error('Could not load your tasks. Your files are unchanged.')
  }
  return {}
}

function save(next) {
  const raw = JSON.stringify(next)
  // Never replace a good backup with a corrupt main file.
  if (read(path)) fm.writeString(backup, fm.readString(path))
  fm.writeString(path, raw)
  if (fm.readString(path) !== raw) throw Error('Could not save your tasks')
  data = next
}

// 3. Home Screen widget
// Fit the largest possible squares into the available rectangle. Keep task
// order stable when a task changes color, even across multiple rows.
function drawGrid(tasks, small, big) {
  const width = small ? 114 : 260
  const height = big ? 126 : small ? 35 : 42
  const maxPitch = big ? 44 : small ? 22 : 30
  const ctx = new DrawContext()
  ctx.size = new Size(width, height)
  ctx.opaque = false
  ctx.respectScreenScale = true

  let pitch = 0
  let columns = 1
  for (let c = 1; c <= tasks.length; c++) {
    const rows = Math.ceil(tasks.length / c)
    const candidate = Math.min(width / c, height / rows, maxPitch)
    if (candidate >= pitch) {
      pitch = candidate
      columns = c
    }
  }

  const gap = pitch * 0.17
  const side = pitch - gap
  tasks.forEach((task, index) => {
    const x = (index % columns) * pitch
    const y = Math.floor(index / columns) * pitch + gap / 2
    const square = new Path()
    square.addRoundedRect(new Rect(x, y, side, side), side * 0.21, side * 0.21)
    ctx.addPath(square)
    ctx.setFillColor(new Color(task.done ? '48DE96' : '555F70'))
    ctx.fillPath()
  })
  return { image: ctx.getImage(), width, height }
}

function widget() {
  const { today, score, shift } = calendar()
  const current = today()
  const tasks = data[current] || []
  const { done, pct } = progress(tasks)
  const small = config.widgetFamily === 'small' || !config.widgetFamily
  const big = ['large', 'extraLarge'].includes(config.widgetFamily)
  const w = new ListWidget()
  w.backgroundColor = new Color('191C22')
  w.setPadding(12, 12, 12, 12)
  w.url = 'scriptable:///run?scriptName=' + encodeURIComponent(Script.name())

  // iOS decides when to refresh. Request a refresh soon after midnight.
  const midnight = new Date(shift(current, 1) + 'T00:00:02')
  w.refreshAfterDate = new Date(Math.min(Date.now() + 300000, midnight.getTime()))

  function line(parent, text, size, color) {
    const label = parent.addText(text)
    label.font = Font.boldSystemFont(size)
    label.textColor = new Color(color)
    label.lineLimit = 1
    label.minimumScaleFactor = 0.56
  }

  const header = w.addStack()
  header.centerAlignContent()
  const streak = score(data, current).now
  line(header, '🔥 ' + streak + (small ? '' : ' day streak'), small ? 15 : 16, 'FFAC73')
  header.addSpacer()
  line(header, small ? 'TODAY' : 'DAYCHECK   /   TODAY', 10, 'C2C8D1')
  w.addSpacer()

  const stats = w.addStack()
  stats.centerAlignContent()
  line(stats, pct + '%', small ? 28 : big ? 48 : 32, pct === 100 ? '58E3A0' : 'FFFFFF')
  stats.addSpacer()
  line(stats, done + '/' + tasks.length + (small ? '' : ' done'), small ? 13 : 16, 'C2C8D1')
  w.addSpacer()

  if (tasks.length) {
    const grid = drawGrid(tasks, small, big)
    const img = w.addImage(grid.image)
    img.imageSize = new Size(grid.width, grid.height)
    img.leftAlignImage()
  } else {
    line(w, '+ Add a task', small ? 14 : 17, 'FFAC73')
  }
  if (big) {
    w.addSpacer()
    const status = pct === 100 ? 'All done!' : (tasks.length - done) + ' remaining'
    line(w, tasks.length ? status : 'Plan your day', 15, 'C2C8D1')
  }
  Script.setWidget(w)
}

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

// 5. Scriptable entry point
// Widgets only read data. All edits happen in the checklist.
try {
  data = loadHistory()
  if (config.runsInWidget) widget()
  else await runDayCheck()
} catch (error) {
  if (config.runsInWidget) throw error
  await notice('DayCheck', error)
}
Script.complete()
