package com.kunal.sfinder.data.repository

import com.kunal.sfinder.data.local.RecentSearchEntity
import com.kunal.sfinder.data.local.WatchlistEntity
import com.kunal.sfinder.data.local.toEntertainmentItem
import com.kunal.sfinder.data.local.toWatchlistEntity
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.domain.model.MediaType
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

private class InMemoryWatchlistStore : WatchlistStore {
    private val map = linkedMapOf<String, WatchlistEntity>()
    private val state = MutableStateFlow<List<WatchlistEntity>>(emptyList())

    private fun emitAll() {
        state.value = map.values.sortedByDescending { it.addedAt }
    }

    override fun observeAll(): Flow<List<WatchlistEntity>> = state

    override fun observeSavedIds(): Flow<List<String>> = state.map { list -> list.map { it.id } }

    override fun observeToWatchCount(): Flow<Int> = state.map { list -> list.count { !it.isWatched } }

    override suspend fun getById(id: String): WatchlistEntity? = map[id]

    override suspend fun upsert(entity: WatchlistEntity) {
        map[entity.id] = entity
        emitAll()
    }

    override suspend fun toggleWatched(id: String) {
        val existing = map[id] ?: return
        map[id] = existing.copy(isWatched = !existing.isWatched)
        emitAll()
    }

    override suspend fun deleteById(id: String) {
        map.remove(id)
        emitAll()
    }
}

private class InMemoryRecentSearchStore : RecentSearchStore {
    private val map = linkedMapOf<String, RecentSearchEntity>()
    private val state = MutableStateFlow<List<RecentSearchEntity>>(emptyList())

    private fun emitAll() {
        state.value = map.values.sortedByDescending { it.timestamp }
    }

    override fun observeRecent(limit: Int): Flow<List<RecentSearchEntity>> =
        state.map { it.take(limit) }

    override suspend fun upsert(entity: RecentSearchEntity) {
        map[entity.normalizedQuery] = entity
        emitAll()
    }

    override suspend fun deleteByKey(normalizedQuery: String) {
        map.remove(normalizedQuery)
        emitAll()
    }

    override suspend fun clearAll() {
        map.clear()
        emitAll()
    }

    override suspend fun trimToLimit(maxCount: Int) {
        val kept = map.values.sortedByDescending { it.timestamp }.take(maxCount)
        map.clear()
        kept.forEach { map[it.normalizedQuery] = it }
        emitAll()
    }
}

class LocalLibraryRepositoryTest {

    private fun sampleItem(id: String = "custom-inception", title: String = "Inception") = EntertainmentItem(
        id = id,
        title = title,
        originalTitle = title,
        releaseYear = 2010,
        mediaType = MediaType.MOVIES,
        genres = listOf("Science-Fiction", "Action", "Thriller"),
        rating = 8.8,
        synopsis = "A thief enters shared dreams.",
        posterUrl = "https://example.com/inception.jpg",
        matchExplanation = "Mind-bending heist inside dreams."
    )

    @Test
    fun toggleSave_savesAndUnsavesReactivelyAndUpdatesToWatchCount() = runBlocking {
        var now = 1000L
        val repo = LocalLibraryRepository(
            watchlistStore = InMemoryWatchlistStore(),
            recentSearchStore = InMemoryRecentSearchStore(),
            clockMs = { ++now }
        )

        val item = sampleItem()
        assertTrue(repo.toggleSave(item))
        assertEquals(setOf("custom-inception"), repo.observeSavedIds().first())
        assertEquals(1, repo.observeToWatchCount().first())
        assertEquals(1, repo.observeWatchlist().first().size)

        // Tapping again removes it cleanly
        assertFalse(repo.toggleSave(item))
        assertTrue(repo.observeSavedIds().first().isEmpty())
        assertEquals(0, repo.observeToWatchCount().first())
        assertTrue(repo.observeWatchlist().first().isEmpty())
    }

    @Test
    fun toggleWatched_flipsFlagAndUpdatesToWatchCountWithoutRemoving() = runBlocking {
        var now = 2000L
        val repo = LocalLibraryRepository(
            watchlistStore = InMemoryWatchlistStore(),
            recentSearchStore = InMemoryRecentSearchStore(),
            clockMs = { ++now }
        )

        val item1 = sampleItem("id-1", "Inception")
        val item2 = sampleItem("id-2", "Dark").copy(mediaType = MediaType.TV_SERIES)
        repo.toggleSave(item1)
        repo.toggleSave(item2)
        assertEquals(2, repo.observeToWatchCount().first())

        repo.toggleWatched("id-1")
        assertEquals(1, repo.observeToWatchCount().first())
        val saved = repo.observeWatchlist().first()
        assertTrue(saved.first { it.id == "id-1" }.isWatched)
        assertFalse(saved.first { it.id == "id-2" }.isWatched)

        // Toggle back to To Watch
        repo.toggleWatched("id-1")
        assertEquals(2, repo.observeToWatchCount().first())

        // Direct remove
        repo.remove("id-2")
        assertEquals(1, repo.observeToWatchCount().first())
        assertEquals(listOf("id-1"), repo.observeWatchlist().first().map { it.id })
    }

    @Test
    fun recordSearch_deduplicatesCaseInsensitivelyCapsAtLimitAndSupportsDeleteClear() = runBlocking {
        var now = 100L
        val repo = LocalLibraryRepository(
            watchlistStore = InMemoryWatchlistStore(),
            recentSearchStore = InMemoryRecentSearchStore(),
            maxRecentSearches = 10,
            clockMs = { now += 10; now }
        )

        // Blank query is ignored
        repo.recordSearch("   ")
        assertTrue(repo.observeRecentSearches().first().isEmpty())

        // Duplicate normalized queries update instead of duplicating
        repo.recordSearch("Inception")
        repo.recordSearch("  INCEPTION ")
        val afterDup = repo.observeRecentSearches().first()
        assertEquals(1, afterDup.size)
        assertEquals("INCEPTION", afterDup.first().displayQuery)

        // Record 11 distinct queries -> capped at 10 most recent
        for (i in 1..11) {
            repo.recordSearch("Query $i")
        }
        val capped = repo.observeRecentSearches().first()
        assertEquals(10, capped.size)
        assertEquals("Query 11", capped.first().displayQuery)
        assertFalse(capped.any { it.normalizedQuery == "inception" })

        // Delete one
        repo.deleteSearch("Query 11")
        assertFalse(repo.observeRecentSearches().first().any { it.displayQuery == "Query 11" })

        // Clear all
        repo.clearRecentSearches()
        assertTrue(repo.observeRecentSearches().first().isEmpty())
    }

    @Test
    fun watchlistEntity_roundTripPreservesAllDomainFields() {
        val original = sampleItem("custom-kgf", "KGF: Chapter 1").copy(
            mediaType = MediaType.MOVIES,
            genres = listOf("Action", "Crime", "Drama")
        )
        val entity = original.toWatchlistEntity(isWatched = true, addedAt = 5555L)
        assertTrue(entity.isWatched)
        assertEquals(5555L, entity.addedAt)

        val restored = entity.toEntertainmentItem()
        assertEquals(original.id, restored.id)
        assertEquals(original.title, restored.title)
        assertEquals(original.releaseYear, restored.releaseYear)
        assertEquals(original.mediaType, restored.mediaType)
        assertEquals(original.genres, restored.genres)
        assertEquals(original.rating, restored.rating)
        assertEquals(original.posterUrl, restored.posterUrl)
        assertEquals(original.synopsis, restored.synopsis)
        assertEquals(original.matchExplanation, restored.matchExplanation)
    }
}
