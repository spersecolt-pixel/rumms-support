-- Datenbank „rumms-webzahlen“ (Cloudflare D1). Der Rumms Poster liest sie nur.
CREATE TABLE aufrufe (tag TEXT NOT NULL, was TEXT NOT NULL, land TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (tag, was, land)) WITHOUT ROWID;
