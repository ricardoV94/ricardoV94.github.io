(() => {
  const formatHectares = new Intl.NumberFormat("en-US");
  const burnedArea = {
    start: 2001,
    unit: "Annual total, in hectares",
    ticks: [0, 150000, 300000, 450000, 600000],
    tickLabel: value => formatHectares.format(value),
    format: value => formatHectares.format(value) + " ha",
    series: [
      { name: "Area burned", color: "#ac5028", values: [
        117420, 130849, 471750, 151370, 346718, 83706, 36413, 19897, 92126,
        140953, 77104, 117985, 160388, 22820, 67200, 167807, 539921, 44578,
        42084, 67170, 28360, 110097, 34509, 137651, 270695
      ] }
    ]
  };
  const debt = {
    start: 1995,
    unit: "% of GDP",
    ticks: [0, 50, 100, 150, 200],
    tickLabel: value => value + "%",
    format: value => value.toFixed(1) + "%",
    series: [
      { name: "Greece", color: "#22649e", values: [
        100.4, 103.7, 102.6, 100.8, 102.8,
        108.9, 110.5, 107.9, 104.3, 105.5, 109.9, 105.3, 104.6, 110.9, 128.5,
        147.8, 175.1, 164.1, 180.4, 182.7, 179.6, 183.1, 182.1, 189.0, 183.2,
        209.4, 197.3, 177.8, 164.0, 153.5, 145.4
      ] },
      { name: "Italy", color: "#217449", values: [
        119.1, 118.9, 116.5, 113.9, 113.1,
        108.7, 108.5, 105.9, 105.1, 104.7, 106.2, 106.3, 103.5, 105.8, 116.1,
        118.9, 119.3, 126.1, 132.0, 135.0, 135.0, 134.5, 134.0, 134.5, 134.2,
        154.7, 146.1, 138.4, 134.0, 134.3, 136.7
      ] },
      { name: "Spain", color: "#966600", values: [
        61.6, 65.4, 64.3, 62.4, 60.9,
        57.8, 54.1, 51.2, 47.7, 45.3, 42.4, 39.0, 35.7, 39.6, 53.1, 60.3, 69.5,
        89.6, 100.0, 104.4, 102.5, 102.0, 101.2, 99.8, 97.7, 119.3, 115.7,
        109.3, 105.3, 101.4, 100.5
      ] },
      { name: "Portugal", color: "#ae403f", values: [
        62.2, 63.3, 58.7, 55.6, 55.4,
        54.2, 57.4, 60.0, 63.9, 67.1, 72.2, 73.7, 72.7, 75.5, 87.6, 99.9, 114.0,
        128.6, 130.8, 132.5, 131.0, 131.2, 126.0, 121.1, 116.1, 134.1, 123.9,
        111.2, 96.9, 93.0, 89.2
      ] }
    ]
  };

  function svgNode(parent, type, attrs, content) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (content !== undefined) node.textContent = content;
    parent.append(node);
    return node;
  }

  function drawChart(svg, data, width, description) {
    const isDebt = data === debt;
    const compact = width < 500;
    const last = data.series[0].values.length - 1;
    const left = 58;
    const gridTop = 52;
    const axisTop = gridTop - 10;
    const bottom = 286;
    const height = bottom + 26;
    const y = value => bottom - value / data.ticks.at(-1) * (bottom - gridTop);

    svg.replaceChildren();
    svg.setAttribute("viewBox", [0, 0, width, height].join(" "));
    svgNode(svg, "title", {}, description);
    const grid = svgNode(svg, "g", { "aria-hidden": true });
    const text = (group, px, py, value, attrs = {}) =>
      svgNode(group, "text", { x: px, y: py, ...attrs }, value);
    const line = (x1, y1, x2, y2, className) =>
      svgNode(grid, "line", { x1, y1, x2, y2, class: className });

    const markers = svgNode(svg, "g", { class: "plot-dots" });
    const highlights = svgNode(svg, "g", { class: "plot-highlights" });
    const labels = svgNode(svg, "g", { class: "plot-labels" });
    const endLabels = svgNode(labels, "g", { class: "plot-endpoints", "text-anchor": "end" });
    const endpoints = data.series.map(({ name, color, values }) => ({ name, color, value: values[last] }));
    endpoints.sort((a, b) => b.value - a.value);
    const highest = y(endpoints[0].value);
    const lowest = y(endpoints.at(-1).value);
    const intervals = endpoints.length - 1;
    const step = intervals ? Math.max(17, (lowest - highest) / intervals) : 0;
    const firstY = (highest + lowest - step * intervals) / 2;
    endpoints.forEach(({ name, color, value }, i) => {
      const label = text(endLabels, width - 1, firstY + i * step, isDebt ? name : "", {
        fill: color, "dominant-baseline": "central"
      });
      svgNode(label, "tspan", { dx: isDebt ? 4 : 0, class: "plot-value" }, data.format(value));
    });
    const right = endLabels.getBBox().x - 7;
    const axisRight = right + 10;
    const x = i => left + i / last * (right - left);
    const yTickLabels = svgNode(grid, "g", { "text-anchor": "end" });
    for (const tick of data.ticks) {
      if (tick !== 0) line(left, y(tick), axisRight, y(tick), "plot-y-grid");
      text(yTickLabels, left - 7, y(tick) + 4, data.tickLabel(tick));
    }
    text(grid, yTickLabels.getBBox().x, axisTop - 15, data.unit, { class: "plot-unit" });
    let lastTickX = -Infinity;
    for (let i = 0; i <= last; i++) {
      const year = data.start + i;
      const endpoint = i === 0 || i === last;
      if (!endpoint && (year % 5 !== 0 || x(i) - lastTickX < 33 || right - x(i) < 33)) continue;
      if (i > 0) line(x(i), axisTop, x(i), bottom, "plot-x-grid");
      text(grid, x(i), bottom + 20, year, { "text-anchor": "middle" });
      lastTickX = x(i);
    }
    line(left, bottom, axisRight, bottom, "plot-axis");
    line(left, bottom, left, axisTop, "plot-axis");

    const dotRadius = compact ? 1.75 : 2.2;
    const highlight = (i, value, color) => svgNode(highlights, "circle", {
      cx: x(i), cy: y(value), r: dotRadius + 1.4, fill: color
    });
    function labelExtremum(index, value, color, below) {
      highlight(index, value, color);
      const label = svgNode(labels, "g", { class: "plot-value", "text-anchor": "middle" });
      const px = x(index);
      const py = y(value);
      const valueY = py + (below ? 18 : -10);
      const yearY = py + (below ? 33 : -28);
      text(label, px, valueY, data.format(value), { class: "plot-number", fill: color });
      text(label, px, yearY, data.start + index, { class: "plot-caption" });
    }
    for (const { name, values, color } of data.series) {
      const points = values.map((value, i) => x(i) + "," + y(value)).join(" ");
      const path = svgNode(svg, "polyline", { points, fill: "none", stroke: color,
        "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" });
      svg.insertBefore(path, markers);
      values.forEach((value, i) => svgNode(markers, "circle", {
        cx: x(i), cy: y(value), r: dotRadius, fill: color
      }));
      highlight(last, values[last], color);
      if (name === "Spain") {
        const low = Math.min(...values);
        labelExtremum(values.indexOf(low), low, color, true);
      }
    }

    // Both examples call out the maximum of their first series.
    const first = data.series[0];
    const peak = Math.max(...first.values);
    labelExtremum(first.values.indexOf(peak), peak, first.color, false);
  }

  function makeTable(data, title) {
    const table = document.createElement("table");
    table.setAttribute("aria-label", title + " by year, " + data.unit);
    const header = table.createTHead().insertRow();
    for (const name of ["Year", ...data.series.map(series => series.name)]) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = name;
      header.append(cell);
    }
    const body = table.createTBody();
    data.series[0].values.forEach((_, i) => {
      const row = body.insertRow();
      const year = document.createElement("th");
      year.scope = "row";
      year.textContent = data.start + i;
      row.append(year);
      for (const series of data.series) row.insertCell().textContent = data.format(series.values[i]);
    });
    return table;
  }

  function mount(figure, data) {
    const title = figure.querySelector("figcaption").textContent;
    const display = figure.querySelector(".plot-display");
    const description = display.querySelector("img").alt;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("role", "img");
    const tableRegion = document.createElement("div");
    tableRegion.className = "plot-table";
    tableRegion.tabIndex = 0;
    tableRegion.setAttribute("role", "region");
    tableRegion.setAttribute("aria-label", title + ", scrollable data table");
    tableRegion.hidden = true;
    const table = makeTable(data, title);
    tableRegion.append(table);
    display.replaceChildren(svg, tableRegion);

    const views = document.createElement("fieldset");
    views.className = "figure-tabs plot-controls";
    const legend = document.createElement("legend");
    legend.className = "plot-sr-only";
    legend.textContent = title + " view";
    views.append(legend);
    figure.insertBefore(views, display);
    for (const [view, caption] of [["annotated", "With numbers"], ["plot", "Without numbers"], ["table", "Table"]]) {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = figure.id + "-view";
      radio.value = view;
      radio.checked = view === "annotated";
      label.append(radio, caption);
      views.append(label);
    }

    const tableTools = document.createElement("div");
    tableTools.className = "plot-table-tools";
    tableTools.hidden = true;
    const copy = document.createElement("button");
    copy.type = "button";
    copy.title = "Copy table";
    copy.setAttribute("aria-label", "Copy table");
    const icon = svgNode(copy, "svg", { viewBox: "0 0 24 24", width: 18, height: 18,
      fill: "none", stroke: "currentColor", "stroke-width": 1.7, "aria-hidden": true });
    svgNode(icon, "path", { d: "M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1" });
    svgNode(icon, "rect", { x: 8, y: 8, width: 13, height: 13, rx: 2 });
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    tableTools.append(status, copy);
    display.insertBefore(tableTools, tableRegion);
    copy.addEventListener("click", async () => {
      const tsv = Array.from(table.rows, row =>
        Array.from(row.cells, cell => cell.textContent).join("\t")
      ).join("\n");
      try {
        await navigator.clipboard.writeText(tsv);
        status.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(table);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = "Table selected. Use your browser’s Copy command.";
      }
    });

    let lastWidth = 0;
    const renderIfResized = () => {
      const width = Math.round(svg.getBoundingClientRect().width);
      if (width > 0 && width !== lastWidth) {
        drawChart(svg, data, width, title);
        lastWidth = width;
      }
    };
    const plainDescription = title + ", " + data.start + "–2025, " + data.unit;
    views.addEventListener("change", event => {
      const view = event.target.value;
      figure.dataset.view = view;
      svg.style.display = view === "table" ? "none" : "block";
      svg.setAttribute("aria-label", view === "annotated" ? description : plainDescription);
      tableRegion.hidden = view !== "table";
      tableTools.hidden = tableRegion.hidden;
      status.textContent = "";
      renderIfResized();
    });
    svg.setAttribute("aria-label", description);
    renderIfResized();
    new ResizeObserver(renderIfResized).observe(display);
  }

  mount(document.getElementById("burned-area"), burnedArea);
  mount(document.getElementById("government-debt"), debt);
})();
