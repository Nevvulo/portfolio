# Copy review

Every user-facing string written or changed in the 21 Nov 2026 polish pass, grouped by where it appears on the site. Line numbers are current as of that date.

- **Rewrite (mine)**: I wrote it. Replace with your own words.
- **Verify the facts**: wording aside, it states a title, date or number I inferred.
- **Yours (check only)**: your text, used as you gave it.
- **Unchanged**: listed only so the section reads complete.

## Homepage · consultancy story

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [consultancy.ts:16](constants/consultancy.ts#L16) | `annotation: "taking on new projects"` | Unchanged | Handwritten note above the headline (was already there). |
| [consultancy.ts:20](constants/consultancy.ts#L20) | `AI will get you halfway there,` | Yours (check only) | Your script, verbatim. |
| [consultancy.ts:21](constants/consultancy.ts#L21) | `I'll get you the rest of the way.` | Yours (check only) | Your script, verbatim. |
| [consultancy.ts:27](constants/consultancy.ts#L27) | `It's quicker than ever to put something on a screen.` | Yours (check only) | Your script, verbatim. |
| [consultancy.ts:30](constants/consultancy.ts#L30) | `gib me brand new website, make ` | Yours (check only) | Prompt box text (your script). The bold run is the next line. |
| [consultancy.ts:36](constants/consultancy.ts#L36) | `"What about security?"` | Yours (check only) | The three questions (your script), this line and the two after it. |
| [consultancy.ts:41](constants/consultancy.ts#L41) | `That's where I can help.` | Yours (check only) | Your script, verbatim. |
| [consultancy.ts:44](constants/consultancy.ts#L44) | `Shipping production-grade software for millions of users is exactly what I specialise in.` | Yours (check only) | Your script, with your later edit. |
| [consultancy.ts:47](constants/consultancy.ts#L47) | `Are you ready to take your idea to the next level?` | Yours (check only) | Your script (lead + "Let's have a chat." on the same line). |
| [PromptBox.tsx:88](components/home/consultancy/PromptBox.tsx#L88) | `smartest model` | Rewrite (mine) | Tiny label inside the fake chat box. |

## Homepage · company cards

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [consultancy.ts:55](constants/consultancy.ts#L55) | `clientsLabel: "shipped production software for"` | Unchanged | Handwritten label above the cards (was already there). |
| [consultancy.ts:60](constants/consultancy.ts#L60) | `role: "Software Engineer, Unloan"` | Verify the facts | I inferred this title. Check it, and "since 2024" on the next line. |
| [consultancy.ts:62](constants/consultancy.ts#L62) | `Building Australia's first fully digital home loan.` | Rewrite (mine) | One-line description of the Unloan role. |
| [consultancy.ts:67](constants/consultancy.ts#L67) | `role: "Mobile Software Engineer"` | Verify the facts | From your project data. Check the title and "2023 to 2024". |
| [consultancy.ts:69](constants/consultancy.ts#L69) | `School software used by thousands of schools in 5 countries.` | Rewrite (mine) |  |
| [consultancy.ts:74](constants/consultancy.ts#L74) | `role: "Founding Engineer"` | Verify the facts | Check the title and "2020 to 2023". |
| [consultancy.ts:76](constants/consultancy.ts#L76) | `A money app for 200,000 Aussies, acquired by Netwealth.` | Verify the facts | 200,000 comes from Flux's own tagline; your info page says 150,000 users. Pick one number. |

## Homepage · call to action

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [consultancy.ts:83](constants/consultancy.ts#L83) | `title: "Book a call"` | Rewrite (mine) | Left card: title, then "30 minutes with me, on video" and "free, no pitch deck needed" on the next two lines. |
| [consultancy.ts:88](constants/consultancy.ts#L88) | `title: "Send me the details"` | Rewrite (mine) | Right card: title, then "I'll reply within 2 business days" and "takes about 2 minutes". |
| [Consultancy.tsx:307](components/home/sections/Consultancy.tsx#L307) | `"book a call" : "send the details"` | Rewrite (mine) | The two tab labels once a path is chosen. |
| [Consultancy.tsx:379](components/home/sections/Consultancy.tsx#L379) | `book a call now` | Rewrite (mine) | Button shown after the form is sent. |

## Homepage · other sections

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [Explore.tsx:22](components/home/sections/Explore.tsx#L22) | `Articles, tutorials, videos and clips.` | Rewrite (mine) | Explore section intro. |
| [Work.tsx:37](components/home/sections/Work.tsx#L37) | `7+ years building for banks, schools and startups.` | Rewrite (mine) | Work section intro. |
| [Support.tsx:36](components/home/sections/Support.tsx#L36) | `A few dollars a month gets you perks and early access` | Rewrite (mine) | Support section intro. |
| [Support.tsx:16](components/home/sections/Support.tsx#L16) | `Vault access: downloads & resources` | Rewrite (mine) | Only the punctuation changed (was a hyphen). |

## Info page

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [Masthead.tsx:125](components/about/Masthead.tsx#L125) | `Engineer, producer, artist.` | Yours (check only) | Your description, verbatim. |
| [Masthead.tsx:135](components/about/Masthead.tsx#L135) | `taking on freelance projects` | Rewrite (mine) | New line under the description, next to "Melbourne, Australia". Links to the consultancy section. |
| [WhoIAm.tsx:29](components/about/WhoIAm.tsx#L29) | `I'm Blake, though most of the internet knows me as nevulo.` | Rewrite (mine) | Opening paragraph (2 sentences). Says "senior full-stack engineer with 7+ years". |
| [WhoIAm.tsx:34](components/about/WhoIAm.tsx#L34) | `Most recently I helped build` | Verify the facts | Career paragraph. I added the Compass year and "three years" at Flux; check tense (are you still at Unloan?) and durations. |
| [WhoIAm.tsx:44](components/about/WhoIAm.tsx#L44) | `Early days to acquisition, with` | Rewrite (mine) | Pull quote beside the career paragraph (150,000 users). |
| [WhoIAm.tsx:49](components/about/WhoIAm.tsx#L49) | `Outside the day job I run` | Rewrite (mine) | Nevulo Studios paragraph. |
| [WhatILike.tsx:13](components/about/WhatILike.tsx#L13) | `item: "making games"` | Rewrite (mine) | Was "game dev rabbit holes". |
| [WhatILike.tsx:17](components/about/WhatILike.tsx#L17) | `come say hi in my discord` | Rewrite (mine) | Was "my discord is full of legends" (that phrase is still used under "what i do"). |
| [WhatIDo.tsx:27](components/about/WhatIDo.tsx#L27) | `Side projects, tools and open-source work.` | Rewrite (mine) | The "projects" row. |
| [WhatIDo.tsx:28](components/about/WhatIDo.tsx#L28) | `label: "browse"` | Rewrite (mine) | Link labels: "browse" (projects) and "play" (games). |

## Projects and work

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [ProjectsPage.tsx:28](app/projects/ProjectsPage.tsx#L28) | `Games, bots, apps and open-source tools I build outside of work.` | Rewrite (mine) | Projects page intro. The same sentence is the panel intro on /work (app/work/WorkPage.tsx). |
| [WorkPage.tsx:370](app/work/WorkPage.tsx#L370) | `scroll through the years` | Rewrite (mine) | The one remaining hint on the timeline ("swipe through the years" on phones). |

## Explore

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [LearnIndex.tsx:321](app/learn/LearnIndex.tsx#L321) | `Articles, tutorials, videos and clips.` | Rewrite (mine) | Explore page intro. |
| [LearnIndex.tsx:352](app/learn/LearnIndex.tsx#L352) | `<SectionLabel id="learn-articles">latest</SectionLabel>` | Rewrite (mine) | Section label (was "articles", but the feed is mostly clips). |
| [SearchBar.tsx:16](components/learn/SearchBar.tsx#L16) | `placeholder = "search…"` | Rewrite (mine) | Search placeholder. |

## Consultancy terms page

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [index.tsx:37](pages/consultancy/index.tsx#L37) | `annotation="how freelance work goes"` | Rewrite (mine) | Was "psst, i freelance". |
| [index.tsx:38](pages/consultancy/index.tsx#L38) | `I take on a limited number of freelance and contract projects:` | Rewrite (mine) | Intro, lightly edited (em dash removed). |
| [index.tsx:84](pages/consultancy/index.tsx#L84) | `so there are no surprise costs.` | Rewrite (mine) | Sentence ending, edited. |
| [index.tsx:102](pages/consultancy/index.tsx#L102) | `I'm happy to sign an NDA where required.` | Rewrite (mine) | Edited. |
| [index.tsx:116](pages/consultancy/index.tsx#L116) | `These terms are a general summary` | Rewrite (mine) | Edited; I removed "This page will be expanded with full terms soon." |

## Credits

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [index.tsx:195](pages/credits/index.tsx#L195) | `lede="Thank you to everyone who supports what I make."` | Rewrite (mine) | Also used for the page's search/share descriptions. |

## Sign-in (while accounts are off)

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [client.tsx:66](src/lib/clerk-stub/client.tsx#L66) | `is paused` | Rewrite (mine) | Heading ("Sign in is paused") and the sentence under it. Goes away with the WorkOS migration. |

## Footer

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [Colophon.tsx:29](components/editorial/Colophon.tsx#L29) | `{ label: "credits", href: "/credits" }` | Rewrite (mine) | New small-print links on every page: credits, ai disclosure, privacy, terms. |

## Search and share text

| Where | Text | Status | Note |
| --- | --- | --- | --- |
| [page.tsx:13](app/learn/page.tsx#L13) | `Articles, tutorials, videos and clips from Blake (Nevulo)` | Rewrite (mine) | Explore page description for Google and link previews. |
| [page.tsx:8](app/projects/page.tsx#L8) | `Games, bots, apps and open-source tools built by Blake (Nevulo).` | Rewrite (mine) | Projects page description. |

## Copy I removed

- Info: the photo, its caption and margin note; the ledes under "what i do" and "what i like"; the marquee; the closing paragraph of "what i like"; the "that's a lot of servers" margin note.
- Homepage: the three stats; "only if you want to!" above the support title (also on /support); "side quests" above software & games.
- Projects: "things i make for fun". Games: "made with love (and physics)".
- Work: the second set of scroll hints.

## Not mine, but worth your eyes before launch

- `pages/privacy/index.tsx` still names Clerk, Convex and Vercel as services and says "Last updated: December 2024".
- Project descriptions come from the database (for example "A sophisticated bridge for all Nevulo services to securely and efficiently communicate"), so they are edited in the admin, not in code.
- `public/resume.pdf` was regenerated from `~/Downloads/Resume.pdf` with the phone number removed. It still shows your personal Gmail address in the header.
