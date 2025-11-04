# Robot Controller

This repository contains the code for the robot controller, which can be run either in a **Docker container** or **locally** on Ubuntu 22.04.

---

## Table of Contents

1. [Setup Environment](#setup-environment)

   * [Docker](#docker)
   * [Local (Ubuntu 22.04)](#local-ubuntu-2204)
2. [Running the Controller](#running-the-controller)

   * [Build ROS Packages](#build-ros-packages)
   * [Run All Nodes](#run-all-nodes)
   * [Run Nodes Individually](#run-nodes-individually)

---

## Setup Environment

### Docker

1. Clone this repository and navigate to the `robot_controller` directory.

2. Run the Docker container:

   ```bash
   ./run-docker.sh
   ```

   This will open a container with the pre-built image.

3. If you have modified the Dockerfile and want to rebuild the image, run:

   ```bash
   ./run-docker.sh build
   ```

---

### Local (Ubuntu 22.04)

**Warning:** The motor node will throw an error unless `/dev/ttyS0` is available and corresponds to the UART pins. You can ignore if you don't require the motor node for testing

1. Install **ROS Humble** following the [official Humble installation guide](https://docs.ros.org/en/humble/Installation.html).
2. Clone the repository and navigate to the `robot_controller` directory.
3. Install and build the required libraries:

   ```bash
   ./setup.sh
   ```

---

## Running the Controller

### Build ROS Packages

To build **all ROS packages**:

```bash
./ros-build.sh all
```

To build a **specific ROS package**:

```bash
./ros-build.sh interface
./ros-build.sh controller
```

---

### Run All Nodes

After building the packages, run all nodes with:

```bash
./run-controller.sh
```

---

### Run Nodes Individually

1. Source the ROS workspace:

   ```bash
   source ros_ws/install/setup.bash
   ```
2. Run the desired package and script:

   ```bash
   ros2 run <desired_package> <desired_script>
   ```
