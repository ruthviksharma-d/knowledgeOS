package com.knowledgeos.domain.document.repository;

import com.knowledgeos.domain.document.entity.Document;
import com.knowledgeos.domain.document.entity.DocumentStatus;
import com.knowledgeos.domain.document.entity.FileType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface DocumentRepository extends JpaRepository<Document, UUID> {

    @Query(value = """
        SELECT * FROM documents d
        WHERE d.deleted_at IS NULL
          AND d.user_id = :userId
          AND (:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS text), '%')))
          AND (CAST(:fileType AS text) IS NULL OR d.file_type = CAST(:fileType AS text))
          AND (CAST(:status AS text) IS NULL OR d.status = CAST(:status AS text))
        ORDER BY d.created_at DESC
    """,
    countQuery = """
        SELECT COUNT(*) FROM documents d
        WHERE d.deleted_at IS NULL
          AND d.user_id = :userId
          AND (:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS text), '%')))
          AND (CAST(:fileType AS text) IS NULL OR d.file_type = CAST(:fileType AS text))
          AND (CAST(:status AS text) IS NULL OR d.status = CAST(:status AS text))
    """,
    nativeQuery = true)
    Page<Document> findByUserWithFilters(
            @Param("userId") UUID userId,
            @Param("search") String search,
            @Param("fileType") String fileType,
            @Param("status") String status,
            Pageable pageable
    );

    @Query(value = """
        SELECT * FROM documents d
        WHERE d.deleted_at IS NULL
          AND (:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS text), '%')))
          AND (CAST(:fileType AS text) IS NULL OR d.file_type = CAST(:fileType AS text))
          AND (CAST(:status AS text) IS NULL OR d.status = CAST(:status AS text))
        ORDER BY d.created_at DESC
    """,
    countQuery = """
        SELECT COUNT(*) FROM documents d
        WHERE d.deleted_at IS NULL
          AND (:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS text), '%')))
          AND (CAST(:fileType AS text) IS NULL OR d.file_type = CAST(:fileType AS text))
          AND (CAST(:status AS text) IS NULL OR d.status = CAST(:status AS text))
    """,
    nativeQuery = true)
    Page<Document> findAllWithFilters(
            @Param("search") String search,
            @Param("fileType") String fileType,
            @Param("status") String status,
            Pageable pageable
    );

    Optional<Document> findByIdAndDeletedAtIsNull(UUID id);

    @Query("SELECT COUNT(d) FROM Document d WHERE d.deletedAt IS NULL")
    long countActive();

    @Query("SELECT COALESCE(SUM(d.fileSize), 0) FROM Document d WHERE d.deletedAt IS NULL")
    long sumFileSize();

    @Query(value = """
        SELECT
            COUNT(*) FILTER (WHERE deleted_at IS NULL),
            COALESCE(SUM(file_size) FILTER (WHERE deleted_at IS NULL), 0),
            COUNT(*) FILTER (WHERE status = 'READY'      AND deleted_at IS NULL),
            COUNT(*) FILTER (WHERE status = 'PROCESSING' AND deleted_at IS NULL),
            COUNT(*) FILTER (WHERE status = 'FAILED'     AND deleted_at IS NULL)
        FROM documents
    """, nativeQuery = true)
    Object[] getDocumentStats();
}
