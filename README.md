# Flowboard

A responsive flow analytics dashboard built with Apache ECharts. Open `index.html` in a browser or serve this folder with a local web server.

## Upload data

Use a `.csv`, `.xlsx`, or `.xls` file with one source column, one target column, and one or more month/value columns. The dashboard shows **Source**, **Target**, and **Value** selectors on screen. Select a month header such as `Apr`, `May`, or `Jun` in the Value selector to display that month's flows:

| Source | Target | Apr | May | Jun |
| --- | --- | ---: | ---: | ---: |
| Direct sales | North America | 128 | 146 | 197 |

The first worksheet (for Excel files) or the CSV header row is used. Source and target headers can have any names; likely columns are selected automatically and can be changed. Negative and zero values are ignored, as are blank month cells. Month headers can be names such as `Apr`, or include a year such as `Apr 2025`.

Use the **Get sample CSV** button in the dashboard to download an example file. Each chart has PNG and JPG export buttons.

## Files

- `index.html` — dashboard layout and library entry points
- `styles.css` — responsive visual design
- `js/app.js` — upload, header selectors, value filtering, KPIs, and export controls
- `js/charts/sankey.js` — source-to-destination Sankey chart
- `js/charts/monthly-trend.js` — monthly totals chart
- `js/charts/source-breakdown.js` — selected-month source ranking

Apache ECharts and SheetJS are loaded from their public CDNs, so the charts and spreadsheet imports require an internet connection.