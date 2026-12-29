# Flowboard

A responsive flow analytics dashboard built with Apache ECharts. Open `index.html` in a browser to explore the demo data, or serve this folder with a local web server.

## Upload data

Use a `.csv`, `.xlsx`, or `.xls` file. The first worksheet (for Excel files) or the CSV header row must contain these column names:

| source | target | value | month |
| --- | --- | ---: | --- |
| Direct sales | North America | 128 | 2025-01 |

Each row is one source-to-target flow. `value` must be a positive number. Month values can use `YYYY-MM` or a recognizable date such as `2025-01-31`. The dashboard groups the selected month in the Sankey map and source chart, and shows totals by month in the trend chart.

Use the **Get sample CSV** button in the dashboard to download an example file. Each chart has PNG and JPG export buttons.

## Files

- `index.html` — dashboard layout and library entry points
- `styles.css` — responsive visual design
- `js/app.js` — upload, validation, month filtering, KPIs, and export controls
- `js/charts/sankey.js` — source-to-destination Sankey chart
- `js/charts/monthly-trend.js` — monthly totals chart
- `js/charts/source-breakdown.js` — selected-month source ranking

Apache ECharts and SheetJS are loaded from their public CDNs, so the charts and spreadsheet imports require an internet connection.