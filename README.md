# Mineral collection

An app to keep a mineral collection, in English and Dutch (the online version also in Italian). There are two versions:

| | Online version | On-device version |
|---|---|---|
| Collection is kept | online, the same on computer and phone | on one device only |
| Login | yes, made by the manager | no |
| Source | `online/` (shares lists, fonts and icons with `src/`) | `src/` |
| Build | `python3 build_online.py` | `python3 build.py src docs` |
| Website folder | `docs/online/` | `docs/` |

The website is published with GitHub Pages: branch `main`, folder `/docs`.

This repository is public. Never add a collection, a backup file, the source workbook, the Supabase secret key or the database password to it.

## Setting up the online version (once)

1. In Supabase, open **SQL Editor**, paste all of `supabase-setup.sql` and press **Run**.
2. Under **Authentication**, in the sign-in settings, switch off **Allow new users to sign up**.
3. Put the project URL and the publishable key (`sb_publishable_…`) in `online/config.js`. Both may be public.
4. Run `python3 build_online.py` and publish.

## Managing collectors

- **New collector:** Authentication, Users, add a user with an email address and a first password, and confirm the address straight away. Send them the web address and the password; they can change it under Account.
- **Forgotten password:** Supabase only emails people in your own Supabase team, so set a new one in the SQL Editor:
  `update auth.users set encrypted_password = extensions.crypt('NEW-PASSWORD', extensions.gen_salt('bf')) where email = 'name@example.com';`
- **Collector leaves:** ask them to use "Delete my whole collection" under Account first, which also removes the photos. Then delete the user. Deleting the user removes the specimens too, but not the photos.
- **Backups:** each collector makes their own under Account. The free plan makes none.

## Changing the app

Change `online/`, build, and merge to `main`. Everyone gets the new version by itself: open pages reload when nothing is being filled in, checked when the app is opened or returned to, and every ten minutes.
