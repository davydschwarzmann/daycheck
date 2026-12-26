// Run from any directory with Node.js. No task files are read or written.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
const bundle = JSON.parse(read('DayCheck.scriptable'))
assert.equal(bundle.name, 'DayCheck')
assert.equal(bundle.script, read('DayCheck.js'))
const files = new Map()
const context = vm.createContext({
  FileManager: {
    local: () => ({
      documentsDirectory: () => '',
      joinPath: (_, file) => file,
      fileExists: file => files.has(file),
      readString: file => files.get(file),
      writeString: (file, value) => files.set(file, value)
    })
  }
})
vm.runInContext(read('src/calendar.js') + '\n' + read('src/storage.js'), context)
const { shift, score, win } = context.calendar()
const done = [{ text: 'Study', done: true }]
const open = [{ text: 'Read', done: false }]
const history = { '2026-12-30': done, '2026-12-31': done, '2027-01-01': open }
assert.equal(shift('2028-02-28', 1), '2028-02-29')
assert.equal(shift('2026-03-29', 1), '2026-03-30')
assert.equal(shift('2026-10-25', 1), '2026-10-26')
assert.equal(win([]), false)
assert.equal(score(history, '2027-01-01').now, 2)
assert.equal(score(history, '2027-01-02').now, 0)
assert.equal(score(history, '2027-01-02').best, 2)
assert.equal(score(history, '2026-12-30').count, 1)
assert.equal(context.progress([]).pct, 0)
assert.equal(context.progress([...done, ...open]).pct, 50)
assert.equal(context.progress([...Array(200).fill(done[0]), ...open]).pct, 99)
assert.equal(context.progress(done).pct, 100)

// Simulate an existing Astra installation and an unreadable primary file.
const original = JSON.stringify(history)
files.set('Astra63-days.json', original)
assert.equal(JSON.stringify(context.loadHistory()), original)
context.save({ ...history, '2027-01-01': done })
assert.equal(files.get('Astra63-days.json.bak'), original)
files.set('Astra63-days.json', '{')
assert.equal(JSON.stringify(context.loadHistory()), original)
files.set('Astra63-days.json.bak', '{')
assert.throws(() => context.loadHistory(), /Could not load/)
console.log('DayCheck checks passed')
