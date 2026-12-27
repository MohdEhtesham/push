package com.ehtesham

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * The picture of a story's video at any moment: the story's pictures slowly moving in an arched
 * window, the line being spoken under it (beside it in a horizontal video), and at the end the
 * lesson and the sources. Everything is laid out for a short side of 1080 pixels and scaled.
 *
 * It only says what goes where (paint()); StoryEncoder draws that with the graphics chip. No
 * encoder and no graphics chip here, so that the frames can be looked at on a computer too.
 */
class StoryScene(
  val width: Int,
  val height: Int,
  private val title: String,
  private val pictures: List<Bitmap>,
  private val cards: List<Card>,
  private val seconds: Double,
  private val font: Typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD),
) {
  enum class Kind { TITLE, LINE, LESSON, SOURCES }

  /** A text on the picture from one moment to another, in seconds; `small` is set below it. */
  class Card(
    val kind: Kind,
    val label: String,
    val text: String,
    val small: String,
    val from: Double,
    val to: Double,
  )

  /** Draws a part (0..1; null: all) of a bitmap into a place on the frame. */
  interface Painter {
    fun draw(b: Bitmap, part: RectF?, to: RectF, alpha: Float)
    /** This bitmap is not drawn again. */
    fun drop(b: Bitmap)
  }

  /** One picture for a while, and how it moves: how near (1: all of it) and where its middle is. */
  private class Shot(val picture: Int, val move: Move, val colours: Int, val from: Double, val to: Double)
  private class Move(
    val near0: Float, val x0: Float, val y0: Float,
    val near1: Float, val x1: Float, val y1: Float,
  )

  private val tall = height > width
  private val k = min(width, height) / 1080f
  private val window = if (tall) box(110f, 262f, 970f, 1162f) else box(110f, 100f, 890f, 980f)
  private val heading = if (tall) box(70f, 112f, 1010f, 236f) else box(960f, 96f, 1840f, 226f)
  private val words = if (tall) box(60f, 1196f, 1020f, 1610f) else box(950f, 250f, 1850f, 890f)
  private val bar = if (tall) box(150f, 1640f, 930f, 1646f) else box(960f, 930f, 1840f, 936f)
  private val all = RectF(0f, 0f, width.toFloat(), height.toFloat())

  private val shots = plan()
  private val frames = arrayOfNulls<Bitmap>(COLOURS.size)
  private val texts = arrayOfNulls<Bitmap>(cards.size)
  private val headingLayer by lazy { heading() }
  private val glow by lazy { glow() }
  private val spark by lazy { spark() }
  private val black by lazy { plain(Color.BLACK) }
  private val gold by lazy { plain(GOLD) }
  private val faint by lazy { plain(Color.WHITE) }
  /** The heading comes once the title card has gone. */
  private val headingFrom = cards.firstOrNull { it.kind != Kind.TITLE }?.from ?: seconds

  private fun box(l: Float, t: Float, r: Float, b: Float) = RectF(l * k, t * k, r * k, b * k)

  /** The shots: about 14 s each, changing where a line begins, going through all the pictures. */
  private fun plan(): List<Shot> {
    val count = max(pictures.size, ceil(seconds / SHOT_SECONDS).toInt())
    val least = seconds / count * 0.85
    val starts = arrayListOf(0.0)
    for (c in cards) {
      if (c.kind != Kind.TITLE && c.from - starts.last() >= least && seconds - c.from > 3) starts.add(c.from)
    }
    return starts.mapIndexed { i, from ->
      Shot(
        i % max(1, pictures.size), MOVES[i % MOVES.size], (i / 2) % COLOURS.size,
        from, starts.getOrElse(i + 1) { seconds },
      )
    }
  }

  /** Draws the moment `t` (seconds). Moments must be asked for in order. */
  fun paint(t: Double, p: Painter) {
    // The pictures first, then the frame with its window cut out, so they show only through it.
    val now = shots.indexOfLast { it.from <= t }.coerceAtLeast(0)
    val fade = if (now == 0) 1f else ramp(t - shots[now].from, FADE)
    if (fade < 1f) shot(shots[now - 1], t, 1f, p)
    shot(shots[now], t, fade, p)
    if (fade < 1f && shots[now - 1].colours != shots[now].colours) {
      p.draw(frame(shots[now - 1].colours), null, all, 1f)
      p.draw(frame(shots[now].colours), null, all, fade)
    } else {
      p.draw(frame(shots[now].colours), null, all, 1f)
    }
    specks(t, p)

    val h = ramp(t - headingFrom, 0.6)
    if (h > 0f) p.draw(headingLayer, null, heading, h)

    p.draw(faint, null, bar, 0.18f)
    val done = RectF(bar)
    done.right = bar.left + bar.width() * (t / seconds).toFloat().coerceIn(0f, 1f)
    if (done.width() >= 1f) p.draw(gold, null, done, 1f)

    for ((i, c) in cards.withIndex()) {
      if (t >= c.to) {
        texts[i]?.let { p.drop(it); it.recycle() }
        texts[i] = null
        continue
      }
      if (t < c.from) break
      val b = texts[i] ?: text(c).also { texts[i] = it }
      val shown = min(ramp(t - c.from, 0.28), ramp(c.to - t, 0.16))
      val to = RectF(words)
      to.offset(0f, (1f - ramp(t - c.from, 0.35)) * 16f * k)
      p.draw(b, null, to, shown)
    }

    val dark = max(1f - ramp(t, 0.5), 1f - ramp(seconds - t, 0.7))
    if (dark > 0f) p.draw(black, null, all, dark)
  }

  /** 0 to 1 over `over` seconds, starting and ending gently. */
  private fun ramp(t: Double, over: Double): Float {
    val x = (t / over).coerceIn(0.0, 1.0)
    return (x * x * (3 - 2 * x)).toFloat()
  }

  private fun shot(s: Shot, t: Double, alpha: Float, p: Painter) {
    val b = pictures.getOrNull(s.picture) ?: return
    // It goes on moving while the next one fades in.
    val x = ((t - s.from) / (s.to + FADE - s.from)).toFloat().coerceIn(0f, 1f)
    val m = s.move
    val near = m.near0 + (m.near1 - m.near0) * x
    val wide = b.width.toFloat() / b.height
    val open = window.width() / window.height()
    val w = (if (open < wide) open / wide else 1f) / near
    val h = (if (open < wide) 1f else wide / open) / near
    val left = (m.x0 + (m.x1 - m.x0) * x - w / 2).coerceIn(0f, 1f - w)
    val top = (m.y0 + (m.y1 - m.y0) * x - h / 2).coerceIn(0f, 1f - h)
    p.draw(b, RectF(left, top, left + w, top + h), window, alpha)
  }

  /** Specks of light rising slowly over the frame. */
  private fun specks(t: Double, p: Painter) {
    for (i in 0 until SPECKS) {
      val a = chance(i * 2)
      val b = chance(i * 2 + 1)
      val size = (if (i % 4 == 0) 26f + 20f * a else 10f + 16f * b) * k
      val x = a * width + 8f * k * sin(t * 0.5 + i).toFloat()
      val y = (1f - part(b + t * (0.006 + 0.010 * chance(i + 100)))) * (height + size) - size / 2
      val light = 0.16f + 0.34f * (0.5 + 0.5 * sin(t * (0.7 + b) + i * 2.4)).toFloat()
      val s = size / 2
      p.draw(if (i % 4 == 0) spark else glow, null, RectF(x - s, y - s, x + s, y + s), light)
    }
  }

  private fun part(v: Double) = (v - floor(v)).toFloat()

  /** A number from 0 to 1 that looks random, always the same for the same i. */
  private fun chance(i: Int) = part(sin(i * 12.9898 + 4.1414) * 43758.5453)

  // ---- What is drawn once

  /** The whole frame around the window, in one of the pairs of colours. */
  private fun frame(colours: Int): Bitmap = frames[colours] ?: run {
    val b = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val (top, bottom) = COLOURS[colours]
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    paint.shader = LinearGradient(0f, 0f, 0f, height.toFloat(), top, bottom, Shader.TileMode.CLAMP)
    c.drawRect(all, paint)
    paint.shader = null
    lattice(c)

    val arch = arch(window, 0f)
    paint.xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
    c.drawPath(arch, paint)
    paint.xfermode = null
    paint.style = Paint.Style.STROKE
    paint.strokeJoin = Paint.Join.ROUND
    paint.color = GOLD
    paint.strokeWidth = 9f * k
    c.drawPath(arch, paint)
    paint.color = CREAM
    paint.alpha = 190
    paint.strokeWidth = 2.5f * k
    c.drawPath(arch(window, 15f * k), paint)
    paint.color = GOLD
    paint.alpha = 110
    c.drawPath(arch(window, -16f * k), paint)

    // A gold line around everything, with a star in each corner.
    val edge = box(34f, 34f, width / k - 34f, height / k - 34f)
    paint.alpha = 120
    c.drawRoundRect(edge, 26f * k, 26f * k, paint)
    paint.style = Paint.Style.FILL
    paint.color = GOLD
    for (x in listOf(edge.left, edge.right)) for (y in listOf(edge.top, edge.bottom)) {
      c.drawPath(star8(x, y, 15f * k), paint)
    }
    frames[colours] = b
    b
  }

  /** The arch of the window, `inset` pixels inside it. */
  private fun arch(r: RectF, inset: Float): Path {
    val l = r.left + inset
    val t = r.top + inset * 1.25f
    val e = r.right - inset
    val b = r.bottom - inset
    val cx = (l + e) / 2
    val w = e - l
    val h = b - t
    val round = 30f * k
    return Path().apply {
      moveTo(l, b - round)
      lineTo(l, t + h * 0.36f)
      cubicTo(l, t + h * 0.17f, cx - w * 0.17f, t + h * 0.12f, cx, t)
      cubicTo(cx + w * 0.17f, t + h * 0.12f, e, t + h * 0.17f, e, t + h * 0.36f)
      lineTo(e, b - round)
      quadTo(e, b, e - round, b)
      lineTo(l + round, b)
      quadTo(l, b, l, b - round)
      close()
    }
  }

  /** The app's lattice of eight-pointed stars, faint. */
  private fun lattice(c: Canvas) {
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = 1.6f * k
      color = GOLD
      alpha = 30
    }
    val step = 108f * k
    var y = 0f
    while (y < height + step) {
      var x = 0f
      while (x < width + step) {
        c.drawPath(star8(x, y, 28f * k), paint)
        c.drawLine(x + 28f * k, y, x + step - 28f * k, y, paint)
        c.drawLine(x, y + 28f * k, x, y + step - 28f * k, paint)
        x += step
      }
      y += step
    }
  }

  /** Two squares, one turned: the eight-pointed star of the app. */
  private fun star8(x: Float, y: Float, r: Float): Path {
    val s = r * 0.7071f
    return Path().apply {
      addRect(x - s, y - s, x + s, y + s, Path.Direction.CW)
      moveTo(x, y - r)
      lineTo(x + r, y)
      lineTo(x, y + r)
      lineTo(x - r, y)
      close()
    }
  }

  private fun glow(): Bitmap {
    val b = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    paint.shader = RadialGradient(
      32f, 32f, 32f, intArrayOf(0xFFFFF1C4.toInt(), 0x88E8CF8E.toInt(), 0x00E8CF8E),
      floatArrayOf(0f, 0.35f, 1f), Shader.TileMode.CLAMP,
    )
    Canvas(b).drawCircle(32f, 32f, 32f, paint)
    return b
  }

  private fun spark(): Bitmap {
    val b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = GOLD_LIGHT }
    val path = Path().apply {
      moveTo(48f, 2f)
      quadTo(52f, 44f, 94f, 48f)
      quadTo(52f, 52f, 48f, 94f)
      quadTo(44f, 52f, 2f, 48f)
      quadTo(44f, 44f, 48f, 2f)
      close()
    }
    Canvas(b).drawPath(path, paint)
    return b
  }

  private fun plain(colour: Int): Bitmap =
    Bitmap.createBitmap(2, 2, Bitmap.Config.ARGB_8888).also { it.eraseColor(colour) }

  // ---- Texts

  private fun ink(size: Float, colour: Int, shadow: Boolean = true) =
    TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
      textSize = size * k
      color = colour
      typeface = font
      if (shadow) setShadowLayer(5f * k, 0f, 2f * k, 0xB0000000.toInt())
    }

  private fun lay(s: String, paint: TextPaint, w: Int, spacing: Float = 1.08f): StaticLayout =
    StaticLayout.Builder.obtain(s, 0, s.length, paint, w)
      .setAlignment(Layout.Alignment.ALIGN_CENTER)
      .setBreakStrategy(Layout.BREAK_STRATEGY_BALANCED)
      .setLineSpacing(0f, spacing)
      .setIncludePad(true)
      .build()

  /** The largest size, from `most` down, at which the text fits into w × h. */
  private fun fit(s: String, w: Int, h: Float, most: Float, least: Float, colour: Int): StaticLayout {
    var size = most
    while (true) {
      val l = lay(s, ink(size, colour), w)
      if (size <= least || l.height <= h) return l
      size -= 2f
    }
  }

  /** The story's title, small, above the window. */
  private fun heading(): Bitmap {
    val b = Bitmap.createBitmap(heading.width().toInt(), heading.height().toInt(), Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val l = fit(title, b.width, b.height.toFloat(), 46f, 26f, GOLD_LIGHT)
    c.translate(0f, (b.height - l.height) / 2f)
    l.draw(c)
    return b
  }

  /** A card's texts, one above the other, in the middle of their place. */
  private fun text(card: Card): Bitmap {
    val w = words.width().toInt()
    val h = words.height().toInt()
    val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val gap = 16f * k
    val label = card.label.takeIf { it.isNotBlank() }
      ?.let { lay(it, ink(if (card.kind == Kind.TITLE) 40f else 42f, GOLD), w) }
    val head = if (label == null) 0f else label.height + gap
    val body = when (card.kind) {
      Kind.TITLE -> fit(card.text, w, h - head, 82f, 40f, GOLD_LIGHT)
      Kind.LINE -> fit(card.text, w, h - head, if (tall) 66f else 72f, 34f, Color.WHITE)
      Kind.LESSON -> fit(card.text, w, h - head, if (tall) 60f else 68f, 34f, CREAM)
      Kind.SOURCES -> fit(card.text, w, (h - head) * if (card.small.isBlank()) 1f else 0.62f, 38f, 22f, CREAM)
    }
    val small = card.small.takeIf { it.isNotBlank() }
      ?.let { fit(it, w, h - head - body.height - gap, 26f, 15f, SOFT) }
    val tallness = head + body.height + if (small == null) 0f else gap + small.height
    c.translate(0f, max(0f, (h - tallness) / 2f))
    if (label != null) {
      label.draw(c)
      c.translate(0f, head)
    }
    body.draw(c)
    if (small != null) {
      c.translate(0f, body.height + gap)
      small.draw(c)
    }
    return b
  }

  private companion object {
    const val SHOT_SECONDS = 14.0
    /** One shot fading into the next, in seconds. */
    const val FADE = 0.9
    const val SPECKS = 28
    const val GOLD = 0xFFC9A24B.toInt()
    const val GOLD_LIGHT = 0xFFE8CF8E.toInt()
    const val CREAM = 0xFFFCF8EE.toInt()
    const val SOFT = 0xFFC9D6CF.toInt()
    /** Top and bottom of the frame: the app's green, a night blue, a deep teal. */
    val COLOURS = listOf(
      0xFF062A1F.toInt() to 0xFF155C44.toInt(),
      0xFF081A33.toInt() to 0xFF1D4470.toInt(),
      0xFF04282E.toInt() to 0xFF12606A.toInt(),
    )
    val MOVES = listOf(
      Move(1.02f, 0.50f, 0.50f, 1.22f, 0.50f, 0.52f),
      Move(1.30f, 0.40f, 0.55f, 1.30f, 0.60f, 0.50f),
      Move(1.36f, 0.50f, 0.62f, 1.08f, 0.50f, 0.50f),
      Move(1.28f, 0.60f, 0.42f, 1.28f, 0.42f, 0.58f),
    )
  }
}
