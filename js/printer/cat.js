// Kabelkort Designer v3.0 – printer/cat


export const BLE_SERVICES = ['0000ae30-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb'];

export const BLE_CHARS_KNOWN = ['0000ae01-0000-1000-8000-00805f9b34fb', '0000ff02-0000-1000-8000-00805f9b34fb', '0000fec7-0000-1000-8000-00805f9b34fb'];

export function crc8Cat(data) {
    let crc = 0; for (let i = 0; i < data.length; i++) { crc ^= data[i]; for (let b = 0; b < 8; b++) crc = (crc & 0x80) ? ((crc << 1) ^ 0x07) & 0xFF : (crc << 1) & 0xFF; } return crc;
  }

export function catPacket(cmd, payload) {
    const len = payload.length, out = new Uint8Array(6 + len + 2);
    out[0] = 0x51; out[1] = 0x78; out[2] = cmd; out[3] = 0x00; out[4] = len & 0xFF; out[5] = (len >> 8) & 0xFF;
    out.set(payload, 6); out[6 + len] = crc8Cat(payload); out[7 + len] = 0xFF; return out;
  }
