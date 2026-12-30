-- LaptopRank IUQI initial database schema migration.
-- Target: MySQL 8.0+
-- Safe forward migration; does not seed illustrative data or admin accounts.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS laptops (
  id VARCHAR(32) NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  data_status VARCHAR(32) NOT NULL,
  research_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  source_order INT UNSIGNED NOT NULL,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(255) NOT NULL,
  sku VARCHAR(100) NOT NULL,
  price BIGINT UNSIGNED NOT NULL,
  price_source_url TEXT NULL,
  price_verified_at DATE NULL,
  processor_name VARCHAR(255) NOT NULL,
  processor_benchmark INT UNSIGNED NULL,
  processor_score DECIMAL(4,2) NOT NULL,
  benchmark_source TEXT NULL,
  benchmark_verified_at DATE NULL,
  ram_gb SMALLINT UNSIGNED NOT NULL,
  ssd_gb SMALLINT UNSIGNED NOT NULL,
  battery_mah INT UNSIGNED NOT NULL,
  battery_voltage DECIMAL(5,2) NULL,
  battery_wh DECIMAL(6,2) NULL,
  weight_kg DECIMAL(5,2) NOT NULL,
  resolution_score DECIMAL(4,2) NOT NULL,
  panel_score DECIMAL(4,2) NOT NULL,
  brightness_score DECIMAL(4,2) NOT NULL,
  display_score DECIMAL(4,2) NOT NULL,
  screen_resolution VARCHAR(100) NULL,
  panel_type VARCHAR(150) NULL,
  screen_brightness SMALLINT UNSIGNED NULL,
  color_coverage VARCHAR(100) NULL,
  source_url TEXT NULL,
  description TEXT NOT NULL,
  ports TEXT NULL,
  screen VARCHAR(255) NULL,
  verified_at DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_laptops_sku (sku),
  KEY ix_laptops_catalog (brand, price),
  KEY ix_laptops_ranking (is_demo, research_eligible, source_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS criteria (
  id VARCHAR(32) NOT NULL,
  code CHAR(2) NOT NULL,
  name VARCHAR(120) NOT NULL,
  direction ENUM('benefit', 'cost') NOT NULL,
  unit VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  default_weight_percent DECIMAL(5,2) NOT NULL,
  source_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_criteria_code (code),
  UNIQUE KEY uq_criteria_order (source_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS criterion_weights (
  criterion_id VARCHAR(32) NOT NULL,
  weight_percent DECIMAL(5,2) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (criterion_id),
  CONSTRAINT fk_criterion_weights_criterion
    FOREIGN KEY (criterion_id) REFERENCES criteria (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id CHAR(36) NOT NULL,
  email VARCHAR(254) NOT NULL,
  name VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
