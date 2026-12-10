"""
Тестовый бот на pyTelegramBotAPI (telebot) для проверки загрузки
фото и видео, присланных пользователем в Telegram Simulator.

Сохраняет полученный файл рядом со скриптом.
"""

import os

import requests
import telebot
from telebot import apihelper

# Перенаправляем Bot API на локальный симулятор
SIMULATOR_URL = "http://127.0.0.1:8000"
apihelper.API_URL = SIMULATOR_URL + "/bot{0}/{1}"

TOKEN = "1:DEUWJwalw3vVPNQ--Z0mCv_TGUGGDGdoM7O"
bot = telebot.TeleBot(TOKEN)

SAVE_DIR = os.path.dirname(os.path.abspath(__file__))


def get_media_url(chat_id: int, message_id: int):
    """
    Эмулятор не реализует getFile/download_file как настоящий Telegram,
    зато отдаёт реальный media_url через свой служебный REST API —
    им и пользуемся для теста.
    """
    resp = requests.get(f"{SIMULATOR_URL}/api/chats/{chat_id}/messages")
    resp.raise_for_status()
    for msg in resp.json():
        if msg["id"] == message_id:
            return msg.get("media_url"), msg.get("file_name")
    return None, None


def save_media(message, media_type: str):
    media_url, file_name = get_media_url(message.chat.id, message.message_id)
    if not media_url:
        bot.reply_to(message, "Не нашёл файл через внутренний API симулятора 🤔")
        return

    ext = os.path.splitext(file_name or "")[1]
    if not ext:
        ext = ".jpg" if media_type == "photo" else ".mp4"

    local_name = f"{media_type}_{message.message_id}{ext}"
    local_path = os.path.join(SAVE_DIR, local_name)

    file_resp = requests.get(media_url)
    file_resp.raise_for_status()
    with open(local_path, "wb") as f:
        f.write(file_resp.content)

    caption = message.caption or "без подписи"
    bot.reply_to(
        message,
        f"✅ Сохранил {media_type} как {local_name}\n"
        f"Подпись: {caption}"
    )
    print(f"[saved] {local_path}")


@bot.message_handler(content_types=["photo"])
def handle_photo(message):
    save_media(message, "photo")


@bot.message_handler(content_types=["video"])
def handle_video(message):
    save_media(message, "video")


@bot.message_handler(commands=["start"])
def send_welcome(message):
    bot.reply_to(message, "Пришли мне фото или видео — сохраню файл рядом с собой и подтвержу.")


if __name__ == "__main__":
    print("Бот для проверки фото/видео запущен...")
    bot.infinity_polling()
