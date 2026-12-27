package io.github.mambo001.plants

import java.io.File
import java.io.IOException
import java.time.LocalDate
import java.time.Month
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

/** The same cases as the tests of the site, so that both give the same answers. */
class PlantsTest {
    private val shipped = readCrops(File("../../public/plants.json").readText())
    private val today = LocalDate.of(2026, 12, 27)

    private fun crop(planting: String, days: String = "50–85", title: String = "Okra") =
        shipped[0].copy(title = title, planting = planting, daysToHarvest = days)

    /** The plan with plain spaces, see [shortDate]. */
    private fun plan(planting: String, days: String = "50–85") =
        planCrop(crop(planting, days), today).run {
            Plan(plain(sow), plain(start), plain(harvest))
        }

    private fun plain(text: String) = text.replace('\u00a0', ' ')

    private fun best(vararg heard: String) = findCrops(shipped, heard.toList()).best?.name
    private fun found(vararg heard: String) =
        findCrops(shipped, heard.toList()).crops.map { it.name }

    @Test
    fun `reads every plant of the site`() {
        assertTrue(shipped.size > 70)
        for (crop in shipped) {
            assertTrue(crop.title, crop.openMonths.isNotEmpty())
            assertTrue(crop.title, crop.days.first > 0 && crop.days.last >= crop.days.first)
        }
    }

    @Test
    fun `refuses a list it cannot read`() {
        val row = """{"title":"A","planting":"Soon","daysToHarvest":"60","spacing":"1 m",
            "sun":"Full Sun","water":"Low","notes":"-"}"""
        for (json in listOf("<html>", "[]", "[{}]", "[$row]")) {
            assertThrows(json, IOException::class.java) { readCrops(json) }
        }
        assertEquals(1, readCrops("[${row.replace("Soon", "Jun")}]").size)
    }

    @Test
    fun `splits a title into a name and the rest`() {
        val names = listOf("Bitter Gourd / Ampalaya", "Arugula (Rocket)", "Thyme")
            .map { crop("Jun", title = it) }.map { it.name to it.alias }
        assertEquals(
            listOf("Bitter Gourd" to "Ampalaya", "Arugula" to "Rocket", "Thyme" to ""),
            names,
        )
    }

    @Test
    fun `counts the months left, also over the new year`() {
        fun left(planting: String) =
            listOf(Month.DECEMBER, Month.FEBRUARY, Month.MARCH, Month.JUNE)
                .map { crop(planting).monthsLeft(it) }
        assertEquals(listOf(3, 1, 0, 0), left("Nov–Feb"))
        assertEquals(listOf(3, 1, 0, 9), left("Oct–Feb, May–Sep"))
        assertEquals(listOf(1, 0, 0, 0), left("Dec"))
        assertEquals(listOf(12, 12, 12, 12), left("Any month"))
    }

    @Test
    fun `groups the crops by when they close, soonest first`() {
        val crops = listOf("Any month", "Dec–Mar", "Nov–Feb", "Jun–Sep", "Dec–Feb").map { crop(it) }
        val groups = groupByClosing(crops, Month.DECEMBER)
        assertEquals(listOf(3, 4, 12), groups.keys.toList())
        assertEquals(listOf("Nov–Feb", "Dec–Feb"), groups.getValue(3).map { it.planting })
    }

    @Test
    fun `plans the harvest`() {
        assertEquals(
            Plan("Sow today", "15 Feb", "15 Feb to 22 Mar"),
            plan("Nov–Feb"),
        )
        assertEquals(
            Plan("Sow from 1 Jun", "31 Jul", "31 Jul to 15 Aug"),
            plan("Jun–Sep", "60–75"),
        )
        assertEquals("after 1 year", plan("Any month", "365").harvest)
        assertEquals("after 3 to 5 years", plan("Any month", "1095–1825").harvest)
        assertEquals("23 Oct to 27 Dec 2027", plan("Any month", "300–365").harvest)
    }

    @Test
    fun `finds a plant by its English and its Filipino name`() {
        assertEquals("Tomato", best("kamatis"))
        assertEquals("Tomato", best("Tomatoes"))
        assertEquals("Sweet Potato", best("kamote"))
        assertEquals("Hot Pepper", best("sili"))
        assertEquals("Onion", best("onions"))
        assertEquals("Yardlong Bean", best("sitaw"))
        assertEquals("Carrot", best("carrots"))
    }

    @Test
    fun `every plant is found by its own names`() {
        for (crop in shipped) {
            for (name in listOf(crop.name, crop.alias).filter { it.isNotEmpty() }) {
                assertTrue("$name of ${crop.title}", crop in findCrops(shipped, listOf(name)).crops)
            }
        }
    }

    @Test
    fun `finds a plant in a sentence and in what else was heard`() {
        assertEquals("Tomato", best("when do I plant tomatoes"))
        assertEquals("Tomato", best("commodities", "come at this", "kamatis"))
    }

    @Test
    fun `offers similar names, and nothing for other words`() {
        assertEquals("Sweet Potato", found("kamotte").first())
        assertTrue("Tomato" in found("kamatiss"))
        assertEquals(emptyList<String>(), found("xyz"))
        assertEquals(emptyList<String>(), found(" "))
        assertFalse(findCrops(shipped, listOf("bean")).crops.isEmpty())
        assertEquals(null, best("bean"))
    }
}
