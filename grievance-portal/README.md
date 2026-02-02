# 🏛️ Grievance Management Portal

A comprehensive WhatsApp-integrated geo-tagged grievance management system built with the MERN stack (MongoDB, Express.js, React, Node.js) and Tailwind CSS.

## 🌟 Features

### 1. 📍 Reverse Geocoding
- Automatic address detection from GPS coordinates
- Uses OpenStreetMap Nominatim API (free) with Google Maps fallback
- Displays human-readable addresses to users and admins
- Stores both coordinates and formatted addresses

### 2. 💬 WhatsApp Status Updates
- Integration with WhatsApp Cloud API
- Automatic notifications for status changes
- Multilingual message templates
- Status updates: Pending → In Progress → Resolved/Rejected
- Template-based messaging system

### 3. 🗺️ Map-Based Admin Dashboard
- Interactive Leaflet map with complaint markers
- Color-coded markers by status (pending, in progress, resolved, rejected)
- Click markers to view complaint details
- Filter complaints by status, category, date range
- Auto-zoom to fit all complaints in view

### 4. 🔄 Duplicate Complaint Detection
- Radius-based duplicate checking (default: 100 meters)
- Time window filtering (default: 24 hours)
- Category-aware duplicate detection
- Warning modal with similar complaints
- User can proceed anyway or view existing complaints

### 5. 📸 Image Compression
- Client-side compression before upload (browser-image-compression)
- Server-side optimization (Sharp library)
- Thumbnail generation for faster loading
- Maximum file size limits (5MB)
- Supports JPEG, PNG, WebP formats

### 6. 🌐 Multilingual Support
- 10+ languages supported:
  - English, Hindi, Tamil, Telugu, Malayalam
  - Kannada, Bengali, Marathi, Gujarati, Punjabi
- Real-time language switching
- Localized UI components and messages
- Language preference stored per complaint

## 🏗️ Architecture

```
grievance-portal/
├── server/                 # Express.js Backend
│   ├── config/            # Environment configuration
│   ├── controllers/       # Route handlers
│   ├── middleware/        # Auth, upload, validation
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   └── server.js          # Entry point
│
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── store/         # Zustand state management
│   │   ├── utils/         # Helper utilities
│   │   └── i18n/          # Translations
│   └── index.html
│
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB 6+
- WhatsApp Business Account (for notifications)

### Installation

1. **Clone and install dependencies:**

```bash
cd grievance-portal

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

2. **Configure environment variables:**

```bash
# Copy the example env file
cd server
cp .env.example .env

# Edit .env with your configuration
```

Required environment variables:
```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/grievance-portal

# JWT
JWT_SECRET=your-super-secret-jwt-key-here

# WhatsApp Cloud API (optional)
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_ACCESS_TOKEN=your-access-token
WHATSAPP_VERIFY_TOKEN=your-webhook-verify-token

# Google Maps (optional, for better geocoding)
GOOGLE_MAPS_API_KEY=your-google-maps-api-key
```

3. **Start the development servers:**

```bash
# Terminal 1: Start backend
cd server
npm run dev

# Terminal 2: Start frontend
cd client
npm run dev
```

4. **Open your browser:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000

## 📱 User Flow

### Citizens

1. **Receive WhatsApp Message** → Click portal link
2. **Capture Photo** → Take picture of the issue
3. **Auto-Detect Location** → GPS coordinates + address
4. **Select Category** → Choose complaint type
5. **Add Description** (optional) → Provide details
6. **Duplicate Check** → System checks for similar complaints
7. **Submit** → Receive unique complaint ID
8. **Track Status** → Use complaint ID to check status
9. **WhatsApp Updates** → Receive automated notifications

### Administrators

1. **Login** → Secure admin authentication
2. **Dashboard** → View statistics and overview
3. **List/Map View** → See all complaints
4. **Filter** → By status, category, date, priority
5. **Update Status** → Change complaint status
6. **Add Notes** → Internal notes for staff
7. **Automatic WhatsApp** → Status updates sent to citizens

## 🔐 API Endpoints

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/complaints` | Submit new complaint |
| POST | `/api/complaints/check-duplicates` | Check for duplicates |
| GET | `/api/complaints/geocode` | Reverse geocode coordinates |
| GET | `/api/complaints/status/:id` | Get complaint status |

### Admin Endpoints (Protected)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/complaints` | List all complaints |
| GET | `/api/complaints/:id` | Get complaint details |
| GET | `/api/complaints/map` | Get map data |
| GET | `/api/complaints/stats` | Get statistics |
| PATCH | `/api/complaints/:id` | Update complaint |
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/profile` | Get admin profile |

### WhatsApp Webhook

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/whatsapp/webhook` | Verify webhook |
| POST | `/api/whatsapp/webhook` | Receive messages |

## 🗄️ Database Schema

### Complaint
```javascript
{
  complaintId: String,         // Auto-generated unique ID
  category: String,            // Complaint category
  description: String,         // User description
  images: [{
    url: String,
    thumbnailUrl: String,
    filename: String
  }],
  location: {
    type: "Point",
    coordinates: [lng, lat],
    address: String,
    city: String,
    state: String
  },
  whatsappNumber: String,      // Reporter's phone
  status: String,              // pending, in_progress, resolved, etc.
  priority: String,            // low, medium, high, critical
  statusHistory: [{
    status: String,
    changedAt: Date,
    changedBy: ObjectId,
    notes: String
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### Admin
```javascript
{
  name: String,
  email: String,
  password: String,           // Hashed
  role: String,               // super_admin, admin, moderator
  permissions: [String],
  isActive: Boolean,
  lastLogin: Date
}
```

## 🌍 Supported Languages

| Language | Code | Native Name |
|----------|------|-------------|
| English | en | English |
| Hindi | hi | हिन्दी |
| Tamil | ta | தமிழ் |
| Telugu | te | తెలుగు |
| Malayalam | ml | മലയാളം |
| Kannada | kn | ಕನ್ನಡ |
| Bengali | bn | বাংলা |
| Marathi | mr | मराठी |
| Gujarati | gu | ગુજરાતી |
| Punjabi | pa | ਪੰਜਾਬੀ |

## 🛡️ Security Features

- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - bcrypt with salt rounds
- **Rate Limiting** - Prevent abuse
- **CORS Protection** - Configured origins
- **Helmet.js** - HTTP security headers
- **Input Validation** - Express-validator
- **File Type Validation** - Image-only uploads
- **SQL Injection Protection** - Mongoose ODM

## 📊 Admin Dashboard Features

- **Statistics Cards** - Total, pending, resolved, today's count
- **List View** - Paginated table with sorting
- **Map View** - Leaflet interactive map
- **Color Markers** - Status-based colors
- **Advanced Filters** - Status, category, priority, date range
- **Complaint Details** - Full info with images, location, history
- **Quick Actions** - Update status, WhatsApp link, Maps link

## 🔧 Configuration Options

### Duplicate Detection
```javascript
DUPLICATE_RADIUS_METERS=100    // Detection radius
DUPLICATE_TIME_WINDOW_HOURS=24 // Time window
```

### Rate Limiting
```javascript
RATE_LIMIT_WINDOW_MS=900000    // 15 minutes
RATE_LIMIT_MAX=100             // Max requests
```

### Image Compression
```javascript
// Client-side
maxSizeMB: 0.5
maxWidthOrHeight: 1920

// Server-side
Sharp resize: 1920x1920 max
Quality: 80%
```

## 🧪 Testing

```bash
# Run server tests
cd server
npm test

# Run client tests
cd client
npm test
```

## 📦 Deployment

### Docker

```dockerfile
# Build
docker build -t grievance-portal .

# Run
docker run -p 5000:5000 grievance-portal
```

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=very-long-secure-secret
CORS_ORIGIN=https://yourdomain.com
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [OpenStreetMap](https://www.openstreetmap.org/) for free geocoding
- [Leaflet](https://leafletjs.com/) for interactive maps
- [WhatsApp Business API](https://developers.facebook.com/docs/whatsapp/) for notifications
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [React](https://reactjs.org/) for the frontend
- [Express.js](https://expressjs.com/) for the backend

---

Made with ❤️ for better citizen engagement
