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
