/* Kleurblokken in drie lagen, zoals een stevige hoes rond een paneel: de rand (tussenzool, hielkap, neus),
   het paneel (bovenkant) en één accent (veters, kraag, lusje, streep). De twee schoenen van een paar mogen
   verschillen; elke combinatie is getest op het kobalt van de kaart. */
export const SHOE_COLORS = [
  [{ rim: "#F4F1E8", panel: "#8BC63A", accent: "#8E6BD8" }, { rim: "#F4F1E8", panel: "#F0728A", accent: "#4FC9C9" }],
  [{ rim: "#F5D923", panel: "#F4F1EA", accent: "#4FA6DE" }, { rim: "#EE4E95", panel: "#8CC4EA", accent: "#F6C127" }],
  [{ rim: "#F4F1E8", panel: "#8CC4EA", accent: "#EE4E95" }, { rim: "#F4F1E8", panel: "#F6C127", accent: "#8E6BD8" }],
  [{ rim: "#EE4E95", panel: "#F4F1EA", accent: "#8BC63A" }, { rim: "#F5D923", panel: "#8E6BD8", accent: "#F4F1EA" }],
];
/** Kleuren per schoen: de eigen kleuren als je ze koos (beide schoenen gelijk, zoals een echt paar),
    anders een vaste combinatie uit het palet, zodat dezelfde schoen overal hetzelfde oogt. */
export function shoeColors(id, shoe = null) {
  if (shoe?.colors) return [shoe.colors, shoe.colors];
  if (!id) return SHOE_COLORS[0];
  let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return SHOE_COLORS[h % SHOE_COLORS.length];
}
