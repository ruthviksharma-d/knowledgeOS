package com.knowledgeos.domain.document.service;

import com.knowledgeos.common.exception.BusinessException;
import com.knowledgeos.common.exception.ResourceNotFoundException;
import com.knowledgeos.common.response.PageResponse;
import com.knowledgeos.domain.auth.entity.Role;
import com.knowledgeos.domain.auth.entity.User;
import com.knowledgeos.domain.document.dto.DocumentDto;
import com.knowledgeos.domain.document.dto.UploadDocumentRequest;
import com.knowledgeos.domain.document.entity.Document;
import com.knowledgeos.domain.document.entity.DocumentStatus;
import com.knowledgeos.domain.document.entity.FileType;
import com.knowledgeos.domain.document.repository.DocumentRepository;
import com.knowledgeos.infrastructure.storage.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.tika.Tika;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class DocumentService {

    private static final Set<String> BLOCKED_EXTENSIONS = Set.of(
        "exe", "bat", "cmd", "sh", "bash", "ps1", "msi", "dll", "so", "dylib",
        "jar", "war", "zip", "tar", "gz", "7z", "rar", "bin", "php", "py", "rb", "pl"
    );

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            "text/plain",
            "text/markdown", "text/x-markdown",
            "text/csv", "application/csv",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/html"
    );

    private final DocumentRepository documentRepository;
    private final StorageService storageService;
    private final DocumentProcessingService documentProcessingService;
    private final Tika tika = new Tika();

    @Transactional
    public DocumentDto upload(MultipartFile file, UploadDocumentRequest request, User user) {
        // Check extension first (reject executables/archives regardless of detected MIME type)
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "";
        String extension = originalFilename.contains(".")
            ? originalFilename.substring(originalFilename.lastIndexOf('.') + 1).toLowerCase()
            : "";
        if (BLOCKED_EXTENSIONS.contains(extension)) {
            throw new BusinessException("File type not allowed: ." + extension);
        }

        String detectedMimeType = detectMimeType(file);
        if (!ALLOWED_MIME_TYPES.contains(detectedMimeType)) {
            throw new BusinessException("File type not supported: " + detectedMimeType);
        }

        String filePath = storageService.store(file, "documents/" + user.getId());

        // Sanitise filename before using as title
        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document";
        String sanitisedName = sanitiseFilename(stripExtension(rawName));
        String title = (request.getTitle() != null && !request.getTitle().isBlank())
                ? request.getTitle().trim()
                : sanitisedName;

        String[] tags = parseTags(request.getTags());

        Document document = Document.builder()
                .user(user)
                .title(title)
                .description(request.getDescription())
                .fileName(rawName)
                .filePath(filePath)
                .fileSize(file.getSize())
                .mimeType(detectedMimeType)
                .fileType(FileType.fromMimeType(detectedMimeType))
                .tags(tags)
                .status(DocumentStatus.PENDING)
                .build();

        document = documentRepository.save(document);
        log.info("Document saved id={}, triggering async AI processing", document.getId());

        // Fire-and-forget via separate @Service bean (avoids @Async self-call proxy bypass)
        final UUID docId = document.getId();
        final String absPath = storageService.load(document.getFilePath()).toAbsolutePath().toString();
        documentProcessingService.process(docId, absPath, detectedMimeType, title);

        return toDto(document);
    }

    @Transactional(readOnly = true)
    public PageResponse<DocumentDto> getDocuments(User user, String search, String fileType,
                                                   String status, int page, int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100));
        // Validate enum values to prevent invalid filter values
        String validatedFileType = isValidEnum(FileType.class, fileType) ? fileType : null;
        String validatedStatus = isValidEnum(DocumentStatus.class, status) ? status : null;

        Page<Document> docs;
        if (user.getRole() == Role.ADMIN) {
            docs = documentRepository.findAllWithFilters(search, validatedFileType, validatedStatus, pageable);
        } else {
            docs = documentRepository.findByUserWithFilters(user.getId(), search, validatedFileType, validatedStatus, pageable);
        }

        return PageResponse.from(docs.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public DocumentDto getById(UUID id, User user) {
        Document doc = documentRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document", id.toString()));

        if (user.getRole() != Role.ADMIN && !doc.getUser().getId().equals(user.getId())) {
            throw new BusinessException("You do not have access to this document");
        }

        return toDto(doc);
    }

    @Transactional
    public void delete(UUID id, User user) {
        Document doc = documentRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document", id.toString()));

        if (user.getRole() != Role.ADMIN && !doc.getUser().getId().equals(user.getId())) {
            throw new BusinessException("You do not have permission to delete this document");
        }

        doc.setDeletedAt(Instant.now());
        documentRepository.save(doc);
        storageService.delete(doc.getFilePath());
        log.info("Document soft-deleted: {}", id);
    }

    public DocumentDto toDto(Document doc) {
        return DocumentDto.builder()
                .id(doc.getId().toString())
                .title(doc.getTitle())
                .description(doc.getDescription())
                .fileName(doc.getFileName())
                .fileSize(doc.getFileSize())
                .mimeType(doc.getMimeType())
                .fileType(doc.getFileType().name())
                .tags(doc.getTags())
                .status(doc.getStatus().name())
                .chunkCount(doc.getChunkCount())
                .wordCount(doc.getWordCount())
                .language(doc.getLanguage())
                .errorMessage(doc.getErrorMessage())
                .metadata(doc.getMetadata())
                .uploadedBy(doc.getUser().getFullName())
                .createdAt(doc.getCreatedAt())
                .updatedAt(doc.getUpdatedAt())
                .build();
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private String detectMimeType(MultipartFile file) {
        try {
            return tika.detect(file.getInputStream(), file.getOriginalFilename());
        } catch (Exception e) {
            return file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        }
    }

    private String stripExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        return dot > 0 ? filename.substring(0, dot) : filename;
    }

    private String sanitiseFilename(String name) {
        // Remove path separators and control characters; keep alphanumeric, space, dash, underscore, dot
        return name.replaceAll("[^A-Za-z0-9 \\-_.]", " ").trim();
    }

    private String[] parseTags(String tags) {
        if (tags == null || tags.isBlank()) return new String[]{};
        return Arrays.stream(tags.split(","))
                .map(String::trim)
                .filter(t -> !t.isEmpty())
                .limit(20)
                .toArray(String[]::new);
    }

    private <E extends Enum<E>> boolean isValidEnum(Class<E> type, String value) {
        if (value == null || value.isBlank()) return false;
        try {
            Enum.valueOf(type, value.toUpperCase());
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
