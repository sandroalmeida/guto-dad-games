// The port frame sits in screen space so the view through the glass stays at full resolution.
const rib = `
  <path fill="url(#rim)" d="M0 0H480L418 31 185 45Q114 52 98 123L61 385 57 545Q62 626 143 661L120 718H0Z"/>
  <path d="M411 27 183 40Q109 47 93 120L55 385 51 546Q57 634 148 668" fill="none" stroke="#0b151e" stroke-width="13"/>
  <path d="M411 33 183 46Q115 53 99 122L62 386 58 544Q65 629 150 662" fill="none" stroke="#668394" stroke-width="2.5"/>
  <path d="M6 4 93 108 75 192 0 225M1 602 60 626 97 685" stroke="#080e18" stroke-width="13" fill="none"/>
  <path stroke="#ffbc44" stroke-width="6" d="M72 219 56 329M52 343 50 358M198 26H306"/>
  <path stroke="#64ddff" stroke-width="3" d="M47 385 42 503M79 172 84 132"/>
  ${[80, 180, 310, 420, 530, 615].map((y, i) => `<circle cx="${[71, 48, 28, 22, 20, 42][i]}" cy="${y}" r="11" fill="url(#bolt)" stroke="#020712" stroke-width="3"/>`).join('')}
  <path fill="#060d14" stroke="#3a4853" stroke-width="4" d="M0 620 149 638 216 681 482 696 515 800H0Z"/>
  <path fill="#152735" stroke="#293b43" stroke-width="5" d="M0 638 130 650 198 696 452 710 476 800H0Z"/>
  <path fill="#031620" stroke="#040a0d" stroke-width="9" d="M68 697 398 721 420 802H86Z"/>
  <path stroke="#3abccb" stroke-width="2" d="M90 712 387 732"/>
  ${Array.from({ length: 6 }, (_, i) => `<rect x="${58 + i * 14}" y="${663 + i * 1.5}" width="7" height="15" fill="${i === 5 ? '#f8b346' : '#54d9d9'}" rx="2"/>`).join('')}`
export function cockpit() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 800" preserveAspectRatio="none">
  <defs>
    <linearGradient id="rim" x2="1" y2=".1"><stop stop-color="#07151f"/><stop offset=".18" stop-color="#334c58"/><stop offset=".23" stop-color="#142530"/><stop offset="1" stop-color="#021321"/></linearGradient>
    <radialGradient id="bolt"><stop stop-color="#101b24"/><stop offset=".45" stop-color="#121c27"/><stop offset=".51" stop-color="#637282"/><stop offset="1" stop-color="#162331"/></radialGradient>
    <linearGradient id="dash" x2="0" y2="1"><stop stop-color="#456275"/><stop offset=".08" stop-color="#122737"/><stop offset=".25" stop-color="#061522"/><stop offset="1" stop-color="#02060b"/></linearGradient>
    <radialGradient id="scope"><stop stop-color="#00606a"/><stop offset="1" stop-color="#04262f"/></radialGradient>
  </defs>
  ${rib}<g transform="translate(1440) scale(-1 1)">${rib}</g>
  <path fill="url(#dash)" d="M285 0H1155L1097 31 858 38 822 55H618L582 38 343 31Z"/>
  <path fill="#03111b" stroke="#273b46" stroke-width="5" d="M610 3H830L810 39H630Z"/>
  <g fill="#82edf4">${Array.from({ length: 15 }, (_, i) => `<rect x="${643 + i * 10.5}" y="17" width="6" height="7" rx="1"/>`).join('')}</g>
  <path d="M333 800 383 701 581 675 624 653H816L859 675 1057 701 1107 800Z" fill="url(#dash)" stroke="#020d17" stroke-width="6"/>
  <g class="console" transform="translate(720 751)">
    <circle r="92" fill="#09121c" stroke="#38444c" stroke-width="5"/>
    <circle r="78" fill="url(#scope)" stroke="#64a3b3" stroke-width="2"/>
    <g fill="none" stroke="#58c5bf" opacity=".65">
      <circle r="54"/><circle r="32"/><path d="M0-79V76M-78 0H78"/>
      <circle r="73" stroke-width="5" stroke-dasharray="1 7.45"/>
    </g>
    <path d="M0 0V-75L-36-65Z" fill="#7af8ce" opacity=".35"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite"/></path>
    <circle id="blip" r="5" fill="#ffc849"/>
    <path d="M0-9 6 6 0 3-6 6Z" fill="white"/>
  </g>
  ${[0, 1]
    .map(
      (i) => `<g class="console" transform="translate(${i ? 920 : 520},745) rotate(${i ? 6 : -6})">
    <rect x="-80" y="-35" width="160" height="76" rx="8" fill="#061d28" stroke="#0a0d11" stroke-width="9"/>
    <text x="0" y="2" id="${i ? 'readRight' : 'readLeft'}" text-anchor="middle" fill="#85fcff" font-size="27" font-family="monospace"></text>
    ${Array.from({ length: 16 }, (_, j) => `<rect x="${-64 + j * 8}" y="14" width="5" height="9" fill="${j > 12 ? '#efa738' : '#3cbfc0'}"/>`).join('')}
  </g>`,
    )
    .join('')}
  </svg>`
}
