import { isAndroidApp } from '../lib/platform'

/**
 * What changed, release by release.
 *
 * Local data so release notes are readable offline, and immutable so a running
 * build can only ever describe itself. Nothing here is fetched, and nothing is
 * rendered as HTML: entries are plain strings that React escapes like any
 * other text.
 *
 * Only shipped and verified work belongs here. An entry describing something
 * planned would tell gardeners a feature is in the version they are running
 * when it is not.
 *
 * Only the What's new page reads these notes, so they are never part of the
 * garden's first load. What the app needs on every launch, the current
 * release's id and version, is in data/currentRelease.
 */
export interface ReleaseSection {
  title: string
  items: string[]
}

export interface ReleaseNote {
  /** Stable; `lastSeenReleaseId` in the profile refers to it. */
  id: string
  version: string
  /** ISO date. Left undefined until a release actually goes out. */
  releasedOn?: string
  title: string
  sections: ReleaseSection[]
}

/**
 * Newest first; the first is the release this build is (data/currentRelease).
 *
 * Each entry deliberately lists only what has landed. Sections are added as
 * each area is finished rather than written ahead of the work, so this file is
 * never a promise.
 */
export const releases: ReleaseNote[] = [
  {
    id: 'release-4-0',
    version: '4.0.0',
    title: isAndroidApp() ? 'The garden on Android' : 'A new look for the garden',
    sections: [
      {
        title: 'Inside the garden',
        items: [
          'Look for new paintings in Sunlit Meadow by day and night, and watch your butterflies turn as they fly.',
          'You can start a check-in right from the garden. In Settings, jump straight to appearance, sound, backups, privacy or the app details.',
        ],
      },
      {
        title: 'The garden lock',
        items: [
          'When the garden locks by itself, it still waits for an open form, the image editor or a file you are choosing, but no longer than twice the time you chose. Then it locks, and the lock screen says what it could not keep.',
        ],
      },
      ...(isAndroidApp()
        ? [
            {
              title: 'In the Android app',
              items: [
                'The app keeps the garden on this phone. Save a backup in Settings before you change phones or uninstall the app.',
                'If your phone’s Android System WebView is too old to run the garden, the app shows how to update it instead of a blank screen.',
              ],
            },
            {
              title: 'Garden Pass',
              items: [
                'If your Garden Pass is on hold or paused in Google Play, Settings and the Garden Pass panel say so, and open your Google Play subscriptions, where you can resume it or update your payment.',
                'If this phone confirmed your Pass within the past seven days, it can keep your outfits and scenes open while Google Play checks again.',
              ],
            },
          ]
        : []),
    ],
  },
  {
    id: 'release-3-9',
    version: '3.9.0',
    releasedOn: '2026-11-01',
    title: 'Steadier underneath',
    sections: [
      {
        title: 'Privacy and safety',
        items: [
          'In Safari’s Private Browsing, a sighting photo that cannot be stored on this device is let go at once with a plain note, and the rest of your garden keeps saving.',
          'The garden asks your browser never to tell other sites which page you came from.',
          'The privacy policy in Settings is brought up to date for everything added since 3.0, including the field book, the comfort plan, the garden lock and protected backups.',
        ],
      },
      {
        title: 'In the Android app',
        items: [
          'Adding a daily garden visit opens your calendar’s own new-event screen with the visit filled in, and still saves a calendar file on phones without a calendar app.',
        ],
      },
    ],
  },
  {
    id: 'release-3-8',
    version: '3.8.0',
    releasedOn: '2026-11-01',
    title: 'Back where you were',
    sections: [
      {
        title: 'Finding your way',
        items: [
          'The browser’s Back and Forward take you back to where you were: the same companion, the same place on the page, and the link you pressed.',
          'A day in the Journal and a tab in the Shop have addresses of their own, so they open again after a reload.',
          'The Shop’s Nectar and Stardust, the garden’s seeds and each plant’s growth have a “What does this do?” link, and Back returns you to the same tab or plant.',
          'The Guide has new sections on letters and your year, the field book, calendar reminders, the comfort plan, night and seasons, backups and moving, and the lock. Its search says when nothing matches.',
        ],
      },
      {
        title: 'Through the day and the seasons',
        items: [
          'If your region is Elsewhere or not chosen, Settings asks which half of the world you garden in, and the garden’s seasons follow your answer.',
          'At night, the scene gallery shows each scene as it looks by night.',
          'A small “Draft kept” note shows under your writing once your unsaved words are safely stored.',
          'A gentle day shows no Sunlight count in the header, the evening recap or Today’s calendar, and the backup reminder waits until the next day.',
          'Your garden’s year names your longest run of days cared for, unless you have chosen to hide day counts.',
          'In the comfort plan, numbers written with brackets, such as +44 (020) or 0044 (0), dial correctly.',
        ],
      },
    ],
  },
  {
    id: 'release-3-7',
    version: '3.7.0',
    releasedOn: '2026-11-01',
    title: 'Nothing lost along the way',
    sections: [{
      title: 'Kept safe',
      items: [
        'If your garden locks while you are adding or changing a goal, your words are back when you open it. Anything a lock could not keep, such as a sighting you were writing, is named on the lock screen.',
        'Backing out of the photo picker keeps the sighting form or the backdrop editor open, with what you had typed.',
        'A sighting dated ahead of today can have its words changed, and a change lost to another tab says so plainly.',
        'Backups carry a check of what they hold: the restore preview says whether a file has been changed since it was saved.',
        'A change is still saved if the browser drops its link to the garden’s storage, and restoring many field-book photos is quicker.',
      ],
    }],
  },
  {
    id: 'release-3-6',
    version: '3.6.0',
    releasedOn: '2026-11-01',
    title: 'Bring your garden, keep a way back',
    sections: [{
      title: 'Moving and keeping copies',
      items: [
        'Move your garden with a protected file and 12 words, typed on your new device. Arrival is also available in safe mode.',
        'Earlier copies keep the garden from before a day’s first change, and before a restore. Look at them, put one back, or discard a copy in Settings, even after reopening the garden.',
        'On supported desktop browsers, choose a backup file to keep up to date. Automatic file backups pause while your garden is locked.',
      ],
    }],
  },
  {
    id: 'release-3-5',
    version: '3.5.0',
    title: 'Under the moon, through the seasons',
    sections: [{
      title: 'In the garden',
      items: [
        'Seven painted night scenes, with moonlight and a few moths visiting flowers in bloom. Your own chosen image still comes first.',
        'Seasonal petals, autumn leaves and a quiet winter frost, with night words and fireflies when the season and motion settings allow.',
      ],
    }],
  },
  {
    id: 'release-3-4',
    version: '3.4.0',
    title: 'Private by design',
    sections: [
      {
        title: 'Your privacy',
        items: [
          'Lock my garden, in Settings: your journal is sealed on this device with a passcode, and a 24-word recovery code you keep. It opens with either, or a passkey where your device offers one, and can lock by itself when you step away.',
          'A protected backup: the usual backup file, locked with a passphrase, so it can sit in your downloads or a cloud folder and only you can open it.',
        ],
      },
    ],
  },
  {
    id: 'release-3-3',
    version: '3.3.0',
    releasedOn: '2026-10-27',
    title: 'Out of doors, and for harder days',
    sections: [
      {
        title: 'In the garden',
        items: [
          'A field book of butterflies and plants you see in the wild, with a few words and a photo if you like. Sightings earn nothing; the field notes say where you saw them.',
          'Three good things in nature, a new family of reflection prompts, and what to look for this month where you garden.',
          'Your garden’s year: a look back at the weather, your companions and the lines you starred, ending in a postcard of your garden you can keep or share.',
          'My comfort plan: a private page in your own words for harder days, reached from the support page, Settings and a gentle day.',
        ],
      },
    ],
  },
  {
    id: 'release-3-2',
    version: '3.2.0',
    releasedOn: '2026-10-27',
    title: 'New ways to care',
    sections: [
      {
        title: 'In the garden',
        items: [
          'Breathe with a butterfly: its wings open as you breathe in and close as you breathe out, for one, three or five minutes. Finishing counts as care, once a day.',
          'A young companion can grow alongside one of your goals, and each day the goal is done counts as a day of its care.',
          'Settings can add a daily garden visit to your own calendar. Your calendar does the reminding; the garden sends nothing.',
          'On Sunday evening a letter from Marigold says what your week held. It quotes only lines you star in your journal, or none at all.',
        ],
      },
    ],
  },
  {
    id: 'release-3-1',
    version: '3.1.0',
    releasedOn: '2026-10-27',
    title: 'A kinder rhythm',
    sections: [
      {
        title: 'Today',
        items: [
          'A check-in starts with nothing chosen, and “Not sure today” is an answer of its own. Once you choose, you can add up to five feeling words and your energy.',
          'After a check-in, one gentle next step is offered, and “Not now” puts it away.',
          'Goals sit in compact rows, with Skip, Snooze, Edit and Archive behind ⋯. On a touch screen a swipe completes or skips, and most actions can be undone for a few seconds.',
          'A gentle day shows your first three goals and no counts, until midnight.',
          'Twenty-four goal ideas across the NHS five steps and rest, most with a two-minute version, and sixty reflection prompts with Another prompt and Write freely.',
          'You can choose which plant your next Sunlight tends.',
        ],
      },
      {
        title: 'Moonlight',
        items: [
          'The evening recap says what your day held, keeps up to three notes for tomorrow that can each become a goal, and can end by fading the garden to night.',
          'The hours it opens and closes can be moved in Settings.',
        ],
      },
      {
        title: 'Your journal',
        items: [
          'Days you cared for yourself take the place of the streak, and a missed day never resets them. Settings can hide the numbers.',
          'Search your journal, see a weather calendar by month or a year at a glance, and keep your words as Markdown, a printable page, or check-ins as a spreadsheet.',
          'On this day brings back an entry from a month or a year ago.',
          'You can write for a day you missed. It is marked “Written later” and earns nothing.',
        ],
      },
      {
        title: 'Garden and companions',
        items: [
          'A new egg arrives with a name you can keep or change.',
          'Each butterfly flies in a lane of sky of its own. Tap one to meet it, pet it, or go to its care, where it can have a flight pattern of its own.',
          'Care keeps each companion’s story, saves looks to wear again, and says what the next bond level brings.',
          'Keep giving, a garden pace in Settings, lets a host plant in full bloom bloom again.',
          'A small welcome back after a few days away, and Plant a seed says why when it cannot.',
          'Your own images can be turned, made brighter or darker, and one kept for the night.',
        ],
      },
      {
        title: 'Guide',
        items: [
          'Every species’ fact was checked against field guides, and two more open up as your bond with a companion grows.',
          'My region, in Settings, marks the butterflies and plants native where you garden, with plants to grow for them.',
          'The Guide has contents and one search, and “What does this do?” links open the right part and bring you back.',
        ],
      },
      {
        title: 'Shop',
        items: [
          'Every purchase says what happened, or why nothing was spent. Supplies can be bought one, three or five at a time.',
          'On a phone, the shop’s filters wait behind one Filter button.',
          'Alike jars stack on your shelf, a jar on no plant can be recycled for half its Nectar, with a few seconds to undo, and jars take accented capitals and a few marks.',
          'On the Garden Pass tab, Owned shows the pieces you can wear.',
        ],
      },
      {
        title: 'Sound',
        items: [
          'Two new soundscapes, Soft Rain and Dawn Birdsong, with a volume, a piano that night can bring, and an optional fade-out after 15, 30 or 60 minutes.',
          ...(isAndroidApp()
            ? []
            : ['You choose whether the sound keeps playing in the background.']),
        ],
      },
      {
        title: 'Settings and the app',
        items: [
          'The theme can follow your device or your evening, and text comes in three sizes.',
          'On a phone, five tabs and a More sheet, with today’s Sunlight kept in the header.',
          'A new garden is offered up to three starter goals, and told where it is kept.',
          isAndroidApp()
            ? 'A gentle note in Settings when your last backup is a month old.'
            : 'A gentle note in Settings when your last backup is a month old, and Share backup… where the browser can share a file.',
          '“If you need support now” lists crisis lines, from Settings, the Guide and after a stormy check-in.',
          'What’s new opens by itself once after an update.',
          ...(isAndroidApp()
            ? []
            : [
                'The installed app has shortcuts to Check in, Today and Journal.',
                'Updates are looked for while the garden is open, and Update now reloads every open tab together.',
                'On iPhone and iPad, a short guide shows how to add the garden to your Home Screen, where Safari’s seven-day clean-up does not reach it.',
              ]),
        ],
      },
    ],
  },
  {
    id: 'release-3-0',
    version: '3.0.0',
    title: 'A livelier garden',
    sections: [
      {
        title: 'A garden made personal',
        items: [
          'Four new illustrated scenes, plus your own images with local cropping and media-inclusive garden backups.',
          isAndroidApp()
            ? 'Garden Pass outfits, scenes and personal backdrops come with the optional Garden Pass subscription.'
            : 'Garden Pass is a free PWA preview. No subscription or payment is active.',
        ],
      },
      {
        title: 'Little treasures',
        items: [
          'Twelve new cosmetics, coloured glass letter jars, and a boutique with search, filters and try-on previews.',
          'Headwear and accessories now move with their companion, including caterpillar accessories.',
        ],
      },
      {
        title: 'From seed to wings',
        items: [
          'A complete 25-species directory shows which host to plant and what your current garden can welcome next.',
          'Smooth generated flight tracks are shared by the garden and its miniature previews.',
        ],
      },
      {
        title: 'A softer place to return to',
        items: [
          'Refined botanical surfaces, clearer navigation and solid journal timeline dots.',
        ],
      },
      {
        title: 'Flight',
        items: [
          'Six more flight patterns to choose between: Clover Meander, Breeze Glide, Blossom Bounce, Ribbon Loop, Moonbeam Float and Canopy Dance.',
        ],
      },
      {
        title: isAndroidApp() ? 'Garden Pass' : 'Garden Pass preview',
        items: [
          isAndroidApp()
            ? 'Every Garden Pass outfit can be tried on in the shop before you decide; the subscription is sold through Google Play.'
            : 'Garden Pass outfits are included free in this release so you can try them. No subscription or payment is active.',
        ],
      },
      {
        title: 'Smaller things',
        items: [
          'The garden counts species welcomed rather than butterflies, so two of the same species read as one.',
        ],
      },
    ],
  },
]

export function getRelease(id: string): ReleaseNote | undefined {
  return releases.find((release) => release.id === id)
}
