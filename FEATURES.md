
## Live feeds and student background (latest update)
- Discover: "Live now" (jobs and internships, hackathons, open-source starter issues, trending projects, tech news, articles) plus the existing Directory (scholarships, schemes, courses).
- Learn: new "Live Feed" tab (live student doubts, new open-access research, free books, explainers, tutorials).
- Grow: "Live for you" section driven by the target role and the user's skills (openings, real-code practice, reads, projects, news).
- Every feed: search, topic/language, posted-within, source, sort, bookmarks, "NEW" markers, auto-refresh every 5 min, refresh on tab focus and reconnect, last copy cached for offline.
- All sources are free and need no API key (Remotive, Arbeitnow, Devpost, GitHub, DEV, Hacker News, OpenAlex, Open Library, Stack Exchange, Wikipedia).
- Live student background shows only on signed-in pages (dashboard, learn, AI brain, build, connect, grow, discover, career, profile); start pages stay clean. It respects the Reduced Motion setting.
- Not live: scholarships and government schemes have no free open API, so they stay a curated directory.
- Verified: `tsc -b` and `vite build` pass; GitHub queries tested live. Other sources could not be reached from the build sandbox, so open Discover once online to confirm.

## Connect: WhatsApp-style community + crystal glass
- Messenger: chat list (last message, time, unread count, @ badge when mentioned, online dot, mute), private 1-to-1 chats, study groups, Discover by subject, invite links (owner can reset the link).
- Chat: replies, reactions, edit own message, delete, pin, search, "Load older messages", date separators, typing indicator, code blocks (triple backticks), links, @mention suggestions, paste/drag files and images (max 5 MB), sound + tab-title badge + browser notification (muted chats stay quiet).
- Safety: report a chat message (reason, moderator review); Moderation tab for moderators (chat, posts, comments, material); e-mail lookups are rate-limited and the "add member" answer is the same whether or not the account exists; avatars are drawn on-device (no name sent to third parties); study-call rooms use unguessable names.
- Student extras: polls, free Jitsi study calls, scheduled sessions (I'm in, Add to Google Calendar), focus timer, Q&A board with Mark solved, Files and Links shelf, study-material exchange.
- Accessibility: message list is a log, new messages are announced, bubbles are keyboard focusable and show actions on focus, icon buttons are labelled.
- Instant delivery: if Supabase is configured, chats use a Supabase Realtime ping per chat (polling slows to a safety net). Without Supabase it polls every 3 seconds.
- Crystal glass: cards, headers, modals and inputs on signed-in pages and About/Contact/Reviews (`.crystal` in index.css). All pages were checked in a browser. Home and sign-in keep their own look.
- Backend: `python manage.py migrate` (0003 chat upgrade, 0004 message reports). Tests: `python manage.py test connect`.
- Several server processes: set `REDIS_URL` (and `pip install redis`) so typing indicators and rate limits are shared.
- Voice notes: tap the mic, record up to 4 minutes, send. Audio is checked on the server (real audio bytes only) and only downloaded when someone presses play.
- Chat files and voice notes are stored in private storage (`backend/private_media`, never a public URL), with only a small record in the database. Deleting a message deletes its file. Older files saved inside the database still download. For S3-compatible storage set `CHAT_FILES_BUCKET` (and AWS keys) and `pip install django-storages boto3`.
- Back up or mount a persistent disk for `backend/private_media` when you deploy.
- Group moderators: the owner can make members moderators (they can pin, delete messages and remove regular members). Group pictures: owner or moderators upload one; it is cropped to a square and stored privately. Mute is saved on the server.
- Alerts when Studify is closed: browsers that opt in get a notification for new messages while they are offline and the chat is not muted. Needs `python manage.py generate_vapid` and the keys in the environment; off until then. Not tested against a real browser push service.
- Hosting: see DEPLOY.md (GitHub Pages for the site, Render for the API). The site supports being served from `/repo-name/`.
- Still open: GIFs (every GIF service needs an API key).
