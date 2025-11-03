import rclpy
from rclpy.node import Node
from std_msgs.msg import String
#from robot_controller_interfaces.msg import servo_poses.servo_poses



class InverseKinematics (Node):
    def __init__(self):
        super().__init__('InverseKinematics')
        #temporarily string, will replace with actual message type
        self.publisher_ = self.create_publisher(String, '/motor_data', 10)
        self.subscription = self.create_subscription(String, '/arm_pos', self.topic_callback,10)

    def publishMotorData(self):
        msg = String() #will change to real data
        msg.data = 'dummy data'
        self.publisher_.publish(msg)
        self.get_logger().info('Publishing to motor data: "%s"' % msg.data)

    def topic_callback(self, msg):
        self.get_logger().info('Received arm position: "%s"' % msg.data)
        #deal with the data

def main(args = None):
    rclpy.init(args=args)
    node = InverseKinematics()
    rclpy.spin(node)
    rclpy.shutdown()

