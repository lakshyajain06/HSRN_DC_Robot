Here are the instructions for setting up the mlx9064x thermal camera

First for the rassbery pi connect the pins (note you can see a rassbery pi table for reference)
Since the thermal can handle both 3.3 connect VCC to any, GND to ground and SDA to GPIO 2 and SCL to GPIO 3.

Setup for inital rassbery pi. So initally you need to alow pins to work so setup
I^2C pins using

'sudo raspi-config'
Then you will go into the config and enable I2C. Note if you are using group in rassbery pi you need to enable i2c for the user of that group

You can check if pin is working by running:
sudo i2cdetect -y 1



