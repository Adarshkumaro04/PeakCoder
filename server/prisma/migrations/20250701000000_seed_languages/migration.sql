INSERT INTO "Language" ("id","name","extension","judge0Id") VALUES
 (1,'C++','cpp',54),
 (2,'Python','py',71),
 (3,'Java','java',62),
 (4,'C','c',50)
ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('"Language"','id'), 4);
