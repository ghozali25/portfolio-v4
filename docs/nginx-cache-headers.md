# Nginx Cache Headers (hiddenlab.me, vps1)

Add to the `hiddenlab.me` server block on vps1 so hashed build assets are
cached for a year while `index.html` is always revalidated. This prevents
the stale-index blank-white incident (old cached `index.html` pointing at
deleted hashed JS).

```nginx
# Hashed Vite assets: immutable, cache 1 year
location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    try_files $uri =404;
}

# Entry point: never cache, always revalidate
location = /index.html {
    add_header Cache-Control "no-cache";
}

# SPA fallback (hash routing still works; unknown paths serve the app)
location / {
    try_files $uri $uri/ /index.html;
}
```

After editing: `sudo nginx -t && sudo systemctl reload nginx`, then purge
Cloudflare cache once.
