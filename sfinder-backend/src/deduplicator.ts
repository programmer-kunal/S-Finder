import { VerifiedEntertainmentItem } from "./types";
import { stripWikipediaTitleSuffix } from "./wikipedia";

export class Deduplicator {
  /**
   * Normalizes a title by stripping disambiguation tags, collapsing dotted acronyms,
   * diacritics, punctuation, and case.
   * e.g. "Inception (film)" -> "inception"
   *      "K.G.F: Chapter 2" -> "kgf chapter 2"
   *      "Munna Bhai M.B.B.S." -> "munna bhai mbbs"
   *      "Amélie" -> "amelie"
   *      "Spider-Man: No Way Home" -> "spider man no way home"
   */
  static normalizeTitle(title: string): string {
    if (!title) return "";
    const stripped = stripWikipediaTitleSuffix(title);
    return stripped
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/(^|[^a-z0-9])([a-z](?:\.[a-z])+\.?)(?=$|[^a-z0-9])/g, (_m, prefix, acronym) =>
        `${prefix}${acronym.replace(/\./g, "")}`
      )
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Normalizes media type string to canonical "MOVIE" or "TV_SERIES".
   */
  static normalizeMediaType(mediaType: string): "MOVIE" | "TV_SERIES" {
    const lower = (mediaType || "").toLowerCase();
    if (lower === "movie" || lower === "movies" || lower === "film") {
      return "MOVIE";
    }
    return "TV_SERIES";
  }

  /**
   * Checks if two release years match within a +/- 1 year tolerance (for international festival/theatrical release differences).
   */
  static isYearMatchWithTolerance(year1?: number | null, year2?: number | null): boolean {
    if (!year1 || !year2) return true; // If one is unknown, permit match on title + mediaType
    return Math.abs(year1 - year2) <= 1;
  }

  /**
   * Merges multiple lists of verified items, deduplicating across sources while preserving
   * the prioritized order (e.g. High-confidence D1 items first, followed by live web discoveries).
   *
   * When duplicate items are detected:
   * - The earlier/higher-priority record is preserved as canonical.
   * - Missing fields on the canonical record (poster, rating, country, genres) are enriched from the duplicate.
   * - Weak/static match explanations are upgraded to richer descriptions.
   */
  static mergeAndDeduplicate(
    items: VerifiedEntertainmentItem[]
  ): VerifiedEntertainmentItem[] {
    const deduplicated: VerifiedEntertainmentItem[] = [];

    for (const current of items) {
      const currentNormTitle = this.normalizeTitle(current.title);
      if (!currentNormTitle) continue;

      const currentMediaType = this.normalizeMediaType(current.mediaType);
      const currentYear = current.releaseYear;

      // Check if an existing item in deduplicated matches this item
      const existingIndex = deduplicated.findIndex(existing => {
        const existingNormTitle = this.normalizeTitle(existing.title);
        if (existingNormTitle !== currentNormTitle) return false;

        const existingMediaType = this.normalizeMediaType(existing.mediaType);
        if (existingMediaType !== currentMediaType) return false;

        return this.isYearMatchWithTolerance(existing.releaseYear, currentYear);
      });

      if (existingIndex === -1) {
        // Unique item, append to result
        deduplicated.push({ ...current });
      } else {
        // Duplicate found! Enrich the existing canonical record with missing metadata from current
        const canonical = deduplicated[existingIndex];

        // 1. Enrich posterUrl if missing
        if (!canonical.posterUrl && current.posterUrl) {
          canonical.posterUrl = current.posterUrl;
        }

        // 2. Enrich rating if missing
        if ((canonical.rating === undefined || canonical.rating === null) && current.rating !== undefined && current.rating !== null) {
          canonical.rating = current.rating;
        }

        // 3. Enrich countryOfOrigin and countriesOfOrigin if missing
        if (!canonical.countryOfOrigin && current.countryOfOrigin) {
          canonical.countryOfOrigin = current.countryOfOrigin;
        }
        if ((!canonical.countriesOfOrigin || canonical.countriesOfOrigin.length === 0) && Array.isArray(current.countriesOfOrigin) && current.countriesOfOrigin.length > 0) {
          canonical.countriesOfOrigin = [...current.countriesOfOrigin];
        }

        // 4. Enrich releaseYear and originalTitle if missing
        if (!canonical.releaseYear && current.releaseYear) {
          canonical.releaseYear = current.releaseYear;
        }
        if (!canonical.originalTitle && current.originalTitle) {
          canonical.originalTitle = current.originalTitle;
        }

        // 5. Enrich synopsis if current has a significantly longer or better summary
        if ((!canonical.synopsis || canonical.synopsis.length < 30) && current.synopsis && current.synopsis.length > 30) {
          canonical.synopsis = current.synopsis;
        }

        // 6. Merge unique genres
        if (Array.isArray(current.genres) && current.genres.length > 0) {
          const combinedGenres = new Set(canonical.genres || []);
          for (const g of current.genres) {
            if (g && g !== "Entertainment") {
              combinedGenres.add(g);
            }
          }
          canonical.genres = Array.from(combinedGenres);
        }

        // 7. Upgrade match explanation if canonical is generic and current is specific
        const isCanonicalGeneric = 
          !canonical.matchExplanation ||
          canonical.matchExplanation.startsWith("Verified catalog record") ||
          canonical.matchExplanation.startsWith("Context match:") ||
          canonical.matchExplanation.startsWith("Direct title match");

        const isCurrentSpecific = 
          current.matchExplanation &&
          !current.matchExplanation.startsWith("Verified catalog record") &&
          !current.matchExplanation.startsWith("Context match:") &&
          !current.matchExplanation.startsWith("Direct title match");

        if (isCanonicalGeneric && isCurrentSpecific) {
          canonical.matchExplanation = current.matchExplanation;
        }
      }
    }

    return deduplicated;
  }
}
