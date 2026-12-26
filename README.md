# Riya Sharma — Claw Portfolio
GitHub-ready export of your approved claw portfolio (26 December 2026). This revision matches your flat repository: images, fonts and audio live at the root alongside the code.

The homepage artwork, perspective-corrected labels, pickup, door animation, transition, other pages, fonts and ambient audio are included. No Codespaces, packages or build commands are needed. The approved live ChatGPT preview remains untouched.

## Before uploading — privacy check
The `01.webp` through `12.webp` files contains the portraits from your private preview. The resume is the already-redacted preview PDF. A public GitHub repository exposes every uploaded file, even files not shown on the site. Review each photo, resume and future project first. Remove images you do not want public (and their paths from the photos array in content.js); do not upload private contact information, identifiable school/hostel details or photos of other people without permission. You can use design artwork in the photo trail instead. If you want no trail, set `photos: []`. Deleting data later does not necessarily erase copies or Git history. Keep the ZIP private.

## 1. Upload the whole site
1. Extract the ZIP. Open its extracted folder.
2. Open your existing Riya-portfolio repository on GitHub and select its Code tab.
3. Select Add file > Upload files.
4. Drag all the extracted contents into the upload area together, including the images, fonts, audio and PDF. Do not drag the ZIP or an extra enclosing folder.
5. Check the file list: index.html, style.css, script.js, container-geometry.js and content.js should be at the root, with the images, fonts, audio and PDF beside them. Files with existing matching names are intended to be replaced by this version.
6. Enter a commit message (e.g. "Install approved claw portfolio"). Commit to main if available, or create a pull request and merge it if the repository requires that.
7. Settings > Pages > Build and deployment > Deploy from a branch > main > /(root) > Save. If already set, leave it as is. Wait for deployment and use Visit site. If your previous deployment is still visible, wait until the Pages workflow succeeds and refresh.

Useful docs:
- https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 2. Add a graphic-design project
1. In your GitHub repository, stay at the repository root.
2. Add file > Upload files. Upload a cover image, such as castroof.webp. Commit changes.
3. Go back to the root. Click content.js and the pencil (Edit).
4. Inside the projects array, replace a placeholder entry with your own. The following is an example — substitute your actual image filename and your actual public project URL:

```js
{ title: "Castroof Roofing", category: "Brand identity",
  image: "./castroof.webp",
  url: "https://www.behance.net/gallery/YOUR-PROJECT-ID/YOUR-PROJECT-TITLE" },
```

Use the project link, not just your profile link. Keep the quotes and punctuation. Do not leave the example URL in your portfolio.
5. Commit changes. The project gallery, rotating intro thumbnail and Explore interaction automatically use the new entry.

To add another, duplicate an entire entry and edit its values. To remove one, delete its entire entry, including the comma after it. The array can contain any number of projects.

## 3. Add a multimedia project
Upload the MP4 and optional poster into the repository root, then replace a films entry in content.js with the actual values, for example:

```js
{ title: "Motion Type", video: "./motion-type.mp4",
  poster: "./motion-type.webp" },
```

Use a compressed MP4 (H.264 video is a good choice). GitHub's browser upload limit is 25 MiB per file. For bigger clips, use a supported authorized direct MP4 URL or GitHub Desktop if within GitHub's ordinary file limit; you can also compress a preview. The existing full-screen player, mute/unmute and scroll behavior remain unchanged.

## 4. Update other content
- Contact menu: edit the four values in contact in content.js. Use professional links you want public; leave any unwanted link as "".
- Spotify and game: edit their URLs in content.js. The playlist's playback depends on Spotify and browser/player restrictions. The game depends on its Netlify site remaining available.
- Resume: replace resume.pdf with an approved public copy using the same filename. Review it before uploading.
- About trail: upload approved new photos into the repository root and edit the photos list in content.js. Removing the path also removes it from the trail; do not upload any unwanted photo at all.
- Main text: edit index.html.
- Style: edit the :root variables and font settings in style.css; the entrance contains baked artwork, so editing a colour or font variable does not recolour every graphic. Leave container-geometry.js and script.js intact if you want to preserve the approved animation.
- Save changes with Commit changes. Visitors cannot edit the public website. Only people granted repository editing permissions can change its source.

## Important
The project and motion cards are still placeholders until you add your real work. The contact menu and booking destination require your actual approved links. No fake appointments, fabricated projects or public editing mode are included.
