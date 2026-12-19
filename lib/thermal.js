// Direct printing to a thermal receipt printer from the browser, with no print dialog.
// Bluetooth (most cheap 58 mm printers; Chrome on Android, Windows, Mac), USB (Chrome on a computer or
// Android with an OTG cable) and USB-serial. iPhone browsers can't do this: they use the normal print.
import { receiptBytes } from "./escpos.js";

const KEY = "pt_printer";
// Bluetooth printer services seen on common 58/80 mm printers (generic "18f0", ISSC/Microchip, Epson-style, Xprinter...).
const BT_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb", "0000ff00-0000-1000-8000-00805f9b34fb", "0000ffe0-0000-1000-8000-00805f9b34fb",
  "0000fee7-0000-1000-8000-00805f9b34fb", "49535343-fe7d-4ae5-8fa9-9fafd205e455", "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "0000ae30-0000-1000-8000-00805f9b34fb", "0000ff12-0000-1000-8000-00805f9b34fb",
];

let link = null; // { kind, name, write(bytes), close() } for this page
const listeners = new Set();
const tell = () => listeners.forEach((f) => f(status()));

export function saved() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null") || { paper: 58, auto: false }; } catch { return { paper: 58, auto: false }; }
}
export function save(patch) {
  const next = { ...saved(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  tell();
  return next;
}
export const support = () => (typeof navigator === "undefined" ? {} : { bluetooth: !!navigator.bluetooth, usb: !!navigator.usb, serial: !!navigator.serial });
export const canDirect = () => { const s = support(); return !!(s.bluetooth || s.usb || s.serial); };
export const status = () => ({ connected: !!link, name: link?.name || saved().name || "", kind: link?.kind || saved().kind || "", ...saved() });
export function onChange(f) { listeners.add(f); return () => listeners.delete(f); }

async function btLink(device) {
  const server = await device.gatt.connect();
  let ch = null;
  for (const svc of await server.getPrimaryServices()) {
    for (const c of await svc.getCharacteristics()) if (c.properties.writeWithoutResponse || c.properties.write) { ch = c; break; }
    if (ch) break;
  }
  if (!ch) throw new Error("This Bluetooth device doesn't accept print data.");
  device.addEventListener("gattserverdisconnected", () => { if (link?.device === device) { link = { ...link, lost: true }; } });
  const chunk = ch.properties.writeWithoutResponse ? 180 : 100;
  return {
    kind: "bluetooth", name: device.name || "Bluetooth printer", device,
    async write(bytes) {
      if (!device.gatt.connected) await device.gatt.connect();
      for (let i = 0; i < bytes.length; i += chunk) {
        const part = bytes.slice(i, i + chunk);
        if (ch.properties.writeWithoutResponse) { await ch.writeValueWithoutResponse(part); await new Promise((r) => setTimeout(r, 12)); }
        else await ch.writeValue(part);
      }
    },
    close: () => device.gatt.connected && device.gatt.disconnect(),
  };
}

async function usbLink(device) {
  await device.open();
  if (device.configuration === null) await device.selectConfiguration(1);
  for (const intf of device.configuration.interfaces) {
    const alt = intf.alternates[0];
    const ep = alt.endpoints.find((e) => e.direction === "out" && e.type === "bulk");
    if (!ep) continue;
    await device.claimInterface(intf.interfaceNumber);
    return {
      kind: "usb", name: device.productName || "USB printer", device,
      async write(bytes) { for (let i = 0; i < bytes.length; i += 4096) await device.transferOut(ep.endpointNumber, bytes.slice(i, i + 4096)); },
      close: () => device.close(),
    };
  }
  await device.close();
  throw new Error("This USB device isn't a printer.");
}

async function serialLink(port) {
  await port.open({ baudRate: 9600 });
  const writer = port.writable.getWriter();
  return { kind: "serial", name: "USB printer (serial)", port, write: (bytes) => writer.write(bytes), close: async () => { writer.releaseLock(); await port.close(); } };
}

// Asks the browser to pick a printer. Must be called from a button tap.
export async function connect(kind) {
  if (link) { try { await link.close(); } catch {} link = null; }
  if (kind === "bluetooth") {
    const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BT_SERVICES });
    link = await btLink(device);
  } else if (kind === "usb") {
    link = await usbLink(await navigator.usb.requestDevice({ filters: [] }));
  } else {
    link = await serialLink(await navigator.serial.requestPort());
  }
  save({ kind: link.kind, name: link.name });
  return status();
}

// Reconnects to a printer picked before, without asking (USB and serial; Bluetooth when Chrome allows it).
export async function reconnect() {
  if (link && !link.lost) return true;
  const { kind } = saved();
  try {
    if (link?.lost && link.kind === "bluetooth") { link = await btLink(link.device); tell(); return true; }
    if (kind === "usb" && navigator.usb) { const [d] = await navigator.usb.getDevices(); if (d) { link = await usbLink(d); tell(); return true; } }
    if (kind === "serial" && navigator.serial) { const [p] = await navigator.serial.getPorts(); if (p) { link = await serialLink(p); tell(); return true; } }
    if (kind === "bluetooth" && navigator.bluetooth?.getDevices) {
      const [d] = await navigator.bluetooth.getDevices(); if (d) { link = await btLink(d); tell(); return true; }
    }
  } catch {}
  return false;
}

export async function forget() {
  if (link) { try { await link.close(); } catch {} }
  link = null;
  try { localStorage.removeItem(KEY); } catch {}
  tell();
}

// Prints receipt lines. Returns true when sent to the thermal printer, false when none is connected
// (the caller then uses the normal browser print).
export async function printLines(lines) {
  if (!saved().kind || !(await reconnect())) return false;
  try { await link.write(receiptBytes(lines, saved().paper)); return true; }
  catch { link = null; tell(); return false; }
}
