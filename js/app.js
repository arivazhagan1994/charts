(function () {
  const fileInput = document.getElementById("file-input");
  const statusMessage = document.getElementById("status-message");
  const datasetLabel = document.getElementById("dataset-label");
  const columnSelects = {
    source: document.getElementById("mapping-source"),
    target: document.getElementById("mapping-target"),
    value: document.getElementById("mapping-value")
  };
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let workbookData = null;
  let rows = [];
  let availableMonths = [];
  let activeMonth = "";

  if (!window.echarts) {
    showMessage("Apache ECharts could not be loaded. Check your internet connection and reload the dashboard.", "error");
    return;
  }
  if (!window.XLSX) {
    showMessage("The spreadsheet reader could not be loaded. Check your internet connection and reload the dashboard.", "error");
  }

  const chartInstances = {
    flow: window.FlowCharts.sankey(document.getElementById("flow-chart")),
    trend: window.FlowCharts.monthlyTrend(document.getElementById("trend-chart")),
    sources: window.FlowCharts.sourceBreakdown(document.getElementById("source-chart"))
  };

  function renderDashboard(preferredMonth) {
    if (!rows.length && !availableMonths.length) {
      activeMonth = "";
      ["metric-total", "metric-sources", "metric-destinations", "metric-connections"].forEach((id) => {
        document.getElementById(id).textContent = "—";
      });
      chartInstances.flow.update([]);
      chartInstances.trend.update([], "");
      chartInstances.sources.update([]);
      return;
    }

    const months = [...availableMonths].sort(compareMonths);
    activeMonth = months.includes(preferredMonth) ? preferredMonth : months[months.length - 1];
    const selectedRows = rows.filter((row) => row.month === activeMonth);
    const total = selectedRows.reduce((sum, row) => sum + row.value, 0);

    document.getElementById("metric-total").textContent = formatNumber(total);
    document.getElementById("metric-sources").textContent = formatNumber(new Set(selectedRows.map((row) => row.source)).size);
    document.getElementById("metric-destinations").textContent = formatNumber(new Set(selectedRows.map((row) => row.target)).size);
    document.getElementById("metric-connections").textContent = formatNumber(new Set(selectedRows.map((row) => `${row.source}\u0000${row.target}`)).size);
    chartInstances.flow.update(selectedRows);
    chartInstances.trend.update(rows, activeMonth, months);
    chartInstances.sources.update(selectedRows);
  }

  function parseMonthHeader(header) {
    const text = String(header).trim().toLowerCase();
    const monthName = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
    const byName = text.match(new RegExp(`^${monthName}(?:[\\s,_/-]+(\\d{4}))?$`, "i"));
    const yearFirst = text.match(new RegExp(`^(\\d{4})[\\s,_/-]+${monthName}$`, "i"));
    const numeric = text.match(/^(\d{4})[-/](\d{1,2})$/);
    const label = byName?.[1] || yearFirst?.[2];
    const month = label
      ? monthNames.findIndex((name) => name.toLowerCase().startsWith(label.slice(0, 3))) + 1
      : Number(numeric?.[2]);
    if (!month || month > 12) return null;

    const year = byName?.[2] || yearFirst?.[1] || numeric?.[1];
    return {
      key: year ? `${year}-${String(month).padStart(2, "0")}` : `month-${String(month).padStart(2, "0")}`,
      month
    };
  }

  function compareMonths(left, right) {
    const leftMonth = /^month-(\d{2})$/.exec(left);
    const rightMonth = /^month-(\d{2})$/.exec(right);
    if (leftMonth && rightMonth) return Number(leftMonth[1]) - Number(rightMonth[1]);
    const leftYearMonth = /^(\d{4})-(\d{2})$/.exec(left);
    const rightYearMonth = /^(\d{4})-(\d{2})$/.exec(right);
    if (leftYearMonth && rightYearMonth) {
      return Number(leftYearMonth[1]) * 12 + Number(leftYearMonth[2]) - Number(rightYearMonth[1]) * 12 - Number(rightYearMonth[2]);
    }
    return left.localeCompare(right);
  }

  function formatNumber(value) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }

  function suggestColumn(headers, aliases, excluded = new Set()) {
    return headers.findIndex((header, index) => {
      if (excluded.has(index)) return false;
      const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, "");
      return aliases.some((alias) => normalized.includes(alias));
    });
  }

  function valueColumnIndexes(headers, sourceIndex, targetIndex) {
    const available = headers.map((_, index) => index).filter((index) => index !== sourceIndex && index !== targetIndex);
    const monthIndexes = available.filter((index) => parseMonthHeader(headers[index]));
    return monthIndexes.length ? monthIndexes : available;
  }

  function setSelectOptions(select, headers, indexes, selectedIndex) {
    select.replaceChildren(...indexes.map((index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `${headers[index]} (column ${index + 1})`;
      return option;
    }));
    select.disabled = indexes.length === 0;
    if (indexes.includes(selectedIndex)) select.value = String(selectedIndex);
  }

  function prepareColumnFilters(headers) {
    const sourceIndex = suggestColumn(headers, ["source", "from", "origin", "sender", "start"]);
    const targetIndex = suggestColumn(headers, ["target", "destination", "dest", "receiver", "to", "end"], new Set([sourceIndex]));
    const allIndexes = headers.map((_, index) => index);
    setSelectOptions(columnSelects.source, headers, allIndexes, sourceIndex >= 0 ? sourceIndex : 0);
    setSelectOptions(columnSelects.target, headers, allIndexes, targetIndex >= 0 ? targetIndex : Math.min(1, headers.length - 1));

    const source = Number(columnSelects.source.value);
    const target = Number(columnSelects.target.value);
    const valueIndexes = valueColumnIndexes(headers, source, target);
    const suggestedValue = valueIndexes.find((index) => parseMonthHeader(headers[index]))
      ?? suggestColumn(headers, ["value", "amount", "volume", "weight", "count", "total"], new Set([source, target]));
    setSelectOptions(columnSelects.value, headers, valueIndexes, suggestedValue >= 0 ? suggestedValue : valueIndexes[0]);
  }

  function parseWideRows(sourceIndex, targetIndex, monthIndexes) {
    const parsed = [];
    workbookData.records.forEach((record, rowIndex) => {
      if (!record || record.every((cell) => String(cell ?? "").trim() === "")) return;
      const source = String(record[sourceIndex] ?? "").trim();
      const target = String(record[targetIndex] ?? "").trim();

      monthIndexes.forEach((monthIndex) => {
        const rawValue = record[monthIndex];
        if (rawValue === "" || rawValue === null || rawValue === undefined) return;
        const value = typeof rawValue === "number" ? rawValue : Number(String(rawValue).replaceAll(",", "").trim());
        if (!Number.isFinite(value)) throw new Error(`Row ${rowIndex + 2} has an invalid number in "${workbookData.headers[monthIndex]}".`);
        if (value <= 0) return;
        if (!source || !target) throw new Error(`Row ${rowIndex + 2} needs both a source and target for its values.`);
        const month = parseMonthHeader(workbookData.headers[monthIndex]);
        parsed.push({
          source,
          target,
          value,
          month: month?.key || workbookData.headers[monthIndex]
        });
      });
    });
    return parsed;
  }

  function updateFromColumnFilters() {
    if (!workbookData) return;
    const sourceIndex = Number(columnSelects.source.value);
    const targetIndex = Number(columnSelects.target.value);
    if (sourceIndex === targetIndex) {
      showMessage("Choose different columns for Source and Target.", "error");
      return;
    }

    const indexes = valueColumnIndexes(workbookData.headers, sourceIndex, targetIndex);
    if (!indexes.length) {
      showMessage("Choose a file with at least one Value column.", "error");
      return;
    }
    const selectedValueIndex = Number(columnSelects.value.value);
    if (selectedValueIndex === sourceIndex || selectedValueIndex === targetIndex || !indexes.includes(selectedValueIndex)) {
      setSelectOptions(columnSelects.value, workbookData.headers, indexes, indexes[0]);
    }

    const recognizedMonthIndexes = indexes.filter((index) => parseMonthHeader(workbookData.headers[index]));
    const monthIndexes = recognizedMonthIndexes.length ? recognizedMonthIndexes : [Number(columnSelects.value.value)];
    try {
      const importedRows = parseWideRows(sourceIndex, targetIndex, monthIndexes);
      availableMonths = monthIndexes.map((index) => parseMonthHeader(workbookData.headers[index])?.key || workbookData.headers[index]);
      const selectedHeader = workbookData.headers[Number(columnSelects.value.value)];
      const selectedMonth = parseMonthHeader(selectedHeader)?.key || selectedHeader;
      rows = importedRows;
      renderDashboard(selectedMonth);
      showMessage(`Showing ${formatNumber(rows.length)} positive flows from ${workbookData.fileName}. Negative and zero values are ignored.`, "success");
    } catch (error) {
      showMessage(error.message || "The selected columns could not be read.", "error");
    }
  }

  function showMessage(message, type) {
    statusMessage.textContent = message;
    statusMessage.classList.add("visible");
    statusMessage.classList.toggle("error", type === "error");
    statusMessage.classList.toggle("success", type === "success");
  }

  function clearMessage() {
    statusMessage.textContent = "";
    statusMessage.classList.remove("visible", "error", "success");
  }

  function loadWorkbook(file) {
    if (!window.XLSX) throw new Error("The spreadsheet reader could not be loaded. Check your internet connection and reload the page.");
    return file.arrayBuffer().then((buffer) => {
      const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!firstSheet) throw new Error("The selected workbook does not contain a worksheet.");
      const matrix = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "", raw: false });
      const headerIndex = matrix.findIndex((record) => record.some((cell) => String(cell ?? "").trim() !== ""));
      if (headerIndex < 0) throw new Error("The selected file does not contain a header row.");
      const headers = matrix[headerIndex].map((header, index) => String(header ?? "").trim() || `Column ${index + 1}`);
      if (headers.length < 3) throw new Error("Choose a file with at least three columns for Source, Target, and Value.");
      return { headers, records: matrix.slice(headerIndex + 1), fileName: file.name };
    });
  }

  function updateDatasetLabel(fileName) {
    const indicator = document.createElement("span");
    datasetLabel.replaceChildren(indicator, document.createTextNode(fileName));
    datasetLabel.classList.add("uploaded");
  }

  function downloadSample() {
    const csv = [
      "source,target,Apr,May,Jun",
      "Direct sales,North America,128,146,197",
      "Direct sales,Europe,84,91,139",
      "Partner network,North America,96,107,163",
      "Partner network,Asia Pacific,64,81,127",
      "Online store,Europe,112,126,184",
      "Online store,Asia Pacific,78,90,135",
      "Enterprise,North America,142,158,226",
      "Enterprise,Europe,91,105,151"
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
  columnSelects.source.addEventListener("change", () => {
    if (!workbookData) return;
    const indexes = valueColumnIndexes(workbookData.headers, Number(columnSelects.source.value), Number(columnSelects.target.value));
    setSelectOptions(columnSelects.value, workbookData.headers, indexes, indexes[0]);
    updateFromColumnFilters();
  });
  columnSelects.target.addEventListener("change", () => {
    if (!workbookData) return;
    const indexes = valueColumnIndexes(workbookData.headers, Number(columnSelects.source.value), Number(columnSelects.target.value));
    setSelectOptions(columnSelects.value, workbookData.headers, indexes, indexes[0]);
    updateFromColumnFilters();
  });
  columnSelects.value.addEventListener("change", updateFromColumnFilters);

  fileInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    clearMessage();
    try {
      workbookData = await loadWorkbook(file);
      prepareColumnFilters(workbookData.headers);
      updateDatasetLabel(file.name);
      updateFromColumnFilters();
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
      const image = instance.chart.getDataURL({
        type: button.dataset.format,
        pixelRatio: 2,
        backgroundColor: "#111a2d",
        excludeComponents: ["toolbox"]
      });
      const link = document.createElement("a");
      link.href = image;
      link.download = `flowboard-${button.dataset.export.replace("-chart", "")}-${activeMonth || "data"}.${button.dataset.format === "jpeg" ? "jpg" : "png"}`;
      link.click();
    });
  });

  if (window.XLSX) {
    showMessage("Upload a CSV or Excel file. The Source, Target, and Value filters will use its header row.", "success");
  }
  renderDashboard();
  window.addEventListener("resize", () => Object.values(chartInstances).forEach((item) => item.chart.resize()));
})();
