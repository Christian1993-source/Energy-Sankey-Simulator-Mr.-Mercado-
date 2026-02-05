(() => {
  const DEFAULT_OUTPUTS = 5;
  const chartEl = document.getElementById("chart");
  const outputsTable = document.getElementById("outputsTable");
  const addOutputBtn = document.getElementById("addOutputBtn");
  const generateBtn = document.getElementById("generateBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const loadPresetBtn = document.getElementById("loadPresetBtn");
  const resetBtn = document.getElementById("resetBtn");
  const messageEl = document.getElementById("message");

  const inputNameEl = document.getElementById("inputName");
  const inputValueEl = document.getElementById("inputValue");
  const unitEl = document.getElementById("unit");
  const diagramTitleEl = document.getElementById("diagramTitle");
  const autoBalanceEl = document.getElementById("autoBalance");
  const showPercentsEl = document.getElementById("showPercents");
  const colorByTypeEl = document.getElementById("colorByType");
  const presetEl = document.getElementById("preset");
  const resultsEl = document.getElementById("results");

  const TYPE_OPTIONS = [
    { value: "effective", label: "Effective (useful)" },
    { value: "internal", label: "Internal" },
  ];

  const TYPE_COLORS = {
    effective: "#34d399",
    internal: "#f87171",
  };
  const INTERNAL_PALETTE = [
    "#f9a8d4",
    "#fdba74",
    "#fde68a",
    "#a7f3d0",
    "#93c5fd",
    "#c4b5fd",
    "#fbcfe8",
    "#fecaca",
    "#bbf7d0",
  ];

  const PRESETS = {
    bulb: {
      title: "Light bulb (100 J)",
      inputName: "Electrical energy",
      inputValue: 100,
      unit: "J",
      outputs: [
        { name: "Light", value: 10, type: "effective" },
        { name: "Heat", value: 90, type: "internal" },
      ],
    },
    car: {
      title: "Car engine (100 J)",
      inputName: "Chemical energy (fuel)",
      inputValue: 100,
      unit: "J",
      outputs: [
        { name: "Motion", value: 25, type: "effective" },
        { name: "Heat", value: 70, type: "internal" },
        { name: "Sound", value: 5, type: "internal" },
      ],
    },
    kettle: {
      title: "Electric kettle (100 J)",
      inputName: "Electrical energy",
      inputValue: 100,
      unit: "J",
      outputs: [
        { name: "Heat to water", value: 85, type: "effective" },
        { name: "Losses", value: 15, type: "internal" },
      ],
    },
    speaker: {
      title: "Speaker (100 J)",
      inputName: "Electrical energy",
      inputValue: 100,
      unit: "J",
      outputs: [
        { name: "Sound", value: 5, type: "effective" },
        { name: "Heat", value: 95, type: "internal" },
      ],
    },
  };

  let lastRenderPayload = null;

  function setMessage(text, tone = "") {
    messageEl.textContent = text;
    messageEl.className = `message${tone ? ` ${tone}` : ""}`;
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) return "0";
    if (Math.abs(value) >= 1000 || Number.isInteger(value)) {
      return value.toString();
    }
    return value.toFixed(2).replace(/\.00$/, "");
  }

  function formatPercent(percent) {
    if (!Number.isFinite(percent)) return "0%";
    return `${Math.round(percent)}%`;
  }

  function createTypeSelect(current = "internal") {
    const select = document.createElement("select");
    select.className = "type-select";
    TYPE_OPTIONS.forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      if (opt.value === current) option.selected = true;
      select.appendChild(option);
    });
    return select;
  }

  function buildOutputRow(data, index) {
    const row = document.createElement("div");
    row.className = "output-row";

    const nameWrap = document.createElement("div");
    const nameLabel = document.createElement("div");
    nameLabel.className = "mini-label";
    nameLabel.textContent = "Label";
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = `Output ${index + 1}`;
    nameInput.value = data.name || "";
    nameWrap.appendChild(nameLabel);
    nameWrap.appendChild(nameInput);

    const valueWrap = document.createElement("div");
    const valueLabel = document.createElement("div");
    valueLabel.className = "mini-label";
    valueLabel.textContent = "Value";
    const valueInput = document.createElement("input");
    valueInput.type = "number";
    valueInput.min = "0";
    valueInput.step = "any";
    valueInput.inputMode = "decimal";
    valueInput.value = data.value ?? "";
    valueWrap.appendChild(valueLabel);
    valueWrap.appendChild(valueInput);

    const typeWrap = document.createElement("div");
    const typeLabel = document.createElement("div");
    typeLabel.className = "mini-label";
    typeLabel.textContent = "Type";
    const typeSelect = createTypeSelect(data.type || "internal");
    typeSelect.addEventListener("change", () => {
      if (typeSelect.value !== "effective") return;
      const all = outputsTable.querySelectorAll("select.type-select");
      let changed = false;
      all.forEach((sel) => {
        if (sel !== typeSelect && sel.value === "effective") {
          sel.value = "internal";
          changed = true;
        }
      });
      if (changed) {
        setMessage("Only 1 Effective output is allowed. The rest were set to Internal.", "warn");
      }
    });
    typeWrap.appendChild(typeLabel);
    typeWrap.appendChild(typeSelect);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn secondary remove";
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      row.remove();
      updatePlaceholders();
    });

    row.appendChild(nameWrap);
    row.appendChild(valueWrap);
    row.appendChild(typeWrap);
    row.appendChild(removeBtn);

    return row;
  }

  function updatePlaceholders() {
    const rows = outputsTable.querySelectorAll(".output-row");
    rows.forEach((row, idx) => {
      const input = row.querySelector("input[type='text']");
      if (input && !input.value) {
        input.placeholder = `Output ${idx + 1}`;
      }
    });
  }

  function addOutput(data = {}) {
    const row = buildOutputRow(data, outputsTable.children.length);
    outputsTable.appendChild(row);
    updatePlaceholders();
  }

  function getOutputsFromUi() {
    const rows = [...outputsTable.querySelectorAll(".output-row")];
    return rows.map((row, idx) => {
      const nameInput = row.querySelector("input[type='text']");
      const valueInput = row.querySelector("input[type='number']");
      const typeSelect = row.querySelector("select");
      const name = nameInput.value.trim() || nameInput.placeholder || `Output ${idx + 1}`;
      const value = parseFloat(valueInput.value);
      return {
        name,
        value: Number.isFinite(value) ? value : 0,
        type: typeSelect.value,
      };
    });
  }

  function buildLabels(outputs, inputValue, unit, showPercents) {
    return outputs.map((output) => {
      const percent = inputValue > 0 ? (output.value / inputValue) * 100 : 0;
      const percentText = showPercents ? ` (${formatNumber(percent)}%)` : "";
      return `${output.name}: ${formatNumber(output.value)} ${unit}${percentText}`;
    });
  }

  function buildResultsTable(outputs, inputValue, unit) {
    if (!outputs.length) {
      resultsEl.innerHTML = "<p class=\"hint\">Add outputs to see results.</p>";
      return;
    }

    const rowsHtml = outputs
      .map((output) => {
        const percent = inputValue > 0 ? (output.value / inputValue) * 100 : 0;
        return `
          <tr>
            <td>${output.name}</td>
            <td>${formatNumber(output.value)} ${unit}</td>
            <td>${formatPercent(percent)}</td>
            <td>${TYPE_OPTIONS.find((opt) => opt.value === output.type)?.label || ""}</td>
          </tr>
        `;
      })
      .join("");

    resultsEl.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Output</th>
            <th>Value</th>
            <th>% of input</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    `;
  }

  function buildColors(outputs, colorByType) {
    if (!colorByType) {
      return outputs.map(() => "#ff4d4d");
    }
    return outputs.map((output) => TYPE_COLORS[output.type] || "#ff4d4d");
  }

  function clearChart() {
    chartEl.innerHTML = "<div class=\"empty\">Generate a Sankey to see it here.</div>";
  }

  function clamp(min, value, max) {
    return Math.max(min, Math.min(max, value));
  }

  function arrowLenFor(thickness) {
    // Big enough to read as an arrow even for thin flows.
    return clamp(28, thickness * 1.05, 110);
  }

  function valueLine(value, inputValue, unit, showPercents) {
    const percent = inputValue > 0 ? (value / inputValue) * 100 : 0;
    const pct = showPercents ? ` (${formatPercent(percent)})` : "";
    return `${formatNumber(value)} ${unit}${pct}`;
  }

  function drawArrowRight(g, xTip, y, thickness, color, outlineColor = "") {
    const len = arrowLenFor(thickness);
    const xBase = xTip - len;
    const poly = g
      .append("polygon")
      .attr("points", `${xBase},${y - thickness / 2} ${xTip},${y} ${xBase},${y + thickness / 2}`)
      .attr("fill", color);
    if (outlineColor) {
      poly
        .attr("stroke", outlineColor)
        .attr("stroke-width", clamp(2, thickness * 0.08, 10))
        .attr("stroke-linejoin", "round");
    }
    return xBase;
  }

  function drawArrowDown(g, x, yTip, thickness, color, outlineColor = "") {
    const len = arrowLenFor(thickness);
    const yBase = yTip - len;
    const poly = g
      .append("polygon")
      .attr("points", `${x - thickness / 2},${yBase} ${x},${yTip} ${x + thickness / 2},${yBase}`)
      .attr("fill", color);
    if (outlineColor) {
      poly
        .attr("stroke", outlineColor)
        .attr("stroke-width", clamp(2, thickness * 0.08, 10))
        .attr("stroke-linejoin", "round");
    }
    return yBase;
  }

  function drawFlow(g, d, thickness, color, bgColor) {
    if (thickness <= 0) return;
    const outline = clamp(4, thickness * 0.12, 14);
    if (bgColor) {
      g.append("path")
        .attr("d", d)
        .attr("stroke", bgColor)
        .attr("stroke-width", thickness + outline)
        .attr("stroke-linecap", "butt")
        .attr("stroke-linejoin", "round");
    }
    g.append("path")
      .attr("d", d)
      .attr("stroke", color)
      .attr("stroke-width", thickness)
      .attr("stroke-linecap", "butt")
      .attr("stroke-linejoin", "round");
  }

  function addLabelBox(group, x, y, lines, align = "start", stroke = "#d1d5db") {
    const g = group.append("g").attr("transform", `translate(${x}, ${y})`);
    const text = g
      .append("text")
      .attr("text-anchor", align)
      .attr("fill", "#111827")
      .attr("font-size", 14)
      .attr("dominant-baseline", "hanging");
    lines.forEach((line, idx) => {
      text.append("tspan").attr("x", 0).attr("dy", idx === 0 ? 0 : 18).text(line);
    });
    const bbox = text.node().getBBox();
    const padX = 8;
    const padY = 6;
    g.insert("rect", "text")
      .attr("x", bbox.x - padX)
      .attr("y", bbox.y - padY)
      .attr("width", bbox.width + padX * 2)
      .attr("height", bbox.height + padY * 2)
      .attr("rx", 6)
      .attr("ry", 6)
      .attr("fill", "#ffffff")
      .attr("stroke", stroke)
      .attr("stroke-width", 1);
    return g;
  }

  function renderSankey(payload) {
    if (!payload) {
      clearChart();
      return;
    }

    const { inputName, inputValue, unit, diagramTitle, outputs, showPercents, colorByType } = payload;

    const BG = "#f8fafc";
    const TEXT = "#111827";
    const MUTED = "#4b5563";
    const RED = "#f87171";

    const width = Math.max(chartEl.clientWidth, 900);
    const height = Math.max(chartEl.clientHeight, 620);

    chartEl.innerHTML = "";

    const svg = d3
      .select(chartEl)
      .append("svg")
      .attr("xmlns", "http://www.w3.org/2000/svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("preserveAspectRatio", "xMidYMid meet");

    const titleText = diagramTitle || "";
    const titleHeight = titleText ? 40 : 0;

    svg.append("rect").attr("x", 0).attr("y", 0).attr("width", width).attr("height", height).attr("fill", BG);

    if (titleText) {
      svg
        .append("text")
        .attr("x", width / 2)
        .attr("y", 28)
        .attr("text-anchor", "middle")
        .attr("fill", TEXT)
        .attr("font-size", 18)
        .attr("font-weight", 700)
        .text(titleText);
    }

    const inner = svg.append("g").attr("transform", `translate(24, ${24 + titleHeight})`);

    const innerWidth = width - 48;
    const innerHeight = height - 48 - titleHeight;

    const leftLabelW = innerWidth < 720 ? 150 : 220;
    const rightLabelW = innerWidth < 720 ? 200 : 320;
    const flowX0 = leftLabelW;
    const flowX1 = innerWidth - rightLabelW;
    const flowY0 = 18;
    const flowY1 = innerHeight - 18;
    const flowW = flowX1 - flowX0;
    const flowH = flowY1 - flowY0;

    const inputBlockW = clamp(160, flowW * 0.32, 260);
    const splitX = flowX0 + inputBlockW;
    const effectiveTipX = flowX1 - 6;
    const effectiveLabelX = effectiveTipX + 18;

    const inputColor = colorByType ? "#93c5fd" : RED;
    const effectiveColor = TYPE_COLORS.effective;
    const internalColorFor = (idx) => (colorByType ? INTERNAL_PALETTE[idx % INTERNAL_PALETTE.length] : RED);

    // Enforce: at most one Effective output; extras become Internal.
    let effective = null;
    const internal = [];
    outputs.forEach((o) => {
      if (o.type === "effective" && !effective) {
        effective = o;
      } else {
        internal.push({ ...o, type: "internal" });
      }
    });

    const internalOrdered = internal.slice().sort((a, b) => a.value - b.value);
    const effectiveValue = effective ? effective.value : 0;
    const internalValue = internalOrdered.reduce((s, o) => s + o.value, 0);
    const totalValue = effectiveValue + internalValue;

    const baseValue = Math.max(inputValue, totalValue, 1);
    const baseThickness = clamp(90, flowH * 0.3, 220);
    const scale = baseThickness / baseValue;
    const minVisual = clamp(8, baseThickness * 0.06, 18);

    const effectiveThickness = effectiveValue > 0 ? Math.max(effectiveValue * scale, minVisual) : 0;
    const internalThicknesses = internalOrdered.map((o) => Math.max(o.value * scale, minVisual));
    const gap = internalOrdered.length > 0 ? clamp(6, baseThickness * 0.04, 12) : 0;
    const internalSum = internalThicknesses.reduce((sum, t) => sum + t, 0);
    const leadingGap = effectiveThickness > 0 && internalOrdered.length > 0 ? gap : 0;
    const internalGap = internalOrdered.length > 1 ? gap * (internalOrdered.length - 1) : 0;
    const totalStack = effectiveThickness + internalSum + leadingGap + internalGap;
    let inputThickness = baseThickness;
    if (totalStack > inputThickness) {
      inputThickness = totalStack;
    }

    // Place input near the top if we have Internal outputs so the curves have room.
    let yInputTop;
    if (internalOrdered.length === 0) {
      yInputTop = flowY0 + (flowH - inputThickness) / 2;
    } else {
      yInputTop = flowY0 + 28;
      const yTargetsTop = yInputTop + inputThickness + 90;
      if (yTargetsTop > flowY1 - 60) {
        yInputTop = Math.max(flowY0 + 8, flowY1 - 60 - 90 - inputThickness);
      }
    }

    const yInputCenter = yInputTop + inputThickness / 2;

    const defs = svg.append("defs");
    const inputGradId = `input-grad-${Math.random().toString(36).slice(2, 8)}`;
    const inputGradient = defs
      .append("linearGradient")
      .attr("id", inputGradId)
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "100%")
      .attr("y2", "0%");
    inputGradient.append("stop").attr("offset", "0%").attr("stop-color", "#dbeafe");
    inputGradient.append("stop").attr("offset", "100%").attr("stop-color", inputColor);

    const flows = inner
      .append("g")
      .attr("fill", "none")
      .attr("stroke-linecap", "butt")
      .attr("stroke-linejoin", "round");

    const heads = inner.append("g");
    const labels = inner.append("g");

    // Input block (rectangle)
    inner
      .append("rect")
      .attr("x", flowX0)
      .attr("y", yInputTop)
      .attr("width", inputBlockW)
      .attr("height", inputThickness)
      .attr("fill", `url(#${inputGradId})`);

    // Input label (left)
    const inputLine2 =
      showPercents && unit !== "%"
        ? `${formatNumber(inputValue)} ${unit} (100%)`
        : `${formatNumber(inputValue)} ${unit}`;
    addLabelBox(
      labels,
      flowX0 - 16,
      yInputCenter - 22,
      [inputName, inputLine2],
      "end",
      inputColor
    );

    // Effective (green) arrow: straight to the right.
    if (effective && effectiveThickness > 0) {
      const yEffTop = yInputTop;
      const yEffCenter = yEffTop + effectiveThickness / 2;
      const baseX = drawArrowRight(heads, effectiveTipX, yEffCenter, effectiveThickness, effectiveColor);
      inner
        .append("rect")
        .attr("x", splitX)
        .attr("y", yEffTop)
        .attr("width", Math.max(0, baseX - splitX + 1))
        .attr("height", effectiveThickness)
        .attr("fill", effectiveColor);

      const percent = inputValue > 0 ? (effective.value / inputValue) * 100 : 0;
      const line1 = showPercents ? `${formatPercent(percent)} ${effective.name}` : effective.name;
      const line2 = unit === "%" ? "" : `${formatNumber(effective.value)} ${unit}`;

      addLabelBox(labels, effectiveLabelX, yEffCenter - 18, line2 ? [line1, line2] : [line1], "start", effectiveColor);
    }

    // Internal (red) arrows: curved downward, stacked and separated.
    if (internalOrdered.length > 0) {
      let xInternal = splitX + flowW * 0.65;
      xInternal = Math.max(xInternal, splitX + 140);
      xInternal = Math.min(xInternal, flowX1 - 12);
      const yTargetsTop = yInputTop + inputThickness + 90;
      const yTargetsBottom = flowY1 - 26;
      const n = internalOrdered.length;
      const range = Math.max(0, yTargetsBottom - yTargetsTop);

      let yCursor = yInputTop + effectiveThickness + leadingGap;
      const layouts = internalOrdered.map((output, idx) => {
        const thickness = internalThicknesses[idx] || 0;
        const yStart = yCursor + thickness / 2;
        yCursor += thickness + (idx < n - 1 ? gap : 0);

        const yTip = n === 1 ? yTargetsBottom : yTargetsTop + range * (idx / (n - 1));
        const yBase = yTip - arrowLenFor(thickness);
        const dx = xInternal - splitX;
        const dy = yBase - yStart;
        const cornerR = clamp(18, Math.min(dx * 0.45, dy * 0.45), 60);
        const pathD = `M ${splitX} ${yStart} L ${xInternal - cornerR} ${yStart} A ${cornerR} ${cornerR} 0 0 1 ${xInternal} ${yStart + cornerR} L ${xInternal} ${yBase + 1}`;
        return {
          output,
          idx,
          thickness,
          yTip,
          yBase,
          pathD,
          color: internalColorFor(idx),
        };
      });

      const drawOrder = layouts.slice().sort((a, b) => b.thickness - a.thickness);
      drawOrder.forEach((item) => {
        if (item.thickness <= 0) return;
        drawFlow(flows, item.pathD, item.thickness, item.color, null);
        drawArrowDown(heads, xInternal, item.yTip, item.thickness, item.color);
      });

      layouts.forEach((item) => {
        if (item.thickness <= 0) return;
        const percent = inputValue > 0 ? (item.output.value / inputValue) * 100 : 0;
        const line1 = showPercents ? `${formatPercent(percent)} ${item.output.name}` : item.output.name;
        const line2 = unit === "%" ? "" : `${formatNumber(item.output.value)} ${unit}`;

        const labelX = xInternal + item.thickness / 2 + 18;
        addLabelBox(labels, labelX, item.yTip - 18, line2 ? [line1, line2] : [line1], "start", item.color);
      });
    }
  }

  function generateChart() {
    const inputValueRaw = parseFloat(inputValueEl.value);
    const inputValue = Number.isFinite(inputValueRaw) ? inputValueRaw : 0;
    const inputName = inputNameEl.value.trim() || "Input energy";
    const unit = unitEl.value;
    const diagramTitle = diagramTitleEl.value.trim();
    const autoBalance = autoBalanceEl.checked;
    const showPercents = showPercentsEl.checked;
    const colorByType = colorByTypeEl.checked;

    if (inputValue <= 0) {
      setMessage("Enter a valid input value (> 0).", "error");
      return;
    }

    const outputsRaw = getOutputsFromUi();
    const filteredOutputs = outputsRaw.filter((output) => output.value > 0);

    if (filteredOutputs.length < 1) {
      setMessage("Add at least one output with a value > 0.", "error");
      return;
    }

    const totalOutputs = filteredOutputs.reduce((sum, output) => sum + output.value, 0);
    const remaining = inputValue - totalOutputs;

    if (remaining > 0 && autoBalance) {
      filteredOutputs.push({
        name: "Other / Unaccounted",
        value: remaining,
        type: "internal",
      });
    }

    if (totalOutputs > inputValue) {
      setMessage(
        "Warning: outputs exceed the input. Review values if you want to conserve energy.",
        "warn"
      );
    } else if (remaining > 0 && autoBalance) {
      setMessage("Added Other / Unaccounted to balance the energy.", "ok");
    } else {
      setMessage("Diagram updated.", "ok");
    }

    const payload = {
      inputName,
      inputValue,
      unit,
      diagramTitle,
      outputs: filteredOutputs,
      showPercents,
      colorByType,
    };

    lastRenderPayload = payload;
    renderSankey(payload);
    buildResultsTable(filteredOutputs, inputValue, unit);
    downloadBtn.disabled = false;
  }

  function downloadPng() {
    const svg = chartEl.querySelector("svg");
    if (!svg) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = svg.viewBox.baseVal.width || chartEl.clientWidth;
      canvas.height = svg.viewBox.baseVal.height || chartEl.clientHeight;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#f7f8fb";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0);
      URL.revokeObjectURL(url);
      const link = document.createElement("a");
      link.download = "sankey-energia.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    image.onerror = () => {
      setMessage("Could not export the image.", "error");
    };
    image.src = url;
  }

  function resetForm() {
    diagramTitleEl.value = "";
    inputNameEl.value = "Input energy";
    inputValueEl.value = "";
    unitEl.value = "J";
    autoBalanceEl.checked = true;
    showPercentsEl.checked = true;
    colorByTypeEl.checked = true;
    presetEl.value = "";
    outputsTable.innerHTML = "";
    for (let i = 0; i < DEFAULT_OUTPUTS; i += 1) {
      addOutput({ name: "", value: "", type: i === 0 ? "effective" : "internal" });
    }
    resultsEl.innerHTML = "";
    downloadBtn.disabled = true;
    lastRenderPayload = null;
    clearChart();
    setMessage("Form reset.", "");
  }

  function applyPreset(presetKey) {
    const preset = PRESETS[presetKey];
    if (!preset) {
      setMessage("Choose a valid preset.", "warn");
      return;
    }
    diagramTitleEl.value = preset.title;
    inputNameEl.value = preset.inputName;
    inputValueEl.value = preset.inputValue;
    unitEl.value = preset.unit;
    outputsTable.innerHTML = "";
    preset.outputs.forEach((output) => addOutput(output));
    while (outputsTable.children.length < DEFAULT_OUTPUTS) {
      addOutput({ name: "", value: "", type: "internal" });
    }
    setMessage("Preset loaded. You can adjust values before generating.", "ok");
  }

  addOutputBtn.addEventListener("click", () => addOutput({ name: "", value: "", type: "internal" }));
  generateBtn.addEventListener("click", generateChart);
  resetBtn.addEventListener("click", resetForm);
  loadPresetBtn.addEventListener("click", () => applyPreset(presetEl.value));

  downloadBtn.addEventListener("click", () => {
    if (downloadBtn.disabled) return;
    downloadPng();
  });

  window.addEventListener("resize", () => {
    if (lastRenderPayload) {
      renderSankey(lastRenderPayload);
    }
  });

  resetForm();
})();
