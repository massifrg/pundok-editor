import pathBounds from 'svg-path-bounds';
import svgpath from 'svgpath';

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
  maxX = 24,
  maxY = 24,
  padding = 0,
): string {
  const [left, top, right, bottom] = pathBounds(pathData);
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

  let fitted = svgpath(pathData)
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
