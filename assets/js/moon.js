// Gives the moon its phase on every element that carries data-moon: tonight's, or that of the day named
// (data-moon="2026-12-04", at 9 pm in Montréal). The moon itself is a photograph, shown by the page
// (--ornament-moon); here a mask is laid over it (--phase): the sunlit part whole, its edge toward the dark side
// a little soft, and of the dark side a faint rim.
//
// The phase is the real moon's: how far it has run ahead of the sun along the ecliptic at that instant (0° new,
// 90° first quarter, 180° full), from their mean places and the largest terms of their motion: J. Meeus, Astronomical
// Algorithms, 2nd ed., ch. 47 (the Moon's longitude, table 47.A) and ch. 25 (the Sun's equation of centre). It meets
// the US Naval Observatory's times of the 99 phases of 2026 and 2027 within half an hour (scripts/moon.test.mjs).
// Seen from the north: lit on the right while it waxes. The sunlit part is bounded by the limb, half a circle, and by
// the terminator, half an ellipse whose width is the cosine of that angle.

// How far the moon stands from the sun at an instant (milliseconds since 1970), in degrees from 0 to 360.
export function elongation(ms) {
  const T = (ms / 864e5 - 10957.5) / 36525, sin = a => Math.sin(a * Math.PI / 180);   // Julian centuries since noon of 1 January 2000
  // the means: the moon from the sun, the sun's anomaly, the moon's anomaly, the moon from its node
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
  const moon = 6.288774 * sin(N) + 1.274027 * sin(2 * D - N) + .658314 * sin(2 * D) + .213618 * sin(2 * N) - .185116 * sin(M) - .114332 * sin(2 * F);
  const sun = 1.914602 * sin(M) + .019993 * sin(2 * M);
  return ((D + moon - sun) % 360 + 360) % 360;
}

for (const moon of globalThis.document?.querySelectorAll('[data-moon]') ?? []) {   // no page where the function alone is tested
  const when = moon.dataset.moon ? Date.parse(moon.dataset.moon + 'T21:00:00-05:00') : Date.now();
  const age = elongation(when) / 360, c = Math.cos(2 * Math.PI * age), waxing = age < .5;
  const lit = `M50 0A50 50 0 0 ${+waxing} 50 100A${(Math.abs(c) * 50).toFixed(2)} 50 0 0 ${+(waxing ? c < 0 : c > 0)} 50 0Z`;
  const mask = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><filter id='soft' x='-10%' y='-10%' width='120%' height='120%'><feGaussianBlur stdDeviation='1.4'/></filter><circle cx='50' cy='50' r='49.3' fill='none' stroke='black' stroke-opacity='.34' stroke-width='1.4'/><path filter='url(%23soft)' d='${lit}'/></svg>`;
  moon.style.setProperty('--phase', `url("data:image/svg+xml,${mask.replace(/</g, '%3C').replace(/>/g, '%3E')}")`);
  if (!moon.dataset.phases) continue;
  const phase = moon.dataset.phases.split('|')[Math.round(age * 8) % 8], says = moon.parentElement.querySelector('.moon-says');   // named for a reader of the screen, and beside the moon where the page leaves room
  moon.setAttribute('aria-label', phase); if (says) says.textContent = phase;
}
