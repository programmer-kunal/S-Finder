package com.kunal.sfinder.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface WatchlistDao {
    @Query("SELECT * FROM watchlist_items ORDER BY addedAt DESC")
    fun observeAll(): Flow<List<WatchlistEntity>>

    @Query("SELECT id FROM watchlist_items")
    fun observeSavedIds(): Flow<List<String>>

    @Query("SELECT COUNT(*) FROM watchlist_items WHERE isWatched = 0")
    fun observeToWatchCount(): Flow<Int>

    @Query("SELECT * FROM watchlist_items WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): WatchlistEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: WatchlistEntity)

    @Query("UPDATE watchlist_items SET isWatched = NOT isWatched WHERE id = :id")
    suspend fun toggleWatched(id: String)

    @Query("DELETE FROM watchlist_items WHERE id = :id")
    suspend fun deleteById(id: String)
}

@Dao
interface RecentSearchDao {
    @Query("SELECT * FROM recent_searches ORDER BY timestamp DESC LIMIT :limit")
    fun observeRecent(limit: Int = 10): Flow<List<RecentSearchEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: RecentSearchEntity)

    @Query("DELETE FROM recent_searches WHERE normalizedQuery = :normalizedQuery")
    suspend fun deleteByKey(normalizedQuery: String)

    @Query("DELETE FROM recent_searches")
    suspend fun clearAll()

    @Query("DELETE FROM recent_searches WHERE normalizedQuery NOT IN (SELECT normalizedQuery FROM recent_searches ORDER BY timestamp DESC LIMIT :maxCount)")
    suspend fun trimToLimit(maxCount: Int = 10)
}
