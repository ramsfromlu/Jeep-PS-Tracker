CREATE TABLE `fare_rules` (
	`id` varchar(36) NOT NULL,
	`route_id` varchar(36) NOT NULL,
	`base_fare` decimal(8,2) NOT NULL,
	`per_stop_fare` decimal(8,2) NOT NULL DEFAULT '0.00',
	`student_discount_pct` int NOT NULL DEFAULT 20,
	`pwd_discount_pct` int NOT NULL DEFAULT 20,
	`senior_discount_pct` int NOT NULL DEFAULT 20,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	KEY `fare_rules_route_idx` (`route_id`),
	CONSTRAINT `fare_rules_route_fk` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `lost_found` (
	`id` varchar(36) NOT NULL,
	`reporter_id` varchar(36) NOT NULL,
	`route_id` varchar(36),
	`jeepney_id` varchar(36),
	`description` text NOT NULL,
	`status` enum('open','claimed','closed') NOT NULL DEFAULT 'open',
	`response` text,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	KEY `lost_found_status_idx` (`status`),
	KEY `lost_found_reporter_idx` (`reporter_id`),
	CONSTRAINT `lost_found_reporter_fk` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
	CONSTRAINT `lost_found_route_fk` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE SET NULL,
	CONSTRAINT `lost_found_jeepney_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
