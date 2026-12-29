(function () {
  const demoRows = [
    { source: "Direct sales", target: "North America", value: 128, month: "2025-01" },
    { source: "Direct sales", target: "Europe", value: 84, month: "2025-01" },
    { source: "Partner network", target: "North America", value: 96, month: "2025-01" },
    { source: "Partner network", target: "Asia Pacific", value: 64, month: "2025-01" },
    { source: "Online store", target: "Europe", value: 112, month: "2025-01" },
    { source: "Online store", target: "Asia Pacific", value: 78, month: "2025-01" },
    { source: "Enterprise", target: "North America", value: 142, month: "2025-01" },
    { source: "Enterprise", target: "Europe", value: 91, month: "2025-01" },
    { source: "Direct sales", target: "North America", value: 146, month: "2025-02" },
    { source: "Direct sales", target: "Europe", value: 91, month: "2025-02" },
    { source: "Partner network", target: "North America", value: 107, month: "2025-02" },
    { source: "Partner network", target: "Asia Pacific", value: 81, month: "2025-02" },
    { source: "Online store", target: "Europe", value: 126, month: "2025-02" },
    { source: "Online store", target: "Asia Pacific", value: 90, month: "2025-02" },
    { source: "Enterprise", target: "North America", value: 158, month: "2025-02" },
    { source: "Enterprise", target: "Europe", value: 105, month: "2025-02" },
    { source: "Direct sales", target: "North America", value: 153, month: "2025-03" },
    { source: "Direct sales", target: "Europe", value: 103, month: "2025-03" },
    { source: "Partner network", target: "North America", value: 121, month: "2025-03" },
    { source: "Partner network", target: "Asia Pacific", value: 88, month: "2025-03" },
    { source: "Online store", target: "Europe", value: 143, month: "2025-03" },
    { source: "Online store", target: "Asia Pacific", value: 97, month: "2025-03" },
    { source: "Enterprise", target: "North America", value: 174, month: "2025-03" },
    { source: "Enterprise", target: "Europe", value: 117, month: "2025-03" },
    { source: "Direct sales", target: "North America", value: 164, month: "2025-04" },
    { source: "Direct sales", target: "Europe", value: 116, month: "2025-04" },
    { source: "Partner network", target: "North America", value: 134, month: "2025-04" },
    { source: "Partner network", target: "Asia Pacific", value: 102, month: "2025-04" },
    { source: "Online store", target: "Europe", value: 157, month: "2025-04" },
    { source: "Online store", target: "Asia Pacific", value: 108, month: "2025-04" },
    { source: "Enterprise", target: "North America", value: 189, month: "2025-04" },
    { source: "Enterprise", target: "Europe", value: 126, month: "2025-04" },
    { source: "Direct sales", target: "North America", value: 181, month: "2025-05" },
    { source: "Direct sales", target: "Europe", value: 128, month: "2025-05" },
    { source: "Partner network", target: "North America", value: 149, month: "2025-05" },
    { source: "Partner network", target: "Asia Pacific", value: 113, month: "2025-05" },
    { source: "Online store", target: "Europe", value: 169, month: "2025-05" },
    { source: "Online store", target: "Asia Pacific", value: 122, month: "2025-05" },
    { source: "Enterprise", target: "North America", value: 208, month: "2025-05" },
    { source: "Enterprise", target: "Europe", value: 139, month: "2025-05" },
    { source: "Direct sales", target: "North America", value: 197, month: "2025-06" },
    { source: "Direct sales", target: "Europe", value: 139, month: "2025-06" },
    { source: "Partner network", target: "North America", value: 163, month: "2025-06" },
    { source: "Partner network", target: "Asia Pacific", value: 127, month: "2025-06" },
    { source: "Online store", target: "Europe", value: 184, month: "2025-06" },
    { source: "Online store", target: "Asia Pacific", value: 135, month: "2025-06" },
    { source: "Enterprise", target: "North America", value: 226, month: "2025-06" },
    { source: "Enterprise", target: "Europe", value: 151, month: "2025-06" }
  ];

  const monthSelect = document.getElementById("month-select");
  const fileInput = document.getElementById("file-input");
  const statusMessage = document.getElementById("status-message");
  const datasetLabel = document.getElementById("dataset-label");
  let rows = demoRows;
  let activeMonth = "";

  if (!window.echarts) {
    statusMessage.textContent = "Apache ECharts could not be loaded. Check your internet connection and reload the dashboard.";
    statusMessage.classList.add("visible", "error");
    return;
  }
  if (!window.XLSX) {
    statusMessage.textContent = "The spreadsheet reader could not be loaded. Check your internet connection and reload the dashboard.";
    statusMessage.classList.add("visible", "error");
  }

  const chartInstances = {
    flow: window.FlowCharts.sankey(document.getElementById("flow-chart")),
    trend: window.FlowCharts.monthlyTrend(document.getElementById("trend-chart")),
    sources: window.FlowCharts.sourceBreakdown(document.getElementById("source-chart"))
  };

  function refreshDashboard(preferredMonth) {
    const months = Array.from(new Set(rows.map((row) => row.month))).sort((a, b) => a.localeCompare(b));
    if (!months.length) throw new Error("No usable reporting months were found in the data.");

    const previousMonth = preferredMonth || monthSelect.value;
    monthSelect.replaceChildren(...months.map((month) => {
      const option = document.createElement("option");
      option.value = month;
      option.textContent = displayMonth(month);
      return option;
    }));
    activeMonth = months.includes(previousMonth) ? previousMonth : months[months.length - 1];
    monthSelect.value = activeMonth;

    const selectedRows = rows.filter((row) => row.month === activeMonth);
    const total = selectedRows.reduce((sum, row) => sum + row.value, 0);
    const sourceCount = new Set(selectedRows.map((row) => row.source)).size;
    const destinationCount = new Set(selectedRows.map((row) => row.target)).size;
    const pathCount = new Set(selectedRows.map((row) => `${row.source}\u0000${row.target}`)).size;

    document.getElementById("metric-total").textContent = formatNumber(total);
    document.getElementById("metric-sources").textContent = formatNumber(sourceCount);
    document.getElementById("metric-destinations").textContent = formatNumber(destinationCount);
    document.getElementById("metric-connections").textContent = formatNumber(pathCount);
    chartInstances.flow.update(selectedRows);
    chartInstances.trend.update(rows, activeMonth);
    chartInstances.sources.update(selectedRows);
  }

  function displayMonth(month) {
    const date = /^\d{4}-\d{2}$/.test(month) ? new Date(`${month}-01T00:00:00`) : new Date(month);
    return Number.isNaN(date.getTime())
      ? month
      : new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(date);
  }

  function formatNumber(value) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }

  function normalizeMonth(value) {
    const text = String(value).trim();
    const yearMonth = text.match(/^(\d{4})[-/](\d{1,2})/);
    if (yearMonth) return `${yearMonth[1]}-${yearMonth[2].padStart(2, "0")}`;

    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    }
    return text;
  }

  function normalizeHeaders(record) {
    const normalized = {};
    Object.entries(record).forEach(([key, value]) => {
      normalized[String(key).trim().toLowerCase()] = value;
    });
    return normalized;
  }

  function parseRecords(records) {
    if (!records.length) throw new Error("The selected file has no data rows.");
    const normalizedRecords = records.map(normalizeHeaders);
    const required = ["source", "target", "value", "month"];
    const missing = required.filter((field) => !Object.hasOwn(normalizedRecords[0], field));
    if (missing.length) {
      throw new Error(`Missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Required columns are source, target, value, and month.`);
    }

    const parsed = [];
    normalizedRecords.forEach((record, index) => {
      const source = String(record.source ?? "").trim();
      const target = String(record.target ?? "").trim();
      const rawValue = record.value;
      const value = typeof rawValue === "number" ? rawValue : Number(String(rawValue ?? "").replaceAll(",", "").trim());
      const month = normalizeMonth(record.month ?? "");
      if (!source || !target || !month || !Number.isFinite(value) || value <= 0) {
        throw new Error(`Row ${index + 2} needs a source, target, month, and a positive numeric value.`);
      }
      parsed.push({ source, target, value, month });
    });
    if (!parsed.length) throw new Error("No valid flow rows were found.");
    return parsed;
  }

  function showMessage(message, type) {
    statusMessage.textContent = message;
    statusMessage.classList.add("visible");
    statusMessage.classList.toggle("error", type === "error");
  }

  function clearMessage() {
    statusMessage.textContent = "";
    statusMessage.classList.remove("visible", "error");
  }

  function loadWorkbook(file) {
    if (!window.XLSX) throw new Error("The spreadsheet reader could not be loaded. Check your internet connection and reload the page.");
    return file.arrayBuffer().then((buffer) => {
      const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!firstSheet) throw new Error("The selected workbook does not contain a worksheet.");
      const records = XLSX.utils.sheet_to_json(firstSheet, { defval: "", raw: false });
      return parseRecords(records);
    });
  }

  function downloadSample() {
    const csv = [
      "source,target,value,month",
      "Direct sales,North America,128,2025-01",
      "Direct sales,Europe,84,2025-01",
      "Partner network,North America,96,2025-01",
      "Partner network,Asia Pacific,64,2025-01",
      "Direct sales,North America,146,2025-02",
      "Direct sales,Europe,91,2025-02"
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "flowboard-sample.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  document.getElementById("upload-button").addEventListener("click", () => fileInput.click());
  document.getElementById("sample-button").addEventListener("click", downloadSample);
  document.getElementById("guide-sample-button").addEventListener("click", downloadSample);
  monthSelect.addEventListener("change", () => refreshDashboard(monthSelect.value));

  fileInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    clearMessage();
    try {
      const parsed = await loadWorkbook(file);
      rows = parsed;
      refreshDashboard();
      const indicator = document.createElement("span");
      datasetLabel.replaceChildren(indicator);
      datasetLabel.append(document.createTextNode(file.name));
      datasetLabel.classList.add("uploaded");
      showMessage(`Loaded ${formatNumber(rows.length)} flow rows from ${file.name}. Select a month to explore the updated charts.`, "success");
    } catch (error) {
      showMessage(error.message || "The selected file could not be read.", "error");
    } finally {
      fileInput.value = "";
    }
  });

  document.querySelectorAll("[data-export]").forEach((button) => {
    button.addEventListener("click", () => {
      const instance = Object.values(chartInstances).find((item) => item.chart.getDom().id === button.dataset.export);
      if (!instance) {
        showMessage("That chart is not available to export.", "error");
        return;
      }
      const format = button.dataset.format;
      const image = instance.chart.getDataURL({
        type: format,
        pixelRatio: 2,
        backgroundColor: "#111a2d",
        excludeComponents: ["toolbox"]
      });
      const link = document.createElement("a");
      link.href = image;
      link.download = `flowboard-${button.dataset.export.replace("-chart", "")}-${activeMonth}.${format === "jpeg" ? "jpg" : "png"}`;
      link.click();
    });
  });

  if (!window.echarts) {
    showMessage("Apache ECharts could not be loaded. Check your internet connection and reload the dashboard.", "error");
    return;
  }

  refreshDashboard();
  window.addEventListener("resize", () => Object.values(chartInstances).forEach((item) => item.chart.resize()));
})();
