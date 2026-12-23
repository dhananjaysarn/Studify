# Loaded automatically by gunicorn when started inside backend/.
# Threads let other students keep working while one request waits for an AI answer.
worker_class = "gthread"
threads = 8
timeout = 90
