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
