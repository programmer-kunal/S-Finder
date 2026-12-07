package com.kunal.sfinder.data.remote.ai

import com.kunal.sfinder.domain.model.DiscoveryMode
import com.kunal.sfinder.domain.model.EntertainmentItem

/**
 * Optional resolved seed summary returned by POST /api/v1/similar.
 */
data class SimilarSeedInfo(
    val id: String,
    val title: String,
    val releaseYear: Int? = null,
    val mediaType: String = "MOVIE",
    val posterUrl: String? = null,
    val genres: List<String> = emptyList()
)

/**
 * Parsed payload returned by POST /api/v1/discover and POST /api/v1/similar.
 */
data class AiDiscoveryResponse(
    val mode: DiscoveryMode,
    val query: String,
    val resolvedCount: Int,
    val items: List<EntertainmentItem>,
    val disclaimer: String?,
    val fallbackUsed: Boolean,
    val totalCount: Int = items.size,
    val page: Int = 1,
    val limit: Int = 20,
    val hasMore: Boolean = false,
    val error: String? = null,
    val seed: SimilarSeedInfo? = null
)

/**
 * Parsed payload returned by GET /privacy.
 */
data class PrivacyNotice(
    val service: String,
    val aiProvider: String,
    val dataProcessingNotice: String,
    val catalogSource: String,
    val catalogAttribution: String
)
