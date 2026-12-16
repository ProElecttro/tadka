CREATE TABLE `settings` (
	`name` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `mode` text DEFAULT 'test' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `payment` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `updated` integer;