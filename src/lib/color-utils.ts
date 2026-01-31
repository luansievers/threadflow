/**
 * Calculate relative luminance according to WCAG formula
 * https://www.w3.org/TR/WCAG20-TECHS/G17.html
 */
function getRelativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const val = c / 255
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

/**
 * Calculate contrast ratio between two colors
 * WCAG AA requires 4.5:1 for normal text
 * WCAG AAA requires 7:1 for normal text
 */
export function getContrastRatio(color1: string, color2: string): number {
  const rgb1 = hexToRgb(color1)
  const rgb2 = hexToRgb(color2)

  if (!rgb1 || !rgb2) return 1

  const lum1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b)
  const lum2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b)

  const lighter = Math.max(lum1, lum2)
  const darker = Math.min(lum1, lum2)

  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Get optimal text color (black or white) for a given background color
 */
export function getTextColorForBackground(bgColor: string): string {
  const whiteContrast = getContrastRatio(bgColor, '#ffffff')
  const blackContrast = getContrastRatio(bgColor, '#000000')

  return whiteContrast > blackContrast ? '#ffffff' : '#000000'
}

/**
 * Check if contrast meets WCAG AA standard (4.5:1)
 */
export function meetsWCAGAA(bgColor: string, textColor: string): boolean {
  return getContrastRatio(bgColor, textColor) >= 4.5
}

/**
 * Convert hex color to RGB
 */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}

/**
 * Calculate color distance using CIE76 formula (simpler than CIEDE2000)
 * Returns a value where smaller = more similar
 * Typically, distance < 50 indicates very similar colors
 */
export function getColorDistance(color1: string, color2: string): number {
  const rgb1 = hexToRgb(color1)
  const rgb2 = hexToRgb(color2)

  if (!rgb1 || !rgb2) return Infinity

  const rDiff = rgb1.r - rgb2.r
  const gDiff = rgb1.g - rgb2.g
  const bDiff = rgb1.b - rgb2.b

  return Math.sqrt(rDiff * rDiff + gDiff * gDiff + bDiff * bDiff)
}

/**
 * Check if a color is similar to any existing colors
 * Returns the name of the similar tag, or null if no conflict
 */
export function findSimilarColor(
  newColor: string,
  existingColors: Array<{ name: string; color: string }>,
  threshold = 50
): string | null {
  for (const existing of existingColors) {
    const distance = getColorDistance(newColor, existing.color)
    if (distance < threshold) {
      return existing.name
    }
  }
  return null
}
