CREATE DATABASE IF NOT EXISTS civic_portal;
USE civic_portal;

CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  role ENUM('citizen', 'subadmin', 'admin') NOT NULL,
  identifier VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  city VARCHAR(255),
  password_hash VARCHAR(255),
  categories JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE reports (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50),
  category VARCHAR(100) NOT NULL,
  severity INT DEFAULT 3,
  status ENUM('pending', 'in_progress', 'resolved') DEFAULT 'pending',
  title VARCHAR(255),
  description LONGTEXT,
  location_note VARCHAR(255),
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  has_media BOOLEAN DEFAULT FALSE,
  photos JSON,
  anonymous BOOLEAN DEFAULT FALSE,
  contact_email VARCHAR(255),
  contact_phone VARCHAR(20),
  encrypted BOOLEAN DEFAULT FALSE,
  assigned_to VARCHAR(50),
  assigned_at TIMESTAMP NULL,
  ts BIGINT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
  INDEX (category, status, assigned_to, ts)
);

CREATE TABLE public_feed (
  id VARCHAR(50) PRIMARY KEY,
  source_id VARCHAR(50),
  category VARCHAR(100),
  severity INT DEFAULT 3,
  status ENUM('pending', 'in_progress', 'resolved') DEFAULT 'pending',
  title VARCHAR(255),
  description LONGTEXT,
  location_note VARCHAR(255),
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  has_media BOOLEAN DEFAULT FALSE,
  photos JSON,
  reporter VARCHAR(255),
  votes INT DEFAULT 0,
  hidden BOOLEAN DEFAULT FALSE,
  ts BIGINT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (category, status, hidden, ts)
);

CREATE TABLE votes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_device_id VARCHAR(255),
  feed_item_id VARCHAR(50),
  voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_vote (user_device_id, feed_item_id),
  FOREIGN KEY (feed_item_id) REFERENCES public_feed(id) ON DELETE CASCADE
);

CREATE TABLE assignments (
  category VARCHAR(100) PRIMARY KEY,
  assigned_to VARCHAR(50),
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE updates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_id VARCHAR(50),
  text LONGTEXT,
  updated_by VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);
