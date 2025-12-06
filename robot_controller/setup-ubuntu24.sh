#!/bin/bash

# ROS 2 Jazzy Setup Script for Ubuntu 24.04
# This script installs all dependencies needed to run the robot controller

set -e  # Exit on error

# Get the absolute path of the script directory
# This works even if the script is run from a different directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running on Ubuntu 24.04
check_ubuntu_version() {
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        if [ "$VERSION_ID" != "24.04" ]; then
            print_warn "This script is designed for Ubuntu 24.04. You are running $VERSION_ID"
            read -p "Continue anyway? (y/n) " -n 1 -r
            echo
            if [[ ! $REPLY =~ ^[Yy]$ ]]; then
                exit 1
            fi
        else
            print_info "Detected Ubuntu 24.04 - proceeding with ROS 2 Jazzy installation"
        fi
    else
        print_warn "Cannot detect Ubuntu version. Proceeding anyway..."
    fi
}

# Step 1: Install ROS 2 Jazzy
install_ros2_jazzy() {
    print_info "Step 1: Installing ROS 2 Jazzy..."
    
    # Set locale
    print_info "Setting up locale..."
    sudo apt update && sudo apt install locales -y
    sudo locale-gen en_US en_US.UTF-8
    sudo update-locale LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8
    export LANG=en_US.UTF-8
    
    # Check if ROS 2 is already installed
    if [ -d "/opt/ros/jazzy" ]; then
        print_warn "ROS 2 Jazzy appears to be already installed. Skipping installation..."
        return 0
    fi
    
    # Add ROS 2 Jazzy repository
    print_info "Adding ROS 2 Jazzy repository..."
    sudo apt install software-properties-common -y
    sudo add-apt-repository universe -y
    sudo apt update && sudo apt install curl gnupg lsb-release -y
    
    # Add ROS 2 GPG key (new method for Ubuntu 24.04)
    sudo curl -sSL https://raw.githubusercontent.com/ros/rosdistro/master/ros.asc | sudo tee /etc/apt/trusted.gpg.d/ros.asc > /dev/null
    
    # Add ROS 2 repository
    sudo sh -c 'echo "deb [arch=$(dpkg --print-architecture)] http://packages.ros.org/ros2/ubuntu $(lsb_release -cs) main" > /etc/apt/sources.list.d/ros2-latest.list'
    
    # Install ROS 2 Jazzy
    print_info "Installing ROS 2 Jazzy desktop (this may take a while)..."
    sudo apt update
    sudo apt install ros-jazzy-desktop -y
    
    # Install ROS 2 development tools
    print_info "Installing ROS 2 development tools..."
    sudo apt install python3-rosdep python3-colcon-common-extensions -y
    
    # Initialize rosdep (skip if already initialized)
    if [ ! -f /etc/ros/rosdep/sources.list.d/20-default.list ]; then
        print_info "Initializing rosdep..."
        sudo rosdep init || print_warn "rosdep may already be initialized"
    fi
    
    print_info "Updating rosdep..."
    rosdep update || print_warn "rosdep update may have issues, but continuing..."
    
    # Add ROS 2 to bashrc if not already there
    if ! grep -q "source /opt/ros/jazzy/setup.bash" ~/.bashrc; then
        print_info "Adding ROS 2 setup to ~/.bashrc..."
        echo "" >> ~/.bashrc
        echo "# ROS 2 Jazzy" >> ~/.bashrc
        echo "source /opt/ros/jazzy/setup.bash" >> ~/.bashrc
    fi
    
    # Source ROS 2 for current session
    source /opt/ros/jazzy/setup.bash
    
    print_info "ROS 2 Jazzy installation complete!"
}

# Step 2: Install System Dependencies
install_system_dependencies() {
    print_info "Step 2: Installing system dependencies..."
    
    # Update system
    print_info "Updating package lists..."
    sudo apt update
    
    # Install build tools and essential packages
    print_info "Installing build tools and essential packages..."
    sudo apt install -y \
        python3-pip \
        python3-empy \
        python3-colcon-common-extensions \
        git \
        openssl \
        libssl-dev \
        build-essential \
        libserial-dev \
        tmux \
        pkg-config \
        cmake \
        wget \
        unzip
    
    # Install OpenCV and related libraries
    print_info "Installing OpenCV and related libraries (this may take a while)..."
    sudo apt install -y \
        libopencv-dev \
        libopencv-contrib-dev \
        libopencv-core-dev \
        libopencv-imgproc-dev \
        libopencv-imgcodecs-dev \
        libopencv-videoio-dev \
        libopencv-highgui-dev \
        libopencv-calib3d-dev \
        libopencv-features2d-dev \
        libopencv-objdetect-dev \
        libopencv-video-dev \
        libopencv-flann-dev \
        libopencv-ml-dev \
        libgtk-3-dev \
        libavcodec-dev \
        libavformat-dev \
        libswscale-dev \
        libv4l-dev \
        libxvidcore-dev \
        libx264-dev \
        libjpeg-dev \
        libpng-dev \
        libtiff-dev \
        libatlas-base-dev
    
    # Verify OpenCV installation
    print_info "Verifying OpenCV installation..."
    if pkg-config --modversion opencv4 > /dev/null 2>&1; then
        OPENCV_VERSION=$(pkg-config --modversion opencv4)
        print_info "OpenCV version: $OPENCV_VERSION"
    else
        print_error "OpenCV installation verification failed!"
        exit 1
    fi
    
    # Install empy for Homebrew Python if it exists (ROS 2 may use it)
    if [ -f "/home/linuxbrew/.linuxbrew/bin/python3" ]; then
        print_info "Installing empy for Homebrew Python (ROS 2 compatibility)..."
        /home/linuxbrew/.linuxbrew/bin/python3 -m pip install --break-system-packages --user empy 2>/dev/null || \
        print_warn "Could not install empy for Homebrew Python (may need manual installation)"
    fi
    
    print_info "System dependencies installation complete!"
}

# Step 3: Install Corelink Client and Dependencies
install_corelink_client() {
    print_info "Step 3: Installing Corelink Client and dependencies..."
    
    # Determine architecture
    ARCH=$(uname -m)
    if [ "$ARCH" = "aarch64" ]; then
        ARCH_DIR="aarch64-linux-gnu"
    else
        ARCH_DIR="x86_64-linux-gnu"
    fi
    
    # Create robot directory
    ROBOT_DIR="$HOME/robot"
    print_info "Creating robot directory at $ROBOT_DIR..."
    mkdir -p "$ROBOT_DIR"
    cd "$ROBOT_DIR"
    
    # Clone Corelink client if not already exists
    if [ ! -d "corelink-client" ]; then
        print_info "Cloning Corelink client repository..."
        git clone https://dev.hsrn.nyu.edu/corelink/corelink-client.git corelink-client
    else
        print_warn "Corelink client directory already exists. Skipping clone..."
    fi
    
    # Clone external dependencies if not already exists
    if [ ! -d "external-dependencies" ]; then
        print_info "Cloning external dependencies repository..."
        git clone https://dev.hsrn.nyu.edu/corelink/external-dependencies.git external-dependencies
    else
        print_warn "External dependencies directory already exists. Skipping clone..."
    fi
    
    # Clone and build libwebsockets
    if [ ! -d "external-dependencies/cpp/libwebsockets" ]; then
        print_info "Cloning libwebsockets..."
        git clone --single-branch --branch v4.3-stable https://github.com/warmcat/libwebsockets.git external-dependencies/cpp/libwebsockets
    else
        print_warn "libwebsockets directory already exists. Skipping clone..."
    fi
    
    # Build and install libwebsockets
    print_info "Building and installing libwebsockets..."
    cd external-dependencies/cpp/libwebsockets
    if [ ! -d "build" ]; then
        mkdir -p build
    fi
    cd build
    
    # Only build if not already built
    if [ ! -f "lib/libwebsockets.so" ] && [ ! -f "/usr/local/lib/libwebsockets.so" ]; then
        cmake ..
        make
        sudo make install
        sudo ldconfig
    else
        print_warn "libwebsockets appears to be already built. Skipping..."
    fi
    
    # Return to robot directory
    cd "$ROBOT_DIR"
    
    print_info "Corelink dependencies installation complete!"
}

# Step 4: Configure Corelink Client
configure_corelink_client() {
    print_info "Step 4: Configuring Corelink Client..."
    
    ROBOT_DIR="$HOME/robot"
    SETUP_DIR="$SCRIPT_DIR/setup"
    
    # Debug: Show what paths we're checking
    print_info "Looking for setup files in: $SETUP_DIR"
    
    # Check if setup directory exists
    if [ ! -d "$SETUP_DIR" ]; then
        print_error "Setup directory not found: $SETUP_DIR"
        print_error "Current script directory: $SCRIPT_DIR"
        print_error "Please ensure you're running this script from the robot_controller directory"
        exit 1
    fi
    
    # Check if setup files exist
    if [ ! -f "$SETUP_DIR/corelink_client_connection_info.hpp" ]; then
        print_error "Setup file not found: $SETUP_DIR/corelink_client_connection_info.hpp"
        print_error "Current script directory: $SCRIPT_DIR"
        print_error "Please ensure you're running this script from the robot_controller directory"
        exit 1
    fi
    
    if [ ! -f "$SETUP_DIR/corelink_client_request_response_handlers.hpp" ]; then
        print_error "Setup file not found: $SETUP_DIR/corelink_client_request_response_handlers.hpp"
        exit 1
    fi
    
    # Copy setup files to corelink-client
    print_info "Copying setup files to Corelink client..."
    cp "$SETUP_DIR/corelink_client_connection_info.hpp" "$ROBOT_DIR/corelink-client/cpp/include/core/corelink_client_connection_info.hpp"
    cp "$SETUP_DIR/corelink_client_request_response_handlers.hpp" "$ROBOT_DIR/corelink-client/cpp/include/core/corelink_client_request_response_handlers.hpp"
    
    # Add cstring include to corelink_network_constants.hpp
    print_info "Updating corelink_network_constants.hpp..."
    if ! grep -q "#include <cstring>" "$ROBOT_DIR/corelink-client/cpp/include/core/corelink_network_constants.hpp"; then
        echo '#include <cstring>' | cat - "$ROBOT_DIR/corelink-client/cpp/include/core/corelink_network_constants.hpp" > /tmp/temp && mv /tmp/temp "$ROBOT_DIR/corelink-client/cpp/include/core/corelink_network_constants.hpp"
    fi
    
    # Determine architecture
    ARCH=$(uname -m)
    if [ "$ARCH" = "aarch64" ]; then
        ARCH_DIR="aarch64-linux-gnu"
    else
        ARCH_DIR="x86_64-linux-gnu"
    fi
    
    # Create CMakeListsUser.txt
    print_info "Creating CMakeListsUser.txt..."
    cat <<EOL > "$ROBOT_DIR/corelink-client/cpp/CMakeListsUser.txt"
set(CMAKE_CXX_STANDARD 20)
set(CORELINK_LWS_ROOT "/usr/local")
set(CORELINK_LWS_INCLUDE_PATH "\${CORELINK_LWS_ROOT}/include")
set(CORELINK_LWS_LIB_PATH "\${CORELINK_LWS_ROOT}/lib")
set(CORELINK_OPENSSL_ROOT "/usr")
set(CORELINK_OPENSSL_INCLUDE_PATH "\${CORELINK_OPENSSL_ROOT}/include/openssl")
set(CORELINK_OPENSSL_LIB_PATH "\${CORELINK_OPENSSL_ROOT}/lib/${ARCH_DIR}")
set(CORELINK_OPENSSL_BIN_PATH "\${CORELINK_OPENSSL_ROOT}/bin")
set(CORELINK_CPP_INC_PATH "${ROBOT_DIR}/corelink-client/cpp/include/")
set(CORELINK_CPP_LIB_PATH "${ROBOT_DIR}/corelink-client/cpp/build/")
set(CORELINK_ASIO_CPP_PATH "${ROBOT_DIR}/external-dependencies/cpp/asio-cpp/v1.24.0")
set(CORELINK_RAPID_JSON_CPP_PATH "${ROBOT_DIR}/external-dependencies/cpp")
EOL
    
    # Build Corelink client
    print_info "Building Corelink client (this may take a while)..."
    cd "$ROBOT_DIR/corelink-client/cpp"
    if [ ! -d "build" ]; then
        mkdir -p build
    fi
    cd build
    
    # Build if not already built
    if [ ! -f "libcorelinkclient.so" ]; then
        cmake ..
        make
    else
        print_warn "Corelink client appears to be already built. Skipping..."
    fi
    
    print_info "Corelink Client configuration complete!"
}

# Step 5: Set Environment Variables
setup_environment() {
    print_info "Step 5: Setting up environment variables..."
    
    # Determine architecture
    ARCH=$(uname -m)
    if [ "$ARCH" = "aarch64" ]; then
        ARCH_DIR="aarch64-linux-gnu"
    else
        ARCH_DIR="x86_64-linux-gnu"
    fi
    
    # Add environment variables to bashrc if not already there
    if ! grep -q "OpenCV_DIR=/usr/lib/${ARCH_DIR}/cmake/opencv4" ~/.bashrc; then
        print_info "Adding OpenCV environment variables to ~/.bashrc..."
        echo "" >> ~/.bashrc
        echo "# OpenCV Environment Variables" >> ~/.bashrc
        echo "export OpenCV_DIR=/usr/lib/${ARCH_DIR}/cmake/opencv4" >> ~/.bashrc
        echo "export PKG_CONFIG_PATH=/usr/lib/${ARCH_DIR}/pkgconfig:\$PKG_CONFIG_PATH" >> ~/.bashrc
        echo "export LD_LIBRARY_PATH=/usr/lib/${ARCH_DIR}:\$LD_LIBRARY_PATH" >> ~/.bashrc
    fi
    
    if ! grep -q "CORELINK_CLIENT_PATH" ~/.bashrc; then
        print_info "Adding Corelink environment variables to ~/.bashrc..."
        echo "export CORELINK_CLIENT_PATH=${HOME}/robot/corelink-client" >> ~/.bashrc
    fi
    
    # Create symlink for /robot path (for compatibility with existing CMakeLists.txt)
    if [ ! -L "/robot" ] && [ ! -d "/robot" ]; then
        print_info "Creating symlink /robot -> $HOME/robot for compatibility..."
        sudo ln -s "$HOME/robot" /robot
    elif [ -L "/robot" ]; then
        print_warn "Symlink /robot already exists. Skipping..."
    else
        print_warn "/robot directory already exists. You may need to update CMakeLists.txt paths."
    fi
    
    print_info "Environment setup complete!"
}

# Step 6: Verify Installation
verify_installation() {
    print_info "Step 6: Verifying installation..."
    
    # Source ROS 2
    source /opt/ros/jazzy/setup.bash 2>/dev/null || print_warn "Could not source ROS 2 (may need to restart terminal)"
    
    # Check ROS 2
    if command -v ros2 &> /dev/null; then
        ROS_VERSION=$(ros2 --version 2>/dev/null || echo "installed")
        print_info "✓ ROS 2 is installed: $ROS_VERSION"
    else
        print_warn "✗ ROS 2 command not found (may need to restart terminal)"
    fi
    
    # Check OpenCV
    if pkg-config --modversion opencv4 &> /dev/null; then
        OPENCV_VERSION=$(pkg-config --modversion opencv4)
        print_info "✓ OpenCV is installed: version $OPENCV_VERSION"
    else
        print_error "✗ OpenCV not found!"
    fi
    
    # Check Corelink client
    if [ -f "$HOME/robot/corelink-client/cpp/build/libcorelinkclient.so" ]; then
        print_info "✓ Corelink client library is built"
    else
        print_warn "✗ Corelink client library not found"
    fi
    
    # Check libwebsockets
    if ldconfig -p 2>/dev/null | grep -q libwebsockets; then
        print_info "✓ libwebsockets is installed"
    else
        print_warn "✗ libwebsockets not found in library path"
    fi
    
    print_info "Verification complete!"
}

# Main execution
main() {
    print_info "=========================================="
    print_info "ROS 2 Jazzy Setup for Ubuntu 24.04"
    print_info "=========================================="
    echo ""
    
    # Check Ubuntu version
    check_ubuntu_version
    echo ""
    
    # Run installation steps
    install_ros2_jazzy
    echo ""
    
    install_system_dependencies
    echo ""
    
    install_corelink_client
    echo ""
    
    configure_corelink_client
    echo ""
    
    setup_environment
    echo ""
    
    verify_installation
    echo ""
    
    print_info "=========================================="
    print_info "Installation Complete!"
    print_info "=========================================="
    print_warn "IMPORTANT: Please restart your terminal or run:"
    print_warn "  source ~/.bashrc"
    print_warn "to load all environment variables."
    echo ""
    print_info "Next steps:"
    print_info "1. Restart your terminal or source ~/.bashrc"
    print_info "2. Navigate to robot_controller directory"
    print_info "3. Run: ./ros-build.sh all"
    print_info "4. Run: ./run-controller.sh"
}

# Run main function
main

