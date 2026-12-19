// Every menu photo has a small copy for the menu list (about 240 px, ~15 KB) next to it, named "<photo>-t.jpg".
// The list shows the small one and the item sheet the big one, so a menu opens fast and costs little to serve.
export function thumbOf(url) {
  if (!url || !/\/menu-photos\//.test(url)) return url;
  return url.replace(/(\.[a-z0-9]+)(\?.*)?$/i, "-t.jpg");
}
