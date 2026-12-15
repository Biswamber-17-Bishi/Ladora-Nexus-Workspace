export const CHART_COLORS = [
  "#22d3ee",
  "#818cf8",
  "#f472b6",
  "#fbbf24",
  "#34d399",
  "#fb7185",
  "#a78bfa",
  "#38bdf8",
  "#f59e0b",
  "#2dd4bf",
];

/**
 * Serialise the first SVG inside a container to a PNG download.
 */
export const downloadChartAsPng = async (container, filename = "laddlo-chart.png") => {
  const svg = container?.querySelector("svg");

  if (!svg) {
    throw new Error("This chart cannot be downloaded as an image.");
  }

  const clone = svg.cloneNode(true);
  const box = svg.getBoundingClientRect();
  const width = Math.max(640, Math.round(box.width || 720));
  const height = Math.max(360, Math.round(box.height || 380));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("viewBox", `0 0 ${width} ${height}`);

  // Recharts inherits colours from CSS at runtime; inline the computed fills.
  const sourceNodes = svg.querySelectorAll("*");
  const cloneNodes = clone.querySelectorAll("*");

  sourceNodes.forEach((node, index) => {
    const target = cloneNodes[index];

    if (!target) return;

    const computed = window.getComputedStyle(node);

    for (const property of ["fill", "stroke", "stroke-width", "opacity", "font-size", "font-family"]) {
      const value = computed.getPropertyValue(property);

      if (value && value !== "none") target.setAttribute(property, value);
    }
  });

  const serialised = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialised], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height * 2;
      const context = canvas.getContext("2d");
      context.fillStyle = "#0b1020";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.scale(2, 2);
      context.drawImage(image, 0, 0, width, height);
      canvas.toBlob((png) => {
        URL.revokeObjectURL(url);

        if (!png) {
          reject(new Error("Could not export the chart."));
          return;
        }

        const anchor = document.createElement("a");
        anchor.href = URL.createObjectURL(png);
        anchor.download = filename;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(anchor.href), 10_000);
        resolve();
      }, "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not export the chart."));
    };
    image.src = url;
  });
};
