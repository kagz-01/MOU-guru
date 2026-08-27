// utils/cbor.ts
// Minimal CBOR encoder/decoder for WebAuthn attestation objects.
// Supports major types 0-6 with the subsets needed for FIDO2.

// ─── Decoder ─────────────────────────────────────────────────────────────────

export function decodeCBOR(data: Uint8Array): unknown {
  const view = new CBORView(data);
  return view.decodeItem();
}

class CBORView {
  private data: Uint8Array;
  private offset = 0;

  constructor(data: Uint8Array) {
    this.data = data;
  }

  decodeItem(): unknown {
    if (this.offset >= this.data.length) {
      throw new Error("CBOR: unexpected end of data");
    }
    const initial = this.data[this.offset++];
    const majorType = initial >> 5;
    const additionalInfo = initial & 0x1f;

    const argument = this.readArgument(additionalInfo);

    switch (majorType) {
      case 0: // unsigned integer
        return argument;
      case 1: // negative integer
        return -1 - argument;
      case 2: // byte string
        return this.readBytes(argument);
      case 3: // text string
        return this.readText(argument);
      case 4: // array
        return this.readArray(argument);
      case 5: // map
        return this.readMap(argument);
      case 6: // tag
        this.decodeItem(); // skip tagged item
        return argument;
      case 7: // simple/float
        if (additionalInfo === 25) {
          return this.readFloat16();
        } else if (additionalInfo === 27) {
          return this.readFloat32();
        } else if (additionalInfo === 31) {
          return undefined; // break
        }
        return additionalInfo < 24 ? additionalInfo : this.data[this.offset++];
      default:
        throw new Error(`CBOR: unknown major type ${majorType}`);
    }
  }

  private readArgument(additionalInfo: number): number {
    if (additionalInfo < 24) return additionalInfo;
    if (additionalInfo === 24) return this.data[this.offset++];
    if (additionalInfo === 25) {
      const val = (this.data[this.offset] << 8) | this.data[this.offset + 1];
      this.offset += 2;
      return val;
    }
    if (additionalInfo === 26) {
      const val =
        (this.data[this.offset] << 24) |
        (this.data[this.offset + 1] << 16) |
        (this.data[this.offset + 2] << 8) |
        this.data[this.offset + 3];
      this.offset += 4;
      return val >>> 0; // unsigned
    }
    if (additionalInfo === 27) {
      const hi =
        (this.data[this.offset] << 24) |
        (this.data[this.offset + 1] << 16) |
        (this.data[this.offset + 2] << 8) |
        this.data[this.offset + 3];
      const lo =
        (this.data[this.offset + 4] << 24) |
        (this.data[this.offset + 5] << 16) |
        (this.data[this.offset + 6] << 8) |
        this.data[this.offset + 7];
      this.offset += 8;
      return hi * 0x100000000 + (lo >>> 0);
    }
    throw new Error(`CBOR: Indefinite length not supported for argument`);
  }

  private readBytes(length: number): Uint8Array {
    const bytes = this.data.slice(this.offset, this.offset + length);
    this.offset += length;
    return bytes;
  }

  private readText(length: number): string {
    const bytes = this.readBytes(length);
    return new TextDecoder().decode(bytes);
  }

  private readArray(length: number): unknown[] {
    const arr: unknown[] = [];
    for (let i = 0; i < length; i++) {
      arr.push(this.decodeItem());
    }
    return arr;
  }

  private readMap(length: number): Map<unknown, unknown> {
    const map = new Map<unknown, unknown>();
    for (let i = 0; i < length; i++) {
      const key = this.decodeItem();
      const value = this.decodeItem();
      map.set(key, value);
    }
    return map;
  }

  private readFloat16(): number {
    const bytes = (this.data[this.offset] << 8) | this.data[this.offset + 1];
    this.offset += 2;
    const sign = bytes >> 15 ? -1 : 1;
    const exponent = (bytes >> 10) & 0x1f;
    const mantissa = bytes & 0x3ff;
    if (exponent === 0) return sign * Math.pow(2, -14) * (mantissa / 0x400);
    if (exponent === 31) return sign * (mantissa ? NaN : Infinity);
    return sign * Math.pow(2, exponent - 15) * (1 + mantissa / 0x400);
  }

  private readFloat32(): number {
    const bytes =
      (this.data[this.offset] << 24) |
      (this.data[this.offset + 1] << 16) |
      (this.data[this.offset + 2] << 8) |
      this.data[this.offset + 3];
    this.offset += 4;
    const view = new DataView(new ArrayBuffer(4));
    view.setInt32(0, bytes);
    return view.getFloat32(0);
  }
}

// ─── Encoder ─────────────────────────────────────────────────────────────────

export function encodeCBOR(value: unknown): Uint8Array {
  const encoder = new CBOREncoder();
  encoder.encodeItem(value);
  return encoder.finish();
}

class CBOREncoder {
  private chunks: Uint8Array[] = [];

  encodeItem(value: unknown): void {
    if (value === null || value === undefined) {
      this.chunks.push(new Uint8Array([0xf6])); // null
    } else if (typeof value === "boolean") {
      this.chunks.push(new Uint8Array([value ? 0xf5 : 0xf4]));
    } else if (typeof value === "number") {
      this.encodeNumber(value);
    } else if (typeof value === "string") {
      this.encodeText(value);
    } else if (value instanceof Uint8Array) {
      this.encodeBytes(value);
    } else if (Array.isArray(value)) {
      this.encodeArray(value);
    } else if (value instanceof Map) {
      this.encodeMap(value);
    } else if (typeof value === "object") {
      // Plain object → map with string keys
      const entries = Object.entries(value as Record<string, unknown>);
      this.encodeMap(new Map(entries));
    } else {
      throw new Error(`CBOR: unsupported type ${typeof value}`);
    }
  }

  private encodeNumber(n: number): void {
    if (Number.isInteger(n)) {
      if (n >= 0) {
        this.encodeUint(n);
      } else {
        this.encodeNint(-1 - n);
      }
    } else {
      // float64
      const buf = new Uint8Array(9);
      buf[0] = 0xfb; // major 7, additional 27 (float64)
      const view = new DataView(buf.buffer);
      view.setFloat64(1, n);
      this.chunks.push(buf);
    }
  }

  private encodeUint(n: number): void {
    if (n < 0) throw new Error("CBOR: negative value in encodeUint");
    if (n < 24) {
      this.chunks.push(new Uint8Array([n]));
    } else if (n < 0x100) {
      this.chunks.push(new Uint8Array([0x18, n]));
    } else if (n < 0x10000) {
      const buf = new Uint8Array(3);
      buf[0] = 0x19;
      new DataView(buf.buffer).setUint16(1, n);
      this.chunks.push(buf);
    } else if (n < 0x100000000) {
      const buf = new Uint8Array(5);
      buf[0] = 0x1a;
      new DataView(buf.buffer).setUint32(1, n);
      this.chunks.push(buf);
    } else {
      const buf = new Uint8Array(9);
      buf[0] = 0x1b;
      new DataView(buf.buffer).setBigUint64(
        1,
        BigInt(Math.floor(n)),
      );
      this.chunks.push(buf);
    }
  }

  private encodeNint(n: number): void {
    if (n < 0) throw new Error("CBOR: positive value in encodeNint");
    if (n < 24) {
      this.chunks.push(new Uint8Array([0x20 + n]));
    } else if (n < 0x100) {
      this.chunks.push(new Uint8Array([0x38, n]));
    } else if (n < 0x10000) {
      const buf = new Uint8Array(3);
      buf[0] = 0x39;
      new DataView(buf.buffer).setUint16(1, n);
      this.chunks.push(buf);
    } else if (n < 0x100000000) {
      const buf = new Uint8Array(5);
      buf[0] = 0x3a;
      new DataView(buf.buffer).setUint32(1, n);
      this.chunks.push(buf);
    } else {
      const buf = new Uint8Array(9);
      buf[0] = 0x3b;
      new DataView(buf.buffer).setBigUint64(1, BigInt(n));
      this.chunks.push(buf);
    }
  }

  private encodeBytes(bytes: Uint8Array): void {
    const header = this.buildHeader(0x40, bytes.length);
    this.chunks.push(header);
    this.chunks.push(bytes);
  }

  private encodeText(text: string): void {
    const encoded = new TextEncoder().encode(text);
    const header = this.buildHeader(0x60, encoded.length);
    this.chunks.push(header);
    this.chunks.push(encoded);
  }

  private encodeArray(arr: unknown[]): void {
    const header = this.buildHeader(0x80, arr.length);
    this.chunks.push(header);
    for (const item of arr) {
      this.encodeItem(item);
    }
  }

  private encodeMap(map: Map<unknown, unknown>): void {
    const header = this.buildHeader(0xa0, map.size);
    this.chunks.push(header);
    for (const [key, value] of map) {
      this.encodeItem(key);
      this.encodeItem(value);
    }
  }

  private buildHeader(majorType: number, length: number): Uint8Array {
    if (length < 24) {
      return new Uint8Array([majorType + length]);
    } else if (length < 0x100) {
      return new Uint8Array([majorType + 24, length]);
    } else if (length < 0x10000) {
      const buf = new Uint8Array(3);
      buf[0] = majorType + 25;
      new DataView(buf.buffer).setUint16(1, length);
      return buf;
    } else if (length < 0x100000000) {
      const buf = new Uint8Array(5);
      buf[0] = majorType + 26;
      new DataView(buf.buffer).setUint32(1, length);
      return buf;
    } else {
      throw new Error("CBOR: length too large for header");
    }
  }

  finish(): Uint8Array {
    const total = this.chunks.reduce((sum, c) => sum + c.length, 0);
    const result = new Uint8Array(total);
    let offset = 0;
    for (const chunk of this.chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }
}
