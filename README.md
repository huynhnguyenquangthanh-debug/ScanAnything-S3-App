# ScanAnything-S3

Ứng dụng web React (Vite + TypeScript + Tailwind CSS) để điều khiển, quét sóng Wi-Fi/BLE và chẩn đoán 22 mô-đun phần cứng cho mạch **ESP32-S3** (viết lại từ ứng dụng Android Jetpack Compose gốc).

## Tính năng chính

- **Sóng (Waves)**:
  - Quét Wi-Fi và BLE, tự động làm mới (tự tạm dừng khi ẩn tab hoặc rời màn hình).
  - Biểu đồ mật độ kênh Wi-Fi 1–13 với chế độ chuyển **Cột / Đường cong** chồng lấn 20 MHz theo RSSI (chạm để lọc) kèm **gợi ý kênh ít nhiễu nhất** (1 / 6 / 11).
  - Cảnh báo điểm phát nghi ngờ giả mạo (Rogue AP — cùng SSID nhưng khác chuẩn mã hóa) và **Danh sách theo dõi (Watchlist)** báo biến động khi thiết bị xuất hiện hoặc rời đi.
  - Nhận diện & lọc **MAC ngẫu nhiên (bit LAA / BLE random)**, đánh dấu thiết bị **Mới** và số lượng rời đi giữa các lần quét.
  - Sắp xếp (RSSI mạnh/yếu, tên A–Z, kênh, bảo mật), **gom nhóm theo SSID** cho mạng Wi-Fi, tìm kiếm, bộ lọc nhanh và tra cứu hãng theo OUI.
  - **Dò tín hiệu RSSI trực tiếp**: chạm vào thiết bị hoặc nút `Dò` để mở biểu đồ lịch sử RSSI, **nhịp xuất hiện gần đây (16 lần quét)**, **chi tiết quảng bá BLE** (kiểu địa chỉ, kết nối, TxPower, khoảng cách ước lượng tham khảo, dịch vụ SIG), quét liên tục và âm báo Geiger trên trình duyệt.
  - **Chép báo cáo** tóm tắt dạng Markdown, lưu phiên quét (kèm tọa độ GPS nếu có), xuất **CSV** (UTF-8 BOM) và **GPX**.
  - Hai phím tắt `SUB-GHz (RF)` và `INFRARED (IR)` mở thẳng công cụ mô-đun tương ứng.
- **Giao thức (Protocols)**:
  - Danh mục **22 mô-đun phần cứng** chia theo 4 nhóm: RF & Định vị (IR, CC1101, RC522, PN532, RFID 125 kHz, nRF24L01+, LoRa, GPS), Cảm biến (BME280/AHT20, INA219/INA226, RTC DS3231, BH1750, VL53L0X), Bus & Chẩn đoán (I2C Bus Scanner, USB-C HID, UART/RS485, CAN Bus, iButton/1-Wire), Ngoại vi (microSD, OLED, Buzzer/Rung, Rotary Encoder).
  - Bật/tắt hiển thị **sơ đồ chân (Pinout)** và tùy chỉnh ẩn/hiện từng thẻ mô-đun.
  - **Công cụ tương tác**: quét phổ 2.4 GHz (nRF24) & Sub-GHz (CC1101 315/433/868 MHz, chỉ thu) kèm **Giữ đỉnh (Max Hold)** và **biểu đồ thác nước (Waterfall 20 khung)**; đo RSSI/SNR/ping LoRa; quét địa chỉ bus I2C; đọc UID/NDEF URI thẻ NFC, RFID 125 kHz, iButton (chỉ đọc); thu, hiển thị **dạng sóng xung**, tải `.ir` và **phát lệnh IR 38 kHz** cho thiết bị gia dụng tầm nhìn thẳng (TV, quạt, điều hòa); giám sát log UART/RS485 & CAN (chỉ đọc); theo dõi cảm biến và thử còi buzzer.
- **Thư viện (Library)**:
  - **Thiết bị (MAC)**: quản lý tên gợi nhớ lưu trên mạch, kèm **Xuất / Nhập JSON**.
  - **Thẻ & Mã (IR/NFC/RFID/iButton)**: tìm kiếm, lọc giao thức, sao chép UID/NDEF URI, sửa ghi chú, nhân bản ghi chú, **Xuất / Nhập JSON**, xem dạng sóng xung / tải `.ir` và phát lại lệnh IR (có xác nhận).
  - **Lịch sử quét**: lưu tối đa 25 phiên quét gần nhất trong trình duyệt, **so sánh chênh lệch 2 phiên** (mới, rời đi, đổi kênh / |ΔRSSI| ≥ 5 dBm), xem nhanh và xuất CSV/GPX.
- **Hệ thống (System)**:
  - Bật/tắt **Dữ liệu mẫu** (mô phỏng đầy đủ Wi-Fi/BLE, cảm biến, phổ, thẻ và log).
  - **Hồ sơ mạch (Board Profiles)**: chuyển nhanh, thêm/xóa nhiều địa chỉ ESP32-S3 (chặn HTTP công cộng và địa chỉ metadata đám mây).
  - Thông số phần cứng (`RAM`, `PSRAM`, uptime, nhiệt độ chip, SSID, IP) và thẻ **Cảm biến & Nguồn** (INA219, BME280, GPS, BH1750/VL53L0X).
  - Điều khiển đèn LED RGB (0–60) kèm tùy chọn **tự chuyển đỏ khi có Rogue AP**.
  - Cập nhật firmware **OTA `.bin`** có thanh tiến trình và khởi động lại mạch.

## Chạy cục bộ

```bash
npm install
npm run dev
```

Ứng dụng chạy tại `http://localhost:3000`.

- `npm run build` — Build bản production vào thư mục `dist/`.
- `npm run lint` — Kiểm tra kiểu TypeScript (`tsc --noEmit`).
- `npm run preview` — Xem trước bản build tại cổng `3000`.

## API ESP32-S3 hỗ trợ

- `GET /api/status` — Trạng thái 22 mô-đun và ngoại vi
- `GET /api/wifi` — Danh sách mạng Wi-Fi
- `GET /api/ble?ms=` — Danh sách thiết bị BLE
- `GET / POST / DELETE /api/aliases` — Quản lý tên gợi nhớ MAC
- `GET /api/sysinfo` — Thông số hệ thống
- `GET /api/sensors` — Dữ liệu GPS, BME280, INA219, BH1750, VL53L0X, RTC
- `GET /api/i2c` — Quét địa chỉ bus I2C (0x03–0x77)
- `GET /api/nrf24` — Quét phổ 2.4 GHz (126 kênh)
- `GET /api/subghz/rssi?band=315|433|868` — Đo RSSI phổ Sub-GHz (chỉ thu)
- `POST /api/lora/ping?freq=` — Gửi ping kiểm tra cự ly LoRa (RSSI/SNR/RTT)
- `GET /api/tags/scan?proto=NFC|RFID125|IBUTTON|IR` — Đọc thẻ/mã (chỉ đọc)
- `POST /api/ir/send?code=&proto=` — Phát lệnh hồng ngoại 38 kHz cho điều khiển gia dụng tầm nhìn thẳng
- `GET /api/bus/logs?bus=UART|CAN` — Đọc log UART/RS485 hoặc khung CAN (chỉ đọc)
- `POST /api/buzzer?freq=&ms=` — Phát âm thử nghiệm còi buzzer
- `GET /api/led?r=&g=&b=` — Đặt màu LED RGB (0–60)
- `POST /api/ota` — Tải lên firmware `.bin` (`multipart/form-data`)
- `POST /api/reboot` — Khởi động lại mạch

## Giới hạn trên trình duyệt web

- Trình duyệt web không thể ép lưu lượng HTTP đi riêng qua Wi-Fi SoftAP khi thiết bị đang bật dữ liệu di động (khác với `WifiBoundSocketProvider` trên Android).
- Khi truy cập từ nguồn HTTPS, trình duyệt có thể chặn yêu cầu trực tiếp tới `http://192.168.4.1` do Mixed Content / CORS / Private Network Access. Hãy chạy qua HTTP trong cùng mạng cục bộ (ESP32-S3 bật CORS), dùng HTTPS trên mạch, hoặc bật **Dữ liệu mẫu** trong tab **Hệ thống** để trải nghiệm ngay.
