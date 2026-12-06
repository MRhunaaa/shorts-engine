# YouTube Shorts Recommendation System (2025-2026): Mechanics, Official Statements, Experiments, Myths

Research date: 2026-11-29. Labels used throughout:
- **[OFFICIAL]** = YouTube Help Center, YouTube blog, Creator Insider, YouTube Liaison (Rene Ritchie), Shorts product leads.
- **[ANALYST]** = data-backed third-party study (sample size noted where known).
- **[ANECDOTE/BLOG]** = creator lore, SEO/vendor blogs, unverified.
- **[OLDER]** = 2022-2024 material, still widely cited.

Method note: WebFetch to several hosts (outlierkit.com, vidiq.com) was blocked by the session's network allowlist, so most findings come from search-result summaries of the cited pages rather than full-page reads. Primary YouTube video transcripts (Creator Insider) could not be read directly. Treat precise wording as approximate; the URLs are the pages the summaries came from.

---

## 1. What YouTube officially says about how Shorts are ranked

### Takeaway
YouTube's official framing (mostly from the Aug 2023 Todd Sherman Creator Insider Q&A, plus Help Center) is: a Short is first shown to a small audience; the system widens or stops distribution based on whether people *choose to view* versus swipe away, how much of it they watch/rewatch, and satisfaction signals . Since 2025-2026 public "views" are an exposure/first-frame count and no longer a quality signal; the old metric lives on as **engaged views**, which is what monetization uses and what creators should benchmark with.

### Cited Findings
**Ranking signals**
- [OFFICIAL][OLDER, Aug 2023] Todd Sherman (then Shorts product lead), Creator Insider: "The audience is the algorithm"; a YouTube Shorts view is meant to reflect a deliberate act of watching (unlike platforms that count the first frame); he called "viewed vs swiped away" a useful metric. — [Search Engine Journal](https://www.searchenginejournal.com/youtube-explains-how-shorts-algorithm-works/494953/); [Creator Insider video](https://www.youtube.com/watch?v=n3jsYK_-aRU); [MediaPost](https://www.mediapost.com/publications/article/388588/youtube-shorts-product-lead-offers-insights-for-cr.html)
- [OFFICIAL][OLDER, 2023] Sherman reportedly said watch time is a proxy for value, and the system goes beyond it with "valued watch time" estimated from satisfaction surveys; YouTube's recommendation inputs include viewing behaviour, likes, dislikes, subscriptions, and feedback incl. surveys (note: this describes YouTube's recommender generally, not a Shorts-only system). — summarised by [trygoviral](https://trygoviral.com/youtube-shorts-algorithm) and [go-viral.app](https://www.go-viral.app/blog/youtube-shorts-algorithm-2026/) (secondary)
- [OFFICIAL] YouTube Help, Content tab analytics tips (Shorts): the "viewed vs swiped away" metric "highlights the percentage of times that viewers viewed your Shorts versus swiped away." — [YouTube Help 12942217](https://support.google.com/youtube/answer/12942217)
- [ANECDOTE/BLOG] A glossary attributes to YouTube a ranking order of: % who chose to view, average view duration, average percentage viewed, then likes and post-watch surveys. Secondary; no primary quote located. — [Clyper](https://www.clyper.io/glossary/swipe-away-rate)
- [OFFICIAL] YouTube publishes **no** official benchmarks for viewed-vs-swiped, retention, or any Shorts metric. — noted in [lilachbullock.com](https://www.lilachbullock.com/youtube-shorts-analytics/) / [bytecap](https://www.bytecap.io/research/youtube-shorts-retention-benchmarks)
- [OFFICIAL, reported] Rene Ritchie (YouTube Creator Liaison): YouTube "does not evaluate performance at the channel or creator level, but rather at the level of each individual video and topic" ("We look at video and topic"). Quote reproduced in secondary blogs; primary not verified. — [Panda Video](https://www.pandavideo.com/blog/shorts-and-long-form-videos-same-channel); [subscribr]

**View-counting changes (important for reading analytics)**
- [OFFICIAL] From **31 March 2025**, a Shorts view counts every time a Short starts to play or replay, with no minimum watch time. The previous metric (which required some seconds of watching) was kept as **"engaged views"** in Advanced Mode; YPP payouts and eligibility still use engaged views. YouTube advised using engaged views when comparing against pre-31-March content. — [TechCrunch]; [TubeFilter]; [Search Engine Journal]; [9to5Google]
- [OFFICIAL] From **24 August 2026**, public views across ALL formats (Shorts, long-form, podcasts, live) are counted from the first frame ("exposure-based model"); YPP earnings still based on engaged views and engaged watch hours. — [YouTube blog, Inside YouTube]; [TubeFilter]; [Creator Insider on X](https://x.com/YouTubeInsider/status/2089383040984469594); [Dexerto]
- [OFFICIAL] November 2026: YouTube adds estimated "co-views" (multiple people watching on a TV) to public view counts. — [Music Ally]
- [ANALYST/critique] First-frame views make "Views" closer to impressions and less informative about attention. — [Stream Charts]; [Digiday]

### Inferences
- Because public views are now near-impressions, the only meaningful performance numbers in Studio are **engaged views, viewed vs swiped away, average view duration / average % viewed, and per-viewer engagement**. A big public view count with low engaged-view ratio means the feed showed it but people did not commit.
- Likes/comments/shares/subscribes are officially part of "satisfaction", but YouTube has never published weights; all public material puts the choose-to-view and watch/rewatch behaviour first.

### Gaps
- No verified 2025-2026 official statement giving new Shorts-specific ranking detail beyond the 2023 Sherman Q&A; most "2026 algorithm" articles restate 2023 material.
- No official weighting of shares vs comments vs likes vs subscribes-from-Shorts.
- Could not read Creator Insider transcripts directly.

---

## 2. Test batches / seed audiences, second waves, new channels, cannibalisation, cadence & timing

### Takeaway
The "seed audience → expand in waves while response holds" model is officially rooted  and echoed in a Dec 2024 Creator Insider interview with Jenny Hoyos. There is no official explanation of "second waves" days/months later, but Shorts are not ranked by recency so resurfacing is normal. No primary YouTube source confirms that posting several Shorts within hours cannibalises them; posting-time effects appear small in large datasets.

### Cited Findings
- [OFFICIAL][OLDER, Aug 2023] Each Short is first shown to a small audience and widened or narrowed depending on watch vs swipe; Sherman described early views for a new creator as "exploratory". — [go-viral.app summary](https://www.go-viral.app/blog/youtube-shorts-algorithm-2026/); [SEJ](https://www.searchenginejournal.com/youtube-explains-how-shorts-algorithm-works/494953/)
- [OFFICIAL, secondary summary][OLDER, Dec 2024] Creator Insider interview with creator Jenny Hoyos: distribution tends to expand in waves while each new audience responds well and stops when the response drops. — [gyre.pro](https://gyre.pro/blog/the-youtube-algorithm-how-it-works-in-2026) (secondary)
- [ANECDOTE/BLOG] New channels: one source says a brand-new channel gets the exact same test as an established one; another claims YouTube boosts reach for new creators. Neither cites a primary source; they conflict in emphasis. — [vidIQ blog](https://vidiq.com/blog/post/youtube-shorts-algorithm/); [Fliki](https://fliki.ai/blog/youtube-shorts-algorithm)
- [ANECDOTE/BLOG] Shorts regularly shown from zero-subscriber creators to viewers matched by interest; "74% of Shorts views from non-subscribers"-type stats appear without primary citation (do not use). — [trygoviral](https://trygoviral.com/youtube-shorts-algorithm)
- [ANECDOTE/BLOG] Old Shorts resurfacing is attributed to: a topic trending/seasonality, the system reaching a new viewer cluster, channel growth , or a newer related Short performing well. No YouTube documentation. — [overseeros]; [miraflow]
- [OFFICIAL] Counting-method caveat: after 24 Aug 2026, new views on older videos are counted first-frame, so an old Short's count jump can partly be a measurement artefact. — [Dexerto]
- [OFFICIAL][OLDER, Aug 2023] "Is Shorts cannibalization a thing?" was listed among questions to the Shorts head in Rene's Top Five; YouTube was also testing bundling multiple recent uploads from one channel into a shelf in the subscription feed (answer text not retrieved). — [YouTube Blog, Rene's Top Five Aug 24 2023](https://blog.youtube/culture-and-trends/renes-top-five-august-24-2023-edition/)
- [ANECDOTE/BLOG] Clips from the same source posted close together may split early engagement; suggests ≤1-3 Shorts/day and spacing. Unverified recommendation. — [klydelabs](https://klydelabs.app/blog/how-many-clips-to-post-from-one-video)
- [OFFICIAL, reported, date unclear] Rene Ritchie on X: posting during "off hours" (e.g. early morning) may make the initial view boost slower. — [Search Engine Land](https://searchengineland.com/youtube-issues-guidance-on-when-to-post-content-for-maximum-reach-438774)
- [ANALYST] vidIQ large-dataset analysis (~40M videos): the exact upload hour barely moves 30-day views. Buffer (1.8M Shorts + long-form) and SocialPilot (301k videos) give conflicting "best times" (Buffer: Sunday ~10am for long-form; SocialPilot: weekdays 2-4pm local). — [vidIQ](https://vidiq.com/tr/blog/post/best-time-publish-video-youtube/); [Buffer](https://buffer.com/resources/best-time-to-post-on-youtube/); [SocialPilot](https://www.socialpilot.co/insights/best-time-to-post-on-youtube)

### Inferences
- A "second wave" days later is consistent with an interest-cluster model (the Short finds a new cluster that responds well) rather than a fixed timed re-test; nothing official describes a scheduled retest.
- Given per-video evaluation (Ritchie) and Shorts' feed not depending on subscriber notifications, cannibalisation between two different Shorts is likely small; the real risk is splitting the same topic/hook across near-duplicate Shorts that compete for the same viewer cluster. This is inference, not confirmed.
- For a Malaysian audience, posting when MY viewers are active mostly affects how fast the seed test completes, not the ceiling (inference from Ritchie's "slower initial boost" + vidIQ's 30-day finding).

### Gaps
- No official 2025-2026 statement on seed-batch size, test duration, or retest timing.
- No primary YouTube answer on multiple-Shorts-per-day cannibalisation.
- No official statement on special treatment of new small channels in 2025-2026.

---

## 3. Topic consistency, niche signals, language/country, titles, hashtags, related-video link

### Takeaway
Official signal: evaluation is per video and topic, and viewers are matched by interest/watch history. Hashtags and titles are minor discovery aids (hashtag pages, search). Language is inferred from viewer watch history, not location; there is no official documentation on Malay/Indonesian Shorts distribution. The Shorts "related video" link does not have evidence of hurting reach, but converts poorly.

### Cited Findings
- [OFFICIAL, reported] Ritchie: "We don't look at channel or creator for those sorts of things. We look at video and topic." — [subscribr] (secondary quote)
- [OFFICIAL, reported] Ritchie has said Shorts do not hurt long-form; treated as separate content types/audiences (quote not verified on primary). Contradicting claim: a blog cites a "peer-reviewed study of 250 large channels" finding a significant long-form view drop after starting Shorts (study not verified). — [Panda Video](https://www.pandavideo.com/blog/shorts-and-long-form-videos-same-channel); [ytgrowth](https://ytgrowth.io/blog/shorts-vs-long-form)
- [ANECDOTE/BLOG] Claims Shorts and long-form recommendation were fully "decoupled" in late 2025 — no primary YouTube confirmation found. — noted in [trygoviral](https://trygoviral.com/youtube-shorts-algorithm)
- [OFFICIAL, reported via vendor] Multi-language audio tracks work on Shorts; track defaults to the viewer's preferred language, inferred from watch history. A vendor says YouTube reported creators using multi-language audio got >25% of watch time from non-primary-language views (average; not verified against YouTube). — [videodubbing.com](https://videodubbing.com/blog/post/youtube-multi-language-audio-tracks-setup-guide-2026/); [vosko.ai](https://www.vosko.ai/blog/youtube-multi-language-audio/)
- [ANECDOTE/BLOG] Bahasa Malaysia and Bahasa Indonesia are related but distinct (vocabulary, spelling, pronunciation); vendors recommend separate dubs. Market-size claims: Malaysia ~27M+, Indonesia ~151M YouTube users (DataReportal via vendor; not Shorts-specific). — [videodubbing.com Indonesia guide](https://videodubbing.com/blog/post/indonesia-vietnam-video-dubbing-youtube-guide-2026/)
- [ANECDOTE/BLOG, citing docs] Up to three description hashtags show as clickable links above the Shorts title; YouTube does not say title hashtags rank higher; #Shorts is not required (Shorts are identified by aspect ratio/duration); a 60-hashtag cap (over which all are ignored) is widely repeated but not linked to an official page here. Hashtag pages offer a secondary discovery path. — [ContHunt](https://conthunt.app/blog/youtube-shorts-hashtags-title-vs-description); [miraflow](https://miraflow.ai/blog/youtube-shorts-hashtags-2026-do-they-still-matter); [Alan Spicer](https://alanspicer.com/youtube-shorts-optimization-titles-hashtags-descriptions/)
- [ANECDOTE/BLOG] Shorts titles truncate around 50-60 characters on mobile; an unsourced "keyword title = +30-50% views" claim circulates (treat as myth-level). — [hashtagtools](https://hashtagtools.io/blog/youtube-shorts-hashtags-title-vs-description-2026); [Alan Spicer](https://alanspicer.com/youtube-shorts-optimization-titles-hashtags-descriptions/)
- [ANALYST] Title-length study of 18,436 Shorts exists (overseeros) — details not retrieved. — [overseeros](https://www.overseeros.com/blog/best-youtube-shorts-title-length)
- [OFFICIAL][OLDER, Aug 2023] YouTube made links in Shorts descriptions/comments non-clickable to fight spam; the "related video" link was the replacement. — [TechCrunch](https://techcrunch.com/2023/08/10/youtube-is-disabling-links-on-shorts-to-cut-down-on-spam)
- [ANECDOTE/BLOG] Related-video link click-through often <1%; no evidence found that adding it reduces a Short's reach.  — [subscribr]; [hrefshare](https://hrefshare.com/blog/links-in-youtube-shorts-what-is-clickable/)

### Inferences
- "Niche" matters mainly through the viewer side: a Short is shown to viewers whose history matches its topic; a channel jumping topics does not get "penalised", but each Short must win its own cluster. A consistent topic helps by producing returning viewers and clearer viewer-cluster matches (inference).
- For Malay-language Shorts, the effective targeting is the language spoken/captioned and the viewers who watch Malay content; Indonesian viewers may receive it if their history overlaps, but no official data.

### Gaps
- No official documentation on how Shorts text (title/on-screen text/captions/speech) is used for topic understanding.
- No official or analyst data on Malaysia/Indonesia Shorts distribution or Malay vs Indonesian cross-exposure.
- No data on whether the related-video link changes a Short's own distribution.

---

## 4. Benchmarks for viewed vs swiped away / average % viewed; length in 2025-2026

### Takeaway
The widely quoted "70%+ viewed" benchmark originates from Paddy Galloway's April 2023 study : Shorts under 60% VVSA rarely performed; top performers typically 70-90%. It is not an official YouTube figure and predates the; very short (<15 s) Shorts slightly over-index in one 2026 dataset, while 3-minute Shorts (allowed since Oct 2024) perform roughly average.

### Cited Findings
- [ANALYST][OLDER, Apr 2023] Galloway & Chris Gileta: 33 channels, 5,400 Shorts, ~3.3B views. VVSA <60% rarely performed; best typically 70-90%. Shorts with AVD >50 s averaged 4.1M views ("Just making a long short isn't the goal, making a short that holds people for as long as possible is"). Long-form converts subscribers better per; [X post](https://x.com/PaddyG96/status/1646898363466481664); [Digital Information World](https://www.digitalinformationworld.com/2023/04/paddy-galloway-decoded-youtube-shorts.html)
- [ANALYST] Same study: most Shorts made were 20-40 s. — [X post](https://twitter.com/PaddyG96/status/1646898359808974851)
- [ANECDOTE/BLOG] "No YouTube source for a 70% viewed percentage"; treat bands as direction, not a pass mark, especially post-March-2025. — [Fliki](https://fliki.ai/blog/youtube-shorts-algorithm); [shortimize](https://www.shortimize.com/blog/youtube-shorts-retention-rate)
- [OFFICIAL] Shorts up to 3 minutes allowed since 15 Oct 2024 (previously 60 s). — [Wikipedia YouTube Shorts](https://en.wikipedia.org/wiki/YouTube_Shorts); [piktochart](https://piktochart.com/blog/how-long-youtube-shorts/)
- [ANALYST] Virlo 2026 data (10,827 Shorts): <15 s ≈1.08x views vs comparable Shorts; 30-60 s ≈0.96x; 90 s-3 min ≈1.04x; 30-90 s weakest; median Short 25 s. — [Virlo](https://virlo.ai/data/how-long-should-a-youtube-short-be)
- [ANALYST, method unclear] Inflow Network (5,400 Shorts): 50-60 s pulled ~22x more views than <10 s (likely reuses Galloway's sample size; treat cautiously). — via [yoloco](https://yoloco.io/blog/the-perfect-length-for-your-youtube-shorts-unlocking-maximum-engagement)
- [ANALYST, survey] Adobe Express (507 creators): 46% say <30 s best for views/shares; for subscriber growth 30-60 s and <30 s tie at 34%. — [Adobe](https://www.adobe.com/express/learn/blog/youtube-shorts-length-study); [ContentGrip](https://www.contentgrip.com/youtube-shorts-length-study/)

### Inferences
- Practical targets for a small channel (inferred, not official): engaged-view / viewed-vs-swiped ≥70% as a "this has legs" signal; <60% means the first 1-2 seconds failed. Average % viewed near or above 100% (loops) is common for very short Shorts, which is likely why <15 s over-indexes.
- Longer Shorts (45 s-3 min) win only if they hold attention; Galloway's AVD finding (absolute seconds held) suggests a long Short with strong retention can outperform, because it delivers more watch time per view.

### Gaps
- No 2025-2026 large-scale study of viewed-vs-swiped thresholds post view-count change.
- No official benchmark for average % viewed.
- Virlo and Inflow methodology not fully reviewed (fetch blocked).

---

## 5. Known penalties: reused/unoriginal, AI labelling, delete/re-upload, private-then-scheduled

### Takeaway
Real, official reach effects exist for re-uploaded/unoriginal Shorts (Oct 2026 change) and monetisation effects for mass-produced/repetitive content (July 2025 "inauthentic content" rename). AI disclosure labels officially do not reduce reach; *not* disclosing realistic synthetic content risks a forced label/enforcement. No source supports penalties or boosts from private-then-scheduled publishing; deleting and re-uploading is not banned but repeated duplicates can fall under spam/reused content rules.

### Cited Findings
- [OFFICIAL] **1 Oct 2026**: Shorts recommendation now ranks original Shorts higher; channels that mainly re-upload other creators' clips without meaningful changes get reduced distribution. Ritchie (Creator Insider + TeamYouTube community post): voiceovers that just describe the screen, minor technical edits, and template-based bulk changes do **not** make a borrowed clip original; a channel shifting to original work can have reach re-evaluated (no timeline); no dashboard notification of reduced reach; suggested sharing others' videos via the Posts tab instead. Shorts cut from a creator's own long-form were not addressed. — [PPC Land](https://ppc.land/re-uploaded-shorts-lose-reach-as-youtube-favours-original-clips/); [Android Headlines](https://www.androidheadlines.com/2026/10/youtube-cuts-reach-reuploaded-shorts-originality-push.html); [Social Media Strategies Summit](https://blog.socialmediastrategiessummit.com/october-2026-social-media-roundup/); [Binatec](https://www.binatecagency.com/blog/youtube-shorts-original-content-reposted-clips); [seorce](https://seorce.com/feed/youtube-shorts-original-content-update-reduces-reach-for-c8dafd05)
- [OFFICIAL] **15 July 2025**: YPP "repetitious content" renamed "inauthentic content", clarified to cover mass-produced/repetitive content (e.g. narrative stories with only superficial differences; slideshows with identical narration). YouTube called it a minor clarification; Ritchie said channels using AI remain eligible to monetise. Reused-content policy (commentary, clips, compilations, reactions) unchanged. This is a monetisation policy, not explicitly a reach penalty. — [Social Media Today](https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/); [AlternativeTo](https://alternativeto.net/news/2025/7/youtube-updates-its-policy-to-demonetize-inauthentic-mass-produced-ai-generated-content)
- [ANECDOTE/BLOG] July 2026: policy reportedly split into named categories (e.g. "Generic or Repetitive Content") with no underlying policy change. Not verified on primary page. — [ytzolo](https://ytzolo.com/blog/youtube-repetitive-content-policy-ai-slop-2026/)
- [OFFICIAL] Altered/synthetic disclosure: YouTube Help says disclosing won't limit a video's audience or affect monetisation eligibility; on Shorts the label appears as an overlay; YouTube may proactively apply a non-removable label if creators fail to disclose realistic altered content. — [YouTube Help 14328491](https://support.google.com/youtube/answer/14328491); [YouTube Help 15447836](https://support.google.com/youtube/answer/15447836?hl=en)
- [OFFICIAL] May 2026: YouTube blog "Improving AI labels for viewers and creators" — YouTube moving to auto-detect AI content and label it. — [YouTube Blog](https://blog.youtube/news-and-events/improving-ai-labels-viewers-creators/); [SEJ](https://searchenginejournal.com/youtube-now-auto-detects-ai-content-labels-it-for-viewers/576015/); [Quartz](https://qz.com/youtube-automatic-ai-detection-labels-videos-052726)
- [OFFICIAL][OLDER, Mar 2024] Ritchie: labels don't change how videos are recommended or monetised. — [Rene's Top Five Mar 21 2024](https://blog.youtube/culture-and-trends/renes-top-five-on-youtube-march-21-2024-edition/); [9to5Google](https://9to5google.com/2024/03/18/youtube-altered-content-disclosure/)
- [ANECDOTE/BLOG] Delete & re-upload: no rule says "do not re-upload your own video"; spam policy targets reposting without adding value; reused-content judged at channel level for YPP; spam enforcement starts with a warning, 3 strikes in 90 days = termination. — [Everpop](https://everpop.app/blog/can-you-repost-old-youtube-shorts)
- [OFFICIAL][OLDER, Oct 2024] YouTube acknowledged an issue incorrectly flagging channels for spam and removing them (shows automated spam systems misfire). — [TechCrunch](https://techcrunch.com/2024/10/04/youtube-apologizes-for-falsely-banning-channels-for-spam-canceling-subscriptions)
- [MYTH-check] No source found supporting any penalty or boost from uploading as private then scheduling/publishing.

### Inferences
- Viewer reaction to an AI label (e.g. more swipes) could indirectly lower a Short's performance even though the label itself is not a ranking input (inference, flagged by commentators).
- Re-uploading your own flopped Short is not a policy violation per se, but near-identical repeats risk the Oct 2026 originality demotion and spam/reused-content signals; re-cutting with a new hook is safer than straight re-uploads (inference).

### Gaps
- No official statement on whether deleting a Short affects the channel's future distribution.
- No official statement on private-then-scheduled uploads (treat as myth unless evidence emerges).
- No quantified size of the Oct 2026 originality demotion.
