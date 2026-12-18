import {
  BatteryCharging,
  Cable,
  Car,
  CircuitBoard,
  Clock,
  CreditCard,
  HardDrive,
  Keyboard,
  KeyRound,
  Monitor,
  Nfc,
  Radio,
  RadioTower,
  Ruler,
  Satellite,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Volume2,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { ModuleCategory, type ModuleKey } from './models';

export type ModuleAccent = 'rose' | 'cyan' | 'violet' | 'teal';

export type WorkbenchKind =
  | 'gps'
  | 'nrf24'
  | 'cc1101'
  | 'lora'
  | 'i2c'
  | 'tag_nfc'
  | 'tag_rfid125'
  | 'tag_ibutton'
  | 'tag_ir'
  | 'bus_uart'
  | 'bus_can'
  | 'sensors_env'
  | 'sensors_power'
  | 'sensors_aux'
  | 'buzzer'
  | 'info';

export interface ModuleDefinition {
  key: ModuleKey;
  title: string;
  spec: string;
  description: string;
  category: Exclude<ModuleCategory, ModuleCategory.ALL>;
  bus: string;
  pinout: string;
  endpoint: string;
  accent: ModuleAccent;
  icon: LucideIcon;
  workbench: WorkbenchKind;
}

export const MODULE_CATALOG: ModuleDefinition[] = [
  // ── RF & Positioning ──────────────────────────────────────────────────────
  {
    key: 'ir',
    title: 'Hồng ngoại (IR)',
    spec: 'Mắt thu / phát 38 kHz',
    description: 'Thu nhận, giải mã và lưu tín hiệu điều khiển từ xa hồng ngoại vào Thư viện.',
    category: ModuleCategory.RF,
    bus: 'GPIO (RMT)',
    pinout: 'RX: GPIO 4 · TX: GPIO 5 · 3V3 · GND',
    endpoint: 'GET /api/tags/scan?proto=IR',
    accent: 'rose',
    icon: Radio,
    workbench: 'tag_ir',
  },
  {
    key: 'cc1101',
    title: 'Sub-GHz (CC1101)',
    spec: '315 / 433 / 868 MHz',
    description: 'Theo dõi nhiễu nền và cường độ RSSI phổ vô tuyến tần số thấp qua SPI.',
    category: ModuleCategory.RF,
    bus: 'SPI',
    pinout: 'CS: GPIO 10 · SCK: 12 · MOSI: 11 · MISO: 13 · GDO0: 9',
    endpoint: 'GET /api/subghz/rssi',
    accent: 'cyan',
    icon: RadioTower,
    workbench: 'cc1101',
  },
  {
    key: 'rc522',
    title: 'NFC/RFID (RC522)',
    spec: 'Tần số 13,56 MHz',
    description: 'Đọc mã định danh UID thẻ từ, thẻ thông minh và nhãn NFC khoảng cách gần.',
    category: ModuleCategory.RF,
    bus: 'SPI',
    pinout: 'CS: GPIO 14 · RST: GPIO 21 · SCK: 12 · MOSI: 11 · MISO: 13',
    endpoint: 'GET /api/tags/scan?proto=NFC',
    accent: 'violet',
    icon: Nfc,
    workbench: 'tag_nfc',
  },
  {
    key: 'pn532',
    title: 'NFC đa chuẩn (PN532)',
    spec: '13,56 MHz · NDEF / ISO14443B / FeliCa',
    description: 'Đọc bản ghi NDEF (URI, văn bản), thẻ ISO14443A/B, FeliCa và lưu vào Thư viện.',
    category: ModuleCategory.RF,
    bus: 'I2C / SPI',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x24)',
    endpoint: 'GET /api/tags/scan?proto=NFC',
    accent: 'violet',
    icon: Nfc,
    workbench: 'tag_nfc',
  },
  {
    key: 'rfid125',
    title: 'RFID 125 kHz (RDM6300)',
    spec: 'Tần số thấp LF · EM4100',
    description: 'Đọc mã định danh thẻ từ 125 kHz (thẻ thang máy, thẻ gửi xe đời cũ) chỉ đọc.',
    category: ModuleCategory.RF,
    bus: 'UART',
    pinout: 'TX→RX: GPIO 18 · 5V · GND (9600 bps)',
    endpoint: 'GET /api/tags/scan?proto=RFID125',
    accent: 'teal',
    icon: CreditCard,
    workbench: 'tag_rfid125',
  },
  {
    key: 'nrf24',
    title: 'Phổ 2.4 GHz (nRF24L01+)',
    spec: '126 kênh · 2400–2525 MHz',
    description: 'Quét phổ nhanh 2.4 GHz để phát hiện nguồn nhiễu ISM ngoài Wi-Fi (chuột, tay cầm).',
    category: ModuleCategory.RF,
    bus: 'SPI',
    pinout: 'CE: GPIO 6 · CSN: GPIO 7 · SCK: 12 · MOSI: 11 · MISO: 13',
    endpoint: 'GET /api/nrf24',
    accent: 'cyan',
    icon: Waves,
    workbench: 'nrf24',
  },
  {
    key: 'lora',
    title: 'LoRa tầm xa (SX1262 / SX1278)',
    spec: '433 / 868 / 915 MHz',
    description: 'Đo nhiễu nền, RSSI/SNR và gửi gói ping kiểm tra cự ly giữa hai mạch.',
    category: ModuleCategory.RF,
    bus: 'SPI',
    pinout: 'CS: GPIO 15 · RST: 16 · DIO1: 17 · BUSY: 3 · SPI chung',
    endpoint: 'POST /api/lora/ping',
    accent: 'teal',
    icon: RadioTower,
    workbench: 'lora',
  },
  {
    key: 'gps',
    title: 'Định vị GPS (NEO-6M / ATGM336H)',
    spec: 'GNSS · NMEA 0183',
    description: 'Gắn tọa độ vào phiên quét Wi-Fi/BLE, xem số vệ tinh, tốc độ và xuất GPX.',
    category: ModuleCategory.RF,
    bus: 'UART',
    pinout: 'RX: GPIO 44 · TX: GPIO 43 · 3V3 · GND (9600 bps)',
    endpoint: 'GET /api/sensors',
    accent: 'cyan',
    icon: Satellite,
    workbench: 'gps',
  },

  // ── Sensors & Measurement ─────────────────────────────────────────────────
  {
    key: 'bme280',
    title: 'Môi trường (BME280 / AHT20)',
    spec: 'Nhiệt độ · Độ ẩm · Áp suất',
    description: 'Theo dõi điều kiện môi trường xung quanh mạch theo thời gian thực.',
    category: ModuleCategory.SENSORS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x76 / 0x38)',
    endpoint: 'GET /api/sensors',
    accent: 'cyan',
    icon: Thermometer,
    workbench: 'sensors_env',
  },
  {
    key: 'ina219',
    title: 'Đo nguồn / pin (INA219 / INA226)',
    spec: 'Điện áp · Dòng điện · Công suất',
    description: 'Giám sát pin LiPo (V, mA, mW, % pin ước tính) khi dùng mạch ngoài thực địa.',
    category: ModuleCategory.SENSORS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x40)',
    endpoint: 'GET /api/sensors',
    accent: 'teal',
    icon: BatteryCharging,
    workbench: 'sensors_power',
  },
  {
    key: 'rtc',
    title: 'Đồng hồ thực RTC (DS3231)',
    spec: 'Pin nuôi CR2032 · ±2 ppm',
    description: 'Đóng dấu thời gian chính xác cho nhật ký quét trên microSD khi không có mạng.',
    category: ModuleCategory.SENSORS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x68)',
    endpoint: 'GET /api/sensors',
    accent: 'violet',
    icon: Clock,
    workbench: 'sensors_aux',
  },
  {
    key: 'bh1750',
    title: 'Cảm biến ánh sáng (BH1750)',
    spec: '1 – 65.535 lx',
    description: 'Đo nhanh độ rọi ánh sáng môi trường (có thể mở rộng với VEML7700).',
    category: ModuleCategory.SENSORS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x23)',
    endpoint: 'GET /api/sensors',
    accent: 'cyan',
    icon: Sun,
    workbench: 'sensors_aux',
  },
  {
    key: 'vl53l0x',
    title: 'Khoảng cách ToF (VL53L0X)',
    spec: 'Laser 940 nm · tới 2 m',
    description: 'Đo khoảng cách chính xác theo đơn vị milimét phục vụ đo đạc bỏ túi.',
    category: ModuleCategory.SENSORS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x29)',
    endpoint: 'GET /api/sensors',
    accent: 'violet',
    icon: Ruler,
    workbench: 'sensors_aux',
  },

  // ── Bus & Diagnostics ─────────────────────────────────────────────────────
  {
    key: 'i2cScanner',
    title: 'I2C Bus Scanner',
    spec: 'Tích hợp GPIO · 0x03–0x77',
    description: 'Quét nhanh toàn bộ địa chỉ I2C đang gắn trên bus để nhận diện mô-đun mới.',
    category: ModuleCategory.BUS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (pull-up 4.7 kΩ)',
    endpoint: 'GET /api/i2c',
    accent: 'cyan',
    icon: CircuitBoard,
    workbench: 'i2c',
  },
  {
    key: 'hid',
    title: 'USB-C HID Macro',
    spec: 'Cổng USB-C gốc ESP32-S3',
    description: 'Giao diện bàn phím và chuột USB-C phục vụ phím tắt tự động hóa phần cứng.',
    category: ModuleCategory.BUS,
    bus: 'USB OTG',
    pinout: 'D-: GPIO 19 · D+: GPIO 20',
    endpoint: 'GET /api/status',
    accent: 'teal',
    icon: Keyboard,
    workbench: 'info',
  },
  {
    key: 'rs485',
    title: 'UART / RS485 (MAX485)',
    spec: 'Chế độ giám sát chỉ đọc',
    description: 'Đọc log nối tiếp hoặc khung truyền RS485 từ thiết bị khác theo dạng console.',
    category: ModuleCategory.BUS,
    bus: 'UART',
    pinout: 'RO/RX: GPIO 41 · DI/TX: 42 · DE/RE: 40',
    endpoint: 'GET /api/bus/logs?bus=UART',
    accent: 'violet',
    icon: Cable,
    workbench: 'bus_uart',
  },
  {
    key: 'can',
    title: 'CAN Bus (SN65HVD230 / TWAI)',
    spec: 'Chẩn đoán chỉ đọc · 500 kbps',
    description: 'Theo dõi khung dữ liệu chẩn đoán OBD-II/công nghiệp bằng bộ TWAI tích hợp.',
    category: ModuleCategory.BUS,
    bus: 'TWAI / CAN',
    pinout: 'TX: GPIO 38 · RX: GPIO 39 · 3V3 · GND',
    endpoint: 'GET /api/bus/logs?bus=CAN',
    accent: 'rose',
    icon: Car,
    workbench: 'bus_can',
  },
  {
    key: 'ibutton',
    title: 'iButton / 1-Wire (DS1990A)',
    spec: 'Mã ROM 64-bit · chỉ đọc',
    description: 'Đọc mã ROM khóa từ 1-Wire và lưu kèm tên gợi nhớ trong Thư viện.',
    category: ModuleCategory.BUS,
    bus: '1-Wire',
    pinout: 'DATA: GPIO 2 (pull-up 4.7 kΩ) · GND',
    endpoint: 'GET /api/tags/scan?proto=IBUTTON',
    accent: 'teal',
    icon: KeyRound,
    workbench: 'tag_ibutton',
  },

  // ── Onboard Peripherals & Feedback ────────────────────────────────────────
  {
    key: 'sd',
    title: 'Thẻ nhớ microSD',
    spec: 'FAT32 · SPI / SDMMC',
    description: 'Lưu nhật ký quét và cấu hình trực tiếp trên bo mạch.',
    category: ModuleCategory.PERIPHERALS,
    bus: 'SPI',
    pinout: 'CS: GPIO 34 · SCK: 36 · MOSI: 35 · MISO: 37',
    endpoint: 'GET /api/status',
    accent: 'teal',
    icon: HardDrive,
    workbench: 'info',
  },
  {
    key: 'oled',
    title: 'Màn hình OLED',
    spec: 'SSD1306 / SH1106 · 128×64',
    description: 'Hiển thị trạng thái trực tiếp trên bo mạch.',
    category: ModuleCategory.PERIPHERALS,
    bus: 'I2C',
    pinout: 'SDA: GPIO 8 · SCL: GPIO 9 (addr 0x3C)',
    endpoint: 'GET /api/status',
    accent: 'cyan',
    icon: Monitor,
    workbench: 'info',
  },
  {
    key: 'buzzer',
    title: 'Còi Buzzer / Mô-tơ rung',
    spec: 'PWM · cảnh báo & dò RSSI',
    description: 'Phát tiếng bíp hoặc rung khi dò gần thiết bị hoặc phát hiện Rogue AP.',
    category: ModuleCategory.PERIPHERALS,
    bus: 'GPIO (LEDC)',
    pinout: 'PWM: GPIO 1 · GND',
    endpoint: 'POST /api/buzzer',
    accent: 'rose',
    icon: Volume2,
    workbench: 'buzzer',
  },
  {
    key: 'encoder',
    title: 'Rotary Encoder / Joystick',
    spec: 'Điều khiển vật lý 5 chiều',
    description: 'Đồng bộ thao tác di chuyển và chọn nhanh trên màn hình OLED của mạch.',
    category: ModuleCategory.PERIPHERALS,
    bus: 'GPIO',
    pinout: 'CLK: GPIO 45 · DT: 46 · SW: 0',
    endpoint: 'GET /api/status',
    accent: 'violet',
    icon: SlidersHorizontal,
    workbench: 'info',
  },
];

export const KNOWN_I2C_ADDRESSES: Record<string, string> = {
  '0x23': 'BH1750 (Cảm biến ánh sáng)',
  '0x24': 'PN532 (NFC đa chuẩn)',
  '0x29': 'VL53L0X (Khoảng cách ToF)',
  '0x38': 'AHT20 / AHT10 (Nhiệt ẩm)',
  '0x3C': 'OLED SSD1306 / SH1106',
  '0x3D': 'OLED SSD1306 (phụ)',
  '0x40': 'INA219 / INA226 (Đo nguồn)',
  '0x41': 'INA219 (phụ)',
  '0x48': 'ADS1115 / TMP102',
  '0x50': 'EEPROM AT24C32 (trên DS3231)',
  '0x68': 'DS3231 RTC / MPU6050',
  '0x76': 'BME280 / BMP280 (Môi trường)',
  '0x77': 'BME280 / BMP280 (phụ)',
};

export function getModuleByKey(key: ModuleKey): ModuleDefinition | undefined {
  return MODULE_CATALOG.find((m) => m.key === key);
}
