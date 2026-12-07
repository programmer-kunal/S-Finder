package com.kunal.sfinder.ui.components

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kunal.sfinder.domain.model.EntertainmentItem
import com.kunal.sfinder.ui.theme.ChampagneGold
import com.kunal.sfinder.ui.theme.ChampagneGoldLight
import com.kunal.sfinder.ui.theme.CinemaBackground
import com.kunal.sfinder.ui.theme.CinemaBorder
import com.kunal.sfinder.ui.theme.CinemaSurface
import com.kunal.sfinder.ui.theme.TextPrimary
import com.kunal.sfinder.ui.theme.TextSecondary
import com.kunal.sfinder.ui.theme.TextTertiary
import java.net.URLEncoder

/**
 * Distinct multi-sparkle icon for S Like (never a heart icon so users distinguish it from Favorites).
 */
val SLikeSparklesIcon: ImageVector by lazy {
    ImageVector.Builder(
        name = "SLikeSparkles",
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).apply {
        // Large primary four-point sparkle
        path(fill = SolidColor(Color.White)) {
            moveTo(10f, 3f)
            lineTo(11.9f, 8.1f)
            lineTo(17f, 10f)
            lineTo(11.9f, 11.9f)
            lineTo(10f, 17f)
            lineTo(8.1f, 11.9f)
            lineTo(3f, 10f)
            lineTo(8.1f, 8.1f)
            close()
        }
        // Secondary smaller sparkle
        path(fill = SolidColor(Color.White)) {
            moveTo(18f, 13f)
            lineTo(19.1f, 15.9f)
            lineTo(22f, 17f)
            lineTo(19.1f, 18.1f)
            lineTo(18f, 21f)
            lineTo(16.9f, 18.1f)
            lineTo(14f, 17f)
            lineTo(16.9f, 15.9f)
            close()
        }
    }.build()
}

/**
 * Clean bookmark icon for the Watchlist tab and placeholder screen.
 */
val WatchlistBookmarkIcon: ImageVector by lazy {
    ImageVector.Builder(
        name = "WatchlistBookmark",
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).apply {
        path(fill = SolidColor(Color.White)) {
            moveTo(17f, 3f)
            horizontalLineTo(7f)
            curveTo(5.9f, 3f, 5f, 3.9f, 5f, 5f)
            verticalLineTo(21f)
            lineTo(12f, 18f)
            lineTo(19f, 21f)
            verticalLineTo(5f)
            curveTo(19f, 3.9f, 18.1f, 3f, 17f, 3f)
            close()
            moveTo(17f, 18f)
            lineTo(12f, 15.82f)
            lineTo(7f, 18f)
            verticalLineTo(5f)
            horizontalLineTo(17f)
            verticalLineTo(18f)
            close()
        }
    }.build()
}

/**
 * Filled bookmark icon indicating a title is saved in Watchlist.
 */
val WatchlistBookmarkFilledIcon: ImageVector by lazy {
    ImageVector.Builder(
        name = "WatchlistBookmarkFilled",
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).apply {
        path(fill = SolidColor(Color.White)) {
            moveTo(17f, 3f)
            horizontalLineTo(7f)
            curveTo(5.9f, 3f, 5f, 3.9f, 5f, 5f)
            verticalLineTo(21f)
            lineTo(12f, 18f)
            lineTo(19f, 21f)
            verticalLineTo(5f)
            curveTo(19f, 3.9f, 18.1f, 3f, 17f, 3f)
            close()
        }
    }.build()
}

/**
 * Clean microphone icon for native zero-cost Voice Search.
 */
val VoiceMicIcon: ImageVector by lazy {
    ImageVector.Builder(
        name = "VoiceMic",
        defaultWidth = 24.dp,
        defaultHeight = 24.dp,
        viewportWidth = 24f,
        viewportHeight = 24f
    ).apply {
        path(fill = SolidColor(Color.White)) {
            moveTo(12f, 14f)
            curveTo(13.66f, 14f, 15f, 12.66f, 15f, 11f)
            verticalLineTo(5f)
            curveTo(15f, 3.34f, 13.66f, 2f, 12f, 2f)
            curveTo(10.34f, 2f, 9f, 3.34f, 9f, 5f)
            verticalLineTo(11f)
            curveTo(9f, 12.66f, 10.34f, 14f, 12f, 14f)
            close()
            moveTo(17.3f, 11f)
            curveTo(17.3f, 14f, 14.76f, 16.1f, 12f, 16.1f)
            curveTo(9.24f, 16.1f, 6.7f, 14f, 6.7f, 11f)
            horizontalLineTo(5f)
            curveTo(5f, 14.41f, 7.72f, 17.23f, 11f, 17.72f)
            verticalLineTo(21f)
            horizontalLineTo(13f)
            verticalLineTo(17.72f)
            curveTo(16.28f, 17.23f, 19f, 14.41f, 19f, 11f)
            horizontalLineTo(17.3f)
            close()
        }
    }.build()
}

/**
 * Builds the zero-cost Google "Where to Watch" web lookup URL for a verified title.
 */
fun buildWhereToWatchUrl(title: String, releaseYear: Int? = null): String {
    val searchPhrase = listOfNotNull(
        "where to watch",
        title.trim().takeIf { it.isNotEmpty() },
        releaseYear?.takeIf { it > 0 }?.toString()
    ).joinToString(" ")
    val encoded = URLEncoder.encode(searchPhrase, "UTF-8")
    return "https://www.google.com/search?q=$encoded"
}

/**
 * Launches the user's browser safely to look up streaming/viewing availability.
 */
fun openWhereToWatch(context: Context, title: String, releaseYear: Int? = null) {
    val url = buildWhereToWatchUrl(title, releaseYear)
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    try {
        context.startActivity(intent)
    } catch (_: ActivityNotFoundException) {
        Toast.makeText(context, "No browser app available to open link.", Toast.LENGTH_SHORT).show()
    } catch (_: Exception) {
        Toast.makeText(context, "Unable to open Where to Watch lookup.", Toast.LENGTH_SHORT).show()
    }
}

/**
 * Title Detail dialog displaying full synopsis, metadata, one-tap S Like handoff,
 * and zero-cost Where to Watch lookup.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TitleDetailDialog(
    item: EntertainmentItem,
    onDismiss: () -> Unit,
    onFindSimilar: (EntertainmentItem) -> Unit,
    onWhereToWatch: (EntertainmentItem) -> Unit,
    isSaved: Boolean = false,
    onToggleSave: ((EntertainmentItem) -> Unit)? = null
) {
    val scrollState = rememberScrollState()

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = CinemaSurface,
        titleContentColor = TextPrimary,
        textContentColor = TextSecondary,
        title = {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary,
                        fontSize = 18.sp
                    )
                )
                val metaParts = buildList {
                    add(item.mediaType.displayName)
                    item.releaseYear?.let { add(it.toString()) }
                    item.rating?.let { add("★ ${String.format("%.1f", it)}") }
                    item.countryOfOrigin?.takeIf { it.isNotBlank() }?.let { add(it) }
                }
                if (metaParts.isNotEmpty()) {
                    Text(
                        text = metaParts.joinToString(" • "),
                        style = MaterialTheme.typography.labelSmall.copy(
                            color = ChampagneGoldLight,
                            fontSize = 12.sp
                        )
                    )
                }
            }
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(scrollState),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (item.genres.isNotEmpty()) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        item.genres.take(6).forEach { genre ->
                            GenrePill(genre = genre)
                        }
                    }
                }

                if (!item.matchExplanation.isNullOrBlank()) {
                    MatchExplanationBox(explanation = item.matchExplanation)
                }

                if (item.synopsis.isNotBlank()) {
                    Text(
                        text = item.synopsis,
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = TextSecondary,
                            fontSize = 13.sp,
                            lineHeight = 19.sp
                        )
                    )
                }

                if (!item.catalogSource.isNullOrBlank()) {
                    Text(
                        text = "Catalog: ${item.catalogSource}",
                        style = MaterialTheme.typography.labelSmall.copy(
                            color = TextTertiary,
                            fontSize = 11.sp
                        )
                    )
                }

                Spacer(modifier = Modifier.height(4.dp))

                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = {
                            onDismiss()
                            onFindSimilar(item)
                        },
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = ChampagneGold,
                            contentColor = CinemaBackground
                        ),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(
                            imageVector = SLikeSparklesIcon,
                            contentDescription = null,
                            tint = CinemaBackground,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Find Similar (S Like)",
                            style = MaterialTheme.typography.labelMedium.copy(
                                fontWeight = FontWeight.Bold,
                                color = CinemaBackground
                            )
                        )
                    }

                    OutlinedButton(
                        onClick = { onWhereToWatch(item) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, CinemaBorder, RoundedCornerShape(10.dp)),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text(
                            text = "Where to Watch",
                            style = MaterialTheme.typography.labelMedium.copy(
                                fontWeight = FontWeight.SemiBold,
                                color = ChampagneGoldLight
                            )
                        )
                    }

                    if (onToggleSave != null) {
                        OutlinedButton(
                            onClick = { onToggleSave(item) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(1.dp, CinemaBorder, RoundedCornerShape(10.dp)),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Icon(
                                imageVector = if (isSaved) WatchlistBookmarkFilledIcon else WatchlistBookmarkIcon,
                                contentDescription = null,
                                tint = ChampagneGoldLight,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (isSaved) "Saved in Watchlist" else "Save to Watchlist",
                                style = MaterialTheme.typography.labelMedium.copy(
                                    fontWeight = FontWeight.SemiBold,
                                    color = TextPrimary
                                )
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) {
                Text(
                    text = "Close",
                    style = MaterialTheme.typography.labelMedium.copy(color = TextSecondary)
                )
            }
        }
    )
}
