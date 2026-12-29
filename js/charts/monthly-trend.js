(function () {
  window.FlowCharts = window.FlowCharts || {};
  window.FlowCharts.monthlyTrend = function (element) {
    const chart = echarts.init(element, null, { renderer: "canvas" });

    return {
      chart,
      update(rows, selectedMonth, availableMonths = []) {
        const totals = new Map();
        rows.forEach((row) => totals.set(row.month, (totals.get(row.month) || 0) + row.value));
        const months = Array.from(new Set([...availableMonths, ...totals.keys()])).sort(compareMonths);

        chart.setOption({
          animationDuration: 550,
          grid: { left: 48, right: 17, top: 24, bottom: 28 },
          tooltip: {
            trigger: "axis",
            backgroundColor: "rgba(12, 17, 32, 0.97)",
            borderColor: "rgba(102, 168, 255, 0.34)",
            textStyle: { color: "#eef2ff", fontFamily: "DM Sans, sans-serif", fontSize: 11 },
            formatter(items) {
              const point = items[0];
              return `${displayMonth(point.axisValue)}<br/><span style="color:#9d8aff">Total flow</span> &nbsp;${formatValue(point.value)}`;
            }
          },
          xAxis: {
            type: "category",
            boundaryGap: false,
            data: months,
            axisLine: { lineStyle: { color: "rgba(165,181,214,.15)" } },
            axisTick: { show: false },
            axisLabel: { color: "#78849e", fontSize: 9, margin: 12, formatter: shortMonth }
          },
          yAxis: {
            type: "value",
            splitNumber: 4,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: "#78849e", fontSize: 9, formatter: compactValue },
            splitLine: { lineStyle: { color: "rgba(165,181,214,.09)", type: "dashed" } }
          },
          series: [{
            type: "line",
            data: months.map((month) => ({
              value: totals.get(month) || 0,
              symbolSize: month === selectedMonth ? 8 : 5,
              itemStyle: { color: month === selectedMonth ? "#e5dcff" : "#a78bfa", borderColor: "#a78bfa", borderWidth: 2 }
            })),
            smooth: 0.35,
            showSymbol: true,
            lineStyle: { width: 2.5, color: "#a78bfa" },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "rgba(167,139,250,.27)" },
                { offset: 1, color: "rgba(167,139,250,.015)" }
              ])
            },
            emphasis: { focus: "series", itemStyle: { shadowBlur: 10, shadowColor: "rgba(167,139,250,.5)" } }
          }]
        }, true);
      }
    };
  };

  function shortMonth(value) {
    const monthOnly = /^month-(\d{2})$/.exec(value);
    if (monthOnly) return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(monthOnly[1]) - 1] || value;
    const date = new Date(`${value}-01T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat(undefined, { month: "short", year: "2-digit" }).format(date);
  }

  function displayMonth(value) {
    const monthOnly = /^month-(\d{2})$/.exec(value);
    if (monthOnly) return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][Number(monthOnly[1]) - 1] || value;
    const date = /^(\d{4})-(\d{2})$/.exec(value);
    return date
      ? new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date(`${value}-01T00:00:00`))
      : value;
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

  function compactValue(value) {
    return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
  }

  function formatValue(value) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }
})();
