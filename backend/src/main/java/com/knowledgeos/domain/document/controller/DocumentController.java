package com.knowledgeos.domain.document.controller;

import com.knowledgeos.common.response.ApiResponse;
import com.knowledgeos.common.response.PageResponse;
import com.knowledgeos.domain.auth.entity.User;
import com.knowledgeos.domain.document.dto.DocumentDto;
import com.knowledgeos.domain.document.dto.UploadDocumentRequest;
import com.knowledgeos.domain.document.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<DocumentDto>> upload(
            @RequestPart("file") MultipartFile file,
            @RequestPart(value = "title", required = false) String title,
            @RequestPart(value = "description", required = false) String description,
            @RequestPart(value = "tags", required = false) String tags,
            @AuthenticationPrincipal User user) {

        UploadDocumentRequest request = new UploadDocumentRequest();
        request.setTitle(title);
        request.setDescription(description);
        request.setTags(tags);

        DocumentDto dto = documentService.upload(file, request, user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Document uploaded successfully", dto));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<DocumentDto>>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String fileType,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal User user) {

        PageResponse<DocumentDto> result = documentService.getDocuments(user, search, fileType, status, page, size);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DocumentDto>> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {

        DocumentDto dto = documentService.getById(id, user);
        return ResponseEntity.ok(ApiResponse.success(dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal User user) {

        documentService.delete(id, user);
        return ResponseEntity.ok(ApiResponse.success("Document deleted successfully", null));
    }
}
