sudo apt update && sudo apt install -y curl gnupg lsb-release
sudo curl -sSL https://raw.githubusercontent.com/ros/rosdistro/master/ros.asc \
  -o /usr/share/keyrings/ros-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/ros-archive-keyring.gpg] \
  http://packages.ros.org/ros2/ubuntu $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/ros2.list > /dev/null
sudo apt update
sudo apt install -y ros-humble-ros-base
echo "source /opt/ros/humble/setup.bash" >> ~/.bashrc
source ~/.bashrc



sudo apt update
sudo apt install -y \
  build-essential cmake git pkg-config \
  libsdl2-dev libi2c-dev i2c-tools \
  ros-humble-ros-base ros-humble-rclcpp \
  ros-humble-sensor-msgs ros-humble-image-transport

echo "source /opt/ros/humble/setup.bash" >> ~/.bashrc
source ~/.bashrc