CREATE TABLE `share_links` (
	`id` varchar(36) NOT NULL,
	`token` varchar(64) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`jeepney_id` varchar(36),
	`route_id` varchar(36),
	`expires_at` datetime(3) NOT NULL,
	`revoked_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	UNIQUE KEY `share_links_token_unique` (`token`),
	KEY `share_links_student_idx` (`student_id`),
	KEY `share_links_expires_idx` (`expires_at`),
	CONSTRAINT `share_links_student_fk` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
	CONSTRAINT `share_links_jeepney_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys` (`id`) ON DELETE SET NULL,
	CONSTRAINT `share_links_route_fk` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
