# Installation & Setup Guide

## Prerequisites
- **Node.js** 18+ (recommended 20+)
- **npm** 9+
- A **Firebase** project with Authentication (Email/Password and/or Google) and Cloud Firestore enabled.

## 1. Clone the Repository
```bash
git clone https://github.com/Rajdeep18-lab/campusflow.git
cd campusflow
```

## 2. Install Dependencies
```bash
npm install
```

## 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Firebase project credentials:
```bash
cp .env.example .env
```
(On Windows PowerShell: `Copy-Item .env.example .env`)

Required variables:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

## 4. Run Locally
```bash
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

## 5. Lint & Production Build
```bash
npm run lint
npm run build
```
The production bundle is output to `dist/`.

## 6. Deployment (Vercel)
CampusFlow is configured for Vercel SPA routing via `vercel.json` and `base: '/'` in `vite.config.js`. Pushing to `main` automatically triggers a Vercel deployment when connected to your Vercel project.
