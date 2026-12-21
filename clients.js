// ─────────────────────────────────────────────────────────────────────────
// VLANCE CLIENT ROSTER
// ─────────────────────────────────────────────────────────────────────────
// This is the ONE place client info lives. The homepage reads this list to
// build:
//   - the "Faces behind the numbers" client carousel (the scrollwheel)
//   - the hero "Trusted by N+ creators" rotating avatar badge
//   - the "Trusted by N+ creators" count (N is just this list's length —
//     add or remove a client below and the count updates itself)
//
// TO ADD A CLIENT: drop their photo in png/clients/, then add a new line
// below. TO REMOVE ONE: delete their line. No other file needs to change.
//
// Fields:
//   name    (required) shown on their card
//   photo   (required) path to their photo, relative to index.html
//   sameAs  (optional) the name of another entry that is the SAME PERSON (a second picture of them). The creator wall shows
//           each person once, so it skips any entry that has sameAs.
//   handle  (optional) shown under their name, e.g. "@handle" — leave out
//           if you don't have one yet
//   url     (optional) their profile link — leave out if you don't have one
//           yet; the card just won't be clickable until you add it
//   avatar  (optional) a different photo for the small "Trusted by N+
//           creators" circles (hero badge + contact section), kept in
//           png/clients/web/. Leave out to use `photo` there too.
// ─────────────────────────────────────────────────────────────────────────

window.VLANCE_CLIENTS = [
  { name: "Chico",     photo: "png/clients/web/chico pfp.webp", avatar: "png/clients/web/chico img2.webp",      handle: "@chicoguerraa",         url: "https://www.tiktok.com/@chicoguerraa?is_from_webapp=1&sender_device=pc" },
  { name: "Anna",      photo: "png/clients/web/anna pfp.webp",       handle: "@daynes_wife",           url: "https://www.tiktok.com/@daynes_wife?is_from_webapp=1&sender_device=pc" },
  { name: "Dayne",     photo: "png/clients/web/dayne pfp.webp", avatar: "png/clients/web/Dayne img2.webp",      handle: "@trendyshopdealz",       url: "https://www.tiktok.com/@trendyshopdealz?is_from_webapp=1&sender_device=pc" },
  { name: "Susan",     photo: "png/clients/web/Susan L.webp",        handle: "@susanluckhardt",        url: "https://www.tiktok.com/@susanluckhardt?is_from_webapp=1&sender_device=pc" },
  { name: "Maddie",    photo: "png/clients/web/Maddie M.webp", avatar: "png/clients/web/Maddie Miller img2.webp",       handle: "@maddieshomefinds",      url: "https://www.tiktok.com/@maddieshomefinds?is_from_webapp=1&sender_device=pc" },
  { name: "Cari",      photo: "png/clients/web/Cari C.webp",         handle: "@cari_chapman",          url: "https://www.tiktok.com/@cari_chapman?is_from_webapp=1&sender_device=pc" },
  { name: "Steffany",  photo: "png/clients/web/Steffany B.webp", avatar: "png/clients/web/Stefany Bell img2.webp",     handle: "@Steff__bell",           url: "https://www.tiktok.com/@steff__bell?is_from_webapp=1&sender_device=pc" },
  { name: "Amanda",    photo: "png/clients/web/Amanda R.webp", avatar: "png/clients/web/Amanda R img2.webp",       handle: "@BusyboymomAmanda",      url: "https://www.tiktok.com/@busyboymomamanda?is_from_webapp=1&sender_device=pc" },
  { name: "Leah",      photo: "png/clients/web/Leah M.webp", avatar: "png/clients/web/Leah M img2.webp",         handle: "@Leah_runhideandread",   url: "https://www.tiktok.com/@leah_runhideandread?is_from_webapp=1&sender_device=pc" },
  { name: "Andrew",    photo: "png/clients/web/Andrew K.webp",       handle: "@Norman_Stevens",        url: "https://www.tiktok.com/@norman_stevens?is_from_webapp=1&sender_device=pc" },
  { name: "Taylor",    photo: "png/clients/web/Taylor G png.webp",   handle: "@Taylorgfinds",          url: "https://www.tiktok.com/@taylorgfinds?is_from_webapp=1&sender_device=pc" },
  { name: "Savannah",  photo: "png/clients/web/Savannah Irwin.webp", handle: "@savannahxraeee",        url: "https://www.tiktok.com/@savannahxraeee?is_from_webapp=1&sender_device=pc" },
  { name: "Maze",      photo: "png/clients/web/fern pfp.webp", handle: "@mazefern", url: "https://www.tiktok.com/@mazefern" },

  // Newest additions — names taken straight from their image filenames for
  // now; rename any of these whenever you have their real name/handle.
  { name: "Candylocs",         photo: "png/clients/web/candylocs.webp", handle: "@candylocs", url: "https://www.tiktok.com/@candylocs" },
  { name: "Courtney Sabot",    photo: "png/clients/web/Courtney Sabot.webp", handle: "@mamacourtsabot", url: "https://www.tiktok.com/@mamacourtsabot" },
  { name: "Daisydorn",         photo: "png/clients/web/daisydorn.webp", handle: "@daisydorn", url: "https://www.tiktok.com/@daisydorn" },
  { name: "Heidilynwhite",     photo: "png/clients/web/heidilynwhite.webp", handle: "@heidilynwhite", url: "https://www.tiktok.com/@heidilynwhite" },
  { name: "Kellzshopping",     photo: "png/clients/web/kellzshopping.webp", handle: "@kellzshopping", url: "https://www.tiktok.com/@kellzshopping" },
  { name: "Lis Beautytips",    photo: "png/clients/web/lis_beautytips.webp", handle: "@lis_beautytips", url: "https://www.tiktok.com/@lis_beautytips" },
  { name: "Nikki Brownlee",    photo: "png/clients/web/Nikki_brownlee.webp", handle: "@nikki_brownlee", url: "https://www.tiktok.com/@nikki_brownlee" },
  { name: "Sarahsaxton",       photo: "png/clients/web/sarahsaxton.webp", handle: "@sarahsaxton93", url: "https://www.tiktok.com/@sarahsaxton93" },
  { name: "Stephanie Jaleen",  photo: "png/clients/web/Stephanie_jaleen.webp", handle: "@stephanie_jaleen", url: "https://www.tiktok.com/@stephanie_jaleen" },
  { name: "Theamandasyoung",   photo: "png/clients/web/theamandasyoung.webp", handle: "@theamandasyoung", url: "https://www.tiktok.com/@theamandasyoung" },
  { name: "Thegloriadays",     photo: "png/clients/web/thegloriadays.webp", handle: "@thegloriadays", url: "https://www.tiktok.com/@thegloriadays" },
  { name: "Kelley Harris",     photo: "png/clients/web/kelley harris.webp", handle: "@kelleyjeanneharris", url: "https://www.tiktok.com/@kelleyjeanneharris" },
  { name: "Zara Bowen",        photo: "png/clients/web/zara bowen.webp",    handle: "@shopwithzara555",    url: "https://www.tiktok.com/@shopwithzara555" },
  { name: "Haley Jackson",     photo: "png/clients/web/haley jackson.webp", handle: "@ttshopwithhaley",    url: "https://www.tiktok.com/@ttshopwithhaley" },
  { name: "Olivia Amitrano",   photo: "png/clients/web/Olivia Amitrano.webp", handle: "@oliviaamitrano", url: "https://www.tiktok.com/@oliviaamitrano" },
  { name: "Organic Olivia",    sameAs: "Olivia Amitrano", photo: "png/clients/web/Organic Olivia.webp", handle: "@organic_olivia", url: "https://www.tiktok.com/@organic_olivia" },
  { name: "Maddies Mom Finds", photo: "png/clients/web/Maddies Mom Finds.webp", handle: "@maddiesmomfinds", url: "https://www.tiktok.com/@maddiesmomfinds" },
];
