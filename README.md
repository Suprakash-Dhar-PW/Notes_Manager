# PDF Notes Manager

A web application for managing PDF notes with separate admin and student interfaces.

## Features

- Admin can upload PDF files
- Students can view PDF files
- Authentication to differentiate between admin and student users
- QR code scanning to detect and open PDF links
- PDF merging functionality to combine multiple PDFs
- Responsive design for both desktop and mobile devices

## Project Structure

- `frontend/` - Contains the HTML, CSS, and JavaScript files for the user interface
  - `admin/` - Admin interface
  - `student/` - Student interface
  - `assets/` - Shared assets (CSS, JS, images)
- `backend/` - Contains the server-side code
  - `server.js` - Main server file
  - `routes/` - API routes
  - `controllers/` - Request handlers
  - `middleware/` - Custom middleware
- `uploads/` - Directory to store uploaded PDF files

## Installation and Setup

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Access the application:
   - Student interface: http://localhost:3000
   - Admin interface: http://localhost:3000/admin

## Login Credentials

### Admin
- Username: admin
- Password: admin123

### Student
- Username: student
- Password: student123

## Usage

### Admin
1. Login with admin credentials
2. Upload PDF files using the upload form
3. View all uploaded PDFs
4. Delete PDFs if needed
5. Scan QR codes to automatically fetch and save PDFs from URLs
6. Merge multiple PDFs into a single document

### Student
1. Login with student credentials
2. View all available PDFs
3. Download PDFs if needed
4. Scan QR codes to automatically fetch and save PDFs from URLs

## Technologies Used

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express.js
- File Upload: express-fileupload
- Authentication: express-session
- QR Code Scanning: html5-qrcode
- PDF Manipulation: pdf-lib
- HTTP Requests: node-fetch