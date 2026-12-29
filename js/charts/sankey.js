(function () {
  const colors = ["#a78bfa", "#66a8ff", "#45d6c5", "#ffbf69", "#ff8eaa", "#67d2ef"];

  window.FlowCharts = window.FlowCharts || {};
  window.FlowCharts.sankey = function (element) {
    const chart = echarts.init(element, null, { renderer: "canvas" });

    return {
      chart,
      update(rows) {
        const nodesByName = new Map();
        const linksByPair = new Map();

        rows.forEach((row) => {
          const sourceId = `source:${row.source}`;
          const targetId = `target:${row.target}`;
          if (!nodesByName.has(sourceId)) {
            nodesByName.set(sourceId, { name: sourceId, label: row.source, depth: 0 });
          }
          if (!nodesByName.has(targetId)) {
            nodesByName.set(targetId, { name: targetId, label: row.target, depth: 1 });
          }
          const key = `${sourceId}\u0000${targetId}`;
          const current = linksByPair.get(key);
          if (current) current.value += row.value;
          else linksByPair.set(key, { source: sourceId, target: targetId, value: row.value });
        });

        const nodes = Array.from(nodesByName.values());
        const palette = new Map(nodes.map((node, index) => [node.name, colors[index % colors.length]]));
        const labels = new Map(nodes.map((node) => [node.name, node.label]));
        chart.setOption({
          animationDuration: 650,
          animationEasing: "cubicOut",
          tooltip: {
            trigger: "item",
            triggerOn: "mousemove",
            backgroundColor: "rgba(12, 17, 32, 0.97)",
            borderColor: "rgba(167, 139, 250, 0.35)",
            borderWidth: 1,
            textStyle: { color: "#eef2ff", fontFamily: "DM Sans, sans-serif", fontSize: 11 },
            formatter(item) {
              if (item.dataType === "edge") {
                return `<strong>${escapeHtml(labels.get(item.data.source))}</strong> <span style="color:#8490aa">→</span> <strong>${escapeHtml(labels.get(item.data.target))}</strong><br/><span style="color:#a99aff">Value</span> &nbsp;${formatValue(item.data.value)}`;
              }
              const total = item.data.depth === 0
                ? rows.filter((row) => row.source === item.data.label).reduce((sum, row) => sum + row.value, 0)
                : rows.filter((row) => row.target === item.data.label).reduce((sum, row) => sum + row.value, 0);
              return `<strong>${escapeHtml(item.data.label)}</strong><br/><span style="color:#9ba7c0">${item.data.depth === 0 ? "Source" : "Destination"}</span><br/><span style="color:#a99aff">Total value</span> &nbsp;${formatValue(total)}`;
            }
          },
          series: [{
            type: "sankey",
            data: nodes,
            links: Array.from(linksByPair.values()),
            left: 18,
            right: 80,
            top: 22,
            bottom: 18,
            nodeWidth: 13,
            nodeGap: 16,
            nodeAlign: "justify",
            layoutIterations: 48,
            draggable: false,
            emphasis: { focus: "adjacency", lineStyle: { opacity: 0.7 } },
            lineStyle: { color: "gradient", curveness: 0.52, opacity: 0.3 },
            itemStyle: {
              borderWidth: 0,
              borderRadius: 4,
              color(params) { return palette.get(params.name); }
            },
            label: {
              color: "#d7deef",
              fontSize: 10,
              fontFamily: "DM Sans, sans-serif",
              distance: 9,
              formatter(params) { return `${params.data.label}\n${formatValue(params.value || 0)}`; },
              lineHeight: 16,
              overflow: "truncate",
              width: 120
            },
            levels: [
              { depth: 0, itemStyle: { color: "#a78bfa" }, lineStyle: { color: "source", opacity: 0.28 } },
              { depth: 1, itemStyle: { color: "#45d6c5" } }
            ]
          }]
        }, true);
      }
    };
  };

  function formatValue(value) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }
})();
