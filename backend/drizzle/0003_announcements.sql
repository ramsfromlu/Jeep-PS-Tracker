CREATE TABLE `announcements` (
	`id` varchar(36) NOT NULL,
	`title` varchar(160) NOT NULL,
	`message` text NOT NULL,
	`severity` enum('info','warning','urgent') NOT NULL DEFAULT 'info',
	`route_id` varchar(36),
	`starts_at` datetime(3) NOT NULL,
	`ends_at` datetime(3) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	KEY `announcements_active_idx` (`is_active`,`starts_at`,`ends_at`),
	KEY `announcements_route_idx` (`route_id`),
	CONSTRAINT `announcements_route_fk` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `announcement_reads` (
	`id` varchar(36) NOT NULL,
	`announcement_id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`read_at` datetime(3) NOT NULL,
	PRIMARY KEY (`id`),
	UNIQUE KEY `announcement_reads_unique` (`announcement_id`,`user_id`),
	KEY `announcement_reads_user_idx` (`user_id`),
	CONSTRAINT `announcement_reads_announcement_fk` FOREIGN KEY (`announcement_id`) REFERENCES `announcements` (`id`) ON DELETE CASCADE,
	CONSTRAINT `announcement_reads_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
