CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`login` text NOT NULL,
	`host` text NOT NULL,
	`role` text NOT NULL,
	`company` text NOT NULL,
	`salt` text NOT NULL,
	`secret` text NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_login_unique` ON `accounts` (`login`);--> statement-breakpoint
CREATE TABLE `attempts` (
	`key` text PRIMARY KEY NOT NULL,
	`n` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bookmarks` (
	`key` text PRIMARY KEY NOT NULL,
	`account` text NOT NULL,
	`part` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`key` text PRIMARY KEY NOT NULL,
	`buyer` text NOT NULL,
	`seller` text,
	`part` text,
	`state` integer NOT NULL,
	`qty` integer NOT NULL,
	`data` text NOT NULL,
	`updated` integer NOT NULL,
	`actor` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `by_part` ON `orders` (`part`,`state`);--> statement-breakpoint
CREATE INDEX `by_buyer` ON `orders` (`buyer`);--> statement-breakpoint
CREATE INDEX `by_seller` ON `orders` (`seller`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`token` text PRIMARY KEY NOT NULL,
	`account` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stock` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`data` text NOT NULL,
	`total` integer NOT NULL,
	`revision` integer NOT NULL
);
