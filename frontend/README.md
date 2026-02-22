# API Tester Frontend

Mini frontend to test the Axion API.

## Run

From project root:

```bash
npm run frontend
```

Then open **http://localhost:5222**

Ensure the API is running on port 5111 (`npm run dev`).

## Usage

1. **Auth** – Log in with username/password. Short and long tokens are stored and sent with requests.
2. **Schools / Classrooms / Students / Users** – Use the forms and buttons to call the API. Responses appear in the Response panel.

CORS: If you get blocked, add `http://localhost:5222` to `ALLOWED_ORIGINS` in `.env`.
