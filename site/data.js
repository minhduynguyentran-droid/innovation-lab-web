/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Swinburne Vietnam · Qualcomm × Arduino Innovation Lab · website data */
var LAB = window.LAB = {};
LAB.MAJORS = {
  sd: { n: 'Software Development', vn: 'Build, test and ship software', c: '#FF8A3D' },
  ai: { n: 'Artificial Intelligence', vn: 'Teach machines to see and reason', c: '#A78BFA' },
  ds: { n: 'Data Science', vn: 'Turn data into decisions', c: '#38BDF8' },
  iot: { n: 'Internet of Things', vn: 'Connect the physical world', c: '#3DDC84' },
  cy: { n: 'Cybersecurity', vn: 'Protect systems and data', c: '#FF4655' }
};
LAB.UNITS = {
  COS30008: ['Data Structures and Patterns', 'sd'], COS30043: ['Interface Design and Development', 'sd'], COS40003: ['Concurrent Programming', 'sd'], SWE30009: ['Software Testing and Reliability', 'sd'],
  COS30019: ['Introduction to Artificial Intelligence', 'ai'], COS30018: ['Intelligent Systems', 'ai'], COS30082: ['Applied Machine Learning', 'ai'], COS40007: ['Artificial Intelligence for Engineering', 'ai'],
  COS10022: ['Data Science Principles', 'ds'], COS20028: ['Big Data Architecture and Application', 'ds'], COS30045: ['Data Visualisation', 'ds'], SWE40006: ['Software Deployment and Evolution', 'ds'],
  SWE30011: ['IoT Programming', 'iot'], TNE10005: ['Network Administration', 'iot'], COS30017: ['Software Development for Mobile Devices', 'iot'], COS30020: ['Advanced Web Development', 'iot'],
  COS20030: ['Malware Analysis', 'cy'], COS30015: ['IT Security', 'cy'], TNE20003: ['Internet and Cybersecurity for Engineering Applications', 'cy'], TNE30009: ['Network Security and Resilience', 'cy'],
  COS40005: ['Computing Technology Project A', 'cap'], COS40006: ['Computing Technology Project B', 'cap']
};
LAB.CATS = {
  qc: { n: 'Arduino × Qualcomm', d: 'Edge AI computers running Linux alongside a real-time microcontroller', c: '#19A7AC' },
  acc: { n: 'Q-series accessories', d: 'Power, camera, hub and carriers that turn a Q board into a complete computer', c: '#5FC4C8' },
  mod: { n: 'Modulino', d: 'Plug-in Qwiic sensors and actuators, no soldering needed', c: '#7C8CF8' },
  brd: { n: 'Arduino boards', d: 'Classic microcontrollers, from first circuits to wireless IoT', c: '#3D9BE9' },
  pro: { n: 'Pro & Industrial', d: 'High performance, industrial grade and touch interfaces', c: '#13246B' },
  kit: { n: 'Learning kits', d: 'Guided curricula with every component included', c: '#F2A93B' },
  mac: { n: 'Fabrication', d: '3D printing for enclosures, frames and fixtures', c: '#E0607E' }
};
/* m = 3D model: [builder, params] */
LAB.DEVICES = [
 { id: 'ventuno', n: 'Arduino VENTUNO Q 16GB-64GB', cat: 'qc', sku: 'ABX00181', m: ['ventuno'],
   s: 'The most powerful edge AI computer in the lab, running vision and language models on the board itself.',
   u: 'Pairs a Qualcomm Dragonwing IQ8 SoC (up to 40 dense TOPS) running Linux with an STM32H5 microcontroller for low-latency motor control, under a large passive heatsink. It serves as the "brain" for robots, smart cameras, AI demo stations and capstone projects that need large-model inference on site, without the cloud.',
   f: ['Edge AI', 'Computer vision', 'Robotics', 'On-device LLMs'], mj: ['ai', 'iot', 'ds', 'sd'],
   pj: ['Real-time traffic and pedestrian counting camera', 'Offline Vietnamese voice assistant running a small LLM', 'Autonomous robot with object detection and obstacle avoidance'],
   un: ['COS30018', 'COS30082', 'COS40007', 'SWE30011', 'COS40005', 'COS40006'],
   sp: [['SoC', 'Qualcomm Dragonwing IQ8, 8 cores'], ['AI', 'Hexagon NPU, up to 40 TOPS'], ['Memory', '16 GB LPDDR5, 64 GB eMMC, M.2 NVMe slot'], ['MCU', 'STM32H5, Cortex-M33 250 MHz'], ['Connectivity', '2.5GbE, Wi-Fi 6, Bluetooth 5.3'], ['Size', '160 × 100 mm']] },
 { id: 'unoq4', n: 'Arduino UNO Q 4GB', cat: 'qc', sku: 'ABX00173', m: ['unoq', { v: '4GB' }],
   s: 'A "dual-brain" board in the UNO form factor: Linux plus a microcontroller, with 4 GB for AI and multitasking.',
   u: 'A Qualcomm Dragonwing QRB2210 runs Debian Linux, Python and lightweight AI models, while an STM32U585 drives sensors and motors. It stays compatible with UNO shields and Modulino, so students can move from first circuits to edge AI on the same board. The 4 GB version suits teams working on computer vision, web servers and dashboards.',
   f: ['Edge AI', 'IoT', 'Embedded Linux', 'Robotics'], mj: ['ai', 'iot', 'sd', 'ds'],
   pj: ['Face recognition station with a web dashboard', 'Air quality sensor streaming data to the cloud', 'Camera-based attendance system'],
   un: ['SWE30011', 'COS30019', 'COS30082', 'COS30017', 'COS40005'],
   sp: [['SoC', 'Qualcomm Dragonwing QRB2210, quad-core A53 2.0 GHz'], ['MCU', 'STM32U585, Cortex-M33 160 MHz'], ['Memory', '4 GB LPDDR4X, 32 GB eMMC'], ['Connectivity', 'Wi-Fi 5, Bluetooth 5.1, USB-C'], ['Display', '8 × 13 LED matrix'], ['Size', '68.6 × 53.3 mm']] },
 { id: 'unoq2', n: 'Arduino UNO Q 2GB', cat: 'qc', sku: 'ABX00162', m: ['unoq', { v: '2GB' }],
   s: 'The 2 GB UNO Q for everyday Linux and IoT lab work.',
   u: 'The same Linux plus MCU architecture as the 4 GB version, with enough headroom for Python, hardware control and small AI models. Used for whole-class labs, workshops and student clubs.',
   f: ['IoT', 'Embedded Linux', 'Systems programming'], mj: ['iot', 'sd', 'ai', 'cy'],
   pj: ['Smart traffic light with web control', 'Mini weather station publishing over MQTT', 'Smart home controller'],
   un: ['SWE30011', 'TNE10005', 'COS30008', 'COS30015'],
   sp: [['SoC', 'Qualcomm Dragonwing QRB2210'], ['MCU', 'STM32U585'], ['Memory', '2 GB LPDDR4X, 16 GB eMMC'], ['Connectivity', 'Wi-Fi 5, Bluetooth 5.1'], ['Headers', 'UNO standard, Qwiic']] },
 { id: 'media', n: 'Arduino UNO Media Carrier', cat: 'acc', sku: 'ASX00083', m: ['carrier', { t: 'media' }],
   s: 'Adds dual MIPI cameras, a MIPI display and audio to the UNO Q.',
   u: 'Connects to the UNO Q through its JMEDIA and JMISC high-speed connectors and provides two MIPI-CSI camera interfaces, a MIPI-DSI display interface and three 3.5 mm audio jacks, turning the board into a computer vision and multimedia platform.',
   f: ['Computer vision', 'Multimedia'], mj: ['ai', 'sd'], pj: ['AI security camera with a live display', 'Interactive touchscreen kiosk'],
   un: ['COS30082', 'COS30043'], sp: [['Interfaces', '2 × MIPI-CSI, MIPI-DSI, 3 × 3.5 mm audio'], ['Compatible with', 'UNO Q']] },
 { id: 'cam', n: 'Arduino USB Camera', cat: 'acc', sku: 'TPX00246', m: ['camera'],
   s: 'A 4K USB camera with autofocus, an LED ring light and a microphone, made for UNO Q and VENTUNO Q.',
   u: 'Built around a Sony IMX376 sensor and recognised as a standard UVC device with no drivers. Teams use it for object and face detection, sign reading and collecting image data to train models.',
   f: ['Computer vision', 'Data collection'], mj: ['ai', 'ds'], pj: ['Camera-based waste sorting', 'Counting products on a conveyor'],
   un: ['COS30082', 'COS30018', 'COS10022'], sp: [['Sensor', 'Sony IMX376, up to 3840 × 2160'], ['Extras', 'Autofocus, LED ring light, microphone'], ['Connection', 'USB (UVC)']] },
 { id: 'psu65', n: 'Arduino USB-C Power Supply (65W) - VENTUNO Q', cat: 'acc', sku: 'TPX00256', m: ['psu', { w: 65 }],
   s: '65 W USB-C PD power supply for the VENTUNO Q.', u: 'Delivers stable power when the VENTUNO Q runs heavy NPU workloads, a camera and an SSD at the same time.',
   f: ['Infrastructure'], mj: ['ai', 'iot'], pj: ['Powers every VENTUNO Q project'], un: ['COS40007'], sp: [['Power', '65 W, USB-C PD']] },
 { id: 'hub', n: 'Arduino USB-C Hub (8 In 1)', cat: 'acc', sku: 'TPX00241', m: ['hub'],
   s: 'Turns the UNO Q into a desktop computer with a monitor, keyboard, mouse and network.',
   u: 'One USB-C port fans out to HDMI, USB-A, LAN, card reader and charging, so students can use the UNO Q as a standalone Linux PC right at the team table.',
   f: ['Infrastructure', 'Embedded Linux'], mj: ['sd', 'iot'], pj: ['Standalone Linux coding station at each petal table'], un: ['SWE30011'], sp: [['Ports', 'HDMI, USB-A, LAN, SD, PD'], ['Port count', '8 in 1']] },
 { id: 'psu45', n: 'Arduino USB-C Power Supply (45W) - UNO Q', cat: 'acc', sku: 'TPX00242', m: ['psu', { w: 45 }],
   s: '45 W USB-C supply for a UNO Q running with a hub and peripherals.', u: 'Provides enough current when the UNO Q drives a hub, monitor and camera, avoiding brownouts during demos.',
   f: ['Infrastructure'], mj: ['iot'], pj: ['Always-on UNO Q demo station'], un: ['SWE30011'], sp: [['Power', '45 W, USB-C PD']] },
 { id: 'cable', n: 'Arduino USB-C Cable (24 Pin)', cat: 'acc', sku: 'TPX00243', m: ['cable'],
   s: 'Full-featured 24-pin USB-C cable for high-speed data and video.', u: 'Connects the UNO Q to a hub or a monitor through DisplayPort Alt Mode, and for uploading code.',
   f: ['Infrastructure'], mj: ['iot'], pj: ['Connecting coding stations'], un: ['SWE30011'], sp: [['Type', '24-pin USB-C, data and video']] },
 { id: 'bug', n: 'Arduino Bug Hopper', cat: 'acc', sku: 'ABX00156', m: ['bug'],
   s: 'A compact USB-to-UART debug adapter that gives a board a dedicated serial debug channel.',
   u: 'Built around an FT230XQ USB-to-UART bridge, it plugs into the JCTL 2.54 mm debug connector on compatible boards such as the UNO Q, so students can log and debug firmware without occupying the board\'s main USB port. Automatic level translation, ESD protection and status LEDs make it reliable for continuous serial monitoring.',
   f: ['Debugging', 'Embedded systems'], mj: ['iot', 'sd', 'cy'], pj: ['Live UART logging from a robot while it runs', 'Debugging firmware crashes on a UNO Q without tying up its USB port'],
   un: ['SWE30011', 'SWE30009', 'COS40003'], sp: [['Bridge', 'FTDI FT230XQ USB-to-UART'], ['Baud rate', '300 bps to 3 Mbps'], ['Connector', 'USB-C, JCTL 2.54 mm header']] },
 { id: 'breakout', n: 'Arduino UNO Breakout Carrier', cat: 'acc', sku: 'ASX00085', m: ['carrier', { t: 'breakout' }],
   s: 'Breaks out every UNO Q signal pin to easy-to-use headers.', u: 'Makes measuring, breadboard wiring and teaching hardware interfaces possible without soldering.',
   f: ['Electronics', 'Hardware testing'], mj: ['iot', 'sd'], pj: ['GPIO, I2C and SPI signal measurement lab'], un: ['SWE30011', 'SWE30009'], sp: [['Compatible with', 'UNO Q']] },
 /* Modulino */
 { id: 'm_hub', n: 'Modulino Hub', cat: 'mod', sku: 'ABX00100', m: ['mod', { t: 'hub' }], s: 'Splits one Qwiic port into several branches.', u: 'Connects many Modulinos to a single board to build large sensor systems with tidy wiring.', f: ['IoT', 'Sensor systems'], mj: ['iot'], pj: ['Multi-sensor classroom station'], un: ['SWE30011'], sp: [['Interface', 'I2C / Qwiic']] },
 { id: 'm_motor', n: 'Modulino Motors', cat: 'mod', sku: 'ABX00114', m: ['mod', { t: 'motor' }], s: 'Drives DC motors for robots and moving mechanisms.', u: 'A plug-in motor driver for robot cars, fans and mini conveyors.', f: ['Robotics', 'Control'], mj: ['iot', 'ai'], pj: ['Mini sorting conveyor'], un: ['SWE30011', 'COS40007'], sp: [['Function', 'DC motor driver']] },
 { id: 'm_ext', n: 'Modulino Extender', cat: 'mod', sku: 'ABX00174', m: ['mod', { t: 'ext' }], s: 'Extends I2C connections up to 30 m over Cat5e/Cat6 cable.', u: 'An LTC4311 I2C accelerator keeps signals clean over long cable runs, so sensors can be spread across a room or a model farm while staying on one bus.', f: ['IoT'], mj: ['iot'], pj: ['Multi-room smart home model'], un: ['SWE30011'], sp: [['Chip', 'LTC4311 I2C accelerator'], ['Range', 'Up to 30 m']] },
 { id: 'm_light', n: 'Modulino Light', cat: 'mod', sku: 'ABX00111', m: ['mod', { t: 'light' }], s: 'Ambient light, RGB colour and infrared sensor.', u: 'Measures light levels, identifies colours and detects infrared for smart lighting, colour sorting and environmental data logging.', f: ['IoT', 'Sensor data'], mj: ['iot', 'ds'], pj: ['Self-dimming study lamp'], un: ['SWE30011', 'COS10022'], sp: [['Measures', 'Ambient light, RGB colour, IR']] },
 { id: 'm_matrix', n: 'Modulino LED Matrix', cat: 'mod', sku: 'ABX00152', m: ['mod', { t: 'matrix' }], s: 'LED matrix for characters and icons.', u: 'Shows status, emoji and scrolling text for IoT devices and games.', f: ['Physical interfaces'], mj: ['iot', 'sd'], pj: ['Scrolling event message board'], un: ['COS30043'], sp: [['Display', 'LED matrix']] },
 { id: 'm_vibro', n: 'Modulino Vibro', cat: 'mod', sku: 'ABX00130', m: ['mod', { t: 'vibro' }], s: 'Vibration motor for haptic feedback.', u: 'Adds haptic feedback to wearables, controllers and alerts.', f: ['Wearables', 'Human-computer interaction'], mj: ['iot', 'sd'], pj: ['Alert wristband for visually impaired users'], un: ['COS30043'], sp: [['Function', 'Haptic vibration']] },
 { id: 'm_joy', n: 'Modulino Joystick', cat: 'mod', sku: 'ABX00135', m: ['mod', { t: 'joy' }], s: 'Two-axis joystick.', u: 'Controls robots, robotic arms and games, and teaches analog input.', f: ['Robotics', 'Games'], mj: ['iot', 'sd'], pj: ['Wi-Fi controller for a robot car'], un: ['SWE30011'], sp: [['Axes', 'X / Y + push button']] },
 { id: 'm_relay', n: 'Modulino Latch Relay', cat: 'mod', sku: 'ABX00138', m: ['mod', { t: 'relay' }], s: 'A bistable latching relay for DC loads up to 30 V.', u: 'Switches motors, pumps and lighting over I2C and keeps its state without continuous power.', f: ['Automation', 'Smart home'], mj: ['iot', 'cy'], pj: ['Automatic plant watering system'], un: ['SWE30011', 'TNE20003'], sp: [['Type', 'Latching relay']] },
 { id: 'm_btn', n: 'Modulino Buttons', cat: 'mod', sku: 'ABX00110', m: ['mod', { t: 'buttons' }], s: 'Three push buttons with LEDs.', u: 'Simple input for menus, games and quick polls.', f: ['Physical interfaces'], mj: ['sd', 'iot'], pj: ['Classroom quick-vote device'], un: ['COS30043'], sp: [['Buttons', '3 buttons + LEDs']] },
 { id: 'm_px', n: 'Modulino Pixels', cat: 'mod', sku: 'ABX00109', m: ['mod', { t: 'pixels' }], s: 'Programmable RGB LED strip.', u: 'Shows status through colour, light effects and simple data visualisation.', f: ['Visualisation', 'Interfaces'], mj: ['ds', 'iot'], pj: ['Colour bar showing air quality'], un: ['COS30045'], sp: [['LEDs', 'Addressable RGB']] },
 { id: 'm_buzz', n: 'Modulino Buzzer', cat: 'mod', sku: 'ABX00108', m: ['mod', { t: 'buzzer' }], s: 'Audible buzzer.', u: 'Plays alerts, tunes and completion signals for devices.', f: ['Alerts'], mj: ['iot', 'cy'], pj: ['Intrusion alarm for an opened door'], un: ['COS30015'], sp: [['Function', 'Audio alerts']] },
 { id: 'm_knob', n: 'Modulino Knob', cat: 'mod', sku: 'ABX00107', m: ['mod', { t: 'knob' }], s: 'Rotary encoder knob.', u: 'Adjusts values precisely, such as volume, speed or menus.', f: ['Physical interfaces'], mj: ['sd', 'iot'], pj: ['Volume control for a kiosk'], un: ['COS30043'], sp: [['Type', 'Rotary encoder + button']] },
 { id: 'm_thermo', n: 'Modulino Thermo', cat: 'mod', sku: 'ABX00103', m: ['mod', { t: 'thermo' }], s: 'Temperature and humidity sensor.', u: 'Collects environmental data for smart farming, server rooms and time-series analysis.', f: ['IoT', 'Data science'], mj: ['iot', 'ds'], pj: ['Lab temperature monitoring with live charts'], un: ['SWE30011', 'COS10022', 'COS30045'], sp: [['Measures', 'Temperature, humidity']] },
 { id: 'm_dist', n: 'Modulino Distance', cat: 'mod', sku: 'ABX00102', m: ['mod', { t: 'distance' }], s: 'Time-of-Flight distance sensor.', u: 'Measures distance with light for obstacle avoidance, people counting and water level sensing.', f: ['Robotics', 'IoT'], mj: ['iot', 'ai'], pj: ['Car park that shows free spaces'], un: ['SWE30011', 'COS30019'], sp: [['Technology', 'Time-of-Flight']] },
 { id: 'm_move', n: 'Modulino Movement', cat: 'mod', sku: 'ABX00101', m: ['mod', { t: 'movement' }], s: 'IMU motion sensor.', u: 'Measures acceleration and rotation for gesture recognition, fall detection and balancing robots.', f: ['Wearables', 'TinyML'], mj: ['ai', 'iot', 'ds'], pj: ['Gesture recognition with a TinyML model'], un: ['COS30082', 'SWE30011'], sp: [['Sensors', 'Accelerometer + gyroscope']] },
 /* Boards */
 { id: 'r4wifi', n: 'Arduino UNO R4 WiFi', cat: 'brd', sku: 'ABX00087', m: ['uno', { t: 'r4wifi' }], s: 'The new-generation UNO with Wi-Fi, Bluetooth and an LED matrix.', u: 'The workhorse for wireless IoT labs: sending data to the cloud, web control and MQTT. Compatible with every UNO shield.', f: ['IoT', 'Networking'], mj: ['iot', 'cy', 'sd'], pj: ['IoT dashboard for classroom monitoring', 'Smart door lock controlled by phone'], un: ['SWE30011', 'TNE10005', 'COS30020', 'TNE30009'], sp: [['MCU', 'Renesas RA4M1 + ESP32-S3'], ['Connectivity', 'Wi-Fi, Bluetooth LE'], ['Display', '12 × 8 LED matrix']] },
 { id: 'r4min', n: 'Arduino UNO R4 Minima', cat: 'brd', sku: 'ABX00080', m: ['uno', { t: 'r4min' }], s: 'A minimal 32-bit UNO R4.', u: 'Teaches 32-bit microcontroller programming, sensor reading, PWM and interrupts.', f: ['Electronics', 'Embedded programming'], mj: ['iot', 'sd'], pj: ['Basic heart rate monitor'], un: ['SWE30011'], sp: [['MCU', 'Renesas RA4M1, 48 MHz']] },
 { id: 'r3', n: 'Arduino UNO Rev3', cat: 'brd', sku: 'A000066', m: ['uno', { t: 'r3' }], s: 'The classic Arduino reference board.', u: 'Runs legacy tutorials and projects, and lets students compare generations and learn 8-bit architecture.', f: ['Electronics'], mj: ['iot'], pj: ['First LED and button exercises'], un: ['SWE30011'], sp: [['MCU', 'ATmega328P, 16 MHz']] },
 { id: 'nanor4', n: 'Arduino Nano R4 With Headers', cat: 'brd', sku: 'ABX00143', m: ['nano', { t: 'r4' }], s: 'A compact 32-bit Nano.', u: 'For small prototypes, breadboard builds and wearables.', f: ['Compact devices'], mj: ['iot'], pj: ['Wrist-worn sensor'], un: ['SWE30011'], sp: [['MCU', 'Renesas RA4M1']] },
 { id: 'nanoevery', n: 'Arduino Nano Every With Headers Mounted', cat: 'brd', sku: 'ABX00033', m: ['nano', { t: 'every' }], s: 'A reliable everyday Nano.', u: 'A small board for sensor and basic control exercises.', f: ['Electronics'], mj: ['iot'], pj: ['Product counter'], un: ['SWE30011'], sp: [['MCU', 'ATmega4809']] },
 { id: 'nanoesp', n: 'Arduino Nano ESP32 With Headers', cat: 'brd', sku: 'ABX00083', m: ['nano', { t: 'esp32' }], s: 'A Nano with Wi-Fi and Bluetooth that also runs MicroPython.', u: 'A wireless IoT board for team projects: smart devices, sensor networks and protocol security experiments.', f: ['IoT', 'Networking', 'Security'], mj: ['iot', 'cy'], pj: ['Wireless garden sensor network', 'Analysing unencrypted MQTT traffic'], un: ['SWE30011', 'TNE20003', 'TNE30009'], sp: [['MCU', 'ESP32-S3'], ['Connectivity', 'Wi-Fi, Bluetooth LE']] },
 { id: 'nano', n: 'Arduino Nano', cat: 'brd', sku: 'A000005', m: ['nano', { t: 'classic' }], s: 'The classic Nano.', u: 'A reference for legacy projects and tutorials.', f: ['Electronics'], mj: ['iot'], pj: ['Introductory exercises'], un: ['SWE30011'], sp: [['MCU', 'ATmega328']] },
 { id: 'nanomatter', n: 'Nano Matter With Headers', cat: 'brd', sku: 'ABX00137', m: ['nano', { t: 'matter' }], s: 'A Nano supporting the Matter and Thread smart home standards.', u: 'Teaches the new smart home connectivity standard, with Google Home and Apple Home integration.', f: ['Smart home', 'Networking'], mj: ['iot', 'cy'], pj: ['Matter light switch'], un: ['SWE30011', 'TNE10005'], sp: [['Standards', 'Matter, Thread, BLE']] },
 { id: 'nano33', n: 'Arduino Nano 33 BLE Rev2 With Headers', cat: 'brd', sku: 'ABX00072', m: ['nano', { t: 'ble' }], s: 'A Nano with Bluetooth LE and an IMU, popular for TinyML.', u: 'Runs tiny machine learning models on a microcontroller, such as gesture and wake-word recognition.', f: ['TinyML', 'Wearables'], mj: ['ai', 'iot'], pj: ['"Hello" wake-word detection with TinyML'], un: ['COS30082', 'COS40007'], sp: [['MCU', 'nRF52840'], ['Sensors', '9-axis IMU']] },
 /* Pro */
 { id: 'giga', n: 'Arduino GIGA Display Bundle', cat: 'pro', sku: 'AKX00075', m: ['giga'], s: 'GIGA R1 WiFi with a touchscreen.', u: 'Builds touch interfaces for machines, kiosks and control panels, and teaches UI design on embedded devices.', f: ['HMI', 'Interfaces'], mj: ['sd', 'iot'], pj: ['Touch control panel for the lab'], un: ['COS30043', 'SWE30011'], sp: [['MCU', 'Dual-core STM32H747'], ['Display', '3.97 in touchscreen']] },
 { id: 'due', n: 'Arduino Due', cat: 'pro', sku: 'A000062', m: ['due'], s: 'A 32-bit ARM board with plenty of I/O.', u: 'For projects that need many inputs and outputs and more processing than an UNO.', f: ['Control', 'Digital audio'], mj: ['iot'], pj: ['Audio synthesiser'], un: ['SWE30011'], sp: [['MCU', 'SAM3X8E, 84 MHz'], ['I/O', '54 digital pins']] },
 { id: 'h7', n: 'Portenta H7 Full', cat: 'pro', sku: 'ABX00042', m: ['portenta', { t: 'h7' }], s: 'A dual-core industrial board that runs both MicroPython and ML models.', u: 'Teaches high-performance embedded systems, image processing and industrial control. Pairs with the Max Carrier as a complete development kit.', f: ['Industry 4.0', 'Edge AI'], mj: ['iot', 'ai'], pj: ['Machine vibration monitoring'], un: ['COS40007', 'SWE30011'], sp: [['MCU', 'STM32H747, M7 + M4'], ['Connectivity', 'Wi-Fi, BLE']] },
 { id: 'maxc', n: 'Portenta Max Carrier', cat: 'pro', sku: 'ABX00043', m: ['maxcarrier'], s: 'A carrier that turns the Portenta into a fully connected embedded computer.', u: 'Adds LoRa, Ethernet, CAN, RS-485, audio and display, simulating real industrial equipment.', f: ['Industry 4.0', 'LoRa', 'Networking'], mj: ['iot', 'cy'], pj: ['LoRa gateway for a smart farm'], un: ['TNE10005', 'TNE30009', 'COS40006'], sp: [['Interfaces', 'LoRa, Ethernet, CAN, RS-485, audio']] },
 { id: 'c33', n: 'Arduino Portenta C33', cat: 'pro', sku: 'ABX00074', m: ['portenta', { t: 'c33' }], s: 'An efficient Portenta with Wi-Fi and hardware security.', u: 'Teaches secure IoT: secure elements, encryption and cloud connectivity.', f: ['Secure IoT'], mj: ['iot', 'cy'], pj: ['IoT device with certificate-based authentication'], un: ['COS30015', 'TNE20003'], sp: [['MCU', 'Renesas RA6M5'], ['Security', 'Secure element']] },
 { id: 'nesso', n: 'Nesso N1', cat: 'pro', sku: 'TPX00227', m: ['nesso'], s: 'A handheld device with a touchscreen, battery and multi-protocol wireless.', u: 'An ESP32-C6 with Wi-Fi 6, BLE, Thread/Zigbee, LoRa and infrared, used as a handheld controller or a field data logger.', f: ['IoT', 'LoRa', 'Handheld devices'], mj: ['iot', 'cy'], pj: ['Remote control for the whole lab', 'Wireless signal survey device'], un: ['SWE30011', 'TNE30009'], sp: [['MCU', 'ESP32-C6'], ['Connectivity', 'Wi-Fi 6, BLE, 802.15.4, LoRa, IR'], ['Other', 'Touchscreen, battery']] },
 /* Kits */
 { id: 'studentkit', n: 'Arduino Student Kit (New)', cat: 'kit', sku: 'AKX00086', m: ['kit', { c: '#1f9aa3', l: 'STUDENT KIT', board: 'r3' }], s: 'A learning kit with step-by-step lessons.', u: 'For self-study and introductory workshops, with guided lessons.', f: ['Getting started'], mj: ['iot'], pj: ['Workshop series for first-year students'], un: ['SWE30011'], sp: [['Contents', 'Board, components, curriculum']] },
 { id: 'pnm', n: 'Arduino Plug And Make Kit', cat: 'kit', sku: 'AKX00069', m: ['kit', { plate: 'pnm', pw: 100, pd: 99, c: '#e3a72f' }], s: 'UNO R4 WiFi plus Modulinos, ready to plug and play.', u: 'Seven guided projects with no soldering, ideal for open days, festivals and hackathons.', f: ['IoT', 'Prototyping'], mj: ['iot', 'sd'], pj: ['Connected weather clock'], un: ['SWE30011'], sp: [['Contents', 'UNO R4 WiFi, Modulinos, mounting base']] },
 { id: 'matterkit', n: 'Nano Matter Discovery Bundle', cat: 'kit', sku: 'AKX00081', m: ['kit', { c: '#2a9aa5', l: 'MATTER', sub: 'DISCOVERY BUNDLE', board: 'nanomatter' }], s: 'A seven-chapter course on Matter smart homes.', u: 'Covers the Matter standard from the basics to smart home ecosystem integration.', f: ['Smart home'], mj: ['iot'], pj: ['Matter lights and sensors'], un: ['SWE30011'], sp: [['Contents', 'Nano Matter, modules, curriculum']] },
 { id: 'starterr4', n: 'Starter Kit R4', cat: 'kit', sku: 'K000007_R4', m: ['kit', { plate: 'starterr4', pw: 112, pd: 100, c: '#e89a33' }], s: 'The official starter kit with a project book.', u: 'The foundation for introductory electronics classes, with a book of 10+ projects.', f: ['Getting started'], mj: ['iot'], pj: ['Light-controlled piano'], un: ['SWE30011'], sp: [['Contents', 'UNO R4, components, project book']] },
 { id: 'sensorkit', n: 'Arduino Sensor Kit - Base', cat: 'kit', sku: 'TPX00031', m: ['kit', { c: '#2bb3a8', l: 'SENSOR KIT', sub: 'GROVE · BASE', board: 'r4min' }], s: 'A basic Grove sensor kit.', u: 'Collects environmental data quickly for data analysis assignments.', f: ['Sensor data'], mj: ['ds', 'iot'], pj: ['Campus noise and light dataset'], un: ['COS10022'], sp: [['Contents', 'Base shield + sensors']] },
 { id: 'sf_ai', n: 'SunFounder AI Starter Kit with UNO Q 4GB', cat: 'kit', sku: '-', m: ['kit', { c: '#E8590C', l: 'AI STARTER', sub: 'SUNFOUNDER', board: 'unoq4' }], s: 'An AI kit bundled with a UNO Q 4GB.', u: 'A ready-made AI curriculum on the UNO Q covering vision and voice, a template for AI labs.', f: ['Edge AI'], mj: ['ai'], pj: ['Voice-controlled robot'], un: ['COS30019', 'COS30082'], sp: [['Contents', 'UNO Q 4GB, camera, sensors']] },
 { id: 'sf_sensor', n: 'SunFounder Ultimate Sensor Kit (R4 Minima)', cat: 'kit', sku: '-', m: ['kit', { c: '#5F3DC4', l: 'SENSOR KIT', sub: 'SUNFOUNDER', board: 'r4min' }], s: 'A wide-ranging sensor kit.', u: 'Many sensor types for experiments and varied data collection.', f: ['Sensor data'], mj: ['iot', 'ds'], pj: ['Multi-sensor measurement station'], un: ['COS10022', 'SWE30011'], sp: [['Contents', 'UNO R4 Minima, 30+ sensors']] },
 { id: 'sf_elite', n: 'SunFounder Elite Explorer Kit (R4 WiFi)', cat: 'kit', sku: '-', m: ['kit', { c: '#1971C2', l: 'ELITE EXPLORER', sub: 'SUNFOUNDER', board: 'r4wifi' }], s: 'An advanced IoT explorer kit.', u: 'Advanced IoT projects with the UNO R4 WiFi.', f: ['IoT'], mj: ['iot'], pj: ['App-controlled mini greenhouse'], un: ['SWE30011', 'COS30017'], sp: [['Contents', 'UNO R4 WiFi, IoT modules']] },
 /* Machines */
 { id: 'fdm', n: '3D Printer Elegoo Centauri Carbon 2 Combo', cat: 'mac', sku: '-', m: ['fdm'], s: 'An enclosed, fast, multi-colour FDM 3D printer.', u: 'Prints enclosures, robot frames and sensor mounts for prototypes.', f: ['Fabrication', 'Product design'], mj: ['iot', 'sd'], pj: ['IoT device enclosures', 'Robot car frames'], un: ['COS40005', 'COS40006'], sp: [['Technology', 'FDM, enclosed frame']] },
 { id: 'resin', n: 'Resin 3D Printer Elegoo Saturn 4 Ultra 16K', cat: 'mac', sku: '-', m: ['resin'], s: 'A 16K resin printer for fine detail.', u: 'Prints intricate parts such as gears, display models and wearable housings.', f: ['Fabrication'], mj: ['iot'], pj: ['Display models for project showcases'], un: ['COS40006'], sp: [['Technology', 'MSLA resin, 16K']] }
];
LAB.PHOTOS = 'ventuno unoq4 unoq2 media cam psu65 hub psu45 cable bug breakout m_hub m_motor m_ext m_light m_matrix m_vibro m_joy m_relay m_btn m_px m_buzz m_knob m_thermo m_dist m_move r4wifi r4min r3 nanor4 nanoevery nanoesp nano nanomatter nano33 giga due h7 maxc c33 nesso studentkit pnm matterkit starterr4 sensorkit sf_elite fdm resin'.split(' ');
/* 3D hotspots in the lab (scene coordinates) */
LAB.HOTSPOTS = [
 { id: 'demo', t: 'Brand display wall', x: 2.2, y: 1.6, z: 2.95, img: 'renders/7_display_wall.jpg', d: 'A teal frame, see-through glass, two backlit board shelves and a 65-inch TV. Home to the Qualcomm × Arduino showcase and live demos.', cam: [-3.2, 1.6, 3.2] },
 { id: 'tools', t: 'Tools wall and 3D printers', x: 2.2, y: 1.3, z: -1.5, img: 'renders/6_tools_wall.jpg', d: 'A teal wall with pegboards, safety signs, drawer cabinets, and FDM and resin 3D printers on a white counter.', cam: [-2.5, 1.6, -0.6] },
 { id: 'circuit', t: 'Arduino circuit wall', x: 2.2, y: 1.5, z: 7.1, img: 'renders/9_circuit_wall.jpg', d: 'A teal panel with white circuit traces, the Arduino logo, a whiteboard and the Smart Car Robot demo cabinet.', cam: [-1.8, 1.6, 6.0] },
 { id: 'work', t: 'Wall workspace alcoves', x: -3.4, y: 1.3, z: -2.3, img: 'renders/5_workspace_wall.jpg', d: 'Two Workspace niches with printed graphics and an Arduino Innovation Lab bay, beneath an illuminated Qualcomm sign.', cam: [-2.2, 1.6, 1.4] },
 { id: 'petal', t: 'Petal table clusters', x: -2.2, y: 0.9, z: 1.7, img: 'renders/10_group_tables.jpg', d: 'Five clusters of four separable petal tables. Combine them for team work or split them for classes.', cam: [1.2, 2.6, 4.6] },
 { id: 'ai', t: 'AI compute row', x: -6.2, y: 1.2, z: 1.55, img: 'renders/ai_row.jpg', d: 'Workstation PCs and Mac minis for training models, with a Mac Studio and an ASUS Ascent GX10 in the Qualcomm alcove for larger models.', cam: [-2.6, 1.6, 1.6] },
 { id: 'test', t: 'Robot test zone', x: 1.0, y: 0.2, z: 4.1, img: 'renders/12_lab_overview_from_corner.jpg', d: 'The rubber test mat is kept rolled on the low cabinet and rolled out here for robot car runs, so the walkway stays clear the rest of the time.', cam: [-1.5, 2.2, 5.6] },
 { id: 'laser', t: 'Laser cutter', x: 0.9, y: 1.0, z: 7.35, img: 'renders/13_lab_overview_to_entrance.jpg', d: 'A laser cutter on a cabinet for cutting acrylic enclosures and frames for prototypes.', cam: [-1.6, 1.7, 5.0] }
];
LAB.ZONES = [
 { k: 'z1a', n: 'Qualcomm × Arduino Innovation Lab', s: 'Lab', seats: 32, img: 'renders/2_lab_aerial.jpg', d: 'The heart of the floor: flexible petal tables, display walls, an AI compute row, a robot test zone and fabrication tools.', v: { t: [-2.2, 0, 2.6], r: 13.5, th: 0.55, ph: 0.95 } },
 { k: 'z1b', n: 'Seminar Room', s: 'Seminar', seats: 28, img: 'renders/sem.jpg', d: 'Flexible two-seat desks, an interactive display and a lectern for classes, seminars and events.', v: { t: [6.8, 0, 1.5], r: 13, th: -0.35, ph: 0.95 } },
 { k: 'z2', n: 'Applied Research Room', s: 'Applied research', seats: 0, img: 'renders/ar.jpg', d: 'Co-working and team space for applied research, with an event kiosk and six-seat team tables.', v: { t: [9, 0, -6.6], r: 13, th: -0.6, ph: 0.9 } },
 { k: 'z3', n: 'CS Lecturers Room', s: 'Lecturers', seats: 0, img: 'renders/lec.jpg', d: 'The workspace for Computer Science lecturers, with an eight-seat meeting table and a pantry.', v: { t: [-9.5, 0, -9], r: 9.5, th: 0.9, ph: 0.85 } }
];

/* The lab's AI computers (public specs only: no prices or quantities). Used by the home page, Explore and the simulator. */
LAB.COMPUTERS = [
 { id: 'pc', n: 'Workstation PC', tag: 'Model training and vision', img: 'renders/pc_workstation.jpg',
   line: 'Glass-sided towers built from chosen parts, with an RTX 5060 Ti for training vision and robotics models.',
   spec: [['Processor', 'Intel Core i7-12700KF, 12 cores, 20 threads'], ['Graphics', 'Palit GeForce RTX 5060 Ti Infinity 3, 16 GB GDDR7'], ['Mainboard', 'JGINYUE B760M-HD WIFI, DDR4, Wi-Fi'], ['Memory', 'HIKSEMI Future 32 GB (2 × 16 GB) DDR4-3200'], ['Storage', 'KIOXIA Exceria Basic 1 TB NVMe SSD'], ['CPU cooler', 'ID-Cooling Frozn A620 Pro SE'], ['Power supply', 'MSI PRO A650BN, 650 W'], ['Case and fans', 'MIK Aion Black 3FA, tempered glass side, three ARGB fans']],
   use: ['Train object detectors and classifiers with PyTorch and CUDA', 'Robotics and computer vision projects', 'Export models for the UNO Q and VENTUNO Q boards'] },
 { id: 'mini', n: 'Mac mini', tag: 'Apps and Core ML', img: 'renders/pc_macmini.jpg',
   line: 'Compact Apple silicon desktops for app development, Core ML and everyday coding.',
   spec: [['Chip', 'Apple M6, 12-core CPU, 12-core GPU'], ['Memory', '32 GB unified memory, 170 GB/s'], ['Storage', '512 GB SSD']],
   use: ['Build iPhone, iPad and Mac apps in Xcode', 'Run and convert models with Core ML', 'Web, Python and data science coursework'] },
 { id: 'studio', n: 'Mac Studio', tag: 'Large models and media', img: 'renders/pc_macstudio.jpg',
   line: 'The most powerful Mac in the lab, for large models with MLX, 4K video and design work.',
   spec: [['Chip', 'Apple M5 Max, 18-core CPU, 40-core GPU'], ['Memory', '64 GB unified memory, 614 GB/s'], ['Storage', '512 GB SSD'], ['Network', '10 Gb Ethernet']],
   use: ['Fine-tune and run mid-size models with MLX', 'Edit 4K project and demo videos', '3D, design and media work for capstone projects'] },
 { id: 'gx10', n: 'ASUS Ascent GX10', tag: 'Large language models on site', img: 'renders/pc_gx10.jpg',
   line: 'A compact NVIDIA Grace Blackwell system that runs large language models entirely on site.',
   spec: [['Superchip', 'NVIDIA GB10 Grace Blackwell, 20-core Arm CPU'], ['AI performance', 'Up to 1 petaFLOP at FP4 (NVIDIA figure)'], ['Memory', '128 GB unified memory, 273 GB/s'], ['Storage', '1 TB NVMe SSD'], ['Software', 'NVIDIA DGX OS, CUDA'], ['Network', '10 Gb Ethernet']],
   use: ['Run and fine-tune large language models without the cloud', 'Serve a local AI assistant for lab projects', 'Research workloads that need more memory than a single graphics card'] }
];
LAB.STATION_KIT = 'Every station: 27-inch 2K IPS monitor at 100 Hz, wireless keyboard and mouse, wired network.';
