-- ==============================================================================
-- GJ School AI Assistant - Multi-Tenant MySQL Database Schema
-- Target: MySQL 8.0+ / 9.x (InnoDB, utf8mb4 for full English & Malayalam support)
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `gj_school_ai`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `gj_school_ai`;

-- ------------------------------------------------------------------------------
-- 1. Schools (Tenants)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `schools` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_code` VARCHAR(32) NOT NULL COMMENT 'Public tenant identifier e.g. SCHOOL_001',
  `school_name` VARCHAR(200) NOT NULL,
  `board` VARCHAR(100) NULL COMMENT 'e.g. CBSE, ICSE, Kerala State Syllabus',
  `location` VARCHAR(200) NULL,
  `contact_email` VARCHAR(150) NULL,
  `contact_phone` VARCHAR(50) NULL,
  `status` ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active',
  `monthly_token_limit` INT UNSIGNED NOT NULL DEFAULT 1000000,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_schools_code` (`school_code`),
  KEY `idx_schools_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 2. Registered School Domains (Origin validation for embeddable widget)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `school_domains` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `domain` VARCHAR(255) NOT NULL COMMENT 'Hostname e.g. abcpublicschool.edu.in or localhost:4200',
  `verified` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_school_domain` (`school_id`, `domain`),
  KEY `idx_domains_lookup` (`domain`, `status`),
  CONSTRAINT `fk_domains_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 3. Users (GJ Super Admins & School Administrators)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `school_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NULL COMMENT 'NULL for GJ Super Admin; required for School Admin',
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('gj_super_admin', 'school_admin') NOT NULL DEFAULT 'school_admin',
  `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `last_login_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_school` (`school_id`, `role`),
  CONSTRAINT `fk_users_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 4. School AI Branding & Widget Configuration
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `school_ai_settings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `assistant_name` VARCHAR(100) NOT NULL DEFAULT 'School AI Assistant',
  `assistant_subtitle` VARCHAR(150) NOT NULL DEFAULT 'How can I help you today?',
  `logo_url` VARCHAR(500) NULL,
  `primary_color` VARCHAR(20) NOT NULL DEFAULT '#1D4ED8',
  `welcome_message` TEXT NOT NULL,
  `suggested_questions` JSON NULL COMMENT 'Array of quick question strings configured by school admin',
  `default_language` VARCHAR(20) NOT NULL DEFAULT 'en',
  `supported_languages` JSON NULL COMMENT 'e.g. ["en", "ml"]',
  `widget_position` ENUM('bottom-right', 'bottom-left') NOT NULL DEFAULT 'bottom-right',
  `model_configuration` JSON NULL COMMENT 'Temperature, max_tokens, fallback behavior',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_settings_school` (`school_id`),
  CONSTRAINT `fk_settings_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 5. School Documents (RAG Knowledge Sources)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `school_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `document_name` VARCHAR(255) NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(500) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `file_size_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `processing_status` ENUM('pending', 'processing', 'indexed', 'failed') NOT NULL DEFAULT 'pending',
  `error_message` TEXT NULL,
  `chunk_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `uploaded_by` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_docs_school_status` (`school_id`, `processing_status`),
  CONSTRAINT `fk_docs_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_docs_user` FOREIGN KEY (`uploaded_by`) REFERENCES `school_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 6. Document Chunks (Text metadata & vector DB references)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `document_chunks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `document_id` BIGINT UNSIGNED NOT NULL,
  `chunk_index` INT UNSIGNED NOT NULL,
  `chunk_content` TEXT NOT NULL,
  `vector_reference` VARCHAR(128) NULL COMMENT 'Point ID in Qdrant',
  `token_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_chunks_school_doc` (`school_id`, `document_id`),
  KEY `idx_chunks_vector` (`vector_reference`),
  CONSTRAINT `fk_chunks_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chunks_doc` FOREIGN KEY (`document_id`) REFERENCES `school_documents` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 7. School FAQs (Curated Q&A pairs)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `school_faqs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'General',
  `question` TEXT NOT NULL,
  `answer` TEXT NOT NULL,
  `language` VARCHAR(16) NOT NULL DEFAULT 'en',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_faqs_school_active` (`school_id`, `is_active`, `category`),
  CONSTRAINT `fk_faqs_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 8. Chat Sessions
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `chat_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `session_identifier` VARCHAR(100) NOT NULL,
  `origin_domain` VARCHAR(255) NULL,
  `language` VARCHAR(16) NOT NULL DEFAULT 'en',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_activity_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_session_school_ident` (`school_id`, `session_identifier`),
  KEY `idx_sessions_school_created` (`school_id`, `created_at`),
  CONSTRAINT `fk_sessions_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 9. Chat Messages
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `session_id` BIGINT UNSIGNED NOT NULL,
  `role` ENUM('user', 'assistant', 'system') NOT NULL,
  `message` MEDIUMTEXT NOT NULL,
  `sources_json` JSON NULL COMMENT 'Referenced document names/chunks',
  `was_answered` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '0 if fallback/unanswered for analytics',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_messages_session` (`session_id`, `created_at`),
  KEY `idx_messages_school_unanswered` (`school_id`, `was_answered`, `created_at`),
  CONSTRAINT `fk_messages_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_messages_session` FOREIGN KEY (`session_id`) REFERENCES `chat_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 10. AI Usage & Cost Tracking (Per School)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ai_usage` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NOT NULL,
  `provider` VARCHAR(40) NOT NULL DEFAULT 'gemini',
  `model` VARCHAR(80) NOT NULL,
  `operation_type` ENUM('chat', 'embedding') NOT NULL DEFAULT 'chat',
  `input_tokens` INT UNSIGNED NOT NULL DEFAULT 0,
  `output_tokens` INT UNSIGNED NOT NULL DEFAULT 0,
  `request_cost` DECIMAL(10, 6) NOT NULL DEFAULT 0.000000,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_usage_school_date` (`school_id`, `created_at`),
  CONSTRAINT `fk_usage_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 11. Security Audit Logs
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `school_id` BIGINT UNSIGNED NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(80) NULL,
  `entity_id` VARCHAR(80) NULL,
  `ip_address` VARCHAR(45) NULL,
  `metadata_json` JSON NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_school_date` (`school_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
