# Crowntrack website

A static website: plain HTML, one stylesheet and one small script. It needs no server software.

## Publish
Upload the contents of this `website/` folder (everything except `src/`) to the web root of crowntrack.co.ke,
for example `public_html` in cPanel. The page names match the old site (`fuel-monitoring.html`, `contact.html` and so on),
so existing links and Google results keep working.

The old site's `resources.html` page has no replacement yet. Keep the old file on the server, or remove the links to it.

## Edit
All text lives in `src/build.js`: contact details at the top, then services, products, clients, FAQ and the pages.
After editing, rebuild the pages (needs Node.js):

```bash
node website/src/build.js
```

## Quote form
The site has no server, so the quote form opens the visitor's email app with the request filled in,
addressed to info@crowntrack.co.ke. To receive form submissions directly instead, connect the form to a
form service (for example Formspree or your host's form mailer) in `assets/site.js`.
