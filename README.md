# DayCheck

A daily checklist and streak tracker for iPhone, built with Scriptable.
Plan ahead, copy yesterday’s list, and see one square per task on your Home Screen.

## Install

1. Install [Scriptable](https://apps.apple.com/app/id1405459188).
2. Open **DayCheck.scriptable** in Scriptable, import it, and tap Run.
3. Add a Scriptable widget to your Home Screen. Edit the widget and select **DayCheck**.

If import is unavailable, create a script called DayCheck and paste the contents of **DayCheck.js** into it.

## Daily use

Tap **Add a task** to create a task. Tap a task to toggle it, or choose **Edit list** to rename or delete it. Tap the date to open the calendar. Past days are read-only. You can plan future days and check off tasks once their date arrives.

A day counts when every task on a nonempty list is complete. Adding another task or unchecking one reopens the day. An empty or unfinished day breaks the streak at local midnight. The widget shows the streak, completion percentage and task count. Green squares are complete and gray squares are pending, in list order. Tap the widget to open DayCheck. iOS controls refresh timing.

## Privacy and upgrades

The script runs locally without network requests. It keeps the existing Astra filename `Astra63-days.json` in Scriptable's local documents directory. Astra and DayCheck share this file. Close the old script before editing in DayCheck. The .bak file holds the previous valid version. Removing Scriptable can remove both files. Keep personal data out of Git.

## Development

Edit the modules in **src/**, then run these commands from the repository root with Node.js 18 or newer. No packages are required.

```sh
node build.cjs
node tests/check.cjs
```

| Module | Responsibility |
| --- | --- |
| calendar.js | Local date arithmetic, streaks and completion |
| storage.js | Validation, persistence and backup recovery |
| widget.js | Widget layout and progress squares |
| checklist.js | Task editor, day view and calendar |
| main.js | App and widget entry point |

The build generates DayCheck.js and DayCheck.scriptable from the same source. Commit both after rebuilding. Tests use an in-memory filesystem and cover date boundaries, streak rules, backup recovery and package consistency. Check the actual layout and refresh behavior on an iPhone before releasing.
