CREATE TABLE `driver_ratings` (
	`id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`trip_id` varchar(36),
	`rating` enum('up','down') NOT NULL,
	`comment` varchar(280),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	KEY `driver_ratings_driver_idx` (`driver_id`),
	KEY `driver_ratings_student_idx` (`student_id`),
	CONSTRAINT `driver_ratings_driver_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`id`) ON DELETE CASCADE,
	CONSTRAINT `driver_ratings_student_fk` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
	CONSTRAINT `driver_ratings_trip_fk` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `crowd_reports` (
	`id` varchar(36) NOT NULL,
	`jeepney_id` varchar(36) NOT NULL,
	`reporter_id` varchar(36) NOT NULL,
	`level` enum('low','medium','high') NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	KEY `crowd_reports_jeepney_idx` (`jeepney_id`),
	KEY `crowd_reports_created_idx` (`created_at`),
	CONSTRAINT `crowd_reports_jeepney_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys` (`id`) ON DELETE CASCADE,
	CONSTRAINT `crowd_reports_reporter_fk` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
