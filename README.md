# BAPEX DESK

[Open the dashboard](https://saifur43.github.io/BAPEX-DESK/) · [Update history](https://github.com/Saifur43/BAPEX-DESK/actions/workflows/pages.yml)

Independent production dashboard based on [Petrobangla Section I](https://petrobangla.org.bd/pages/reports). The PDFs are read to check report dates, field output, operator totals, national totals and wells. National domestic gas excludes imported R-LNG. BGFCL, SGFL and BAPEX use the report subtotals where available. Individual fields may differ slightly when summed because of rounding.

## Daily updates

The scheduled workflow checks Petrobangla at 09:17, 13:17 and 18:17 Bangladesh time. GitHub may delay scheduled runs. Use **Actions → BAPEX DESK → Run workflow** for an extra check. Pushing code rebuilds the site from the last verified archive.

GitHub Pages serves a public archive, including a downloadable SQLite database. Keep local imports, private files and credentials out of the repository. GitHub may pause schedules after 60 days of repository inactivity.

Only reports successfully verified by the automated collector are published. Manual browser imports stay in that browser and are excluded from the published backup. Export them to CSV for an independent copy. The workflow needs access to the source site and PDF storage from its runner. A changed format or an unreachable source may block automatic updates. Rerun after resolving the failure.

Manual workflow runs also reprocess the latest archived PDF and compare every field with the saved record. The collector supplies the public Sectigo DV R36 intermediate certificate to Node because the reports host can omit it. TLS verification remains enabled.

## Data

- reports contains the published total, domestic gas, R-LNG and source URL for each report date.
- production has a unique row per date and gas field.
- published_daily uses operator subtotals where printed. operator_daily sums the individual field values.
- reconciliation compares rounded field values with daily domestic gas and well totals.
- Declines compares consecutive groups of available reports and ranks gas changes in MMCFD. The percentage alert threshold is adjustable. A flag prompts investigation and does not identify a physical cause.
