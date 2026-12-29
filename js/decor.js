// Shelf decorations, drawn to sit on the bottom edge of their box.
const DECOR = {
  fern: { w: 74, h: 104, svg: `<g fill="none" stroke="#6f9a5b" stroke-width="5" stroke-linecap="round"><path d="M37 68Q34 34 37 8"/><path d="M36 68Q24 38 10 30"/><path d="M38 68Q50 38 64 30"/><path d="M35 68Q18 54 6 56"/><path d="M39 68Q56 54 68 56"/><path d="M37 68Q28 34 22 14"/><path d="M37 68Q46 34 52 14"/></g><path fill="#b5623c" d="M17 66h40l-6 38H23z"/><path fill="#cb7a50" d="M14 62h46v10H14z"/>` },
  candle: { w: 44, h: 92, svg: `<path fill="#f6c45c" d="M22 6q9 13 0 22q-9-9 0-22z"/><path stroke="#3a2a1c" stroke-width="2" d="M22 26v8"/><path fill="#f3e9d2" d="M14 34h16v44H14z"/><path fill="#dccdaa" d="M25 34h5v44h-5z"/><path fill="#c9973f" d="M4 78h36l-5 14H9z"/>` },
  teacup: { w: 70, h: 62, svg: `<g fill="none" stroke="#e9dfc9" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"><path d="M24 18q-5-6 0-12"/><path d="M36 18q-5-6 0-12"/></g><path fill="none" stroke="#dfe6e4" stroke-width="5" d="M51 32q14-2 11 9q-2 8-15 7"/><path fill="#eef2f0" d="M8 26h44q0 28-14 30H22Q8 54 8 26z"/><path fill="#5c86a0" d="M9 33h42l-1 5H10z"/><path fill="#cfd9d6" d="M4 56h54v6H4z"/>` },
  hourglass: { w: 60, h: 100, svg: `<path fill="#dfe9e6" fill-opacity=".35" stroke="#dfe9e6" stroke-width="3" d="M14 12h32q0 26-13 38q13 12 13 38H14q0-26 13-38Q14 38 14 12z"/><path fill="#e0ae55" d="M19 28h22q-3 12-11 20q-8-8-11-20zM17 86q2-14 13-18q11 4 13 18z"/><path stroke="#e0ae55" stroke-width="2" d="M30 48v22"/><path fill="#7a3f2a" d="M6 2h48v10H6zM6 88h48v12H6z"/>` },
  clock: { w: 84, h: 88, svg: `<path fill="#7a3f2a" d="M6 80V42a36 36 0 0 1 72 0v38z"/><path fill="#5c2d1d" d="M0 78h84v10H0z"/><circle cx="42" cy="42" r="25" fill="#f3e9d2" stroke="#c9973f" stroke-width="4"/><path stroke="#2b2118" stroke-width="3" stroke-linecap="round" d="M42 42V26M42 42l11 7"/>` },
  globe: { w: 82, h: 112, svg: `<path fill="none" stroke="#c9973f" stroke-width="5" d="M58 8a40 40 0 1 1-46 60"/><circle cx="42" cy="42" r="31" fill="#5c86a0"/><path fill="#a9b36a" d="M24 24q12-12 21-5q2 9-8 12q2 11-8 13q-10-7-5-20zM50 40q14-3 18 4q-2 15-13 19q-9-9-5-23z"/><path fill="#c9973f" d="M38 80h8v20h-8z"/><path fill="#7a3f2a" d="M20 100h44v12H20z"/>` },
  bookend: { w: 52, h: 98, svg: `<path fill="#c9973f" d="M0 90h52v8H0zM0 0h9v98H0z"/><path fill="#ddb260" d="M9 90V34q34 6 38 56z"/><path fill="#a97a2b" d="M9 90V62q17 4 20 28z"/>` },
  ship: { w: 104, h: 112, svg: `<path stroke="#7a4c2c" stroke-width="4" d="M52 6v80"/><path fill="#f3e9d2" d="M56 12q30 24 32 60H56z"/><path fill="#dccdaa" d="M48 22Q24 42 20 72h28z"/><path fill="#8c3b32" d="M8 78h88q-6 22-22 24H30Q14 100 8 78z"/><path fill="#5c2d1d" d="M24 102h56v10H24z"/>` },
  cat: { w: 116, h: 58, svg: `<path fill="#c98645" d="M10 58Q2 20 48 14q54-4 58 44z"/><path fill="#d99a5b" d="M14 36l3-20 11 9q9-3 16 0l11-9 2 20q0 20-22 20T14 36z"/><path fill="none" stroke="#a5652c" stroke-width="5" stroke-linecap="round" d="M64 24q5 6 3 13M78 24q6 7 5 14M104 52q-20 5-46 1"/><path fill="none" stroke="#4a2c14" stroke-width="2.5" stroke-linecap="round" d="M22 38q4 4 8 0M41 38q4 4 8 0M33 45h4"/>` },
};

function decorSvg(id) {
  const { w, h, svg } = DECOR[id];
  const holder = document.createElement("div");
  holder.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${svg}</svg>`;
  return holder.firstElementChild;
}

// The bedside lamp for "I read today". CSS turns the bulb and glow on.
const LAMP = `<svg width="104" height="172" viewBox="0 0 104 172" aria-hidden="true"><path class="glow" d="M22 66h60l22 106H0z"/><path fill="#c9973f" d="M48 62h8v98h-8z"/><path fill="#c9973f" d="M28 160q24-14 48 0v12H28z"/><circle class="bulb" cx="52" cy="66" r="9"/><path class="shade" d="M34 8h36l20 58H14z"/><path class="shade-side" d="M34 8h13L32 66H14z"/></svg>`;
