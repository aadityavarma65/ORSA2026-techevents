# ORSA-26 Technical Events

A web-based technical event platform developed for ORSA-26 at Global Institute
of Engineering and Technology, Hyderabad.

The platform hosts four interactive technical challenges with participant
registration, game scoring, result submission and an administrator dashboard.

## Events

1. **Word Hunt** - A technical word-finding challenge.
2. **Code Debugging** - Identify and correct errors in programming challenges.
3. **Code Rush** - A programming-based challenge.
4. **Tech Picto** - Identify technical concepts through pictures.

## Tech Stack

### Frontend

- React 19
- Vite
- Tailwind CSS

### Backend

- Supabase
- Supabase PostgreSQL Database
- Supabase Authentication
- Supabase Edge Functions
- Supabase Realtime

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd ORSA-TECH-EVENTS
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

Add the following:

```env
VITE_SUPABASE_URL=supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=supabase_publishable_key
```

Ask the project administrator for the required Supabase configuration.

Never commit `.env.local` or expose service-role credentials in frontend code.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### 5. Build for production

```bash
npm run build
```

## Project Structure

```text
ORSA-TECH-EVENTS/
|-- public/
|-- photos/
|-- src/
|   |-- components/
|   |-- data/
|   |-- supabase.js
|-- supabase/
|   |-- functions/
|   |-- migrations/
|-- .env.example
|-- .gitignore
|-- package.json
|-- README.md
```

## Backend Architecture

Supabase handles:

- Participant result submissions through the `submit-result` Edge Function.
- Administrator authentication and role management.
- Result storage in four event-specific database tables.
- Real-time leaderboard updates.
- Administrator result deletion.

Game questions, assets and gameplay logic remain within the frontend
application.

## Current Development Status

| Event          | Status                                    |
| -------------- | ----------------------------------------- |
| Word Hunt      | Working and Supabase integration verified |
| Code Debugging | Supabase integration verified             |
| Code Rush      | Gameplay issue pending                    |
| Tech Picto     | Working and Supabase integration verified |

The Code Rush gameplay issue is pending further development.

## Collaboration

- Use separate branches for development.
- Submit changes through pull requests.
- Avoid pushing unfinished changes directly to `main`.
- Never commit environment files or credentials.
- Coordinate database and Edge Function changes with the project administrator.

## License

This project was developed by previous year technical team for ORSA-26 technical events at Global Institute of
Engineering and Technology.

```
```
