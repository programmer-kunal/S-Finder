# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Preserve stack trace line numbers for crash diagnostics
-keepattributes SourceFile,LineNumberTable

# S Finder v1.2 remote & domain data models
-keep class com.kunal.sfinder.data.remote.ai.SimilarSeedInfo { *; }
-keep class com.kunal.sfinder.data.remote.ai.AiDiscoveryResponse { *; }
-keep class com.kunal.sfinder.domain.model.EntertainmentItem { *; }
-keep class com.kunal.sfinder.domain.model.DiscoveryResult { *; }

# Room 2.7.2 database, entities, DAOs, and KSP-generated implementations
-keep class com.kunal.sfinder.data.local.SFinderDatabase { *; }
-keep class com.kunal.sfinder.data.local.SFinderDatabase_Impl { *; }
-keep class com.kunal.sfinder.data.local.WatchlistEntity { *; }
-keep class com.kunal.sfinder.data.local.RecentSearchEntity { *; }
-keep interface com.kunal.sfinder.data.local.WatchlistDao { *; }
-keep interface com.kunal.sfinder.data.local.RecentSearchDao { *; }
-keep class * extends androidx.room.RoomDatabase { *; }
-keep @androidx.room.Entity class * { *; }
-keep @androidx.room.Dao interface * { *; }