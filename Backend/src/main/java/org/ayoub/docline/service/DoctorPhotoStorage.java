package org.ayoub.docline.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class DoctorPhotoStorage {
    private static final long MAX_BYTES = 3L * 1024 * 1024;
    private static final String PUBLIC_PATH = "/api/public/doctor-photos/";
    private static final Pattern FILE_NAME = Pattern.compile("[0-9a-f-]{36}\\.(jpg|png)");
    private final Path directory;

    public DoctorPhotoStorage(@Value("${docline.doctor-photo-dir:uploads/doctor-photos}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    public String save(MultipartFile photo) {
        if (photo.isEmpty() || photo.getSize() > MAX_BYTES) {
            throw new IllegalArgumentException("Choose a photo under 3 MB.");
        }
        String type = photo.getContentType();
        if (!"image/jpeg".equals(type) && !"image/png".equals(type)) {
            throw new IllegalArgumentException("Choose a JPG or PNG photo.");
        }
        try (InputStream stream = photo.getInputStream()) {
            BufferedImage image = ImageIO.read(stream);
            if (image == null || image.getWidth() > 4000 || image.getHeight() > 4000) {
                throw new IllegalArgumentException("Choose a valid photo up to 4000 pixels per side.");
            }
            Files.createDirectories(directory);
            String filename = UUID.randomUUID() + ("image/png".equals(type) ? ".png" : ".jpg");
            Path target = directory.resolve(filename);
            try (InputStream data = photo.getInputStream()) {
                Files.copy(data, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return PUBLIC_PATH + filename;
        } catch (IOException exception) {
            throw new IllegalStateException("The photo could not be saved.");
        }
    }

    public Resource read(String filename) {
        if (!FILE_NAME.matcher(filename).matches()) {
            throw new IllegalArgumentException("Invalid photo.");
        }
        try {
            Path target = directory.resolve(filename);
            if (!Files.isRegularFile(target)) {
                throw new IllegalArgumentException("Photo not found.");
            }
            return new UrlResource(target.toUri());
        } catch (MalformedURLException exception) {
            throw new IllegalStateException("The photo could not be loaded.");
        }
    }

    public MediaType mediaType(String filename) {
        return filename.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
    }

    public void delete(String url) {
        if (url == null || !url.startsWith(PUBLIC_PATH)) return;
        String filename = url.substring(PUBLIC_PATH.length());
        if (!FILE_NAME.matcher(filename).matches()) return;
        try {
            Files.deleteIfExists(directory.resolve(filename));
        } catch (IOException ignored) {
            // A failed cleanup does not invalidate the saved profile.
        }
    }
}
