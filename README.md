# Vehicle Sales & Service — Simple Full-Stack Assignment

A minimal full-stack application that lets users register with **Name, Email, Phone, Profile Picture**, receives an **email confirmation** on successful registration, and supports full **CRUD** on user data stored in **MySQL**. The project is designed to be **simple** and contained in a **single folder**.

## Tech Stack
- **Backend:** Node.js, Express.js, Multer, Nodemailer, MySQL (mysql2), dotenv
- **Frontend:** HTML5, TailwindCSS (CDN), Vanilla JavaScript
- **DB:** MySQL
- **Dev tooling:** Nodemon

---

## Project Structure
```
vehicle-app-simple/
├─ .env
├─ package.json
├─ server.js
├─ schema.sql
├─ uploads/            # profile images (served statically)
└─ public/
   ├─ index.html       # simple UI for create/read/update/delete
   └─ app.js
```

> Note: `uploads/` is created automatically. Images are stored locally and served from `/uploads/...`.

---

## 1) Prerequisites
- Node.js 18+ and npm
- MySQL server running locally
- A Gmail account with an **App Password** (or configure OAuth2 yourself).

---

## 2) MySQL Setup

Either run the SQL script:

```sql
SOURCE schema.sql;
```

or run manually:

```sql
CREATE DATABASE IF NOT EXISTS vehicle_app;
USE vehicle_app;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  profile_pic VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

The server also ensures the `users` table exists on startup.

---

## 3) Environment Variables

The `.env` file is already included for convenience. Adjust if needed:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=6996
DB_NAME=vehicle_app
EMAIL_USER=karun.nagraj@gmail.com
EMAIL_PASS=astt sxde wrzw epwa
PORT=5000
```

> For Gmail: enable 2FA and create an **App Password**. Set that as `EMAIL_PASS`.

---

## 4) Install and Run

```bash
# inside vehicle-app-simple/
npm install
npm run dev      # runs with nodemon on http://localhost:5000
# or
npm start        # runs with node
```

Open your browser at **http://localhost:5000**.

---

## 5) Features and Usage

### Registration (Create + Email)
- Use the **Register** form on the home page.
- Required fields: **name, email, phone, profile picture**.
- After successful DB insert, an email is sent to the provided email.

### List (Read)
- All users are listed in the table with **ID, Photo, Name, Email, Phone, Created**.

### Update
- Use the **Update User** form: provide **User ID** and any fields to change.
- You may optionally upload a new profile picture; the old image file is deleted automatically.

### Delete
- Use the **Delete** button in the table.

---

## 6) REST API Endpoints (for Postman/Thunder Client)

Base URL: `http://localhost:5000`

- **Health**: `GET /api`  
  Response: `{ status: 'ok', message: 'Vehicle App API' }`

- **Create**: `POST /api/users` *(multipart/form-data)*  
  Fields: `name`, `email`, `phone`, `profilePic` (file)  
  Returns: `{ message, id, emailSent }`

- **Read all**: `GET /api/users`

- **Read one**: `GET /api/users/:id`

- **Update**: `PUT /api/users/:id` *(multipart/form-data)*  
  Optional fields: `name`, `email`, `phone`, `profilePic` (file)

- **Delete**: `DELETE /api/users/:id`

### Example `curl`

```bash
# Create
curl -X POST http://localhost:5000/api/users   -F "name=John Doe"   -F "email=john@example.com"   -F "phone=9999999999"   -F "profilePic=@/path/to/photo.jpg"

# Read all
curl http://localhost:5000/api/users

# Read one
curl http://localhost:5000/api/users/1

# Update
curl -X PUT http://localhost:5000/api/users/1   -F "name=John D"   -F "profilePic=@/path/to/new-photo.jpg"

# Delete
curl -X DELETE http://localhost:5000/api/users/1
```

---

## 7) Notes
- Images are stored locally under `uploads/` and served at `/uploads/<filename>`.
- Email sending uses Gmail with an App Password. If email fails, the registration still succeeds; `emailSent` will be `false`.
- The backend automatically ensures the `users` table exists.
- No CORS is required since the frontend is served by the same server.

---

## 8) GitHub Upload (Mandatory)

```bash
# inside vehicle-app-simple/
git init
git add .
git commit -m "Initial commit: simple vehicle user CRUD with email & uploads"
git branch -M main
git remote add origin https://github.com/<your-username>/vehicle-app-simple.git
git push -u origin main
```

Include this README in the repository.

---

## 9) Postman / Thunder Client

Test endpoints with the following:
- Set request body to **form-data** where needed.
- For file upload, use key `profilePic` and select a local image file.
- Observe responses and status codes.

---

## 10) Troubleshooting

- **Port already in use**: Change `PORT` in `.env` or free the port.
- **Email errors**: Verify Gmail App Password and that `EMAIL_USER` is correct.
- **MySQL connection**: Ensure credentials and `DB_NAME` exist; run `schema.sql` if needed.
- **Images not shown**: Verify the image path starts with `/uploads/` and the file exists in `uploads/`.

---

## License
MIT
