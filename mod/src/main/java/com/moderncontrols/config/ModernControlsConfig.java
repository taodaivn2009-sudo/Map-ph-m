package com.moderncontrols.config;

import net.fabricmc.loader.api.FabricLoader;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Properties;

public final class ModernControlsConfig {
    public enum SprintMode {
        HOLD,
        TOGGLE
    }

    private static final String FILE_NAME = "moderncontrols.properties";
    private static SprintMode sprintMode = SprintMode.HOLD;

    private ModernControlsConfig() {
    }

    public static SprintMode getSprintMode() {
        return sprintMode;
    }

    public static void setSprintMode(SprintMode mode) {
        if (mode != null) {
            sprintMode = mode;
        }
    }

    public static void toggleSprintMode() {
        sprintMode = (sprintMode == SprintMode.HOLD) ? SprintMode.TOGGLE : SprintMode.HOLD;
        save();
    }

    private static File getConfigFile() {
        File configDir = FabricLoader.getInstance().getConfigDir().toFile();
        if (!configDir.exists()) {
            configDir.mkdirs();
        }
        return new File(configDir, FILE_NAME);
    }

    public static void load() {
        File file = getConfigFile();
        if (!file.exists()) {
            save();
            return;
        }
        Properties props = new Properties();
        FileInputStream in = null;
        try {
            in = new FileInputStream(file);
            props.load(in);
            String mode = props.getProperty("sprintMode", "HOLD").trim().toUpperCase();
            sprintMode = "TOGGLE".equals(mode) ? SprintMode.TOGGLE : SprintMode.HOLD;
        } catch (IOException ignored) {
            sprintMode = SprintMode.HOLD;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (IOException ignored) {
                }
            }
        }
    }

    public static void save() {
        File file = getConfigFile();
        Properties props = new Properties();
        props.setProperty("sprintMode", sprintMode.name());
        FileOutputStream out = null;
        try {
            out = new FileOutputStream(file);
            props.store(out, "Modern Controls UI Configuration (Minecraft 1.6.4 / BTW CE 3.1.1)");
        } catch (IOException ignored) {
        } finally {
            if (out != null) {
                try {
                    out.close();
                } catch (IOException ignored) {
                }
            }
        }
    }
}
