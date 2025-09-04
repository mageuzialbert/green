# 🌟 Ubuntu AfyaLink - Solar Energy Management System

A comprehensive solar energy management system designed for healthcare facilities in Africa, built with Node.js, Express, TypeScript, Supabase, and React.

## 🚀 Features

### 🔐 **Authentication & User Management**
- JWT-based authentication with Supabase Auth
- Role-based access control (Admin, Facility Manager, Technician, Viewer)
- User registration, login, profile management
- Password reset and email verification
- Session management and token refresh

### 🏥 **Facility Management**
- Complete CRUD operations for healthcare facilities
- Facility categorization (Hospital, Clinic, Pharmacy, Laboratory, Vaccine Storage)
- Geographic location tracking with coordinates
- Manager assignment and access control
- Facility status monitoring

### ☀️ **Solar System Management**
- Solar panel system registration and monitoring
- Capacity and efficiency tracking
- Installation date and warranty management
- System status monitoring (Operational, Maintenance, Offline, Error)
- Manufacturer and model information

### ⚡ **Energy Monitoring**
- Real-time energy generation data
- Battery level monitoring
- Grid import/export tracking
- Energy consumption analytics
- Efficiency calculations and reporting

### 🌡️ **Temperature Monitoring**
- Ambient, panel, battery, and inverter temperature tracking
- High-temperature alerts and notifications
- Temperature trend analysis
- System health monitoring

### 💳 **Payment Management**
- **M-PESA Integration** (Kenyan mobile money)
- Bank transfer processing
- Card and cash payment support
- Payment status tracking
- Financial reporting and analytics
- Multi-currency support (USD, KES, EUR, GBP)

### 🌱 **Carbon Credit System**
- Automatic carbon credit calculations based on energy generation
- Verification levels (Automatic, Manual Review, Third-party)
- Carbon credit trading and management
- Environmental impact reporting
- Integration with energy data

### 🔧 **Maintenance Management**
- Preventive and corrective maintenance scheduling
- Automated maintenance scheduling based on system age
- Technician assignment and tracking
- Maintenance cost tracking
- Service history and documentation
- Priority-based scheduling

### 📊 **Real-time Monitoring**
- WebSocket-based real-time updates
- Live dashboard with energy charts
- Real-time alerts and notifications
- System status monitoring
- Performance analytics

### 🔒 **Security Features**
- Row Level Security (RLS) policies
- API rate limiting
- Input validation and sanitization
- Audit logging for all operations
- CORS protection
- Helmet security headers

## 🛠️ Tech Stack

### **Backend**
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (managed by Supabase)
- **Authentication**: Supabase Auth
- **Real-time**: Socket.io
- **Validation**: Joi
- **Security**: Helmet, CORS, bcryptjs
- **Rate Limiting**: RateLimiterFlexible

### **Frontend**
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Query (@tanstack/react-query)
- **Routing**: React Router DOM
- **Charts**: Chart.js with React-ChartJS-2
- **Icons**: Lucide React
- **UI Components**: Headless UI, Heroicons
- **Notifications**: React Hot Toast

### **Infrastructure**
- **Database**: Supabase (PostgreSQL)
- **Backend Hosting**: Node.js server
- **Frontend Hosting**: React build
- **Real-time**: Supabase Realtime + Socket.io

## 📁 Project Structure

```
ubuntu-afyalink/
├── src/
│   ├── server/
│   │   ├── config/
│   │   │   └── supabase.ts          # Supabase configuration
│   │   ├── middleware/
│   │   │   ├── auth.ts              # JWT authentication
│   │   │   ├── validation.ts        # Request validation
│   │   │   ├── errorHandler.ts      # Error handling
│   │   │   └── rateLimiter.ts       # Rate limiting
│   │   ├── routes/
│   │   │   ├── auth.ts              # Authentication routes
│   │   │   ├── facilities.ts        # Facility management
│   │   │   ├── solar-systems.ts     # Solar system management
│   │   │   ├── payments.ts          # Payment processing
│   │   │   ├── carbon-credits.ts    # Carbon credit calculations
│   │   │   └── maintenance.ts       # Maintenance scheduling
│   │   └── index.ts                 # Main server file
│   └── types/
│       └── index.ts                 # TypeScript interfaces
├── client/                          # React frontend
│   ├── src/
│   │   ├── components/              # React components
│   │   ├── contexts/                # React contexts
│   │   ├── config/                  # Frontend configuration
│   │   └── types/                   # Frontend types
│   ├── tailwind.config.js           # Tailwind configuration
│   └── package.json
├── supabase/                        # Supabase configuration
│   ├── config.toml                  # Supabase project config
│   └── seed.sql                     # Database seeding
├── package.json                     # Backend dependencies
└── README.md                        # This file
```

## 🚀 Getting Started

### **Prerequisites**
- Node.js 18+ and npm
- Supabase account and project
- Git

### **1. Clone the Repository**
```bash
git clone <repository-url>
cd ubuntu-afyalink
```

### **2. Backend Setup**
```bash
# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Update .env with your Supabase credentials
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
CLIENT_URL=http://localhost:3000
JWT_SECRET=your_jwt_secret
PORT=5000
```

### **3. Database Setup**
```bash
# Install Supabase CLI
npm install -g supabase

# Start Supabase locally (optional)
supabase start

# Apply database schema and seed data
supabase db reset
```

### **4. Frontend Setup**
```bash
cd client

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Update .env with your Supabase credentials
REACT_APP_SUPABASE_URL=your_supabase_url
REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### **5. Start Development Servers**
```bash
# Terminal 1: Backend
npm run dev

# Terminal 2: Frontend
cd client
npm start
```

## 📚 API Documentation

### **Authentication Endpoints**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/forgot-password` - Request password reset

### **Facility Management**
- `GET /api/facilities` - List facilities
- `POST /api/facilities` - Create facility
- `GET /api/facilities/:id` - Get facility details
- `PUT /api/facilities/:id` - Update facility
- `DELETE /api/facilities/:id` - Delete facility

### **Solar System Management**
- `GET /api/solar-systems` - List solar systems
- `POST /api/solar-systems` - Create solar system
- `GET /api/solar-systems/:id` - Get system details
- `PUT /api/solar-systems/:id` - Update system
- `POST /api/solar-systems/:id/energy` - Add energy data
- `POST /api/solar-systems/:id/temperature` - Add temperature data

### **Payment Processing**
- `GET /api/payments` - List payments
- `POST /api/payments` - Create payment
- `POST /api/payments/mpesa` - Process M-PESA payment
- `POST /api/payments/bank-transfer` - Process bank transfer
- `PATCH /api/payments/:id/status` - Update payment status

### **Carbon Credits**
- `GET /api/carbon-credits` - List carbon credits
- `POST /api/carbon-credits/calculate` - Calculate credits
- `POST /api/carbon-credits` - Create credit manually
- `PATCH /api/carbon-credits/:id/status` - Update credit status

### **Maintenance**
- `GET /api/maintenance` - List maintenance records
- `POST /api/maintenance` - Create maintenance record
- `POST /api/maintenance/auto-schedule` - Auto-schedule maintenance
- `PATCH /api/maintenance/:id/progress` - Update maintenance progress

## 🔧 Development

### **Available Scripts**
```bash
# Backend
npm run dev          # Start development server
npm run build        # Build TypeScript
npm run start        # Start production server
npm run test         # Run tests

# Frontend
cd client
npm start            # Start development server
npm run build        # Build for production
npm test             # Run tests
```

### **Code Quality**
- TypeScript for type safety
- ESLint for code linting
- Prettier for code formatting
- Joi for request validation
- Comprehensive error handling

## 🌍 Deployment

### **Backend Deployment**
1. Build the TypeScript code: `npm run build`
2. Set production environment variables
3. Deploy to your preferred hosting service
4. Ensure Supabase environment variables are set

### **Frontend Deployment**
1. Build the React app: `cd client && npm run build`
2. Deploy the `build` folder to your hosting service
3. Update Supabase environment variables

### **Environment Variables**
```bash
# Production
NODE_ENV=production
SUPABASE_URL=your_production_supabase_url
SUPABASE_ANON_KEY=your_production_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key
CLIENT_URL=your_production_frontend_url
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔮 Roadmap

- [ ] Advanced analytics and reporting
- [ ] Mobile app development
- [ ] Integration with more payment gateways
- [ ] Advanced carbon credit trading
- [ ] Machine learning for predictive maintenance
- [ ] Multi-language support
- [ ] Advanced user permissions
- [ ] API rate limiting improvements
- [ ] Comprehensive testing suite
- [ ] Performance optimization

---

**Built with ❤️ for sustainable healthcare in Africa**
