# «Вне шума» — vneshuma.ru

The live site is served from `site/`. Edit it, not the repository root. It is buildless HTML/CSS/JavaScript with public images and videos. `site/index.html` is the main page; `site/availability.json` controls the fleet calendar. No npm installation is required. Run `python3 -m http.server 8000 --directory site` for a preview.

## Publishing
- `main` is the publishing source. Every push/merge to `main` triggers GitHub Actions, validates the full site, updates the `production` ref and waits for the server to confirm the exact SHA at https://vneshuma.ru/deployment.json.
- Do not edit or push `production` manually. Do not bypass failed checks. Work on a task branch and merge when the requested change is ready.
- Validate with `python3 scripts/check_site.py site` and `find site -name '*.js' -type f -exec node --check {} \;`.
- The server polls the approved ref every minute. No MacBook, local credential, VPN, GitHub PAT or SSH password is needed for normal edits.
- `deploy/target.json` normally contains `{"revision":"latest"}`. For a requested rollback, read the live `deployment.json.previous`, put that full 40-character SHA in target.json, and commit it to main. To resume normal releases, set `latest` again in the same commit as the next ready changes.
- After a release, verify the Actions result and deployment.json SHA before claiming publication. An HTML/source edit alone is not a confirmed deployment.
- Server updater/systemd templates in `deploy/server/` are documentation. Editing them does not automatically change the server. Public GitHub code is NEVER executed as a server command.

## Content and behavior
- Keep site copy in Russian, concise and understandable. Preserve the existing typography and muted palette.
- Three Jimny variants: khaki, beige, grey; engine 0.7 L, no fender extensions. Do not invent specifications or testimonials.
- Beige/grey unavailable; khaki occupied 10–13 December 2026 and 6–8 January 2027 inclusive. Check availability.json and user updates before changing availability.
- Booking is an inquiry requiring confirmation, not instant reservation. No online payment.
- Prepayment 50% of vehicle rental only, remainder before handover. Deposit 10,000 RUB returned 10 days after vehicle return.
- Airport delivery 1,500 RUB one-way; city delivery 500 RUB. Extra equipment daily: pair of radios 500, hammock 300, SUP 1,000, wood samovar 200 RUB.
- Tent animation must move only the tent lid/fabric/ladder; keep the car roof/body fixed. Honour reduced motion. Do not reactivate Ayla campfire/walking scenes, including the removed crouching thumbnail with a small fire. Keep the standing contact character, greeting, cup animation, contact link and reduced-motion behavior.
- Never commit private server credentials, customer data, .env files, bot tokens, backups or private keys. Files in `site/` are public.
