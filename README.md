# Muscle OS website

The public website of Coach Anas Mo'men: https://anas-xi.github.io/muscle-os-website/

Everything in `website/` is published every night. This repository is public: paid books, client files and server code never go here. The books are in the server's locked storage and open in `website/pdf/viewer.html` with an access code.

## Menu, footer and trail

They are written into every page from one list, `checks/build_menu.py`. Never edit them in a page. To add a page or change the menu, edit that file, then run `python checks/build_menu.py` and `python checks/check_site.py`. The second one fails on a broken link, a page without a menu or way back, or a page nobody links to. `docs/site-map.md` lists every page.

## Publishing safety

Before each publish, `checks/check_public.py` looks for paid books, client records and server code. If it finds one, nothing is published. Run it before uploading: `python checks/check_public.py`

Copyright Anas Mo'men. All rights reserved.

## Change a photo

Photos are in `website/assets/photos/`. Replace a file with a new one of the **same name** and it changes everywhere.

| File | Where it shows | Best shape |
|---|---|---|
| `coach-deadlift.jpg` | Big photo at the top of the home page | Wide, you slightly right of centre, dark left side |
| `coach-front.jpg` | "About" on the home page | Tall, 4:5 |
| `coach-pose.jpg` | Product pages | Tall or square |
| `share.jpg` | The picture WhatsApp and Instagram show with a link | Exactly 1200 x 630 |

Keep each file under about 300 KB.

## Add a testimonial

There are none on the site now, on purpose. Only add real ones, and get the person's written yes first (the privacy page promises this).

Open `website/index.html`, find the line that starts with `<!-- TESTIMONIALS`, and paste this under it. Copy the `figure` line once for each person.

```html
<section class="band">
  <div class="wrap">
    <div class="band-head"><h2>What athletes say</h2></div>
    <div class="quotes">
      <figure><blockquote>Their words here.</blockquote><figcaption>First name<span>What changed, for example: +20 kg squat in 4 months</span></figcaption></figure>
    </div>
  </div>
</section>
```

## Colours

The site uses the same colours as the app. They are at the top of `website/assets/css/site.css` and in `website/assets/css/tokens.css` (keep `website/tools/css/tokens.css` the same as that one).
