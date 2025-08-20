# EventWave - Event Management Platform

A full-stack web application for managing and booking events, built with Node.js, Express, and React.

## Features

- **User Authentication**: Sign up, sign in, and password recovery
- **Event Management**: Create, edit, and manage events
- **Booking System**: Users can book events with confirmation
- **Admin Dashboard**: Comprehensive admin panel for event organizers
- **Responsive Design**: Modern UI built with React and Tailwind CSS
- **Real-time Updates**: Dynamic content updates and notifications

## Tech Stack

### Backend
- Node.js
- Express.js
- SQLite (with SQLite3)
- EJS templating engine
- JWT authentication

### Frontend
- React 18
- TypeScript
- Tailwind CSS
- Vite build tool

## Project Structure

```
eventwave-app-final/
├── frontend/           # React frontend application
├── routes/            # Express.js API routes
├── views/             # EJS template views
├── middleware/        # Authentication middleware
├── public/            # Static assets
├── db_schema.sql      # Database schema
└── index.js           # Main server file
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <your-github-repo-url>
cd eventwave-app-final
```

2. Install backend dependencies:
```bash
npm install
```

3. Install frontend dependencies:
```bash
cd frontend
npm install
cd ..
```

4. Initialize the database:
```bash
node init-db.js
```

5. Start the development server:
```bash
npm start
```

6. In a separate terminal, start the frontend development server:
```bash
cd frontend
npm run dev
```

The application will be available at:
- Backend: http://localhost:3000
- Frontend: http://localhost:5173

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
PORT=3000
JWT_SECRET=your_jwt_secret_here
NODE_ENV=development
```

## Database

The application uses SQLite as the database. The schema includes:
- Users table for authentication
- Events table for event management
- Bookings table for event reservations
- Admin settings and configurations

## API Endpoints

- `POST /auth/signup` - User registration
- `POST /auth/signin` - User authentication
- `GET /events` - List all events
- `POST /events` - Create new event (admin only)
- `GET /events/:id` - Get event details
- `POST /bookings` - Book an event
- `GET /admin/*` - Admin panel routes

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue on GitHub or contact the development team.

