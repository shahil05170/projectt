# Civic Portal Deployment Checklist

## Pre-Deployment

- [ ] Update all API endpoints in frontend config
- [ ] Set secure JWT_SECRET (32+ characters)
- [ ] Update CORS origins in backend
- [ ] Test locally with production build
- [ ] Create database backups

## Frontend (Vercel)

- [ ] Push code to GitHub
- [ ] Connect GitHub repo to Vercel
- [ ] Configure environment variables
- [ ] Test deployed URL
- [ ] Set custom domain (optional)

## Backend (Railway)

- [ ] Push code to GitHub
- [ ] Create Railway project
- [ ] Add environment variables
- [ ] Run database migrations
- [ ] Test API endpoints
- [ ] Monitor logs

## Database (PlanetScale)

- [ ] Create PlanetScale account
- [ ] Create new database
- [ ] Push schema: `mysql -h host -u user -p < schema.sql`
- [ ] Create test data
- [ ] Enable backups
- [ ] Test connections

## Post-Deployment

- [ ] Verify API connectivity
- [ ] Test user signup/login
- [ ] Test report creation
- [ ] Check database performance
- [ ] Monitor error logs
- [ ] Set up alerting

## URLs

- Frontend: https://civic-portal.vercel.app
- Backend API: https://civic-portal-api.up.railway.app
- Database: PlanetScale Dashboard
