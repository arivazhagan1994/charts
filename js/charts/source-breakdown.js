(function () {
  const colors = ["#a78bfa", "#8d9dff", "#66a8ff", "#54c9dc", "#45d6c5", "#91dca8", "#ffbf69", "#ff8eaa"];
  window.FlowCharts = window.FlowCharts || {};

  window.FlowCharts.sourceBreakdown = function (element) {
    const chart = echarts.init(element, null, { renderer: "canvas" });

    return {
      chart,
      update(rows) {
        const totals = new Map();
        rows.forEach((row) => totals.set(row.source, (totals.get(row.source) || 0) + row.value));
        const sources = Array.from(totals.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .reverse();

        chart.setOption({
          animationDuration: 500,
          grid: { left: 100, right: 25, top: 12, bottom: 18 },
          tooltip: {
            trigger: "axis",
            axisPointer: { type: "shadow" },
            backgroundColor: "rgba(12, 17, 32, 0.97)",
            borderColor: "rgba(69, 214, 197, 0.32)",
            textStyle: { color: "#eef2ff", fontFamily: "DM Sans, sans-serif", fontSize: 11 },
            formatter(items) {
              const point = items[0];
              return `<strong>${escapeHtml(point.name)}</strong><br/><span style="color:#45d6c5">Total flow</span> &nbsp;${formatValue(point.value)}`;
            }
          },
          xAxis: {
            type: "value",
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: "#78849e", fontSize: 9, formatter: compactValue },
            splitLine: { lineStyle: { color: "rgba(165,181,214,.09)", type: "dashed" } }
          },
          yAxis: {
            type: "category",
            data: sources.map(([name]) => name),
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: "#b1bad0", fontSize: 9, width: 82, overflow: "truncate" }
          },
          series: [{
            type: "bar",
            data: sources.map(([, value], index) => ({
              value,
              itemStyle: {
                color: colors[(sources.length - 1 - index) % colors.length],
                borderRadius: [0, 5, 5, 0]
              }
            })),
            barWidth: 12,
            showBackground: true,
            backgroundStyle: { color: "rgba(165,181,214,.045)", borderRadius: [0, 5, 5, 0] },
            label: {
              show: true,
              position: "right",
              color: "#aeb9d0",
              fontSize: 9,
              formatter(params) { return formatValue(params.value); }
            },
            emphasis: { focus: "series", itemStyle: { shadowBlur: 9, shadowColor: "rgba(69,214,197,.2)" } }
          }]
        }, true);
      }
    };
  };

  function compactValue(value) {
    return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
  }

  function formatValue(value) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }
})();
