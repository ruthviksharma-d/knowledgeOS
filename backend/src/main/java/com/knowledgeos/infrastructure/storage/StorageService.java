package com.knowledgeos.infrastructure.storage;

import com.knowledgeos.common.exception.BusinessException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;

@Slf4j
@Service
public class StorageService {

    @Value("${app.storage.upload-dir:./uploads}")
    private String uploadDir;

    public String store(MultipartFile file, String subDirectory) {
        try {
            Path uploadRoot = resolveRoot();
            Path uploadPath = uploadRoot.resolve(subDirectory).normalize();
            assertWithinRoot(uploadRoot, uploadPath);
            Files.createDirectories(uploadPath);

            String extension = getExtension(file.getOriginalFilename());
            String storedFileName = java.util.UUID.randomUUID() + extension;
            Path targetPath = uploadPath.resolve(storedFileName);

            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            log.debug("Stored file: {}", targetPath);
            return subDirectory + "/" + storedFileName;

        } catch (IOException e) {
            throw new BusinessException("Failed to store file: " + e.getMessage());
        }
    }

    public Path load(String filePath) {
        Path root = resolveRoot();
        Path resolved = root.resolve(filePath).normalize();
        assertWithinRoot(root, resolved);
        return resolved;
    }

    public void delete(String filePath) {
        try {
            Path root = resolveRoot();
            Path resolved = root.resolve(filePath).normalize();
            assertWithinRoot(root, resolved);
            Files.deleteIfExists(resolved);
        } catch (IOException e) {
            log.warn("Failed to delete file {}: {}", filePath, e.getMessage());
        }
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Path resolveRoot() {
        try {
            Path root = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(root);
            return root;
        } catch (IOException e) {
            throw new BusinessException("Cannot access upload directory: " + e.getMessage());
        }
    }

    private void assertWithinRoot(Path root, Path target) {
        if (!target.startsWith(root)) {
            throw new BusinessException("Invalid file path: access outside upload directory is not permitted");
        }
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "";
        return filename.substring(filename.lastIndexOf(".")).toLowerCase();
    }
}
