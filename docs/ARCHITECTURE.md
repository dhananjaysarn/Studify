# Studify architecture

```mermaid
flowchart LR
  S[Student phone or laptop] --> V[Vercel: React + TypeScript]
  V -->|sign in| A[Supabase Auth]
  V -->|HTTPS + login token| R[Render: Django REST API]
  R --> P[(Supabase PostgreSQL)]
  R --> AI[AI providers with fallback]
  R -.optional.-> F[(File storage)]
  R -.optional.-> M[(MongoDB)]
```

1. The browser loads the React app from Vercel.
2. Supabase signs the student in; two-step verification is optional for students.
3. Django checks the token on every request and returns only that student's records.
4. If one AI provider fails, the next one is tried.
