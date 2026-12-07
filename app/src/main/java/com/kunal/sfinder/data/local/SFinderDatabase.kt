package com.kunal.sfinder.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [WatchlistEntity::class, RecentSearchEntity::class],
    version = 1,
    exportSchema = false
)
abstract class SFinderDatabase : RoomDatabase() {
    abstract fun watchlistDao(): WatchlistDao
    abstract fun recentSearchDao(): RecentSearchDao

    companion object {
        @Volatile
        private var INSTANCE: SFinderDatabase? = null

        fun getInstance(context: Context): SFinderDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    SFinderDatabase::class.java,
                    "sfinder_local.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
