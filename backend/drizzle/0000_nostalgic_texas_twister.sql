CREATE TABLE `conversations` (
	`id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`jeepney_id` varchar(36),
	`route_id` varchar(36),
	`last_message_at` datetime(3),
	`last_message_preview` varchar(160),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `conversations_id` PRIMARY KEY(`id`),
	CONSTRAINT `conversations_pair_uq` UNIQUE(`student_id`,`driver_id`)
);
--> statement-breakpoint
CREATE TABLE `drivers` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`license_no` varchar(64),
	`jeepney_id` varchar(36),
	`status` enum('offline','on_route','full','on_break') NOT NULL DEFAULT 'offline',
	`is_approved` boolean NOT NULL DEFAULT false,
	`approved_at` datetime(3),
	`approved_by` varchar(36),
	`last_seen_at` datetime(3),
	`duty_started_at` datetime(3),
	`seat_availability` int,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `drivers_id` PRIMARY KEY(`id`),
	CONSTRAINT `drivers_user_uq` UNIQUE(`user_id`),
	CONSTRAINT `drivers_jeepney_uq` UNIQUE(`jeepney_id`)
);
--> statement-breakpoint
CREATE TABLE `favorites` (
	`id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`route_id` varchar(36),
	`jeepney_id` varchar(36),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `favorites_id` PRIMARY KEY(`id`),
	CONSTRAINT `favorites_student_route_uq` UNIQUE(`student_id`,`route_id`),
	CONSTRAINT `favorites_student_jeepney_uq` UNIQUE(`student_id`,`jeepney_id`)
);
--> statement-breakpoint
CREATE TABLE `jeepneys` (
	`id` varchar(36) NOT NULL,
	`plate_no` varchar(32) NOT NULL,
	`body_no` varchar(32),
	`model` varchar(80),
	`capacity` int NOT NULL DEFAULT 18,
	`route_id` varchar(36),
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `jeepneys_id` PRIMARY KEY(`id`),
	CONSTRAINT `jeepneys_plate_uq` UNIQUE(`plate_no`)
);
--> statement-breakpoint
CREATE TABLE `latest_locations` (
	`jeepney_id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`route_id` varchar(36),
	`lat` decimal(10,7) NOT NULL,
	`lng` decimal(10,7) NOT NULL,
	`speed` decimal(6,2),
	`heading` decimal(5,1),
	`accuracy` decimal(7,2),
	`recorded_at` datetime(3) NOT NULL,
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `latest_locations_jeepney_id` PRIMARY KEY(`jeepney_id`)
);
--> statement-breakpoint
CREATE TABLE `location_history` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`jeepney_id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`route_id` varchar(36),
	`lat` decimal(10,7) NOT NULL,
	`lng` decimal(10,7) NOT NULL,
	`speed` decimal(6,2),
	`heading` decimal(5,1),
	`accuracy` decimal(7,2),
	`recorded_at` datetime(3) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `location_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` varchar(36) NOT NULL,
	`conversation_id` varchar(36) NOT NULL,
	`sender_id` varchar(36) NOT NULL,
	`body` text NOT NULL,
	`status` enum('sent','delivered','read') NOT NULL DEFAULT 'sent',
	`delivered_at` datetime(3),
	`read_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notification_tokens` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`expo_token` varchar(255) NOT NULL,
	`platform` enum('android','ios') NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `notification_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_tokens_token_uq` UNIQUE(`expo_token`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`type` varchar(50) NOT NULL,
	`title` varchar(160) NOT NULL,
	`body` varchar(500) NOT NULL,
	`data` json,
	`read_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`user_agent` varchar(255),
	`expires_at` datetime(3) NOT NULL,
	`revoked_at` datetime(3),
	`replaced_by_id` varchar(36),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `refresh_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `refresh_tokens_hash_uq` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` varchar(36) NOT NULL,
	`reporter_id` varchar(36) NOT NULL,
	`driver_id` varchar(36),
	`jeepney_id` varchar(36),
	`category` enum('driver_behavior','overcharging','no_show','app_issue','other') NOT NULL,
	`description` text NOT NULL,
	`status` enum('open','reviewing','resolved') NOT NULL DEFAULT 'open',
	`admin_note` text,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`resolved_at` datetime(3),
	CONSTRAINT `reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `route_stops` (
	`id` varchar(36) NOT NULL,
	`route_id` varchar(36) NOT NULL,
	`stop_id` varchar(36) NOT NULL,
	`sequence` int NOT NULL,
	CONSTRAINT `route_stops_id` PRIMARY KEY(`id`),
	CONSTRAINT `route_stops_route_stop_uq` UNIQUE(`route_id`,`stop_id`),
	CONSTRAINT `route_stops_route_seq_uq` UNIQUE(`route_id`,`sequence`)
);
--> statement-breakpoint
CREATE TABLE `route_subscriptions` (
	`id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`route_id` varchar(36) NOT NULL,
	`notify_on_duty` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `route_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `route_subs_student_route_uq` UNIQUE(`student_id`,`route_id`)
);
--> statement-breakpoint
CREATE TABLE `routes` (
	`id` varchar(36) NOT NULL,
	`code` varchar(32) NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` varchar(500),
	`origin` varchar(160) NOT NULL,
	`destination` varchar(160) NOT NULL,
	`color` varchar(16) NOT NULL DEFAULT '#0F766E',
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `routes_id` PRIMARY KEY(`id`),
	CONSTRAINT `routes_code_uq` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `sos_alerts` (
	`id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`jeepney_id` varchar(36) NOT NULL,
	`route_id` varchar(36),
	`lat` decimal(10,7),
	`lng` decimal(10,7),
	`message` varchar(500),
	`status` enum('active','acknowledged','resolved') NOT NULL DEFAULT 'active',
	`acknowledged_by` varchar(36),
	`acknowledged_at` datetime(3),
	`resolved_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `sos_alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stop_alerts` (
	`id` varchar(36) NOT NULL,
	`student_id` varchar(36) NOT NULL,
	`route_id` varchar(36) NOT NULL,
	`stop_id` varchar(36) NOT NULL,
	`radius_meters` int NOT NULL DEFAULT 600,
	`last_notified_at` datetime(3),
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `stop_alerts_id` PRIMARY KEY(`id`),
	CONSTRAINT `stop_alerts_student_stop_uq` UNIQUE(`student_id`,`route_id`,`stop_id`)
);
--> statement-breakpoint
CREATE TABLE `stops` (
	`id` varchar(36) NOT NULL,
	`name` varchar(160) NOT NULL,
	`lat` decimal(10,7) NOT NULL,
	`lng` decimal(10,7) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `stops_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trips` (
	`id` varchar(36) NOT NULL,
	`driver_id` varchar(36) NOT NULL,
	`jeepney_id` varchar(36) NOT NULL,
	`route_id` varchar(36),
	`status` enum('active','completed') NOT NULL DEFAULT 'active',
	`started_at` datetime(3) NOT NULL,
	`ended_at` datetime(3),
	`distance_km` decimal(10,2) NOT NULL DEFAULT 0,
	`point_count` int NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `trips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`phone` varchar(32),
	`display_name` varchar(120) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`role` enum('student','driver','admin') NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_uq` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_driver_id_drivers_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `conversations` ADD CONSTRAINT `conversations_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `drivers` ADD CONSTRAINT `drivers_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `drivers` ADD CONSTRAINT `drivers_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `drivers` ADD CONSTRAINT `drivers_approved_by_users_id_fk` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorites` ADD CONSTRAINT `favorites_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorites` ADD CONSTRAINT `favorites_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorites` ADD CONSTRAINT `favorites_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `jeepneys` ADD CONSTRAINT `jeepneys_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `latest_locations` ADD CONSTRAINT `latest_locations_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `latest_locations` ADD CONSTRAINT `latest_locations_driver_id_drivers_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `latest_locations` ADD CONSTRAINT `latest_locations_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `location_history` ADD CONSTRAINT `location_history_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `location_history` ADD CONSTRAINT `location_history_driver_id_drivers_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `location_history` ADD CONSTRAINT `location_history_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `messages` ADD CONSTRAINT `messages_conversation_id_conversations_id_fk` FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `messages` ADD CONSTRAINT `messages_sender_id_users_id_fk` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notification_tokens` ADD CONSTRAINT `notification_tokens_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reports` ADD CONSTRAINT `reports_reporter_id_users_id_fk` FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reports` ADD CONSTRAINT `reports_driver_id_drivers_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `reports` ADD CONSTRAINT `reports_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `route_stops` ADD CONSTRAINT `route_stops_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `route_stops` ADD CONSTRAINT `route_stops_stop_id_stops_id_fk` FOREIGN KEY (`stop_id`) REFERENCES `stops`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `route_subscriptions` ADD CONSTRAINT `route_subscriptions_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `route_subscriptions` ADD CONSTRAINT `route_subscriptions_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sos_alerts` ADD CONSTRAINT `sos_alerts_driver_id_drivers_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sos_alerts` ADD CONSTRAINT `sos_alerts_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sos_alerts` ADD CONSTRAINT `sos_alerts_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sos_alerts` ADD CONSTRAINT `sos_alerts_acknowledged_by_users_id_fk` FOREIGN KEY (`acknowledged_by`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `stop_alerts` ADD CONSTRAINT `stop_alerts_student_id_users_id_fk` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `stop_alerts` ADD CONSTRAINT `stop_alerts_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `stop_alerts` ADD CONSTRAINT `stop_alerts_stop_id_stops_id_fk` FOREIGN KEY (`stop_id`) REFERENCES `stops`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `trips` ADD CONSTRAINT `trips_driver_id_drivers_id_fk` FOREIGN KEY (`driver_id`) REFERENCES `drivers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `trips` ADD CONSTRAINT `trips_jeepney_id_jeepneys_id_fk` FOREIGN KEY (`jeepney_id`) REFERENCES `jeepneys`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `trips` ADD CONSTRAINT `trips_route_id_routes_id_fk` FOREIGN KEY (`route_id`) REFERENCES `routes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `conversations_student_idx` ON `conversations` (`student_id`,`last_message_at`);--> statement-breakpoint
CREATE INDEX `conversations_driver_idx` ON `conversations` (`driver_id`,`last_message_at`);--> statement-breakpoint
CREATE INDEX `drivers_status_seen_idx` ON `drivers` (`status`,`last_seen_at`);--> statement-breakpoint
CREATE INDEX `drivers_approved_idx` ON `drivers` (`is_approved`);--> statement-breakpoint
CREATE INDEX `favorites_student_idx` ON `favorites` (`student_id`);--> statement-breakpoint
CREATE INDEX `jeepneys_route_idx` ON `jeepneys` (`route_id`);--> statement-breakpoint
CREATE INDEX `jeepneys_active_idx` ON `jeepneys` (`is_active`);--> statement-breakpoint
CREATE INDEX `latest_route_idx` ON `latest_locations` (`route_id`);--> statement-breakpoint
CREATE INDEX `latest_route_updated_idx` ON `latest_locations` (`route_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `latest_driver_idx` ON `latest_locations` (`driver_id`);--> statement-breakpoint
CREATE INDEX `latest_updated_idx` ON `latest_locations` (`updated_at`);--> statement-breakpoint
CREATE INDEX `history_jeepney_time_idx` ON `location_history` (`jeepney_id`,`recorded_at`);--> statement-breakpoint
CREATE INDEX `history_driver_time_idx` ON `location_history` (`driver_id`,`recorded_at`);--> statement-breakpoint
CREATE INDEX `history_time_idx` ON `location_history` (`recorded_at`);--> statement-breakpoint
CREATE INDEX `history_route_time_idx` ON `location_history` (`route_id`,`recorded_at`);--> statement-breakpoint
CREATE INDEX `messages_conversation_time_idx` ON `messages` (`conversation_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `messages_sender_time_idx` ON `messages` (`sender_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `messages_status_idx` ON `messages` (`status`);--> statement-breakpoint
CREATE INDEX `notification_tokens_user_idx` ON `notification_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `notifications_user_time_idx` ON `notifications` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `refresh_tokens_user_idx` ON `refresh_tokens` (`user_id`,`expires_at`);--> statement-breakpoint
CREATE INDEX `reports_status_idx` ON `reports` (`status`);--> statement-breakpoint
CREATE INDEX `reports_reporter_idx` ON `reports` (`reporter_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `route_stops_stop_idx` ON `route_stops` (`stop_id`);--> statement-breakpoint
CREATE INDEX `routes_active_idx` ON `routes` (`is_active`);--> statement-breakpoint
CREATE INDEX `sos_status_time_idx` ON `sos_alerts` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `sos_driver_idx` ON `sos_alerts` (`driver_id`);--> statement-breakpoint
CREATE INDEX `stop_alerts_route_stop_idx` ON `stop_alerts` (`route_id`,`stop_id`);--> statement-breakpoint
CREATE INDEX `stops_coords_idx` ON `stops` (`lat`,`lng`);--> statement-breakpoint
CREATE INDEX `trips_driver_time_idx` ON `trips` (`driver_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `trips_route_time_idx` ON `trips` (`route_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `trips_status_idx` ON `trips` (`status`);--> statement-breakpoint
CREATE INDEX `users_role_idx` ON `users` (`role`);