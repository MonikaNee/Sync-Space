# Project Management - *SyncSpace*

A full-stack project and task management web application for organizing workspaces, tracking projects and tasks, collaborating with team members, and asking context-aware questions with SyncSpace AI.

## Live Demo

- **Frontend (Vercel):** https://vercel.app
- **Backend API (Render):** https://onrender.com

> Note: The backend runs on Render's free tier, so the first request after an idle period may take 30–50 seconds to wake up.

## Features

- **Google OAuth Sign-In:** Authenticate with Google and manage user sessions across workspaces.
- **Multi-Workspace Support:** Switch between workspaces and manage members and roles.
- **Projects and Tasks:** Organize projects with emojis and track tasks with status, priority, assignees, due dates, task codes, and attachments.
- **SyncSpace AI Assistant:** Query across all user workspaces, projects, and tasks powered by Gemini.
- **Real-Time Updates:** Socket.IO integration for live collaboration.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, React Router, Socket.IO Client
- **Backend:** Node.js, Express, TypeScript, MongoDB (Mongoose), Passport (Google OAuth), Socket.IO, Google GenAI (Gemini)
- **Deployment:** Vercel (client), Render (backend), MongoDB Atlas (database)

## Project Structure

- `client/` — React + Vite frontend application (`vercel.json` configured for SPA routing)
- `backend/` — Express + TypeScript REST API, Socket.IO server, and Gemini AI service
