# NoteHub · React homework 05

A Vite/React application for browsing, searching, creating and deleting notes.
It uses TanStack Query, React Paginate, Formik, Yup, Axios, and the course's
[NoteHub CSS modules](https://github.com/goitacademy/react-notehub-styles/tree/hw-05/styles).

## Run locally

Use Node.js 24 and run `npm ci`. Copy `.env.example` to `.env.local` and set
`VITE_NOTEHUB_TOKEN` to a test token from the
[GoIT NoteHub API](https://notehub-public.goit.study/api/docs/), then run `npm run dev`.
Do not commit the environment file or expose the development server publicly.

## Deploy

Use the Vite preset on Vercel. Add `NOTEHUB_TOKEN` to the project's Production
environment with a separate demo collection, then deploy. Both Vite and Vercel serve `/api/notes` and `/api/notes/:id` through the same
server-side handler. The Axios service in `src/services/noteService.ts` sends
`Authorization: Bearer <token>` on every request to GoIT. The browser uses
`noteClient.ts` to call the same-origin routes and never receives the token. The public deployment
is a shared demo. Do not enter private information in it.

## Checks

`npm run format:check`, `npm run lint`, `npm run build`, and `npm run test:e2e`.
Run `npx playwright install chromium` before the browser tests, or set
`CHROMIUM_PATH` to an existing Chromium executable.
