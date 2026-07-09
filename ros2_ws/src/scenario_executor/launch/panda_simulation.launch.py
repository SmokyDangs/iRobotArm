import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch_ros.actions import Node
import xacro

def generate_launch_description():
    # Finde Panda-Beschreibung
    panda_desc_share = get_package_share_directory('moveit_resources_panda_description')
    xacro_file = os.path.join(panda_desc_share, 'urdf', 'panda.urdf.xacro')
    
    # Xacro verarbeiten
    doc = xacro.process_file(xacro_file)
    robot_description = doc.toxml()
    
    # Robot State Publisher
    robot_state_publisher = Node(
        package='robot_state_publisher',
        executable='robot_state_publisher',
        name='robot_state_publisher',
        output='screen',
        parameters=[{'robot_description': robot_description}]
    )
    
    # RViz2 Node
    rviz_config = os.path.join(
        get_package_share_directory('scenario_executor'),
        'rviz',
        'panda.rviz'
    )
    rviz = Node(
        package='rviz2',
        executable='rviz2',
        name='rviz2',
        arguments=['-d', rviz_config],
        output='screen'
    )
    
    # Panda Bridge Node
    panda_bridge = Node(
        package='scenario_executor',
        executable='panda_bridge',
        name='panda_bridge',
        output='screen'
    )
    
    return LaunchDescription([
        robot_state_publisher,
        rviz,
        panda_bridge
    ])
