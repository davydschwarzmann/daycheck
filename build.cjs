// Combine the modules into the single script that Scriptable imports.
const fs = require('node:fs')
const path = require('node:path')
const modules = ['calendar', 'storage', 'widget', 'checklist', 'main']
const header = '// Variables used by Scriptable.\n// icon-color: orange; icon-glyph: fire;'
const read = name => fs.readFileSync(path.join(__dirname, 'src', name + '.js'), 'utf8').trim()
const script = [header, ...modules.map(read)].join('\n\n') + '\n'
const bundle = {
  name: 'DayCheck',
  icon: { color: 'orange', glyph: 'fire' },
  always_run_in_app: false,
  share_sheet_inputs: [],
  script
}
fs.writeFileSync(path.join(__dirname, 'DayCheck.js'), script)
fs.writeFileSync(path.join(__dirname, 'DayCheck.scriptable'), JSON.stringify(bundle, null, 2) + '\n')
