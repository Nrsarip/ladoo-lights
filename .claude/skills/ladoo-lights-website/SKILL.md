---
name: ladoo-lights-website
description: Rules and tools for managing the Ladoo and Lights website (ladooandlights.com). Use for any request about this site, such as adding, removing, reordering, cropping, rotating or watermarking photos, changing the homepage slideshow or gallery, editing wording, services, FAQ, event or livestream pages, checking how the site looks, undoing a change, or publishing. Also use when someone just shares event photos.
---

# Managing the Ladoo and Lights website

Ladoo and Lights designs decor for South Asian weddings and events. **The photos sell the business**, so they come first in every decision.

The people asking are usually the owners, not programmers. Talk about photos and pages, not files, branches or commits. Use short, plain sentences. Do the technical steps yourself. Ask one small group of questions at a time, and recommend an answer.

## Every request, in this order

1. **Get the latest version.** `git status`, then `git pull --ff-only` on `main`. If there are unpublished changes you did not make, say what they are and ask before touching them.
2. **Make the change** using the rules below.
3. **Check it.** Run `photos.py check`, start the preview (`.claude/launch.json`, server `ladoo-lights`, or `ladoo-lights-python` if Node is not installed), and look at the changed page at computer and phone width.
4. **Show it and ask to publish.** Send a picture of the result and ask: "Shall I put this on the live website?" Never publish without a yes to that specific change.
5. **Publish and confirm** (see Publishing).

## Adding photos

Photo tool, run from the repository:

```
python3 .claude/skills/ladoo-lights-website/scripts/photos.py look|prep|add|list|move|edit|remove|sheet|check|stamp
```

**1. Get the actual files.** Ask for the folder or the attached files. A picture visible only in the chat cannot be put on the website. Ask for originals from the phone or photographer: photos saved from WhatsApp, Instagram or as thumbnails are too small. In Photos on a Mac, that is File > Export > Export Unmodified Original.

**2. Look at every photo.** Run `look` and open the contact sheet. View close candidates individually at full size. For each photo decide:

- **Top quality:** the decor is the clear subject, complete, in focus, evenly lit and level, with nothing distracting. Rich color and a full mandap, stage or floral piece beat close-ups of small details.
- **Fine for the gallery:** good work, ordinary photo.
- **Leave out, and say why:** blurry, very dark, nearly the same as another photo, unfinished setup, or clutter (ladders, bins, cords, vans) that cropping cannot remove.
- **Not allowed:** screenshots, stock photos, and pictures from Pinterest, Instagram or another decorator. If you see app buttons, another company's name or a studio product shot, ask whether this is really their own work.

**3. Ask where they should go**, unless they already said. Always ask when a photo is top quality. Name the photo and recommend a place:

> Photo 3, the gold mandap, is excellent and large enough for the homepage. I'd make it the first slide and put it at the top of the gallery. Is that right, or would you like it somewhere else?

Ask in the same message, only if you cannot tell:
- What kind of event was it? (sets the category)
- Are there recognizable guests or children? If so, do they agree to be on the website?
- If another company's photographer took it, do they allow it to be used?

If they say "just put them up", follow the default order below and tell them what went where.

**4. Prepare each photo** with `prep`. One command does all of this:

- **Rotates** phone photos upright. If one is still sideways use `--rotate 90`. Straighten a visible tilt with a small angle such as `--rotate 2`.
- **Crops** with `--crop LEFT,TOP,RIGHT,BOTTOM`, the percent to trim from each side. Crop empty ceiling, floor, clutter and strangers at the edges. Never cut off part of the decoration, and keep enough room at the bottom right for the watermark. Leave a well-framed photo alone.
- **Compresses** to 1600 px and at most 500 KB. Homepage slides and banners use `--folder assets/hero --max 2400 --max-kb 700`.
- **Watermarks** "Ladoo and Lights" at the bottom right. Every photo gets one. Use `--no-watermark` only when the photo already has it.
- Removes hidden data such as the GPS location of a client's home.

Open the preview it prints. Check that it is upright and level, the decor is whole, and the watermark can be read. Redo it with `--overwrite` if not.

Do not retouch: no adding or removing decorations, no changing faces, no AI-made images. The photos must show real work.

Never enlarge a small photo. Never commit the originals: the repository is public.

**5. Place it** with `add`:

- `--at 1` is the top. **The best photos go at the top unless they say otherwise.** Use `sheet` to compare new photos with the current top 12. A new photo goes above only the photos it beats. An ordinary photo goes after the best ones (about position 13), not at the top just because it is new.
- Do not put near-identical photos, or many from one event, next to each other. Mix mandaps, stages, florals and details.
- `--category`: every photo needs at least one, and can have several. Go by what the photo shows, and ask if you cannot tell. These are the choices in the gallery's "Browse by" menu:
  - `weddings`: mandaps, couple seating, aisles, receptions
  - `home-functions`: decor inside or at the door of a house
  - `pujas`: deities, altars, lamps
  - `stages-and-backdrops`: any stage or photo backdrop
  - `garlands`: garlands shown on their own
  - `tables-and-welcome`: centerpieces, gift and food tables, carts, signs, venue entrances
  - `outdoor-events`, `cultural-events` (dance, music, community), `birthdays-and-graduations`
  - The owners can add, rename and remove categories in the photo manager, so check the current list first. It is the `gallery-categories` line in `gallery.html`, in menu order, and everything else reads it from there. Keep it plain ASCII.
- `--alt`: say what is in the photo in one plain sentence, under about 125 characters, such as "Gold pillar mandap with a red and white rose canopy". It is read aloud to blind visitors and used by Google. No names of clients.

## Homepage, banners and other pages

- **Slideshow** (`index.html`, `.slide`): exactly 5 slides unless asked. When adding one, ask which to replace and recommend the weakest. Update the preload link in `<head>` if the first slide changes. Only the first slide uses `src`; the rest use `data-src`. Keep "N of 5" labels right.
- The see-through text box covers the **left** of slides and banners on computers, so choose photos with the subject in the center or right. `site.css` has `.slide--NAME img` and `.banner--NAME > img` rules that shift a photo.
- Slides and banners need landscape photos at least 2000 px wide. If a favorite is smaller, ask for the original.
- **Recent Masterpieces** (`#featured-photos`): 12 photos. `w2 h2` tiles are the largest and need 1000 px or more.
- Do not use the same photo as the main image on two pages.
- **Instagram:** the homepage shows the @ladooandlightsevents feed by itself, so new posts need no website change.
- `event.html` is reached from printed QR codes, so never rename or delete it. Change it only when asked, and confirm names, dates and addresses letter by letter.

## Design and wording

- Clean, luxurious, professional. White space, sharp corners, red `#c40f0f`, thin gold lines, Manrope font. Use the classes already in `site.css`.
- Frosted glass only for text on top of a photo. No gradients.
- No em dashes, emojis or salesy filler. Do not change existing wording unless asked. Say "soon", never a promised reply time.
- Never invent facts, prices, reviews, client names or event counts. Ask.
- Pages other than `gallery.html` are edited directly. There is no build step.
- Edit `site.css` and `site.js`, never the copies in the `v` folder. Then run `photos.py stamp`, which makes a copy with a new name and points every page to it, and commit the `v` folder too. Without this the web host keeps giving visitors old files and the site looks broken.

## Do not break

- **Inquiry form:** keep the Formspree address, the field names (`name`, `email`, `event_type`, `event_date`, `message`, `_gotcha`) and `data-form`.
- **gallery.html:** keep the `AUTOGALLERY` comments, `id="autoGalleryGrid"` and plain ASCII text. Use the photo tool instead of editing cards by hand.
- `CNAME`, `admin.html`, `upload.html`, `holder.html`: leave alone unless asked.
- **Photo manager** (`upload.html`): the family adds, crops, tags, reorders and removes gallery photos here, and changes the photos on the homepage and other pages. It publishes straight to `main` with messages that start with `Photos: `, so pull before every change. It finds photo spots with the selectors in its `PAGES` list and expects one gallery card per photo, so after changing the layout of a page, open it in practice mode (`upload.html?practice`, or any local preview) and check the Website tab. It is one self-contained file, with no use of `site.css` or `site.js`. Setup steps are in `UPLOAD_SETUP.md`.
- **Privacy:** Google Analytics loads only after the visitor agrees. The owner chose to load the Instagram feed for everyone, and the cookie notice and `privacy.html` say so. If either changes, update both and rename `CONSENT_KEY` in `site.js` so visitors see the new notice. Anything else new that loads from another company needs the same treatment and a line in `privacy.html`.
- **Accessibility:** every photo has a description, text contrast is at least 4.5:1, everything works by keyboard, and motion stops for people who ask for reduced motion.
- Never put passwords, tokens, client contact details or private addresses in the repository. Everything in it is public.

## Publishing

Pushing to `main` updates the live website in a minute or two. For this repository, commit directly to `main` after the owner says yes.

1. Stage only the files you changed, by name. Never `git add -A`.
2. Commit with a plain message, such as "Add 6 photos from December haldi".
3. `git pull --ff-only`, then `git push`. Never force push.
4. If this session is not allowed to push to `main`, push a branch, open a pull request, and give the owner the link with "press Merge to publish".
5. If the push fails because GitHub is not signed in, ask the owner to open the GitHub Desktop app, choose **ladoo-lights**, and press **Push origin**. Never ask for a password or token in chat.
6. Wait about 90 seconds and open the changed page on ladooandlights.com **once**. Do not check many pages or photos in a row: the host blocks computers that make a burst of requests, and the site then looks down on that computer for a while.
7. Tell them it is live, with the link. Say to refresh if they see the old version.

## Undo

Use `git revert` for the change, show the result, and publish it the same way. Never rewrite history. Removing a photo from the gallery keeps the file unless they ask for it to be deleted. Always confirm before deleting, and before removing more than one photo.

## When to stop and ask

Check with the person who runs the GitHub account before changing the domain, the form address, analytics, the legal pages, the overall design, or anything this guide says not to break.
