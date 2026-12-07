-- S Finder Custom Curated Catalog Seed Script (Idempotent UPSERT)
-- Generated: 2026-12-07T15:42:58.416Z
-- Total curated records: 64
-- Triggers trg_catalog_ai and trg_catalog_au automatically maintain 1:1 FTS5 synchronization.

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kgf-chapter-1', 'CUSTOM', 'kgf-chapter-1', 'MOVIE', 'KGF: Chapter 1', 'ಕೆ.ಜಿ.ಎಫ್: ಚಾಪ್ಟರ್ 1',
  'kgf chapter 1', 2018, '["Action","Crime","Drama","Thriller"]', 'Action',
  '["India"]', 'India', 'In the 1970s, a fierce gangster named Rocky rises from poverty in Mumbai and infiltrates the brutal gold mines of Kolar Gold Fields to assassinate a ruthless overlord, sparking an explosive rebellion for the enslaved workers.', 8.2, 98000,
  98.5, 'https://upload.wikimedia.org/wikipedia/en/c/cc/K.G.F_Chapter_1_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'action explosive blockbuster underworld gangster rise to power gold mines revenge anti-hero masala dhamakedar',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kgf-chapter-2', 'CUSTOM', 'kgf-chapter-2', 'MOVIE', 'KGF: Chapter 2', 'ಕೆ.ಜಿ.ಎಫ್: ಚಾಪ್ಟರ್ 2',
  'kgf chapter 2', 2022, '["Action","Crime","Drama","Thriller"]', 'Action',
  '["India"]', 'India', 'Having seized control of the Kolar Gold Fields, Rocky becomes a messiah to the oppressed and a feared kingpin, defending his empire against a ruthless antagonist Adheera and political forces closing in from Delhi.', 8.3, 145000,
  99, 'https://upload.wikimedia.org/wikipedia/en/d/d0/K.G.F_Chapter_2.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'action explosive blockbuster sequel underworld empire gangster showdown high octane masala dhamakedar',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-rrr', 'CUSTOM', 'rrr', 'MOVIE', 'RRR', 'రౌద్రం రణం రుధిరం',
  'rrr', 2022, '["Action","Adventure","Drama","History"]', 'Action',
  '["India"]', 'India', 'Set in 1920s British-ruled India, two legendary revolutionaries—fearless tribal protector Bheem and conflicted imperial officer Raju—forge an intense brotherhood before clashing in an explosive fight for freedom.', 7.8, 170000,
  97.5, 'https://upload.wikimedia.org/wikipedia/en/d/d7/RRR_Poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'action explosive historical epic brotherhood rebellion revolution bromance high octane masala dhamakedar',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-baahubali-the-beginning', 'CUSTOM', 'baahubali-the-beginning', 'MOVIE', 'Baahubali: The Beginning', 'బాహుబలి: ది బిగినింగ్',
  'baahubali the beginning', 2015, '["Action","Adventure","Drama","Fantasy"]', 'Action',
  '["India"]', 'India', 'In ancient India, an adventurous young man raised in a village discovers his royal heritage as the rightful heir to the Mahishmati kingdom and vows to rescue his captive mother from a tyrannical ruler.', 8, 138000,
  96, 'https://upload.wikimedia.org/wikipedia/en/5/5f/Baahubali_The_Beginning_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'epic action fantasy royal kingdom warfare lost heir revenge blockbuster waterfall',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-baahubali-2-the-conclusion', 'CUSTOM', 'baahubali-2-the-conclusion', 'MOVIE', 'Baahubali 2: The Conclusion', 'బాహుబలి 2: ది కన్ క్లూజన్',
  'baahubali 2 the conclusion', 2017, '["Action","Adventure","Drama","Fantasy"]', 'Action',
  '["India"]', 'India', 'When Mahendra Baahubali learns why Kattappa betrayed and killed his noble father Amarendra Baahubali, he rallies an army to overthrow the usurper Bhallaladeva and reclaim the throne of Mahishmati.', 8.2, 112000,
  97, 'https://upload.wikimedia.org/wikipedia/en/9/93/Baahubali_2_The_Conclusion_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'epic action fantasy betrayal royal throne revenge sequel blockbuster cliffhanger resolved',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-vikram-2022', 'CUSTOM', 'vikram-2022', 'MOVIE', 'Vikram', 'விக்ரம்',
  'vikram', 2022, '["Action","Crime","Thriller"]', 'Action',
  '["India"]', 'India', 'A black-ops investigator tracks a masked vigilante squad executing corrupt officials and uncovering a massive drug syndicate led by a terrifying cartel boss, leading to an explosive multi-front showdown.', 8.3, 85000,
  96.5, 'https://upload.wikimedia.org/wikipedia/en/9/93/Vikram_2022_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'action thriller cartel undercover vigilante mystery twist revenge high octane dhamakedar',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kantara', 'CUSTOM', 'kantara', 'MOVIE', 'Kantāra', 'ಕಾಂತಾರ',
  'kantara', 2022, '["Action","Adventure","Drama","Thriller"]', 'Action',
  '["India"]', 'India', 'In a coastal Karnataka village, a fiery rebel clashes with a strict forest officer over ancestral forest land until greed, corruption, and ancient folklore spirits awaken a visceral supernatural reckoning.', 8.2, 105000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/8/84/Kantara_poster.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'folklore supernatural village conflict action thriller mysticism spiritual climax',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-3-idiots', 'CUSTOM', '3-idiots', 'MOVIE', '3 Idiots', '3 इडियट्स',
  '3 idiots', 2009, '["Comedy","Drama","Romance"]', 'Comedy',
  '["India"]', 'India', 'Two engineering friends embark on a heartfelt road trip to find their long-lost college companion Rancho, reminiscing about his rebellious genius, unforgettable pranks, friendship, and pursuit of passion over pressure.', 8.4, 440000,
  98, 'https://upload.wikimedia.org/wikipedia/en/d/df/3_idiots_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'college comedy friendship dosti inspirational feel-good emotional satire romance',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-tumbbad', 'CUSTOM', 'tumbbad', 'MOVIE', 'Tumbbad', 'तुम्बाड',
  'tumbbad', 2018, '["Horror","Fantasy","Drama","Mystery"]', 'Horror',
  '["India"]', 'India', 'Across generations in rain-soaked rural Maharashtra, a man becomes obsessed with an ancestral mansion hiding a cursed mythological treasure guarded by a terrifying fallen deity whose greed devours those who enter.', 8.2, 64000,
  94, 'https://upload.wikimedia.org/wikipedia/en/4/41/Tumbbad_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'folk horror atmospheric greed curse mythology dark fantasy suspense creepy',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-andhadhun', 'CUSTOM', 'andhadhun', 'MOVIE', 'Andhadhun', 'अंधाधुन',
  'andhadhun', 2018, '["Thriller","Crime","Mystery","Comedy"]', 'Thriller',
  '["India"]', 'India', 'A pianist pretending to be blind to sharpen his craft becomes entangled in a web of unexpected plot twists after unwittingly witnessing the murder of a retired film star in his apartment.', 8.2, 106000,
  95, 'https://upload.wikimedia.org/wikipedia/en/4/47/Andhadhun_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'black comedy thriller unexpected twists suspense murder mystery deception clever plot',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-drishyam-2015', 'CUSTOM', 'drishyam-2015', 'MOVIE', 'Drishyam', 'दृश्यम',
  'drishyam', 2015, '["Crime","Drama","Mystery","Thriller"]', 'Crime',
  '["India"]', 'India', 'When his family becomes involved in an accidental death involving the Inspector General''s son, a street-smart cable operator constructs an airtight alibi inspired by cinema to outsmart a relentless police investigation.', 8.2, 97000,
  94.5, 'https://upload.wikimedia.org/wikipedia/en/8/8a/Drishyam_2015_film.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'suspense thriller family protection cat and mouse investigation unexpected twist clever alibi',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-dangal', 'CUSTOM', 'dangal', 'MOVIE', 'Dangal', 'दंगल',
  'dangal', 2016, '["Drama","Sport","Action"]', 'Drama',
  '["India"]', 'India', 'Based on a true story, former wrestler Mahavir Singh Phogat defies societal prejudice in rural Haryana to rigorously train his daughters Geeta and Babita into world-champion gold medalists.', 8.3, 215000,
  96, 'https://upload.wikimedia.org/wikipedia/en/9/99/Dangal_Poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'inspirational sports drama wrestling family empowerment father daughters true story',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-zindagi-na-milegi-dobara', 'CUSTOM', 'zindagi-na-milegi-dobara', 'MOVIE', 'Zindagi Na Milegi Dobara', 'ज़िन्दगी ना मिलेगी दोबारा',
  'zindagi na milegi dobara', 2011, '["Comedy","Drama","Adventure","Romance"]', 'Comedy',
  '["India"]', 'India', 'Three childhood friends reunite for an unforgettable bachelor road trip across Spain where each chooses an extreme sport, forcing them to confront old grudges, fears, and what it means to live freely.', 8.2, 89000,
  94, 'https://upload.wikimedia.org/wikipedia/en/1/17/Zindagi_Na_Milegi_Dobara.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'road trip friendship dosti feel-good adventure romance self-discovery comedy',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-dilwale-dulhania-le-jayenge', 'CUSTOM', 'dilwale-dulhania-le-jayenge', 'MOVIE', 'Dilwale Dulhania Le Jayenge', 'दिलवाले दुल्हनिया ले जायेंगे',
  'dilwale dulhania le jayenge', 1995, '["Romance","Drama","Comedy","Musical"]', 'Romance',
  '["India"]', 'India', 'Raj and Simran fall deeply in love during a European train trip, only for Simran''s strict traditional father to arrange her marriage in Punjab—prompting Raj to win over her entire family with charm and iconic music.', 8, 78000,
  95, 'https://upload.wikimedia.org/wikipedia/en/8/80/Dilwale_Dulhania_Le_Jayenge_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', '90s bollywood iconic romance musical love pyar family drama classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-gangs-of-wasseypur', 'CUSTOM', 'gangs-of-wasseypur', 'MOVIE', 'Gangs of Wasseypur', 'गैंग्स ऑफ़ वासेपुर',
  'gangs of wasseypur', 2012, '["Action","Crime","Drama","Thriller"]', 'Action',
  '["India"]', 'India', 'Spanning three generations of blood feuds in the coal-mining town of Wasseypur, Sardar Khan wages a gritty, explosive, and darkly comic war of vengeance against ruthless local politician Ramadhir Singh.', 8.2, 105000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/6/6a/Gangs_of_Wasseypur_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'gangster crime saga revenge feud action explosive cult classic mafia dhamakedar',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-sholay', 'CUSTOM', 'sholay', 'MOVIE', 'Sholay', 'शोले',
  'sholay', 1975, '["Action","Adventure","Drama","Comedy"]', 'Action',
  '["India"]', 'India', 'A retired police officer hires two witty outlaws, Jai and Veeru, to capture the merciless bandit Gabbar Singh terrorizing the village of Ramgarh in India''s quintessential action-adventure masala classic.', 8.1, 60000,
  93, 'https://upload.wikimedia.org/wikipedia/en/5/52/Sholay-poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'friendship dosti revenge action classic dacoit masala explosive iconic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-hera-pheri', 'CUSTOM', 'hera-pheri', 'MOVIE', 'Hera Pheri', 'हेरा फेरी',
  'hera pheri', 2000, '["Comedy","Crime","Drama"]', 'Comedy',
  '["India"]', 'India', 'A quirky landlord Baburao and his two debt-ridden tenants Raju and Shyam stumble into a misdialed kidnapping ransom call and hatch a chaotic, hilarious scheme to get rich quick.', 8.2, 74000,
  93.5, 'https://upload.wikimedia.org/wikipedia/en/a/a5/Hera_Pheri_2000_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'cult comedy hilarious slapstick trio misunderstandings family funny',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-pushpa-the-rise', 'CUSTOM', 'pushpa-the-rise', 'MOVIE', 'Pushpa: The Rise', 'పుష్ప: ది రైజ్',
  'pushpa the rise', 2021, '["Action","Crime","Drama","Thriller"]', 'Action',
  '["India"]', 'India', 'A defiant daily-wage laborer rises relentlessly through the dangerous red sandalwood smuggling syndicate of Seshachalam forests, making bitter enemies of corrupt syndicates and a ruthless police officer.', 7.6, 84000,
  94, 'https://upload.wikimedia.org/wikipedia/en/7/75/Pushpa_-_The_Rise_%282021_film%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'action explosive smuggling underworld rise to power swagger masala dhamakedar',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-inception', 'CUSTOM', 'inception', 'MOVIE', 'Inception', NULL,
  'inception', 2010, '["Science-Fiction","Action","Thriller","Mystery"]', 'Science-Fiction',
  '["United States","United Kingdom"]', 'United States', 'A skilled thief who steals corporate secrets through shared dream-sharing technology is offered a chance to erase his criminal past by executing the impossible task of planting an idea—inception—deep inside a target''s subconscious.', 8.8, 2600000,
  99.5, 'https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'mind-bending sci-fi heist dreams subconscious puzzle unexpected twist thriller',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-interstellar', 'CUSTOM', 'interstellar', 'MOVIE', 'Interstellar', NULL,
  'interstellar', 2014, '["Science-Fiction","Adventure","Drama"]', 'Science-Fiction',
  '["United States","United Kingdom"]', 'United States', 'With Earth facing ecological collapse, former NASA pilot Cooper leaves his children behind to travel through a wormhole near Saturn across black holes and time dilation in search of a habitable new home for humanity.', 8.7, 2200000,
  99, 'https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'space exploration time dilation wormhole emotional father daughter mind-bending sci-fi',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-the-dark-knight', 'CUSTOM', 'the-dark-knight', 'MOVIE', 'The Dark Knight', NULL,
  'the dark knight', 2008, '["Action","Crime","Drama","Thriller"]', 'Action',
  '["United States","United Kingdom"]', 'United States', 'When the sadistic criminal mastermind known as the Joker unleashes anarchy across Gotham City, Batman must confront moral chaos, betrayal, and the limits of justice alongside District Attorney Harvey Dent.', 9, 2950000,
  99.8, 'https://upload.wikimedia.org/wikipedia/en/1/1c/The_Dark_Knight_%282008_film%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'superhero crime thriller vigilante chaos joker dark action masterpiece',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-parasite', 'CUSTOM', 'parasite', 'MOVIE', 'Parasite', '기생충',
  'parasite', 2019, '["Thriller","Drama","Comedy","Mystery"]', 'Thriller',
  '["South Korea"]', 'South Korea', 'Every member of the struggling Kim family cunningly infiltrates the luxurious household of the wealthy Park family as unrelated skilled tutors and staff—until a shocking basement secret triggers an explosive dark twist.', 8.5, 1010000,
  97.5, 'https://upload.wikimedia.org/wikipedia/en/5/53/Parasite_%282019_film%29.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'social satire dark comedy thriller class divide infiltration unexpected twist',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-oldboy-2003', 'CUSTOM', 'oldboy-2003', 'MOVIE', 'Oldboy', '올드보이',
  'oldboy', 2003, '["Thriller","Mystery","Action","Drama"]', 'Thriller',
  '["South Korea"]', 'South Korea', 'Inexplicably locked inside a private hotel-like cell for 15 years, Oh Dae-su is suddenly released with money and five days to uncover why he was imprisoned, leading to one of cinema''s most devastating plot twists.', 8.3, 660000,
  95, 'https://upload.wikimedia.org/wikipedia/en/6/67/Oldboykoreanposter.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'revenge mystery neo-noir psychological thriller shocking unexpected twist dark',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-dark-series', 'CUSTOM', 'dark-series', 'SERIES', 'Dark', 'Dark',
  'dark', 2017, '["Science-Fiction","Mystery","Thriller","Drama"]', 'Science-Fiction',
  '["Germany"]', 'Germany', 'When children vanish in the quiet German town of Winden, four estranged families uncover a labyrinthine time-travel conspiracy spanning multiple 33-year cycles, hidden caves, and mind-bending paradoxes.', 8.7, 465000,
  98, 'https://static.tvmaze.com/uploads/images/medium_portrait/504/1262352.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'time loop time travel cave mind-bending sci-fi thriller mystery paradox twists',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-attack-on-titan', 'CUSTOM', 'attack-on-titan', 'SERIES', 'Attack on Titan', '進撃の巨人',
  'attack on titan', 2013, '["Anime","Action","Drama","Fantasy","Mystery"]', 'Anime',
  '["Japan"]', 'Japan', 'After colossal man-eating Titans breach the outer wall and destroy his hometown, Eren Yeager joins the Scout Regiment with Mikasa and Armin, uncovering dark political secrets and earth-shattering twists about humanity''s survival.', 9.1, 560000,
  99, 'https://static.tvmaze.com/uploads/images/medium_portrait/632/1582290.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'anime action dark fantasy survival titans war mystery twists',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-death-note', 'CUSTOM', 'death-note', 'SERIES', 'Death Note', 'デスノート',
  'death note', 2006, '["Anime","Mystery","Thriller","Crime","Supernatural"]', 'Anime',
  '["Japan"]', 'Japan', 'A brilliant high school student discovers a supernatural notebook that kills anyone whose name is written inside, sparking a razor-sharp psychological cat-and-mouse thriller against enigmatic detective L.', 8.9, 410000,
  98, 'https://static.tvmaze.com/uploads/images/medium_portrait/385/964395.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'anime psychological thriller cat and mouse detective mind games supernatural crime',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-your-name', 'CUSTOM', 'your-name', 'MOVIE', 'Your Name', '君の名は。',
  'your name', 2016, '["Anime","Romance","Drama","Fantasy"]', 'Anime',
  '["Japan"]', 'Japan', 'A rural schoolgirl and a Tokyo boy mysteriously begin swapping bodies across time and space, building an emotional connection before racing against an impending comet disaster to find each other.', 8.4, 340000,
  96.5, 'https://upload.wikimedia.org/wikipedia/en/0/0b/Your_Name_poster.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'anime romance body swap time slip emotional fantasy heartfelt twist',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-spirited-away', 'CUSTOM', 'spirited-away', 'MOVIE', 'Spirited Away', '千と千尋の神隠し',
  'spirited away', 2001, '["Anime","Fantasy","Adventure","Family"]', 'Anime',
  '["Japan"]', 'Japan', 'During her family''s move to the suburbs, ten-year-old Chihiro wanders into a magical realm ruled by spirits and witches where her parents are turned into pigs, forcing her to work in a spirit bathhouse to save them.', 8.6, 880000,
  97.5, 'https://upload.wikimedia.org/wikipedia/en/d/db/Spirited_Away_Japanese_poster.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'anime ghibli fantasy coming of age magical world family adventure',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kuch-kuch-hota-hai', 'CUSTOM', 'kuch-kuch-hota-hai', 'MOVIE', 'Kuch Kuch Hota Hai', 'कुछ कुछ होता है',
  'kuch kuch hota hai', 1998, '["Romance","Drama","Comedy","Musical"]', 'Romance',
  '["India"]', 'India', 'Years after losing his college best friend and wife, Rahul''s young daughter follows her late mother''s letters to reunite her father with his tomboyish college sweetheart Anjali in this iconic 90s Bollywood musical romance.', 7.5, 57000,
  95, 'https://upload.wikimedia.org/wikipedia/en/0/07/Kuch_Kuch_Hota_Hai_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', '90s bollywood romantic love triangle friendship second chance iconic music emotional classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-dil-to-pagal-hai', 'CUSTOM', 'dil-to-pagal-hai', 'MOVIE', 'Dil To Pagal Hai', 'दिल तो पागल है',
  'dil to pagal hai', 1997, '["Romance","Musical","Drama","Comedy"]', 'Romance',
  '["India"]', 'India', 'Set inside a vibrant musical dance troupe, passionate choreographer Rahul falls for graceful dancer Pooja while his longtime partner Nisha silently harbors unrequited love for him.', 7, 28000,
  92.5, 'https://upload.wikimedia.org/wikipedia/en/9/9d/Dil_To_Pagal_Hai.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', '90s bollywood romantic musical dance love triangle iconic songs classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kabhi-khushi-kabhie-gham', 'CUSTOM', 'kabhi-khushi-kabhie-gham', 'MOVIE', 'Kabhi Khushi Kabhie Gham...', 'कभी ख़ुशी कभी ग़म',
  'kabhi khushi kabhie gham', 2001, '["Drama","Romance","Family","Musical"]', 'Drama',
  '["India"]', 'India', 'When the eldest son of a wealthy traditional Indian family marries for love against his proud father''s wishes, years of estrangement follow until his younger brother sets out to London to reunite the broken family.', 7.4, 55000,
  95, 'https://upload.wikimedia.org/wikipedia/en/4/4d/Kabhi_Khushi_Kabhie_Gham..._poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood family drama emotional romance musical estranged family reunion classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kal-ho-naa-ho', 'CUSTOM', 'kal-ho-naa-ho', 'MOVIE', 'Kal Ho Naa Ho', 'कल हो ना हो',
  'kal ho naa ho', 2003, '["Romance","Drama","Comedy","Musical"]', 'Romance',
  '["India"]', 'India', 'In New York City, terminally ill Aman transforms the troubled life of cynical Naina and helps her best friend Rohit win her heart while hiding his own deep love and heartbreaking secret.', 7.9, 77000,
  96, 'https://upload.wikimedia.org/wikipedia/en/a/aa/Kal_Ho_Naa_Ho_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood emotional romance bittersweet love sacrifice friendship iconic music tearjerker',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-munna-bhai-mbbs', 'CUSTOM', 'munna-bhai-mbbs', 'MOVIE', 'Munna Bhai M.B.B.S.', 'मुन्ना भाई एम.बी.बी.एस.',
  'munna bhai m b b s', 2003, '["Comedy","Drama","Romance"]', 'Comedy',
  '["India"]', 'India', 'A kind-hearted Mumbai underworld gangster enrolls in medical school to fulfill his father''s dream and wins over patients and doctors alike with warmth, humor, and his famous ''jadoo ki jhappi'' compassion.', 8.1, 91000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/8/84/Munna_Bhai_M.B.B.S._poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood comedy feel-good gangster medical college heartwarming cult classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-rang-de-basanti', 'CUSTOM', 'rang-de-basanti', 'MOVIE', 'Rang De Basanti', 'रंग दे बसंती',
  'rang de basanti', 2006, '["Drama","History","Crime"]', 'Drama',
  '["India"]', 'India', 'A British filmmaker casts carefree Delhi university students in a documentary on Indian freedom fighters, awakening a fierce political conscience when corruption claims the life of their close friend.', 8.1, 126000,
  96, 'https://upload.wikimedia.org/wikipedia/en/0/08/Rang_De_Basanti_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood youth awakening revolution friendship patriotism emotional music masterpiece',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-jab-we-met', 'CUSTOM', 'jab-we-met', 'MOVIE', 'Jab We Met', 'जब वी मेट',
  'jab we met', 2007, '["Romance","Comedy","Drama"]', 'Romance',
  '["India"]', 'India', 'Heartbroken industrialist Aditya boards a train aimlessly and meets bubbly, free-spirited Geet, sparking a chaotic cross-country journey that heals them both and blossoms into unforgettable romance.', 7.9, 58000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/9/9f/Jab_We_Met_Poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood rom-com romantic comedy train journey opposites attract feel-good classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-lagaan', 'CUSTOM', 'lagaan', 'MOVIE', 'Lagaan', 'लगान',
  'lagaan', 2001, '["Drama","Sport","History","Musical"]', 'Drama',
  '["India"]', 'India', 'In drought-stricken 1893 colonial India, courageous villager Bhuvan leads an underdog team of peasants to challenge arrogant British officers to a high-stakes cricket match to cancel crushing taxes.', 8.1, 123000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/b/b6/Lagaan.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood period drama cricket underdog victory colonial india epic musical',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-swades', 'CUSTOM', 'swades', 'MOVIE', 'Swades', 'स्वदेस',
  'swades', 2004, '["Drama","Adventure"]', 'Drama',
  '["India"]', 'India', 'Successful NASA engineer Mohan Bhargava returns to rural India to bring his beloved nanny home, only to rediscover his roots and engineer hydroelectric power for a struggling village.', 8.2, 99000,
  95, 'https://upload.wikimedia.org/wikipedia/en/8/85/Swades_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood heartfelt drama homecoming social change inspiring realistic masterpiece',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-om-shanti-om', 'CUSTOM', 'om-shanti-om', 'MOVIE', 'Om Shanti Om', 'ओम शांति ओम',
  'om shanti om', 2007, '["Romance","Comedy","Drama","Musical","Thriller"]', 'Romance',
  '["India"]', 'India', 'A 1970s junior film artist murdered alongside his secret superstar crush is reincarnated thirty years later as a famous actor who stages an elaborate cinematic plot to expose her killer.', 6.8, 47000,
  93, 'https://upload.wikimedia.org/wikipedia/en/4/41/Om_Shanti_Om.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood reincarnation masala romance thriller revenge 70s nostalgia music',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-chak-de-india', 'CUSTOM', 'chak-de-india', 'MOVIE', 'Chak De! India', 'चक दे! इंडिया',
  'chak de india', 2007, '["Sport","Drama"]', 'Sport',
  '["India"]', 'India', 'Disgraced former hockey captain Kabir Khan coaches a fractured Indian women''s national hockey team, forging bitter rivals into unified World Cup champions to redeem his name.', 8.1, 87000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/0/0c/Chak_De%21_India.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'bollywood sports drama hockey underdog teamwork coach redemption inspirational',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-96-tamil-2018', 'CUSTOM', '96-tamil-2018', 'MOVIE', '96', '96',
  '96', 2018, '["Romance","Drama"]', 'Romance',
  '["India"]', 'India', 'Twenty-two years after graduating, travel photographer Ram and his high school sweetheart Jaanu reunite for one poignant night in Chennai during a school reunion, reliving unspoken first love and nostalgia.', 8.5, 39000,
  95, 'https://thumb.wikimedia.org/wikipedia/en/thumb/c/c4/%2796_film_poster.jpg/330px-%2796_film_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail', 'S Finder Curated Collection (Wikipedia / Community)', 'tamil classic romantic drama first love reunion nostalgia bittersweet emotional',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-super-deluxe', 'CUSTOM', 'super-deluxe', 'MOVIE', 'Super Deluxe', 'சூப்பர் டீலக்ஸ்',
  'super deluxe', 2019, '["Drama","Thriller","Comedy","Crime"]', 'Drama',
  '["India"]', 'India', 'Over one surreal day in Chennai, four wildly intersecting stories—an unfaithful wife hiding a corpse, a trans woman returning to her family, a troubled priest, and teens encountering an alien secret—collide in dark comedy.', 8.2, 19000,
  92.5, 'https://upload.wikimedia.org/wikipedia/en/a/a1/Super_Deluxe_film_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'tamil hyperlink anthology dark comedy thriller unexpected twists philosophical',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-asuran', 'CUSTOM', 'asuran', 'MOVIE', 'Asuran', 'அசுரன்',
  'asuran', 2019, '["Action","Drama"]', 'Action',
  '["India"]', 'India', 'When his hot-headed son commits a desperate act against a ruthless landlord over land disputes, quiet farmer Sivasamy flees into the forest with his family, forced to unleash his ferocious hidden past.', 8.4, 34000,
  94.5, 'https://upload.wikimedia.org/wikipedia/en/7/78/Asuran_2019_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'tamil action drama revenge family protection hidden past intense gritty',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-rangasthalam', 'CUSTOM', 'rangasthalam', 'MOVIE', 'Rangasthalam', 'రంగస్థలం',
  'rangasthalam', 2018, '["Action","Drama","Thriller"]', 'Action',
  '["India"]', 'India', 'Set in a 1980s Andhra village ruled by a corrupt landlord for thirty years, carefree partially deaf mechanic Chitti Babu teams up with his idealistic brother to challenge tyranny, leading to a shattering twist.', 8.2, 28000,
  93.5, 'https://upload.wikimedia.org/wikipedia/en/5/5d/Rangasthalam.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'telugu action drama rural politics brotherhood revenge unexpected twist blockbuster',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-jersey-2019', 'CUSTOM', 'jersey-2019', 'MOVIE', 'Jersey', 'జెర్సీ',
  'jersey', 2019, '["Drama","Sport"]', 'Drama',
  '["India"]', 'India', 'A talented but failed cricketer in his mid-thirties risks everything to return to the pitch solely to afford a prized Indian team jersey for his young son''s birthday.', 8.5, 23000,
  94, 'https://upload.wikimedia.org/wikipedia/en/1/10/Jersey_2019_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'telugu sports drama cricket father son emotional comeback inspirational tearjerker',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-mahanati', 'CUSTOM', 'mahanati', 'MOVIE', 'Mahanati', 'మహానటి',
  'mahanati', 2018, '["Drama","History","Romance"]', 'Drama',
  '["India"]', 'India', 'An ambitious journalist pieces together the meteoric rise, golden-era stardom, turbulent marriage, and tragic decline of legendary South Indian actress Savitri.', 8.4, 16000,
  92.5, 'https://upload.wikimedia.org/wikipedia/en/1/1d/Mahanati_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'telugu biographical drama classic cinema tragedy romance inspiring',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-drishyam-malayalam-2013', 'CUSTOM', 'drishyam-malayalam-2013', 'MOVIE', 'Drishyam (Malayalam)', 'ദൃശ്യം',
  'drishyam malayalam', 2013, '["Crime","Drama","Mystery","Thriller"]', 'Crime',
  '["India"]', 'India', 'Georgekutty, a self-educated cable operator in Kerala, orchestrates a brilliant cinematic alibi to shield his terrified family when a sinister blackmailer disappears—outwitting the ruthless Inspector General.', 8.3, 44000,
  95.5, 'https://upload.wikimedia.org/wikipedia/en/9/9e/DrishyamMovie.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'malayalam thriller drama crime mystery suspense family protection clever alibi twist',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-kumbalangi-nights', 'CUSTOM', 'kumbalangi-nights', 'MOVIE', 'Kumbalangi Nights', 'കുമ്പളങ്ങി നൈറ്റ്സ്',
  'kumbalangi nights', 2019, '["Drama","Comedy","Romance","Thriller"]', 'Drama',
  '["India"]', 'India', 'Four estranged brothers living in a dysfunctional lakeside home in Kumbalangi slowly mend their bond through love and empathy while confronting a chilling, controlling brother-in-law.', 8.5, 28000,
  94.5, 'https://upload.wikimedia.org/wikipedia/en/9/98/Kumbalangi_Nights_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'malayalam slice of life drama brotherhood romance thriller realistic masterpiece',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-premam-2015', 'CUSTOM', 'premam-2015', 'MOVIE', 'Premam', 'പ്രേമം',
  'premam', 2015, '["Romance","Comedy","Drama"]', 'Romance',
  '["India"]', 'India', 'Following George across three stages of life—from awkward teenage crushes to college romance with beloved lecturer Malar and mature adulthood—this Malayalam cult hit captures love''s bittersweet surprises.', 8.3, 27000,
  94, 'https://upload.wikimedia.org/wikipedia/en/3/32/Premam_film_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'malayalam romantic comedy coming of age college first love nostalgic music',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-manichitrathazhu', 'CUSTOM', 'manichitrathazhu', 'MOVIE', 'Manichitrathazhu', 'മണിച്ചിത്രത്താഴ്',
  'manichitrathazhu', 1993, '["Horror","Mystery","Thriller","Comedy","Musical"]', 'Horror',
  '["India"]', 'India', 'When newlyweds unlock a forbidden chamber inside an ancestral Kerala mansion, eerie events unfold until an eccentric psychiatrist uncovers a gripping psychological and folklore mystery.', 8.7, 15000,
  94.5, 'https://upload.wikimedia.org/wikipedia/en/4/43/Manichitrathazhu.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'malayalam thriller psychological horror mystery folklore mansion split personality classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-crash-landing-on-you', 'CUSTOM', 'crash-landing-on-you', 'SERIES', 'Crash Landing on You', '사랑의 불시착',
  'crash landing on you', 2019, '["Romance","Drama","Comedy"]', 'Romance',
  '["South Korea"]', 'South Korea', 'After a freak paragliding storm sweeps South Korean heiress Yoon Se-ri across the DMZ into North Korea, upright army captain Ri Jeong-hyeok hides and protects her, igniting a deeply emotional forbidden romance.', 8.7, 52000,
  97.5, 'https://static.tvmaze.com/uploads/images/medium_portrait/235/588087.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'kdrama korean romance drama forbidden love forced proximity heartwarming emotional',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-goblin-kdrama', 'CUSTOM', 'goblin-kdrama', 'SERIES', 'Guardian: The Lonely and Great God', '도깨비',
  'guardian the lonely and great god', 2016, '["Fantasy","Romance","Drama","Comedy"]', 'Fantasy',
  '["South Korea"]', 'South Korea', 'Also known as Goblin, an immortal 939-year-old protector cursed to wander Earth seeks his fated human bride to end his eternity—only to fall deeply in love with cheerful high schooler Ji Eun-tak alongside a quirky Grim Reaper.', 8.6, 41000,
  97, 'https://static.tvmaze.com/uploads/images/medium_portrait/532/1330901.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'goblin kdrama korean romance drama fantasy supernatural bittersweet immortal love bromance',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-vincenzo-kdrama', 'CUSTOM', 'vincenzo-kdrama', 'SERIES', 'Vincenzo', '빈센조',
  'vincenzo', 2021, '["Crime","Drama","Comedy","Action","Thriller"]', 'Crime',
  '["South Korea"]', 'South Korea', 'A sharp-suited Korean-Italian mafia consigliere returns to Seoul to recover hidden gold beneath a quirky plaza and teams up with a fiery lawyer to unleash ruthless justice on a corrupt conglomerate.', 8.4, 31000,
  96, 'https://static.tvmaze.com/uploads/images/medium_portrait/481/1202670.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'kdrama korean mafia dark comedy anti-hero revenge thriller stylish',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-demon-slayer', 'CUSTOM', 'demon-slayer', 'SERIES', 'Demon Slayer: Kimetsu no Yaiba', '鬼滅の刃',
  'demon slayer kimetsu no yaiba', 2019, '["Anime","Action","Fantasy","Adventure"]', 'Anime',
  '["Japan"]', 'Japan', 'After demons slaughter his family and transform his younger sister Nezuko into a demon, compassionate Tanjiro Kamado joins the Demon Slayer Corps to find a cure and avenge his loved ones.', 8.6, 165000,
  98.5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ec/Kimetsu_no_Yaiba_logo.svg/330px-Kimetsu_no_Yaiba_logo.svg.png?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail', 'S Finder Curated Collection (Wikipedia / Community)', 'anime action fantasy swordsmanship sibling bond dark fantasy stunning animation',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-jujutsu-kaisen', 'CUSTOM', 'jujutsu-kaisen', 'SERIES', 'Jujutsu Kaisen', '呪術廻戦',
  'jujutsu kaisen', 2020, '["Anime","Action","Fantasy","Supernatural"]', 'Anime',
  '["Japan"]', 'Japan', 'High schooler Yuji Itadori swallows a cursed talisman to save his friends, becoming the host of the King of Curses and entering Tokyo Jujutsu High to fight terrifying supernatural threats.', 8.5, 145000,
  98, 'https://static.tvmaze.com/uploads/images/medium_portrait/608/1521905.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'anime action supernatural curses sorcery dark fantasy high octane fights',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-fullmetal-alchemist-brotherhood', 'CUSTOM', 'fullmetal-alchemist-brotherhood', 'SERIES', 'Fullmetal Alchemist: Brotherhood', '鋼の錬金術師',
  'fullmetal alchemist brotherhood', 2009, '["Anime","Action","Adventure","Fantasy","Drama"]', 'Anime',
  '["Japan"]', 'Japan', 'After a forbidden alchemy ritual costs Edward and Alphonse Elric their bodies, the two brothers search for the Philosopher''s Stone, uncovering a dark nationwide military conspiracy.', 9.1, 215000,
  98.5, 'https://static.tvmaze.com/uploads/images/medium_portrait/26/65437.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'anime action fantasy brotherhood conspiracy masterpiece emotional adventure',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-suzume', 'CUSTOM', 'suzume', 'MOVIE', 'Suzume', 'すずめの戸締まり',
  'suzume', 2022, '["Anime","Adventure","Fantasy","Drama","Romance"]', 'Anime',
  '["Japan"]', 'Japan', 'Teenager Suzume helps a mysterious young man transformed into a three-legged chair travel across Japan to lock supernatural doors unleashing devastating earthquakes before disaster strikes.', 7.6, 62000,
  95, 'https://upload.wikimedia.org/wikipedia/en/7/7f/Suzume_no_Tojimari_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'anime makoto shinkai fantasy road trip emotional healing adventure romance',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-the-shawshank-redemption', 'CUSTOM', 'the-shawshank-redemption', 'MOVIE', 'The Shawshank Redemption', NULL,
  'the shawshank redemption', 1994, '["Drama","Crime"]', 'Drama',
  '["United States"]', 'United States', 'Wrongfully convicted banker Andy Dufresne endures decades inside brutal Shawshank State Penitentiary, forging an unbreakable friendship with Red while quietly orchestrating an ingenious escape.', 9.3, 2980000,
  99.8, 'https://upload.wikimedia.org/wikipedia/en/8/81/ShawshankRedemptionMoviePoster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'prison escape friendship hope redemption drama masterpiece unexpected twist',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-pulp-fiction', 'CUSTOM', 'pulp-fiction', 'MOVIE', 'Pulp Fiction', NULL,
  'pulp fiction', 1994, '["Crime","Drama","Thriller"]', 'Crime',
  '["United States"]', 'United States', 'Quentin Tarantino weaves non-linear tales of two philosophical hitmen, a boxer on the run, a gangster''s enigmatic wife, and small-time diner robbers across Los Angeles'' criminal underworld.', 8.9, 2300000,
  98.5, 'https://upload.wikimedia.org/wikipedia/en/3/3b/Pulp_Fiction_%281994%29_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'non-linear neo-noir dark comedy crime cult classic dialogue',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-fight-club', 'CUSTOM', 'fight-club', 'MOVIE', 'Fight Club', NULL,
  'fight club', 1999, '["Drama","Thriller","Mystery"]', 'Drama',
  '["United States"]', 'United States', 'An insomniac office worker and charismatic soap maker Tyler Durden launch an underground fighting club that spirals into a subversive anti-capitalist movement hiding a mind-bending psychological twist.', 8.8, 2420000,
  98.5, 'https://upload.wikimedia.org/wikipedia/en/f/fc/Fight_Club_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'psychological thriller mind-bending unreliable narrator twist dark satire cult classic',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-whiplash-2014', 'CUSTOM', 'whiplash-2014', 'MOVIE', 'Whiplash', NULL,
  'whiplash', 2014, '["Drama","Music","Thriller"]', 'Drama',
  '["United States"]', 'United States', 'Ambitious young jazz drummer Andrew Neiman pushes himself to the brink of madness under the abusive, perfectionist mentorship of ruthless conservatory conductor Terence Fletcher.', 8.5, 1040000,
  97, 'https://upload.wikimedia.org/wikipedia/en/0/01/Whiplash_poster.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'obsession music psychological intensity mentor rivalry thrilling climax drama',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-knives-out', 'CUSTOM', 'knives-out', 'MOVIE', 'Knives Out', NULL,
  'knives out', 2019, '["Mystery","Comedy","Crime","Drama","Thriller"]', 'Mystery',
  '["United States"]', 'United States', 'When wealthy crime novelist Harlan Thrombey dies right after his 85th birthday, eccentric detective Benoit Blanc investigates his greedy, scheming family in a razor-sharp modern whodunit filled with twists.', 7.9, 810000,
  96.5, 'https://upload.wikimedia.org/wikipedia/en/1/1f/Knives_Out_poster.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail_unscaled', 'S Finder Curated Collection (Wikipedia / Community)', 'whodunit murder mystery detective ensemble comedy unexpected twists clever',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-stranger-things', 'CUSTOM', 'stranger-things', 'SERIES', 'Stranger Things', NULL,
  'stranger things', 2016, '["Science-Fiction","Horror","Drama","Mystery","Thriller"]', 'Science-Fiction',
  '["United States"]', 'United States', 'After a young boy vanishes in 1980s Hawkins, Indiana, his friends and a telekinetic girl named Eleven uncover secret government experiments, terrifying monsters, and an alternate dimension called the Upside Down.', 8.7, 1410000,
  99, 'https://static.tvmaze.com/uploads/images/medium_portrait/595/1489169.jpg', 'S Finder Curated Collection (Wikipedia / Community)', '80s nostalgia sci-fi supernatural mystery kids friendship monsters alternate dimension',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-breaking-bad', 'CUSTOM', 'breaking-bad', 'SERIES', 'Breaking Bad', NULL,
  'breaking bad', 2008, '["Crime","Drama","Thriller"]', 'Crime',
  '["United States"]', 'United States', 'Diagnosed with terminal cancer, underpaid high school chemistry teacher Walter White partners with former student Jesse Pinkman to cook crystal meth, spiraling into ruthless drug kingpin Heisenberg.', 9.5, 2250000,
  99.9, 'https://static.tvmaze.com/uploads/images/medium_portrait/501/1253519.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'crime drama anti-hero transformation cartel suspense intense thriller masterpiece',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;

INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  'custom-sherlock-series', 'CUSTOM', 'sherlock-series', 'SERIES', 'Sherlock', NULL,
  'sherlock', 2010, '["Mystery","Crime","Drama","Thriller"]', 'Mystery',
  '["United Kingdom"]', 'United Kingdom', 'In modern-day London, brilliant eccentric consulting detective Sherlock Holmes and army veteran Dr. John Watson solve baffling crimes while matching wits against criminal mastermind Jim Moriarty.', 9.1, 1030000,
  98, 'https://static.tvmaze.com/uploads/images/medium_portrait/171/428042.jpg', 'S Finder Curated Collection (Wikipedia / Community)', 'detective mystery crime genius deductions london whodunit thriller bromance',
  1796658178416, 1796658178416
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;
