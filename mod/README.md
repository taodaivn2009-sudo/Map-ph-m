# Modern Controls UI cho Minecraft 1.6.4 (BTW CE 3.1.1)

Mod **chỉ chạy phía Client** (`"environment": "client"`) trên **Legacy Fabric 1.6.4**, tương thích hoàn toàn với **Better Than Wolves Community Edition (BTW CE 3.1.1)** và trình render **GL4ES (OpenGL 1.5/2.1, ARM Mali GPU / PojavLauncher)**.

## Tính năng chính

- **Mở khóa phím 1.6.4:** Bổ sung `key.sprint` (`LCTRL`) và 9 ô Hotbar `key.hotbar.1`..`key.hotbar.9` (`1`–`9`), lưu trực tiếp vào `options.txt` không bị reset.
- **Chạy nhanh an toàn với BTW CE 3.1.1:** Hỗ trợ 2 chế độ **Giữ (Hold)** và **Bật-Tắt (Toggle)** ngay trên màn hình Controls; luôn tôn trọng toàn bộ điều kiện sinh tồn gốc của BTW CE (đói/béo, chấn thương chân, Gloom, mù, lén lút, đâm tường, dùng vật phẩm) và giữ nguyên nhấn đúp `W`.
- **Map 9 ô Hotbar toàn diện:** Hoạt động cả khi đang chơi (`Minecraft.runTick`) lẫn tráo nhanh vật phẩm trong túi đồ/rương/bàn chế tạo (`GuiContainer.checkHotbarKeys`), hỗ trợ phím chuột `Mouse 1–5` và bỏ qua an toàn khi gỡ phím (`keyCode = 0`).
- **Giao diện `GuiModernControls`:** Danh sách cuộn an toàn GL4ES, ô tìm kiếm thời gian thực theo tên/nhóm/phím, bộ lọc `Tất cả / Trùng phím / Chưa gán`, cảnh báo trùng phím màu đỏ `#FF5555`, gỡ phím bằng `ESC` / `DELETE` / `BACKSPACE`, nút `Đặt lại` từng dòng & `Đặt lại tất cả`, hỗ trợ tiếng Việt (`vi_VN`) và tiếng Anh (`en_US`) cập nhật ngay lập tức.

## Hướng dẫn cài đặt

1. Cài đặt **Minecraft 1.6.4** với **Legacy Fabric Loader** (`>= 0.14.0`) và **Better Than Wolves CE 3.1.1**.
2. Tải file `moderncontrols-1.6.4-btw-*.jar` từ trang **Releases** (hoặc tự build bằng Gradle trên **JDK 17**):
   ```bash
   gradle inspectBytecode
   gradle build
   ```
   Task `verifyRefmap` sẽ tự động kiểm tra `moderncontrols.refmap.json` bên trong file `.jar` đầu ra.
3. Chép file `.jar` vào thư mục `.minecraft/mods/` và khởi động game (chỉ cần cài phía Client).

## Quy ước đặt tên phím cho mod tự làm (Smart Categorizer)

Bộ phân nhóm tự động nhận diện mod qua `keyDescription` theo thứ tự ưu tiên:
**Vanilla** -> **Better Than Wolves** -> **Mod bên thứ ba (A–Z)** -> **Khác**.

Để các phím từ mod tự làm tự động gom vào đúng tên nhóm mod:

1. **Đặt tên `keyDescription` chứa `modid`** khớp với `id` trong `fabric.mod.json` theo một trong các mẫu:
   - Khuyên dùng: `key.<modid>.<hanh_dong>` (ví dụ: `key.waystones.teleport`, `key.minimap.toggle`)
   - Hoặc: `<modid>.key.<hanh_dong>` (ví dụ: `nei.key.recipe`)
   - Hoặc: `<modid>:<hanh_dong>` / `<modid>_<hanh_dong>`
2. **Tùy chọn tên nhóm đa ngôn ngữ:** Khai báo thêm khóa `key.categories.<modid>` trong file `vi_VN.lang` / `en_US.lang` của mod bạn:
   ```properties
   key.categories.waystones=Đá Dịch Chuyển
   key.waystones.teleport=Mở danh sách điểm dịch chuyển
   ```
   Nếu không khai báo `key.categories.<modid>`, mod sẽ tự lấy trường `"name"` từ `fabric.mod.json` thông qua `FabricLoader`, hoặc tự định dạng viết hoa phần tiền tố.
