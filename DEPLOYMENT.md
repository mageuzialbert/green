# Ubuntu Power+ - Vercel Deployment Guide

This guide will help you deploy the Ubuntu Power+ application to Vercel.

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Repository**: Push your code to GitHub
3. **Supabase Project**: Set up your Supabase project with the database schema

## Environment Variables

You'll need to set up the following environment variables in Vercel:

### Required Environment Variables

```bash
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Client Configuration
CLIENT_URL=https://your-app.vercel.app
REACT_APP_SUPABASE_URL=your_supabase_project_url
REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key

# Server Configuration
NODE_ENV=production
JWT_SECRET=your_jwt_secret_key
```

## Deployment Steps

### 1. Prepare Your Repository

1. **Push to GitHub**: Make sure all your code is pushed to a GitHub repository
2. **Install Dependencies**: Run `npm run install:all` to install all dependencies

### 2. Deploy to Vercel

#### Option A: Deploy via Vercel CLI

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy**:
   ```bash
   vercel
   ```

4. **Set Environment Variables**:
   ```bash
   vercel env add SUPABASE_URL
   vercel env add SUPABASE_ANON_KEY
   vercel env add SUPABASE_SERVICE_ROLE_KEY
   vercel env add REACT_APP_SUPABASE_URL
   vercel env add REACT_APP_SUPABASE_ANON_KEY
   vercel env add JWT_SECRET
   ```

#### Option B: Deploy via Vercel Dashboard

1. **Go to Vercel Dashboard**: Visit [vercel.com/dashboard](https://vercel.com/dashboard)
2. **Import Project**: Click "New Project" and import your GitHub repository
3. **Configure Build Settings**:
   - Framework Preset: `Other`
   - Build Command: `npm run build`
   - Output Directory: `client/build`
   - Install Command: `npm run install:all`

4. **Set Environment Variables**: Add all required environment variables in the project settings

### 3. Configure Supabase

1. **Update Supabase Settings**:
   - Go to your Supabase project settings
   - Add your Vercel domain to allowed origins
   - Update RLS policies if needed

2. **Database Setup**:
   - Run the database schema SQL scripts
   - Seed the database with initial data

### 4. Test Deployment

1. **Visit Your App**: Go to your Vercel deployment URL
2. **Test Features**:
   - User registration and login
   - Facility registration
   - Dashboard functionality
   - API endpoints

## Project Structure

```
ubuntu-power-plus/
├── api/                    # Vercel API functions
│   └── index.ts           # Main API handler
├── client/                # React frontend
│   ├── public/
│   ├── src/
│   └── package.json
├── src/server/            # Backend server code
│   ├── routes/
│   ├── middleware/
│   └── package.json
├── vercel.json           # Vercel configuration
├── package.json          # Root package.json
└── DEPLOYMENT.md         # This file
```

## Build Process

Vercel will automatically:

1. **Install Dependencies**: Run `npm install` in root and subdirectories
2. **Build Frontend**: Run `npm run build` in client directory
3. **Build Backend**: Compile TypeScript in api directory
4. **Deploy**: Deploy both frontend and API functions

## Custom Domain (Optional)

1. **Add Domain**: In Vercel dashboard, go to your project settings
2. **Configure DNS**: Add the required DNS records
3. **Update Environment Variables**: Update `CLIENT_URL` with your custom domain

## Monitoring and Logs

- **Vercel Dashboard**: Monitor deployments and performance
- **Function Logs**: View API function logs in Vercel dashboard
- **Analytics**: Enable Vercel Analytics for performance monitoring

## Troubleshooting

### Common Issues

1. **Build Failures**:
   - Check that all dependencies are properly installed
   - Verify TypeScript compilation
   - Check environment variables

2. **API Errors**:
   - Verify Supabase configuration
   - Check CORS settings
   - Review function logs

3. **Frontend Issues**:
   - Check environment variables for client
   - Verify build output
   - Check browser console for errors

### Support

- **Vercel Documentation**: [vercel.com/docs](https://vercel.com/docs)
- **Supabase Documentation**: [supabase.com/docs](https://supabase.com/docs)
- **Project Issues**: Create an issue in your GitHub repository

## Security Considerations

1. **Environment Variables**: Never commit sensitive keys to version control
2. **CORS**: Configure CORS properly for production
3. **Rate Limiting**: Ensure rate limiting is enabled
4. **HTTPS**: Vercel provides HTTPS by default
5. **RLS**: Configure Row Level Security in Supabase

## Performance Optimization

1. **Image Optimization**: Use Vercel's image optimization
2. **Caching**: Configure appropriate caching headers
3. **CDN**: Vercel provides global CDN automatically
4. **Bundle Analysis**: Use build analysis tools to optimize bundle size

---

**Happy Deploying! 🚀**
