# Civic Portal Backend

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create MySQL database:**
   - Run `db/schema.sql` in your MySQL client
   - Or execute: `mysql -u root -p < db/schema.sql`

3. **Configure environment:**
   - Copy `.env.example` to `.env`
   - Update database credentials and JWT secret

4. **Seed admin user:**
   ```sql
   INSERT INTO users (id, role, identifier, name, password_hash) 
   VALUES ('admin-1', 'admin', 'admin@city.gov', 'Main Admin', '[bcrypt_hash_of_Admin@123]');
   ```

5. **Start server:**
   ```bash
   npm start
   ```

## API Endpoints

- `POST /api/login` - User login
- `POST /api/signup` - Citizen registration
- `POST /api/reports` - Create report
- `GET /api/reports` - Get user reports
- `PATCH /api/reports/:id` - Update report status
- `DELETE /api/reports/:id` - Delete report
- `GET /api/feed` - Get public feed
- `POST /api/feed/:id/vote` - Vote on feed item
- `POST /api/admin/subadmins` - Create sub-admin
- `GET /api/admin/reports` - Get all reports
