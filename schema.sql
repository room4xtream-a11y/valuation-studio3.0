CREATE TABLE IF NOT EXISTS watchlist (
  user_email TEXT NOT NULL,
  symbol TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_email, symbol)
);
CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist(user_email);