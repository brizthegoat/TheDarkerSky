/* The two helpers everything on the page goes through */

export const $ = id => document.getElementById(id);
export const el = (t, x, p, c) => {
  const n = document.createElement(t);
  if (x !== undefined && x !== null) n.textContent = x;
  if (c) n.className = c;
  p.appendChild(n);
  return n;
};
