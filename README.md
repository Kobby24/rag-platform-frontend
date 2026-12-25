# RAG-as-a-Service Frontend

A React + TypeScript landing page and authentication flow for a RAG-as-a-Service developer platform.

## Tech Stack

- React
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React
- Vite

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Test

```bash
npm test
```

## Layout

- `src/App.tsx`: login state and the two main views
- `src/dashboard/`: one file per dashboard card
- `src/api.ts`: every call to the backend
- `src/session.ts`: saved login and its renewal
- `public/`: privacy policy and terms
