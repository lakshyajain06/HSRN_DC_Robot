# Setting Up the Raspberry Pi for the Robot

[Create 3 Official Instructions](https://iroboteducation.github.io/create3_docs/setup/pi4humble/)

## For Ubuntu 22.04 Desktop

### 1. Install the OS Image
- Use the Raspberry Pi Imager to write Ubuntu 22.04 to an SD card.
- Do **not** eject the SD card after flashing.

### 2. Enable USB Gadget Mode
- Open the **boot** partition of the SD card.
- Modify `config.txt`:
  Add the following line at the end of the file:
  ```ini
  dtoverlay=dwc2,dr_mode=peripheral
  ```
- Modify `cmdline.txt`:
  - Locate the existing line (it is a single long line).
  - After `rootwait`, add:
    ```lua
    modules-load=dwc2,g_ether
    ```
  **⚠️ Important:**
  - Do not create a new line; it must remain a single continuous line.
  - Do not delete commas or change spacing.

### 3. Boot Up the Raspberry Pi & Set Up Networking
- Power on the Raspberry Pi and log in.
- Run the following command to check for `usb0`:
  ```bash
  ls /sys/class/net
  ```
  If `usb0` appears, proceed to the next step.

### 4. Configure USB Ethernet

#### Step 1: Check if `usb0` is Recognized
Run:
```bash
nmcli device status
```
Ensure `usb0` appears in the list.

#### Step 2: Create or Modify the Connection

- **If `usb0` does not exist, create it:**
  ```bash
  nmcli connection add type ethernet ifname usb0 con-name usb0 ipv4.addresses 192.168.186.3/24 ipv4.method manual
  ```
- **If `usb0` already exists, modify it:**
  ```bash
  nmcli connection modify usb0 ipv4.addresses 192.168.186.3/24 ipv4.method manual
  nmcli connection modify usb0 ipv4.dhcp4 no
  nmcli connection modify usb0 connection.autoconnect yes
  ```

#### Step 3: Start Connection

  ```bash
  nmcli connection up usb0
  ```

### 5. Final Steps
- With the Raspberry Pi plugged in, restart the robot from the web application.
- Test the setup with:
  ```bash
  ros2 topic list
  ```

  **⚠️ Important:**
  - Whenever setting up the controller, you need to restart the robot after plugging the in the pi