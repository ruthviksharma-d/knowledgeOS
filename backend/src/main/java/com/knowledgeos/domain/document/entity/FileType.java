package com.knowledgeos.domain.document.entity;

public enum FileType {
    PDF, DOCX, PPTX, TXT, MD, CSV, XLSX, HTML, OTHER;

    public static FileType fromMimeType(String mimeType) {
        if (mimeType == null) return OTHER;
        return switch (mimeType) {
            case "application/pdf" -> PDF;
            case "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -> DOCX;
            case "application/vnd.openxmlformats-officedocument.presentationml.presentation" -> PPTX;
            case "text/plain" -> TXT;
            case "text/markdown", "text/x-markdown" -> MD;
            case "text/csv", "application/csv" -> CSV;
            case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" -> XLSX;
            case "text/html" -> HTML;
            default -> OTHER;
        };
    }
}
