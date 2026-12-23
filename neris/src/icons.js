const paths = {
  play: '<path fill="currentColor" stroke="none" d="M5 3a1 1 0 0 1 1.5-.86l15 9a1 1 0 0 1 0 1.72l-15 9A1 1 0 0 1 5 21z"/>',
  next: '<path d="m6 6 6 6-6 6m7-12 6 6-6 6"/>',
  atlas: '<path d="m2 5.5 6.6-3 6.8 3 6.6-3v16l-6.6 3-6.8-3-6.6 3zm6.6-3v16m6.8-13v16"/>',
  book: '<path d="M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
  gamepad:
    '<path d="M7 5h10q4 0 5 10c.6 5-1.7 6-6 1H8c-4.3 5-6.6 4-6-1Q3 5 7 5Zm.5 3.5v5m-2.5-2.5h5m5.3.8h.2m2.4-2.5h.2"/>',
  settings:
    '<path d="m10 2-.7 2.4-2 .9L5 4.4 2.7 8l1.9 2-.1 2.8L2.7 15l2.2 3.7 2.5-.7 2 1.3.6 2.5h4l.7-2.5 2-1.2 2.5.6 2-3.7-1.8-2 .1-2.9 1.8-2L19 4.4l-2.4.9-2-1L14 2Z"/><circle cx="12" cy="12" r="3.5"/>',
  sound: '<path d="M10.5 4 5 9H2v6h3l5.5 5zM15 8a5.4 5.4 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/>',
  mute: '<path d="M10.5 4 5 9H2v6h3l5.5 5zM15 9l6 6m0-6-6 6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
  planet:
    '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="12.4" ry="3.1" transform="rotate(-32,12,12)"/><path d="M5 4V1m-1.5 1.5h3M19 21h.1"/>',
  pause: '<path stroke-width="3" d="M8.5 5v14m7-14v14"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  chevron: '<path d="m5 15 7-7 7 7"/>',
  scan: '<path d="M8 3H3v5m18 0V3h-5M3 16v5h5m8 0h5v-5M2 12h20"/>',
  sonar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8"/>',
  pilot: '<path d="M12 2 3 21l9-5 9 5z"/>',
  view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  lamp: '<path d="M10 5c14-4 14 18 0 14Zm-3 1-5 2m5 3-5 2m5 3-5 2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  back: '<path d="m11 5-7 7 7 7m-7-7h16"/>',
}
export function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    '</svg>'
  )
}
export function paintIcons(el = document) {
  for (const item of el.querySelectorAll('[data-icon]')) item.innerHTML = icon(item.dataset.icon)
}
