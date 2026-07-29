# Publish on GitHub Pages (share link with class)

## 1. Create a GitHub repo

1. Go to https://github.com/new
2. Repository name: `physics-notice-board` (or any name)
3. Public → **Create repository**

## 2. Upload the app files

**Option A — GitHub website (easiest)**

1. Open the new repo
2. **Add file → Upload files**
3. Open your unzipped **`app`** folder
4. Drag **all files and folders inside `app`** (login.html, index.html, css, js, …)
   onto the page — not the outer `app` folder itself if you want:
   `https://USERNAME.github.io/physics-notice-board/login.html`
5. Commit

**Option B — put files in `/docs`**

Same upload, but into a folder named `docs`, then in Pages settings choose `/docs`.

## 3. Turn on GitHub Pages

1. Repo → **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: `main` → folder **`/ (root)`** (or `/docs` if you used docs)
4. Save
5. Wait 1–2 minutes

Your links will look like:

```
https://YOUR_USERNAME.github.io/physics-notice-board/
https://YOUR_USERNAME.github.io/physics-notice-board/login.html
```

## 4. Allow this domain in Google OAuth

1. [Google Cloud → Clients](https://console.cloud.google.com/auth/clients)
2. Open **Physics Board Web**
3. **Authorized JavaScript origins** → Add:

```
https://YOUR_USERNAME.github.io
```

4. Save (wait ~1 minute)

## 5. Publish OAuth app (no Test users needed)

1. Google Auth Platform → **Audience**
2. **Publish app** → status **In production**
3. Classmates can sign in with any Gmail (may see “unverified app” → Advanced → Continue)

## 6. Share with class

Send them:

```
https://YOUR_USERNAME.github.io/physics-notice-board/login.html
```

- Everyone = Student by default  
- Primary CR (permanent): `nawshad7787@gmail.com`  
- Add more CRs: login → Admin → Manage Users  

## Troubleshooting

| Problem | Fix |
|---------|-----|
| origin_mismatch | Add `https://YOUR_USERNAME.github.io` to JavaScript origins |
| 404 on site | Pages not enabled, or files not at repo root / wrong folder |
| Access blocked / Testing | Publish app to **In production** |
| Blank CSS | Upload `css/` and `js/` folders; keep same structure |
