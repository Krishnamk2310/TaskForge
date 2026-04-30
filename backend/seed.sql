-- Seed an admin user for testing
-- Email: admin@example.com
-- Password: admin123

INSERT INTO users (name, email, password_hash, role)
VALUES (
  'Admin User',
  'admin@example.com',
  '$2b$10$HSVKsUJKJTBixxddXTdrueS34lgy75kjWmlcy8lPcrH6D/rCoySXu', -- bcrypt hash of "admin123"
  'admin'
) ON CONFLICT (email) DO NOTHING;

-- Seed a member user
-- Email: member@example.com
-- Password: member123

INSERT INTO users (name, email, password_hash, role)
VALUES (
  'Member User',
  'member@example.com',
  '$2b$10$.HeKqvQuc9pg8ZLcTSC9POigPe6jADFIX1N19JTRKXZ/yEU.x3.YS', -- bcrypt hash of "member123"
  'member'
) ON CONFLICT (email) DO NOTHING;
