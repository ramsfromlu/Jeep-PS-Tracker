CREATE TABLE `waiting_requests` (
	`id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`route_id` varchar(36) NOT NULL,
	`stop_id` varchar(36) NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`cancelled_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	KEY `waiting_requests_student_idx` (`student_id`),
	KEY `waiting_requests_route_stop_idx` (`route_id`,`stop_id`),
	KEY `waiting_requests_expires_idx` (`expires_at`),
	CONSTRAINT `waiting_requests_student_fk` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
	CONSTRAINT `waiting_requests_route_fk` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE CASCADE,
	CONSTRAINT `waiting_requests_stop_fk` FOREIGN KEY (`stop_id`) REFERENCES `stops` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
