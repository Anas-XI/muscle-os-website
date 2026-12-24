# Muscle OS website

The public website of Coach Anas Mo'men: https://anas-xi.github.io/muscle-os-website/

Everything in `website/` is published every night. This repository is public: paid books, client files and server code never go here. The books are in the server's locked storage and open in `website/pdf/viewer.html` with an access code.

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
