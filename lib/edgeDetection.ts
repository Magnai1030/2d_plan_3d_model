export interface DetectedLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// Call the server-side potrace API and return detected wall lines
// in the image's natural pixel coordinate space.
// Returns lines in natural image pixel coordinates (same space as the uploaded image).
export async function detectWalls(
  imageElement: HTMLImageElement,
  _canvasWidth: number,
  _canvasHeight: number,
): Promise<DetectedLine[]> {
  const base64 = imageToBase64(imageElement);

  const res = await fetch('/api/detect-walls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64: base64 }),
  });
  if (!res.ok) throw new Error(`detect-walls API error: ${res.status}`);

  const { svg, svgWidth, svgHeight } = await res.json() as { svg: string; svgWidth: number; svgHeight: number };
  const natW = imageElement.naturalWidth;
  const natH = imageElement.naturalHeight;
  // Scale from SVG coordinate space → natural image pixel space
  const segments = parseSvgPaths(svg, natW / svgWidth, natH / svgHeight);
  const snapped = snapToAxisAligned(segments);
  const merged = mergeCollinear(snapped);

  const diagonal = Math.hypot(natW, natH);
  const minLen = diagonal * 0.015;
  return merged.filter((l) => Math.hypot(l.x2 - l.x1, l.y2 - l.y1) >= minLen);
}

// Convert an img element to a base64 data URL via an offscreen canvas
function imageToBase64(img: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL('image/png');
}

// Parse all SVG <path> d attributes and return straight line segments.
// Potrace emits paths made of M (moveto) and L (lineto) commands.
// We extract each consecutive point pair as a line segment.
function parseSvgPaths(svg: string, scaleX: number, scaleY: number): DetectedLine[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svg, 'image/svg+xml');

  const lines: DetectedLine[] = [];

  doc.querySelectorAll('path').forEach((path) => {
    const d = path.getAttribute('d') ?? '';
    const commands = d.match(/[MLCZ][^MLCZ]*/g) ?? [];
    let points: { x: number; y: number }[] = [];

    for (const cmd of commands) {
      const type = cmd[0];
      const nums = cmd.slice(1).trim().match(/-?[\d.]+(?:e[+-]?\d+)?/gi)?.map(Number) ?? [];

      if (type === 'M' || type === 'L') {
        for (let i = 0; i + 1 < nums.length; i += 2) {
          points.push({ x: nums[i] * scaleX, y: nums[i + 1] * scaleY });
        }
      } else if (type === 'C') {
        for (let i = 0; i + 5 < nums.length; i += 6) {
          points.push({ x: nums[i + 4] * scaleX, y: nums[i + 5] * scaleY });
        }
      } else if (type === 'Z') {
        if (points.length > 0) points.push(points[0]);
        for (let i = 0; i + 1 < points.length; i++) {
          lines.push({ x1: points[i].x, y1: points[i].y, x2: points[i + 1].x, y2: points[i + 1].y });
        }
        points = [];
      }
    }
    for (let i = 0; i + 1 < points.length; i++) {
      lines.push({ x1: points[i].x, y1: points[i].y, x2: points[i + 1].x, y2: points[i + 1].y });
    }
  });

  return lines;
}

// Snap lines within 12° of horizontal or vertical to perfectly axis-aligned.
// Rounds all coordinates to integers so sub-pixel potrace values collapse cleanly.
// Diagonals are dropped.
function snapToAxisAligned(lines: DetectedLine[], angleTolerance = 12): DetectedLine[] {
  return lines.flatMap((l) => {
    const dx = l.x2 - l.x1;
    const dy = l.y2 - l.y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return [];

    const angleDeg = Math.abs(Math.atan2(dy, dx) * (180 / Math.PI));

    // Near-horizontal
    if (angleDeg <= angleTolerance || angleDeg >= 180 - angleTolerance) {
      const y = Math.round((l.y1 + l.y2) / 2);
      const x1 = Math.round(Math.min(l.x1, l.x2));
      const x2 = Math.round(Math.max(l.x1, l.x2));
      return [{ x1, y1: y, x2, y2: y }];
    }
    // Near-vertical
    if (Math.abs(angleDeg - 90) <= angleTolerance) {
      const x = Math.round((l.x1 + l.x2) / 2);
      const y1 = Math.round(Math.min(l.y1, l.y2));
      const y2 = Math.round(Math.max(l.y1, l.y2));
      return [{ x1: x, y1, x2: x, y2 }];
    }
    return [];
  });
}

// Merge collinear axis-aligned segments, collapsing inner+outer wall edges into one centerline.
// wallThickness: maximum perpendicular distance between two parallel lines to treat as one wall.
function mergeCollinear(lines: DetectedLine[], wallThickness = 3, gapTol = 5): DetectedLine[] {
  const isH = (l: DetectedLine) => l.y1 === l.y2;
  const horiz = lines.filter(isH);
  const vert  = lines.filter((l) => !isH(l));

  // Group parallel segments whose perpendicular offset is within wallThickness,
  // then collapse each group to a single centerline segment.
  function clusterAndCollapse(segs: DetectedLine[], axis: 'h' | 'v'): DetectedLine[] {
    const track = (l: DetectedLine) => axis === 'h' ? l.y1 : l.x1;
    segs.sort((a, b) => track(a) - track(b));

    // Cluster by comparing to the first track in the cluster (not the last),
    // so the cluster cannot chain-extend beyond wallThickness total.
    const clusters: DetectedLine[][] = [];
    for (const seg of segs) {
      const last = clusters[clusters.length - 1];
      const clusterStart = last ? track(last[0]) : -Infinity;
      if (last && track(seg) - clusterStart <= wallThickness) {
        last.push(seg);
      } else {
        clusters.push([seg]);
      }
    }

    // Collapse each cluster: centerline at average track, span = union of all segments
    return clusters.map((cluster) => {
      const avgTrack = Math.round(cluster.reduce((s, l) => s + track(l), 0) / cluster.length);
      const spanMin = Math.min(...cluster.map((l) => axis === 'h' ? l.x1 : l.y1));
      const spanMax = Math.max(...cluster.map((l) => axis === 'h' ? l.x2 : l.y2));
      if (axis === 'h') return { x1: spanMin, y1: avgTrack, x2: spanMax, y2: avgTrack };
      else              return { x1: avgTrack, y1: spanMin, x2: avgTrack, y2: spanMax };
    });
  }

  // Within each track, merge overlapping/adjacent spans along the main axis.
  function mergeSpans(segs: DetectedLine[], axis: 'h' | 'v'): DetectedLine[] {
    const track = (l: DetectedLine) => axis === 'h' ? l.y1 : l.x1;

    // Group by track value (already integers after snap)
    const groups = new Map<number, DetectedLine[]>();
    for (const s of segs) {
      const t = track(s);
      if (!groups.has(t)) groups.set(t, []);
      groups.get(t)!.push(s);
    }

    const out: DetectedLine[] = [];
    for (const group of groups.values()) {
      group.sort((a, b) => (axis === 'h' ? a.x1 - b.x1 : a.y1 - b.y1));
      let cur = { ...group[0] };
      for (let i = 1; i < group.length; i++) {
        const cand = group[i];
        const curMax  = axis === 'h' ? cur.x2  : cur.y2;
        const candMin = axis === 'h' ? cand.x1 : cand.y1;
        const candMax = axis === 'h' ? cand.x2 : cand.y2;
        if (candMin <= curMax + gapTol) {
          if (axis === 'h') cur.x2 = Math.max(curMax, candMax);
          else              cur.y2 = Math.max(curMax, candMax);
        } else {
          out.push(cur);
          cur = { ...cand };
        }
      }
      out.push(cur);
    }
    return out;
  }

  const result: DetectedLine[] = [];
  if (horiz.length) result.push(...mergeSpans(clusterAndCollapse(horiz, 'h'), 'h'));
  if (vert.length)  result.push(...mergeSpans(clusterAndCollapse(vert,  'v'), 'v'));
  return result;
}
