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
