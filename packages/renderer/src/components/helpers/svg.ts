import svgpath from 'svgpath';

type SvgPathSegment = [string, ...number[]];

function pathBounds(pathData: string): [number, number, number, number] {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const segments = (svgpath(pathData).unshort().unarc().abs() as unknown as {
    segments: SvgPathSegment[];
  }).segments;
  let currentX = 0;
  let currentY = 0;
  let subpathX = 0;
  let subpathY = 0;
  for (const segment of segments) {
    const coordinates = segment.slice(1) as number[];
    const command = segment[0];
    const points =
      command === 'H'
        ? coordinates.map((x) => [x, currentY])
        : command === 'V'
          ? coordinates.map((y) => [currentX, y])
          : Array.from({ length: coordinates.length / 2 }, (_, index) => [
              coordinates[index * 2],
              coordinates[index * 2 + 1],
            ]);
    for (const [x, y] of points) {
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.max(bounds[2], x);
      bounds[3] = Math.max(bounds[3], y);
    }
    if (command === 'H') currentX = coordinates.at(-1) ?? currentX;
    else if (command === 'V') currentY = coordinates.at(-1) ?? currentY;
    else if (coordinates.length >= 2) {
      currentX = coordinates.at(-2) ?? currentX;
      currentY = coordinates.at(-1) ?? currentY;
    } else if (command === 'Z') {
      currentX = subpathX;
      currentY = subpathY;
    }
    if (command === 'M') {
      subpathX = currentX;
      subpathY = currentY;
    }
  }
  return bounds as [number, number, number, number];
}

export function extractSvgPathData(svg: string): string {
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const pathData = Array.from(document.querySelectorAll('path[d]'))
    .map((pathElement) => pathElement.getAttribute('d')?.trim())
    .filter((value): value is string => !!value)
    .join(' ');
  if (document.querySelector('parsererror') || !pathData) {
    throw new Error('The SVG does not contain a path with a d attribute.');
  }
  return pathData;
}

/**
 * Scales and centers an SVG path inside the given rectangle.
 */
export function fitSvgPathToIcon(
  pathData: string,
  minX = 0,
  minY = 0,
  maxX = 23,
  maxY = 23,
  padding = 0,
): string {
  const normalizedPathData = /(?:^|[\s,])[Aa](?=[\s,]|[-+]?\d)/.test(
    pathData,
  )
    ? svgpath(pathData).unshort().unarc().abs().toString()
    : pathData;
  const [left, top, right, bottom] = pathBounds(normalizedPathData);
  const targetLeft = minX + padding;
  const targetTop = minY + padding;
  const targetRight = maxX - padding;
  const targetBottom = maxY - padding;
  if (targetRight <= targetLeft || targetBottom <= targetTop) {
    throw new Error('The icon padding must leave a non-empty target area.');
  }

  const width = right - left;
  const height = bottom - top;
  const targetWidth = targetRight - targetLeft;
  const targetHeight = targetBottom - targetTop;
  const scale =
    width > 0 || height > 0
      ? Math.min(
        width > 0 ? targetWidth / width : Number.POSITIVE_INFINITY,
        height > 0 ? targetHeight / height : Number.POSITIVE_INFINITY,
      )
      : 1;
  const offsetX = targetLeft + (targetWidth - width * scale) / 2;
  const offsetY = targetTop + (targetHeight - height * scale) / 2;

  let fitted = svgpath(normalizedPathData)
    .translate(-left, -top)
    .scale(scale)
    .translate(offsetX, offsetY)
    .round(1)
    .toString();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const [fittedLeft, fittedTop, fittedRight, fittedBottom] =
      pathBounds(fitted);
    const fittedWidth = fittedRight - fittedLeft;
    const fittedHeight = fittedBottom - fittedTop;
    const correction =
      Math.min(
        targetWidth / Math.max(fittedWidth, Number.EPSILON),
        targetHeight / Math.max(fittedHeight, Number.EPSILON),
        1,
      ) * 0.98;
    if (
      fittedLeft >= targetLeft &&
      fittedTop >= targetTop &&
      fittedRight <= targetRight &&
      fittedBottom <= targetBottom
    ) {
      break;
    }
    const correctionX =
      targetLeft + (targetWidth - fittedWidth * correction) / 2;
    const correctionY =
      targetTop + (targetHeight - fittedHeight * correction) / 2;
    fitted = svgpath(fitted)
      .translate(-fittedLeft, -fittedTop)
      .scale(correction)
      .translate(correctionX, correctionY)
      .round(1)
      .toString();
  }
  return fitted;
}

export function normalizeSvgIconPath(icon: string, padding = 1): string {
  try {
    return fitSvgPathToIcon(icon, 0, 0, 24, 24, padding);
  } catch {
    return icon;
  }
}
