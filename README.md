# Sakinah · سكينة

> أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
> *Verily, in the remembrance of Allah do hearts find rest.* — Ar-Ra'd 13:28

**Website:** https://sakinah-plugin.pages.dev

A Claude Code plugin that gently reminds you of prayer times, keeps a word of encouragement in view,
helps you count your tasbih, and reminds you that every outcome is in the hands of Allah. Arabic and English.

## What it does

- **Prayer reminder:** once per prayer, 20 minutes before it starts, the next time you use Claude Code:
  ```
  🕌 Asr in 18 min (3:43 PM) · بقي ١٨ دقيقة على صلاة العصر
  أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
  Alā bidhikrillāhi taṭmaʾinnul-qulūb
  Verily, in the remembrance of Allah do hearts find rest. — Ar-Ra'd 13:28
  ```
- **Tawakkul at session start:** your next prayer time and a reminder of reliance on Allah.
- **`/sakinah:times`:** shows today's prayer times and the Hijri date.
- **`/sakinah:qibla`:** a compass in your terminal pointing to the Kaaba, with bearing and distance. Calculated locally.
- **`/sakinah:statusline`:** (optional) a live status line:
  ```
  ☾  Asr  العصر  3:43 PM                    ━━━━━━━━━━━━━━  in 17m

  ◦  Subḥān Allāh  ●●●●●●○○○○○  12/33                  today 45   ⌥A

  ✦  إن  الله  مع  الصابرين
     Allah is with the patient                        Al-Baqarah 2:153
  ```
  - In the last 20 minutes before a prayer, the bar and countdown turn amber.
  - For 10 minutes after a prayer's time begins, the line says so: `☾ Asr العصر has begun · 3m ago`.
  - A finished set shows `✓ complete` for a moment, then the next dhikr starts at 0; after 100 it begins again with Subḥān Allāh. The counting hint is spelled out until your first count, then shrinks to `+⏎` (or your shortcut key, such as `⌥A`).

  - The ✦ line takes turns between encouragement (patience, hope, trust in Allah) and duas, most of all for
  forgiveness. It changes every 5 minutes (adjustable) through 31 short verses, duas and sahih hadith, each in bold Arabic with its meaning and source.
- **Tasbih counter:** type `+` and press Enter to count one dhikr (`+++` counts three). The prompt never reaches
  Claude, so it costs nothing. The counter goes through six sets, one after another, then starts again:
  1. Tasbih of Fatimah: SubhanAllah ×33, Alhamdulillah ×33, Allahu Akbar ×34 (Bukhari 3705)
  2. Astaghfirullāh ×100 (Muslim 2702)
  3. Subḥān Allāhi wa biḥamdih ×100 (Bukhari 6405)
  4. Lā ilāha illā Allāh ×100 (Tirmidhi 3383)
  5. Allāhumma ṣalli ʿalā Muḥammad ×100 (Muslim 408)
  6. Lā ḥawla wa lā quwwata illā billāh ×100 (Bukhari 6384)

  Where a hadith gives no number, 100 is used as a round count.
  ```
  ◦ سُبْحَانَ اللَّهِ  Subḥān Allāh  12/33 · today 12
  ```
  `/sakinah:tasbih` shows the sets and where you are; `/sakinah:tasbih next` skips to the next set;
  `/sakinah:tasbih reset` starts today's count again.
- **Tasbih keyboard shortcut (Mac):** count from anywhere, even while Claude is working, without typing in
  the prompt. Run `/sakinah:tasbih setup` once: it opens the shared
  [Tasbih shortcut](https://www.icloud.com/shortcuts/efa8e77ee2314b749385277491606d94) so you can add it in
  one click, then pick a key combo (we suggest ⌥A) in its details. Each press runs `~/.sakinah/tasbih`, which
  counts one, and the status line updates within a second.
- **Ramadan mode:** in Ramadan the status line counts down to **Iftar** (Maghrib) and **Suhoor ends** (Fajr) automatically.
- On Fridays, Dhuhr is shown as Jumu'ah.

Reminders are shown **to you only**. They are never added to Claude's context, so they
use no tokens and don't change how Claude works.

## Install

Paste this in your terminal, then start Claude Code:

```
claude plugin marketplace add hassancode1/sakinah && claude plugin install sakinah@sakinah
```

That's all. The first session finds your location and turns on the status line (unless you already have
one of your own, which is never replaced). No dependencies: Claude Code's built-in Node is enough.

Already inside Claude Code? Run `/plugin marketplace add hassancode1/sakinah`, then
`/plugin install sakinah@sakinah`. The status line turns on with your next message.

## Uninstall

Inside Claude Code, run:

```
/sakinah:uninstall
```

It takes out the status line, deletes `~/.sakinah` and uninstalls the plugin. Restart Claude Code to finish.
A status line of your own is never touched. If you added the Tasbih keyboard shortcut, delete it in the Shortcuts app.

Already removed the plugin with `claude plugin uninstall`? That leaves the status line and `~/.sakinah` behind.
Clear them with:

```
rm -rf ~/.sakinah && node -e 'const f=require("os").homedir()+"/.claude/settings.json",fs=require("fs"),s=JSON.parse(fs.readFileSync(f));if((s.statusLine?.command||"").includes(".sakinah")){delete s.statusLine;fs.writeFileSync(f,JSON.stringify(s,null,2)+"\n")}'
```

## How location works

Your approximate location (city level) is detected from your IP address via
[ipwho.is](https://ipwho.is) (or [ipapi.co](https://ipapi.co) as a fallback) when a session starts, at most once a day.
It is cached in `~/.sakinah/location.json`. Prayer times are then **calculated on
your machine**, with no prayer-time API involved.

The calculation method is chosen from your country: Umm al-Qura for Saudi Arabia, ISNA for North America,
Egyptian for Egypt and the Levant, Karachi with Hanafi Asr for South Asia, and so on. Everywhere else uses Muslim World League.

## Settings (optional)

Create `~/.sakinah/config.json` to override anything:

```json
{
  "method": "MWL",
  "asr": "Standard",
  "leadMinutes": 20,
  "dhikrMinutes": 5,
  "words": "both",
  "harakat": false,
  "transliteration": false,
  "latitude": 21.4225,
  "longitude": 39.8262,
  "city": "Makkah",
  "timezone": "Asia/Riyadh"
}
```

- `method`: `MWL`, `ISNA`, `Egypt`, `Makkah`, `Karachi`, `Gulf`, `Kuwait`, `Qatar`, `Turkey`, `Singapore`, `Algeria`, `Morocco`, `Tunisia`
- `asr`: `Standard` (Shafi'i, Maliki, Hanbali) or `Hanafi`
- `leadMinutes`: how many minutes before each prayer the reminder appears (default 20).
- `dhikrMinutes`: how often the status-line encouragement changes, in minutes (default 5; use 1440 for one per day).
- `words`: what the ✦ line shows: `both` (default), `encouragement` or `duas`.
- `tasbihKey`: the shortcut key shown on the tasbih line. `/sakinah:tasbih setup` sets it to `⌥A`; `/sakinah:tasbih setup ⌃⌥T` sets another.
- `transliteration`: `true` adds the transliteration to the ✦ line (off by default to keep it short).
- `harakat`: `true` shows vowel marks on the status-line Arabic. They are off by default because they are hard to read at terminal size.
- Setting `latitude` and `longitude` turns off IP detection completely.

After a VPN or a trip, run `/sakinah:refresh` to re-detect your location.

## Note on Arabic in terminals

Some terminals render right-to-left Arabic text imperfectly, with letters disconnected or in reverse order.
iTerm2, WezTerm, Kitty and the VS Code terminal generally handle it well.
