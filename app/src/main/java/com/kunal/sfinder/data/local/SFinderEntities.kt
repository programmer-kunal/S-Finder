package com.kunal.sfinder.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.domain.model.MediaType

private const val GENRE_SEPARATOR = "||"

@Entity(tableName = "watchlist_items")
data class WatchlistEntity(
    @PrimaryKey val id: String,
    val title: String,
    val originalTitle: String? = null,
    val releaseYear: Int? = null,
    val mediaType: String = MediaType.MOVIES.name,
    val posterUrl: String? = null,
    val synopsis: String = "",
    val genres: String = "",
    val rating: Double? = null,
    val matchExplanation: String? = null,
    val isWatched: Boolean = false,
    val addedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "recent_searches")
data class RecentSearchEntity(
    @PrimaryKey val normalizedQuery: String,
    val displayQuery: String,
    val timestamp: Long = System.currentTimeMillis()
)

fun serializeGenres(genres: List<String>): String {
    return genres.map { it.trim() }.filter { it.isNotEmpty() }.joinToString(GENRE_SEPARATOR)
}

fun deserializeGenres(serialized: String): List<String> {
    if (serialized.isBlank()) return emptyList()
    return serialized.split(GENRE_SEPARATOR).map { it.trim() }.filter { it.isNotEmpty() }
}

fun EntertainmentItem.toWatchlistEntity(
    isWatched: Boolean = false,
    addedAt: Long = System.currentTimeMillis()
): WatchlistEntity {
    return WatchlistEntity(
        id = id,
        title = title,
        originalTitle = originalTitle,
        releaseYear = releaseYear,
        mediaType = mediaType.name,
        posterUrl = posterUrl,
        synopsis = synopsis,
        genres = serializeGenres(genres),
        rating = rating,
        matchExplanation = matchExplanation,
        isWatched = isWatched,
        addedAt = addedAt
    )
}

fun WatchlistEntity.toEntertainmentItem(): EntertainmentItem {
    val parsedType = try {
        MediaType.valueOf(mediaType)
    } catch (_: Exception) {
        MediaType.fromDisplayName(mediaType)
    }
    return EntertainmentItem(
        id = id,
        title = title,
        originalTitle = originalTitle,
        releaseYear = releaseYear,
        mediaType = parsedType,
        genres = deserializeGenres(genres),
        rating = rating,
        synopsis = synopsis,
        posterUrl = posterUrl,
        matchExplanation = matchExplanation
    )
}
