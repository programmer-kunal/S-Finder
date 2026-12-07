package com.kunal.sfinder.data.repository

import android.content.Context
import com.kunal.sfinder.data.local.RecentSearchDao
import com.kunal.sfinder.data.local.RecentSearchEntity
import com.kunal.sfinder.data.local.SFinderDatabase
import com.kunal.sfinder.data.local.WatchlistDao
import com.kunal.sfinder.data.local.WatchlistEntity
import com.kunal.sfinder.data.local.toWatchlistEntity
import com.kunal.sfinder.domain.model.EntertainmentItem
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

/**
 * Storage abstractions allowing pure JVM unit testing of LocalLibraryRepository
 * alongside live Room DAO implementations on Android devices.
 */
interface WatchlistStore {
    fun observeAll(): Flow<List<WatchlistEntity>>
    fun observeSavedIds(): Flow<List<String>>
    fun observeToWatchCount(): Flow<Int>
    suspend fun getById(id: String): WatchlistEntity?
    suspend fun upsert(entity: WatchlistEntity)
    suspend fun toggleWatched(id: String)
    suspend fun deleteById(id: String)
}

interface RecentSearchStore {
    fun observeRecent(limit: Int): Flow<List<RecentSearchEntity>>
    suspend fun upsert(entity: RecentSearchEntity)
    suspend fun deleteByKey(normalizedQuery: String)
    suspend fun clearAll()
    suspend fun trimToLimit(maxCount: Int)
}

private class RoomWatchlistStore(private val dao: WatchlistDao) : WatchlistStore {
    override fun observeAll(): Flow<List<WatchlistEntity>> = dao.observeAll()
    override fun observeSavedIds(): Flow<List<String>> = dao.observeSavedIds()
    override fun observeToWatchCount(): Flow<Int> = dao.observeToWatchCount()
    override suspend fun getById(id: String): WatchlistEntity? = dao.getById(id)
    override suspend fun upsert(entity: WatchlistEntity) = dao.upsert(entity)
    override suspend fun toggleWatched(id: String) = dao.toggleWatched(id)
    override suspend fun deleteById(id: String) = dao.deleteById(id)
}

private class RoomRecentSearchStore(private val dao: RecentSearchDao) : RecentSearchStore {
    override fun observeRecent(limit: Int): Flow<List<RecentSearchEntity>> = dao.observeRecent(limit)
    override suspend fun upsert(entity: RecentSearchEntity) = dao.upsert(entity)
    override suspend fun deleteByKey(normalizedQuery: String) = dao.deleteByKey(normalizedQuery)
    override suspend fun clearAll() = dao.clearAll()
    override suspend fun trimToLimit(maxCount: Int) = dao.trimToLimit(maxCount)
}

/**
 * On-device repository managing saved Watchlist items and Recent Searches cleanly offline.
 */
class LocalLibraryRepository(
    private val watchlistStore: WatchlistStore,
    private val recentSearchStore: RecentSearchStore,
    private val maxRecentSearches: Int = DEFAULT_MAX_RECENT_SEARCHES,
    private val clockMs: () -> Long = { System.currentTimeMillis() }
) {
    companion object {
        const val DEFAULT_MAX_RECENT_SEARCHES = 10

        fun fromContext(context: Context): LocalLibraryRepository {
            val db = SFinderDatabase.getInstance(context)
            return LocalLibraryRepository(
                watchlistStore = RoomWatchlistStore(db.watchlistDao()),
                recentSearchStore = RoomRecentSearchStore(db.recentSearchDao())
            )
        }

        fun normalizeQuery(raw: String): String {
            return raw.trim().replace(Regex("\\s+"), " ").lowercase()
        }
    }

    fun observeWatchlist(): Flow<List<WatchlistEntity>> = watchlistStore.observeAll()

    fun observeSavedIds(): Flow<Set<String>> = watchlistStore.observeSavedIds().map { it.toSet() }

    fun observeToWatchCount(): Flow<Int> = watchlistStore.observeToWatchCount()

    fun observeRecentSearches(): Flow<List<RecentSearchEntity>> =
        recentSearchStore.observeRecent(maxRecentSearches)

    /**
     * Saves the title if not currently in Watchlist, or removes it if already saved.
     * Returns true when saved, false when removed.
     */
    suspend fun toggleSave(item: EntertainmentItem): Boolean {
        val cleanId = item.id.trim()
        if (cleanId.isEmpty()) return false
        val existing = watchlistStore.getById(cleanId)
        return if (existing != null) {
            watchlistStore.deleteById(cleanId)
            false
        } else {
            watchlistStore.upsert(
                item.copy(id = cleanId).toWatchlistEntity(
                    isWatched = false,
                    addedAt = clockMs()
                )
            )
            true
        }
    }

    suspend fun toggleWatched(id: String) {
        val cleanId = id.trim()
        if (cleanId.isNotEmpty()) {
            watchlistStore.toggleWatched(cleanId)
        }
    }

    suspend fun remove(id: String) {
        val cleanId = id.trim()
        if (cleanId.isNotEmpty()) {
            watchlistStore.deleteById(cleanId)
        }
    }

    suspend fun recordSearch(query: String) {
        val cleanDisplay = query.trim().replace(Regex("\\s+"), " ")
        if (cleanDisplay.isEmpty()) return
        val normalized = normalizeQuery(cleanDisplay)
        recentSearchStore.upsert(
            RecentSearchEntity(
                normalizedQuery = normalized,
                displayQuery = cleanDisplay,
                timestamp = clockMs()
            )
        )
        recentSearchStore.trimToLimit(maxRecentSearches)
    }

    suspend fun deleteSearch(normalizedQuery: String) {
        val clean = normalizeQuery(normalizedQuery)
        if (clean.isNotEmpty()) {
            recentSearchStore.deleteByKey(clean)
        }
    }

    suspend fun clearRecentSearches() {
        recentSearchStore.clearAll()
    }
}
