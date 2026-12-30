-- Store the public URL of the image held on a persistent media volume.
ALTER TABLE laptops ADD COLUMN image_url VARCHAR(2048) NULL AFTER screen;
