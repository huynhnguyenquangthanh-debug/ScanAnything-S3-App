# GHI NHỚ CHO PHIÊN SAU — ScanAnything-S3-App

## QUAN TRỌNG NHẤT
- Đây là app **Android Kotlin/Jetpack Compose** điều khiển thiết bị ESP32-S3 cầm tay. **KHÔNG phải app web.**
- Ngày 18/12/2026, AI Studio đã đẩy nhầm một app web (Vite/React) đè lên repo, xóa toàn bộ thư mục `app/` Android (commit `06569dbf`). Đã khôi phục lại từ commit `22df233c`.
- **Tuyệt đối không** khởi tạo lại dự án dạng web, không xóa thư mục `app/`, không thay cấu trúc Gradle/Android bằng Vite/React/package.json.
- Trước khi sửa: Pull/Sync từ GitHub để lấy code mới nhất. Sửa xong đẩy lên nhánh `main`.

## Cấu trúc
- Package `com.example`, applicationId `com.aistudio.scananythings3.vqnkmx`, minSdk 24, target/compileSdk 36.
- 4 màn hình: Waves (quét Wi-Fi/BLE), Protocols, Library, System.
- UI ở `app/src/main/java/com/example/ui/`, theme ở `ui/theme/`, component ở `ui/components/`.
- Build APK bằng GitHub Actions `.github/workflows/build-apk.yml` mỗi lần push lên main.

## Giao diện đã chốt (18/12/2026)
- Phong cách Flipper Zero / máy game cầm tay retro: nền đen than, cam hổ phách, khung thẻ vát góc có đinh tán (`FlipperCard`), nút phát sáng (`FlipperButton`), đèn LED (`FlipperLed`), nền lưới (`FlipperGridBackground`) — tất cả trong `ui/components/FlipperComponents.kt`.
- Bảng màu Flipper trong `ui/theme/Color.kt` (FlipperBg, FlipperSurface, FlipperOrange 0xFFFF7A00, FlipperBannerBg...). Khi dùng màu Flipper trong file khác phải import đủ từ `com.example.ui.theme`.
- Mascot: cá heo cam cầm bộ đàm, file vector `app/src/main/res/drawable/dolphin_pixel.xml`, cũng là icon app. Không thay bằng cá heo của Flipper Zero (thương hiệu của họ), không vẽ lại xấu hơn.
- Màn hình Waves có banner LCD cam "CHÀO THÀNH! ESP32-S3 READY!" + 2 thẻ SUB-GHz (RF) / INFRARED (IR).
- Font tiêu đề JetBrains Mono (`MonoFontFamily` trong `ui/theme/Type.kt`, chỉ khai báo 1 lần), chữ thường Be Vietnam Pro.

## Lưu ý build
- Không biên dịch được ở máy local của Muse; GitHub Actions là nơi kiểm tra thật. Build đỏ thì đọc log dòng `e:` rồi sửa đúng chỗ.
- Repo đang public (chủ repo công khai ngày 18/12/2026 để AI Studio kết nối được).
