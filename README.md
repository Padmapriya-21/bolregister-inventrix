# BolRegister

A voice-first documentation tool for ASHA and ANM health workers conducting home visits. The health worker speaks visit details; BolRegister extracts the structured fields, allows review and editing, reads the entry back, and saves to a local SQLite database only after explicit confirmation. **It is a documentation tool only—it does not diagnose, label readings normal or high, or provide medical advice.**

## Run with Docker (No Local Node/Dependencies Setup Needed)

Anyone using this project only needs **Docker** installed—no Node.js, npm, or SQLite installation is required on their machine.

### Option 1: One Command with Docker Compose (Recommended)

```bash
docker compose up --build
```

Open **http://localhost:3000** in Chrome or Edge.

- To run in the background (detached mode):
  ```bash
  docker compose up --build -d
  ```
- To stop the container (your saved records stay safe in `./data/bolregister.db`):
  ```bash
  docker compose down
  ```

### Option 2: Plain Docker CLI (Without Docker Compose)

1. Build the image:
   ```bash
   docker build -t bolregister .
   ```
2. Run the container with persistent SQLite storage:
   ```bash
   docker run -d --name bolregister -p 3000:3000 -v "$(pwd)/data:/data" bolregister
   ```
   *(On Windows PowerShell, use `${PWD}/data:/data` instead of `$(pwd)/data:/data`.)*
3. Stop and remove the container when done:
   ```bash
   docker stop bolregister && docker rm bolregister
   ```

Open **http://localhost:3000**.

## Run Locally Without Docker

```bash
npm install
npm run dev
```

Or build and run in production mode:

```bash
npm run build
npm start
```

## Run Tests

```bash
npx tsx --test src/lib/voiceParser.test.ts
```
