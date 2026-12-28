PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS reports (
  day TEXT PRIMARY KEY,
  pdf TEXT NOT NULL,
  wells INTEGER NOT NULL,
  domestic_capacity REAL NOT NULL,
  domestic_gas REAL NOT NULL,
  imported_rlng REAL NOT NULL,
  total_gas REAL NOT NULL,
  condensate REAL NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  created_utc TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS production (
  day TEXT REFERENCES reports(day) NOT NULL,
  field TEXT NOT NULL,
  operator TEXT NOT NULL,
  wells INTEGER NOT NULL,
  capacity REAL NOT NULL,
  gas REAL NOT NULL,
  condensate REAL NOT NULL,
  capacity_share_pct REAL NOT NULL,
  output_share_pct REAL NOT NULL,
  PRIMARY KEY(day,field)
);
CREATE INDEX IF NOT EXISTS field_trends ON production(field,day);
CREATE VIEW IF NOT EXISTS operator_daily AS
 SELECT day,operator,COUNT(*) AS fields,SUM(wells) AS wells,SUM(capacity) AS capacity,
 ROUND(SUM(gas),1) AS gas, ROUND(SUM(condensate),1) AS condensate
 FROM production GROUP BY day,operator;
CREATE VIEW IF NOT EXISTS reconciliation AS
 SELECT reports.day,ROUND(SUM(production.gas)-reports.domestic_gas,2) AS gas_residual,
 SUM(production.wells)-reports.wells AS wells_residual FROM reports
 JOIN production ON reports.day=production.day GROUP BY reports.day;
CREATE VIEW IF NOT EXISTS published_daily AS
 SELECT day,operator,fields,
 COALESCE(json_extract(payload,'$[5].'||operator||'[0]'),wells) AS wells,
 COALESCE(json_extract(payload,'$[5].'||operator||'[1]'),capacity) AS capacity,
 COALESCE(json_extract(payload,'$[5].'||operator||'[2]'),gas) AS gas,
 COALESCE(json_extract(payload,'$[5].'||operator||'[3]'),condensate) AS condensate
 FROM operator_daily JOIN (SELECT day,payload FROM reports) USING(day);
