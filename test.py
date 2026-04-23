import time
from smbus2 import SMBus, i2c_msg

I2C_BUS = 1          # corresponds to /dev/i2c-1
MLX_ADDR = 0x33      # MLX90640 default address


def i2c_read_words(bus, addr, start_reg, n_words):
    """Read n_words 16‑bit words starting at start_reg."""
    write = i2c_msg.write(addr, [start_reg >> 8, start_reg & 0xFF])
    read = i2c_msg.read(addr, n_words * 2)
    bus.i2c_rdwr(write, read)
    data = list(read)
    words = []
    for i in range(0, len(data), 2):
        words.append((data[i] << 8) | data[i + 1])
    return words


def main():
    print(f"Opening /dev/i2c-{I2C_BUS} to talk to MLX90640 at 0x{MLX_ADDR:02X} ...")
    with SMBus(I2C_BUS) as bus:
        # 1) Read status register
        try:
            status = i2c_read_words(bus, MLX_ADDR, 0x8000, 1)[0]
            print(f"Status register 0x8000: 0x{status:04X}")
        except Exception as e:
            print("Failed to read status register:", e)
            return

        # 2) Read a small chunk of EEPROM
        try:
            ee_chunk = i2c_read_words(bus, MLX_ADDR, 0x2400, 16)
            print("First 16 EEPROM words at 0x2400:")
            for i, w in enumerate(ee_chunk):
                print(f"  [{i:02d}] 0x{w:04X}")
        except Exception as e:
            print("Failed to read EEPROM:", e)
            return

        # 3) Repeatedly read raw frame data and print a tiny visualization
        print("Reading raw frames from 0x0400. Ctrl+C to stop.")
        while True:
            try:
                # 768 pixels (words) starting at 0x0400
                frame = i2c_read_words(bus, MLX_ADDR, 0x0400, 768)
                non_zero = sum(1 for v in frame if v != 0)

                vmin = min(frame)
                vmax = max(frame)
                vcenter = frame[12 * 32 + 16]  # approximate center pixel

                # Dynamic ASCII visualization for first 2 rows (64 pixels)
                chars = " .:-=+*#%@"
                line = ""
                span = max(1, vmax - vmin)  # avoid div-by-zero

                for i in range(0, 32 * 2, 2):  # first 2 rows
                    val = frame[i]
                    norm = (val - vmin) / span
                    level = int(norm * (len(chars) - 1))
                    level = max(0, min(len(chars) - 1, level))
                    line += chars[level]

                print(
                    f"non_zero={non_zero:4d}  "
                    f"min={vmin:5d}  max={vmax:5d}  center={vcenter:5d}  vis='{line}'"
                )
                time.sleep(0.1)

            except Exception as e:
                print("Failed to read frame data:", e)
                time.sleep(0.5)


if __name__ == "__main__":
    main()