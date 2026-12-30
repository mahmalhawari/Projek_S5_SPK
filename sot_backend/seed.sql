-- LaptopRank IUQI backend bootstrap and seed.
-- Target: MySQL 8.0+
-- Select the intended database before running this file.
-- The laptop rows mirror the current local frontend data snapshot. Their presence
-- here does not verify prices, specifications, benchmark scores, or sources.
-- No admin account or password is seeded.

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

INSERT INTO criteria
  (id, code, name, direction, unit, description, default_weight_percent, source_order)
VALUES
  ('price', 'C1', 'Harga Laptop', 'cost', 'IDR (Rupiah)',
   'Harga pembelian laptop baru dalam Rupiah. Semakin terjangkau, semakin tinggi preferensinya.',
   25.00, 1),
  ('processorScore', 'C2', 'Performa Prosesor', 'benefit', 'Skala 1-5 (PassMark CPU Mark)',
   'Skor benchmark prosesor berdasarkan rubrik operasional penelitian.',
   15.00, 2),
  ('ram', 'C3', 'Kapasitas RAM', 'benefit', 'GB',
   'Kapasitas RAM bawaan pabrik dalam GB.',
   15.00, 3),
  ('ssd', 'C4', 'Kapasitas SSD', 'benefit', 'GB',
   'Kapasitas SSD bawaan pabrik dalam GB.',
   10.00, 4),
  ('batteryMah', 'C5', 'Kapasitas Baterai', 'benefit', 'mAh',
   'Kapasitas baterai dalam mAh; kapasitas mAh tidak sepenuhnya menggambarkan energi tanpa voltase.',
   15.00, 5),
  ('weight', 'C6', 'Berat Laptop', 'cost', 'kg',
   'Berat unit laptop saja dalam kg. Semakin ringan, semakin tinggi preferensinya.',
   5.00, 6),
  ('displayScore', 'C7', 'Kualitas Layar', 'benefit', 'Skala 1-5 (komposit)',
   'Nilai komposit dari skor resolusi, panel, dan kecerahan.',
   15.00, 7)
ON DUPLICATE KEY UPDATE
  code = VALUES(code),
  name = VALUES(name),
  direction = VALUES(direction),
  unit = VALUES(unit),
  description = VALUES(description),
  default_weight_percent = VALUES(default_weight_percent),
  source_order = VALUES(source_order);

INSERT INTO criterion_weights (criterion_id, weight_percent)
VALUES
  ('price', 25.00),
  ('processorScore', 15.00),
  ('ram', 15.00),
  ('ssd', 10.00),
  ('batteryMah', 15.00),
  ('weight', 5.00),
  ('displayScore', 15.00)
ON DUPLICATE KEY UPDATE
  weight_percent = VALUES(weight_percent);

INSERT INTO laptops (
  id, is_demo, data_status, research_eligible, source_order, brand, model, sku,
  price, price_source_url, price_verified_at,
  processor_name, processor_benchmark, processor_score, benchmark_source, benchmark_verified_at,
  ram_gb, ssd_gb, battery_mah, battery_voltage, battery_wh, weight_kg,
  resolution_score, panel_score, brightness_score, display_score,
  screen_resolution, panel_type, screen_brightness, color_coverage,
  source_url, description, ports, screen, verified_at
)
VALUES
  (
    'r-01', FALSE, 'complete', TRUE, 1, 'Asus',
    'VivoBook Go 14 E1404FA-NK521WS', 'E1404FA-NK521WS',
    5299000, 'https://www.tokopedia.com', '2025-01-15',
    'AMD Ryzen 5 7520U', 10226, 4.00,
    'https://www.cpubenchmark.net/cpu.php?cpu=AMD+Ryzen+5+7520U', '2025-01-15',
    8, 512, 5000, 7.74, 39.00, 1.38,
    3.00, 3.00, 2.00, 2.67,
    '1920×1080', 'IPS', 250, '45% NTSC',
    'https://www.asus.com/id/laptops/for-home/vivobook/vivobook-go-14-e1404/',
    'Laptop entry-level dengan prosesor Ryzen 5 7520U, cocok untuk tugas kuliah harian mahasiswa BKI.',
    'USB-A 3.2, USB-C 3.2, HDMI 1.4, microSD', '14" FHD IPS Anti-Glare', '2025-01-15'
  ),
  (
    'r-02', FALSE, 'complete', TRUE, 2, 'Lenovo',
    'IdeaPad Slim 3 15AMN8 82XQ003QID', '82XQ003QID',
    5499000, 'https://www.tokopedia.com', '2025-01-15',
    'AMD Ryzen 5 7520U', 10226, 4.00,
    'https://www.cpubenchmark.net/cpu.php?cpu=AMD+Ryzen+5+7520U', '2025-01-15',
    8, 512, 4614, 11.40, 52.50, 1.62,
    3.00, 3.00, 2.00, 2.67,
    '1920×1080', 'IPS', 250, '45% NTSC',
    'https://www.lenovo.com/id/id/p/laptops/ideapad/ideapad-300/ideapad-slim-3-gen-8',
    'IdeaPad Slim 3 dengan Ryzen 5, pilihan ekonomis untuk mahasiswa yang butuh portabilitas.',
    'USB-A 3.2 ×2, USB-C 3.2, HDMI 1.4, SD Reader', '15.6" FHD IPS', '2025-01-15'
  ),
  (
    'r-03', FALSE, 'complete', TRUE, 3, 'Acer',
    'Aspire 3 Slim A314-36P-36Z1', 'NX.KP8SN.003',
    4999000, 'https://www.tokopedia.com', '2025-01-15',
    'Intel Core i3-N305', 7622, 3.00,
    'https://www.cpubenchmark.net/cpu.php?cpu=Intel+Core+i3-N305', '2025-01-15',
    8, 512, 4471, 11.40, 50.00, 1.35,
    3.00, 3.00, 2.00, 2.67,
    '1920×1080', 'IPS', 250, '45% NTSC',
    'https://www.acer.com/id-en/laptops/aspire/aspire-3',
    'Aspire 3 ringan dengan Intel i3-N305 efisiensi tinggi, terjangkau untuk kebutuhan pengetikan.',
    'USB-A 3.2 ×2, USB-C 2.0, HDMI 1.4, SD Reader', '14" FHD IPS', '2025-01-15'
  ),
  (
    'r-04', FALSE, 'complete', TRUE, 4, 'HP',
    'HP 14s-fq2xxx (14s-fq2105AU)', '14s-fq2105AU',
    5299000, 'https://www.tokopedia.com', '2025-01-15',
    'AMD Ryzen 3 5300U', 8014, 3.00,
    'https://www.cpubenchmark.net/cpu.php?cpu=AMD+Ryzen+3+5300U', '2025-01-15',
    8, 256, 3906, 11.55, 45.00, 1.46,
    3.00, 3.00, 2.00, 2.67,
    '1920×1080', 'IPS', 250, '45% NTSC',
    'https://www.hp.com/id-en/shop/product-details/14s-fq2105au',
    'HP 14s dengan Ryzen 3 5300U, pilihan solid untuk mahasiswa yang mengutamakan merek ternama.',
    'USB-A 3.0 ×2, USB-C 3.1, HDMI 1.4b, microSD', '14" FHD IPS micro-edge', '2025-01-15'
  ),
  (
    'r-05', FALSE, 'complete', TRUE, 5, 'Axioo',
    'Hype 7 HM (Core i5-1235U)', 'HYPE7-HM-I5',
    5499000, 'https://www.axiooworld.com', '2025-01-15',
    'Intel Core i5-1235U', 13185, 4.00,
    'https://www.cpubenchmark.net/cpu.php?cpu=Intel+Core+i5-1235U', '2025-01-15',
    8, 512, 5000, 7.60, 38.00, 1.50,
    3.00, 3.00, 2.00, 2.67,
    '1920×1080', 'IPS', 250, NULL,
    'https://www.axiooworld.com/hype-7',
    'Hype 7 produk lokal dengan Core i5-1235U, harga kompetitif untuk mahasiswa BKI.',
    'USB-A 3.0, USB-C 3.2, HDMI, microSD', '14" FHD IPS', '2025-01-15'
  ),
  (
    'r-06', FALSE, 'complete', TRUE, 6, 'Advan',
    'Workplus 14" i3-1215U', 'WORKPLUS-14-I3',
    4299000, 'https://www.advan.id', '2025-01-15',
    'Intel Core i3-1215U', 9028, 3.00,
    'https://www.cpubenchmark.net/cpu.php?cpu=Intel+Core+i3-1215U', '2025-01-15',
    8, 256, 5000, 7.40, 37.00, 1.45,
    3.00, 3.00, 2.00, 2.67,
    '1920×1080', 'IPS', 220, NULL,
    'https://www.advan.id/product/workplus',
    'Laptop lokal Advan Workplus dengan Core i3-1215U, harga paling terjangkau dalam range penelitian.',
    'USB-A 3.0 ×2, USB-C, HDMI, microSD', '14" FHD IPS', '2025-01-15'
  ),
  (
    'demo-01', TRUE, 'demo', FALSE, 7, 'Lenovo',
    'IdeaPad Slim 5 [DEMO]', 'DEMO-SLIM5',
    8500000, NULL, NULL,
    'AMD Ryzen 7 7730U', 16000, 5.00,
    NULL, NULL,
    16, 512, 7000, 7.74, 56.00, 1.56,
    3.00, 4.00, 3.00, 3.33,
    '1920×1080', 'IPS sRGB 100%', 300, '100% sRGB',
    NULL,
    '[DEMO] Data ini hanya untuk demonstrasi tampilan. Tidak digunakan dalam penelitian.',
    'USB-A, USB-C, HDMI', '15.6" FHD IPS', NULL
  )
ON DUPLICATE KEY UPDATE
  is_demo = VALUES(is_demo),
  data_status = VALUES(data_status),
  research_eligible = VALUES(research_eligible),
  source_order = VALUES(source_order),
  brand = VALUES(brand),
  model = VALUES(model),
  sku = VALUES(sku),
  price = VALUES(price),
  price_source_url = VALUES(price_source_url),
  price_verified_at = VALUES(price_verified_at),
  processor_name = VALUES(processor_name),
  processor_benchmark = VALUES(processor_benchmark),
  processor_score = VALUES(processor_score),
  benchmark_source = VALUES(benchmark_source),
  benchmark_verified_at = VALUES(benchmark_verified_at),
  ram_gb = VALUES(ram_gb),
  ssd_gb = VALUES(ssd_gb),
  battery_mah = VALUES(battery_mah),
  battery_voltage = VALUES(battery_voltage),
  battery_wh = VALUES(battery_wh),
  weight_kg = VALUES(weight_kg),
  resolution_score = VALUES(resolution_score),
  panel_score = VALUES(panel_score),
  brightness_score = VALUES(brightness_score),
  display_score = VALUES(display_score),
  screen_resolution = VALUES(screen_resolution),
  panel_type = VALUES(panel_type),
  screen_brightness = VALUES(screen_brightness),
  color_coverage = VALUES(color_coverage),
  source_url = VALUES(source_url),
  description = VALUES(description),
  ports = VALUES(ports),
  screen = VALUES(screen),
  verified_at = VALUES(verified_at);
