CREATE TABLE `reminder_preferences` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`enabled` boolean NOT NULL DEFAULT true,
	`time_local` varchar(5) NOT NULL DEFAULT '07:00',
	`days_of_week` varchar(20) NOT NULL DEFAULT '1,2,3,4,5',
	`last_sent_on` varchar(10),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	UNIQUE KEY `reminder_preferences_user_uq` (`user_id`),
	KEY `reminder_preferences_enabled_idx` (`enabled`),
	CONSTRAINT `reminder_preferences_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
