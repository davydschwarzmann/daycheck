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
