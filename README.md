# No Signal Trips

Website for Himalayan trips: public pages, traveller accounts and an admin area. Plain HTML, CSS and JavaScript, so there is nothing to build. Content, logins and photos live in Supabase.

| Page | Who it is for |
|---|---|
| `index.html`, `trip.html` | Everyone: search, trips, experiences, photos, enquiry form |
| `blog.html` | Everyone: posts written in Admin |
| `gatherings.html` | Everyone: No Signal Gatherings, a coming soon page |
| `account.html` | Travellers: sign up, log in, follow trips, saved trips, packing list, reviews |
| `admin.html` | The team: enquiries, trips, prices, photos, contact details |
| `terms.html`, `privacy.html`, `404.html` | Everyone |

## Run it on your computer

```
python -m http.server 3000
```

Run this in the project folder, then open http://localhost:3000. Opening `index.html` by double-clicking does not work, because browsers block the scripts.

## Make the first admin

1. In Supabase, open the project, then **Authentication > Users > Add user**. Enter your email and a strong password, and tick **Auto Confirm User**.
2. Open **SQL Editor** and run this with your own email:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

3. Log in at `admin.html`.

To remove an admin, delete their row from `public.admins`. Nobody can make themselves an admin from the website.

## Before travellers can sign up

- **Email sending.** Supabase's built-in email is only for testing and does not deliver to the public. Add your own SMTP service under **Authentication > Emails > SMTP Settings**. Then log in at `admin.html`, open **Website details** and tick **Let travellers create accounts**. Until then, sign-up is hidden and visitors send enquiries without an account.
- **Website address.** After hosting the site, set it under **Authentication > URL Configuration**: the Site URL, plus `https://your-address/account.html` under Redirect URLs.

## Put it on GitHub and online

1. Create an empty repository on GitHub and upload everything in this folder, including `.nojekyll`.
2. In the repository: **Settings > Pages > Deploy from a branch > main > / (root)**.

## Put it on Cloudflare

1. In Cloudflare, open **Workers & Pages > Create application** and import this GitHub repository. When GitHub asks, choose **Only select repositories** and pick only this one.
2. Leave the build command empty. `wrangler.jsonc` says which folder to serve, `.assetsignore` keeps the setup files off the website, and `_headers` adds security rules that GitHub Pages cannot.
3. Every upload to `main` then goes online by itself.

## Move to your own domain

1. In the repository: **Settings > Pages > Custom domain**. Enter the domain, add the DNS records GitHub shows at the place you bought it, then tick **Enforce HTTPS**.
2. Change the website address under **Authentication > URL Configuration** in Supabase.
3. Replace the old address in `index.html`, `trip.html`, `robots.txt` and `sitemap.xml`.

The key in `js/config.js` is the publishable key and is safe in a public repository. Never commit a `secret` or `service_role` key.

## Change content

Use `admin.html`. Photos are made smaller automatically before upload. Without a photo, a card shows a drawing. **Day plans** holds the 1 and 2 day plans for Kasol and Manali. Add a price there and the planner shows a total. Tick the **extras** each plan offers, such as a bonfire or live music; their names and prices are under **Experiences**. Tick **Main package** to show a plan in the Kasol or Manali section of the homepage, and use **Price by group size** to give it a price for 1, 2, 4 or 8 people; the text and the choices for **Make your own trip** are under **Destinations**. An experience with a photo gets its own scene to swipe to. Untick **Open for booking** to show a seasonal trek without letting people book it. The guide price and the group size that gets a guide free for one day are in **Website details**. The homepage opens with a video. Change or remove it in **Website details**; without a video, the opening photo shows. The two opening videos, `opening-wide` and `opening-tall`, are stock clips from Pexels (numbers 11800509 and 19956283), so never present them as your own trips. To change the full-screen photo at the top of the homepage, open Photos, edit the photo that has 1 in the opening photo box and choose a new picture. Use a wide one, 2,500 pixels or more.

**Group trips** holds trips with fixed dates. Add the dates, the last day to register and the number of places, and the trip appears at the top of the homepage, in the place bar and in a pop-up. People who register are listed under the trip in Admin only. Set someone to **Confirmed** to count them as booked, and type places booked by phone or WhatsApp in the trip itself. A trip leaves the website on the day after it starts. **Full itinerary** in a day plan takes one line per time, such as `Day 1, 9:00 am | What happens`.

To give one trip several dates, use **Add another date** on a group trip. Dates with the same **Full itinerary to link to** are shown together, on the homepage and on that trip's page.

In **Trips**, each line of **Day by day** can also hold the distance, where people sleep and the meals. **Same trip from another city** adds the Start from switch. The packing list and questions on every trip page are in **Website details**.

In **Website details**, the guide price is per day for the whole group, and the Delhi bus and cab prices are what the customer pays for the way there and back. Never put your own costs there, because the website can read them.

**Blog** holds the posts. A new post is a draft that only admins can read until **Show on the website** is ticked. The Blog link and the homepage section appear once a post is live.

`data/content.json` is a saved copy that the site shows if the database can't be reached. It does not update by itself, so refresh it after big price changes.

**No Signal Gatherings** (`gatherings.html`) is a future idea, so it has no dates, prices or booking. The four ideas are a list at the top of `js/gatherings.js`, and the look is in `css/gatherings.css`. People who ask to hear about it appear in Admin under **Enquiries** as "No Signal Gatherings: tell me when it opens".

## Traveller accounts

- **Saved trips** work without an account, on one device. After logging in they move to the account.
- **WhatsApp groups.** Paste the invite link under a group trip, or in an enquiry, in Admin. Only people you set to **Confirmed**, who were logged in when they registered, see it. The **community link** for everyone with an account is in **Website details**.
- **Countdown.** Fill in **First day of the trip** in an enquiry and set it to **Confirmed**.
- **Reviews.** A traveller can write one after you set the trip to **Completed**, or the day after a group trip ends. It goes on the website only when you press **Show** under **Reviews**.
- **Reminders** lists who to message today and writes the text. It never sends anything by itself. Offers go only to people who ticked the box in their account, once a week at most. If someone replies STOP, press **They asked to stop**.

## Keep it safe

- Turn on **Two-step login** at the top of `admin.html`. The database then refuses admin work without the code from your phone. If you lose the phone, delete the entry for your user in `auth.mfa_factors` in Supabase.
- Turn on two-step login for GitHub, Supabase, Cloudflare, the email service and the place you bought the domain too.

## Look after it

- New enquiries appear in `admin.html`. The site does not send an alert, so check it daily.
- Supabase's free plan pauses a project after about a week with no activity and keeps no backups. Use **Download as spreadsheet** under Enquiries regularly.

## Database

`supabase/migrations` has the full setup, in order. To create a second copy of the site, run all the files in a new Supabase project's SQL Editor and change `js/config.js`.

- Visitors read published content and can send enquiries, but cannot read them.
- Travellers read only their own profile, saved trips, enquiries, registrations and reviews.
- Only people listed in `public.admins` can change content, upload photos or read all enquiries.
- If you change the Supabase project, change its address in the `Content-Security-Policy` line of each page too.
- Visitors can register for a group trip but cannot read who else did. They see only the number of places booked.
- Registrations and enquiries are each limited to 5 an hour per phone number and 60 an hour in total.

## WhatsApp chat

The green button opens a short chat (`js/chat.js`) that asks for the place, kind of trip, people, dates and starting city, then writes a message the visitor can change. Nothing is saved or sent until they press send in WhatsApp. The places come from **Destinations** in Admin and the number from **Website details**.
