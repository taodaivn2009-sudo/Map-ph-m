import settingsGradle from '../../mod/settings.gradle?raw';
import gradleProperties from '../../mod/gradle.properties?raw';
import buildGradle from '../../mod/build.gradle?raw';
import gradleWrapperProps from '../../mod/gradle/wrapper/gradle-wrapper.properties?raw';
import fabricModJson from '../../mod/src/main/resources/fabric.mod.json?raw';
import mixinsJson from '../../mod/src/main/resources/moderncontrols.mixins.json?raw';
import modernControlsModJava from '../../mod/src/main/java/com/moderncontrols/ModernControlsMod.java?raw';
import modernControlsConfigJava from '../../mod/src/main/java/com/moderncontrols/config/ModernControlsConfig.java?raw';
import modernControlsKeysJava from '../../mod/src/main/java/com/moderncontrols/keybind/ModernControlsKeys.java?raw';
import keyBindingDefaultsJava from '../../mod/src/main/java/com/moderncontrols/keybind/KeyBindingDefaults.java?raw';
import sprintControllerJava from '../../mod/src/main/java/com/moderncontrols/keybind/SprintController.java?raw';
import hotbarHandlerJava from '../../mod/src/main/java/com/moderncontrols/keybind/HotbarHandler.java?raw';
import smartCategorizerJava from '../../mod/src/main/java/com/moderncontrols/category/SmartCategorizer.java?raw';
import guiControlsAccessorJava from '../../mod/src/main/java/com/moderncontrols/mixin/GuiControlsAccessor.java?raw';
import mixinGameSettingsJava from '../../mod/src/main/java/com/moderncontrols/mixin/MixinGameSettings.java?raw';
import mixinEntityPlayerSPJava from '../../mod/src/main/java/com/moderncontrols/mixin/MixinEntityPlayerSP.java?raw';
import mixinMinecraftJava from '../../mod/src/main/java/com/moderncontrols/mixin/MixinMinecraft.java?raw';
import mixinGuiContainerJava from '../../mod/src/main/java/com/moderncontrols/mixin/MixinGuiContainer.java?raw';
import guiModernControlsJava from '../../mod/src/main/java/com/moderncontrols/gui/GuiModernControls.java?raw';
import guiControlsListSlotJava from '../../mod/src/main/java/com/moderncontrols/gui/GuiControlsListSlot.java?raw';
import viVnLang from '../../mod/src/main/resources/assets/moderncontrols/lang/vi_VN.lang?raw';
import enUsLang from '../../mod/src/main/resources/assets/moderncontrols/lang/en_US.lang?raw';
import githubWorkflowYml from '../../mod/.github/workflows/build.yml?raw';
import readmeMd from '../../mod/README.md?raw';
import licenseTxt from '../../mod/LICENSE?raw';

export interface ModSourceFile {
  path: string;
  group: 'Gradle & CI' | 'Mixins' | 'Core & Keybinds' | 'GUI (GL4ES Safe)' | 'Resources & Docs';
  language: 'java' | 'gradle' | 'json' | 'yaml' | 'properties' | 'markdown';
  summary: string;
  content: string;
}

export const MOD_PROJECT_FILES: ModSourceFile[] = [
  {
    path: 'build.gradle',
    group: 'Gradle & CI',
    language: 'gradle',
    summary: 'Legacy Fabric Loom (JDK 17 -> Java 8), task inspectBytecode & cổng kiểm tra verifyRefmap',
    content: buildGradle,
  },
  {
    path: 'gradle.properties',
    group: 'Gradle & CI',
    language: 'properties',
    summary: 'Phiên bản MC 1.6.4, Legacy Fabric Loader & BTW CE 3.1.1',
    content: gradleProperties,
  },
  {
    path: 'settings.gradle',
    group: 'Gradle & CI',
    language: 'gradle',
    summary: 'Kho Maven Fabric, Legacy Fabric và JitPack cho BTW CE',
    content: settingsGradle,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    group: 'Gradle & CI',
    language: 'properties',
    summary: 'Cấu hình Gradle 8.10.2 tương thích JDK 17',
    content: gradleWrapperProps,
  },
  {
    path: '.github/workflows/build.yml',
    group: 'Gradle & CI',
    language: 'yaml',
    summary: 'CI/CD tự động build JDK 17, kiểm tra refmap trong JAR, upload artifact & tạo GitHub Release',
    content: githubWorkflowYml,
  },
  {
    path: 'src/main/java/com/moderncontrols/mixin/MixinGameSettings.java',
    group: 'Mixins',
    language: 'java',
    summary: 'Chèn key.sprint & key.hotbar.1..9 trước loadOptions() và lưu defaultKeyCode',
    content: mixinGameSettingsJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/mixin/MixinEntityPlayerSP.java',
    group: 'Mixins',
    language: 'java',
    summary: 'Tiêm Sprint Key trước cổng kiểm tra dừng chạy của BTW CE 3.1.1 trong onLivingUpdate()',
    content: mixinEntityPlayerSPJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/mixin/MixinMinecraft.java',
    group: 'Mixins',
    language: 'java',
    summary: 'Thay thế hardcode 1-9 trong runTick() (hỗ trợ Mouse 1-5) & chặn mở GuiControls',
    content: mixinMinecraftJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/mixin/MixinGuiContainer.java',
    group: 'Mixins',
    language: 'java',
    summary: 'Tráo nhanh vật phẩm vào Hotbar 1-9 (phím & chuột) trong túi đồ, rương, bàn chế tạo',
    content: mixinGuiContainerJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/mixin/GuiControlsAccessor.java',
    group: 'Mixins',
    language: 'java',
    summary: 'Accessor đọc parentScreen và options khi thay thế GuiControls',
    content: guiControlsAccessorJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/ModernControlsMod.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'ClientModInitializer nạp cấu hình moderncontrols.properties',
    content: modernControlsModJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/config/ModernControlsConfig.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'Lưu/đọc chế độ chạy HOLD / TOGGLE vào config/moderncontrols.properties',
    content: modernControlsConfigJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/keybind/ModernControlsKeys.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'Định nghĩa KEY_SPRINT (LCTRL) & KEY_HOTBAR[0..8] + kiểm tra trạng thái phím/chuột',
    content: modernControlsKeysJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/keybind/KeyBindingDefaults.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'Lưu bảng defaultKeyCode cho mọi KeyBinding phục vụ nút Đặt lại & Đặt lại tất cả',
    content: keyBindingDefaultsJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/keybind/SprintController.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'Xử lý Hold/Toggle Sprint an toàn tuyệt đối với điều kiện đói/béo/chấn thương/Gloom của BTW',
    content: sprintControllerJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/keybind/HotbarHandler.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'Khớp mã phím & chuột (button - 100) sang ô Hotbar 0..8, bỏ qua an toàn khi keyCode = 0',
    content: hotbarHandlerJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/category/SmartCategorizer.java',
    group: 'Core & Keybinds',
    language: 'java',
    summary: 'Bộ phân nhóm 4 tầng: Vanilla -> BTW CE -> Mod bên thứ ba (FabricLoader) -> Khác',
    content: smartCategorizerJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/gui/GuiModernControls.java',
    group: 'GUI (GL4ES Safe)',
    language: 'java',
    summary: 'Màn hình Controls hiện đại: tìm kiếm, bộ lọc, chế độ chạy, gán/gỡ phím & i18n động',
    content: guiModernControlsJava,
  },
  {
    path: 'src/main/java/com/moderncontrols/gui/GuiControlsListSlot.java',
    group: 'GUI (GL4ES Safe)',
    language: 'java',
    summary: 'GuiSlot tùy biến an toàn GL4ES (OpenGL 1.5/2.1, glScissor ScaledResolution, cắt chữ ...)',
    content: guiControlsListSlotJava,
  },
  {
    path: 'src/main/resources/fabric.mod.json',
    group: 'Resources & Docs',
    language: 'json',
    summary: 'Metadata mod chỉ chạy phía Client ("environment": "client")',
    content: fabricModJson,
  },
  {
    path: 'src/main/resources/moderncontrols.mixins.json',
    group: 'Resources & Docs',
    language: 'json',
    summary: 'Cấu hình Mixin phía Client & khai báo moderncontrols.refmap.json',
    content: mixinsJson,
  },
  {
    path: 'src/main/resources/assets/moderncontrols/lang/vi_VN.lang',
    group: 'Resources & Docs',
    language: 'properties',
    summary: 'Bản dịch đầy đủ tiếng Việt (vi_VN)',
    content: viVnLang,
  },
  {
    path: 'src/main/resources/assets/moderncontrols/lang/en_US.lang',
    group: 'Resources & Docs',
    language: 'properties',
    summary: 'Bản dịch đầy đủ tiếng Anh (en_US)',
    content: enUsLang,
  },
  {
    path: 'README.md',
    group: 'Resources & Docs',
    language: 'markdown',
    summary: 'Hướng dẫn cài đặt & quy ước đặt tên phím cho mod tự làm (tiếng Việt)',
    content: readmeMd,
  },
  {
    path: 'LICENSE',
    group: 'Resources & Docs',
    language: 'markdown',
    summary: 'Giấy phép mã nguồn mở MIT',
    content: licenseTxt,
  },
];
