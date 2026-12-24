# Sophia on Telegram — 100% Free Setup Guide

Telegram Bot API is **100% free** with unlimited messages and no credit card required.
When you message Sophia on Telegram (text or voice note), she replies with:
1. Warm spoken English response + Gujarati translation
2. Grammar correction & natural phrasing tip
3. Fluency score & follow-up question
4. A **Voice Note** of Sophia speaking her reply!

---

## 1. Create Your Free Bot via `@BotFather`
1. Open Telegram and search for **`@BotFather`** (verified blue tick).
2. Send `/newbot`.
3. Give your bot a display name (e.g. `Sophia Eye Connect`) and a username ending in `bot` (e.g. `sophia_eyeconnect_bot`).
4. `@BotFather` will give you a **Bot Token** like `1234567890:ABCdef...`. Copy it!

## 2. Add Environment Variables on Vercel
Open **Vercel Project → Settings → Environment Variables** and add:

| Variable | Required | Value |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Your Google Gemini API key |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from `@BotFather` |
| `TELEGRAM_WEBHOOK_SECRET` | Optional | Any random phrase (e.g. `sophia_secret_2027`) to secure webhook calls |
| `TELEGRAM_DEFAULT_MOTHER_TONGUE` | Optional | `gujarati` (default), `hindi`, or `english` |
| `TELEGRAM_DEFAULT_LEVEL` | Optional | `Beginner` (default), `Intermediate`, or `Workplace Pro` |
| `TELEGRAM_VOICE_REPLIES` | Optional | `true` (default) or `false` |

Redeploy your Vercel project after saving.

## 3. Connect the Webhook (1 Click)
Once deployed on Vercel (`https://<your-vercel-domain>`):
- Open your Eye Connect app → **Settings (Key icon)** → click **Connect Telegram Webhook**.
- **Or** open/POST `https://<your-vercel-domain>/api/telegram/setup` (or via curl):
  ```bash
  curl -X POST https://<your-vercel-domain>/api/telegram/setup
  ```
- This automatically registers `https://<your-vercel-domain>/api/telegram/webhook` and sets all `/commands` in Telegram!

## 4. Start Practicing!
Open your bot in Telegram, tap **Start**, and send any text or voice note in English, Gujarati, or Gujlish.

### Telegram Commands
- `/start` — Welcome message & quick guide
- `/roadmap` — Full 10-Day Basic-to-Advance English Speaking path
- `/lesson` (or `/lesson_1` .. `/lesson_10`) — Start a small daily topic lesson
- `/next` — Move to the next day’s topic
- `/topic <name>` — Practice any specific topic (e.g. `/topic doctor`, `/topic job interview`)
- `/help` — Show commands & current settings
- `/gujarati`, `/hindi`, `/english` — Switch helper language
- `/beginner`, `/intermediate`, `/pro` — Switch English level
- `/voice_on` / `/voice_off` — Toggle Sophia voice note replies
- `/reset` — Start a fresh conversation
