import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.schemas.message import (
    SendUserMessageRequest,
    ClickInlineButtonRequest,
    MessageResponse
)
from backend.app.services.message_service import message_service

router = APIRouter()

@router.post("", response_model=MessageResponse)
async def send_user_message(
    body: SendUserMessageRequest,
    db: AsyncSession = Depends(get_db)
):
    try:
        return await message_service.send_user_message(
            db=db,
            chat_id=body.chat_id,
            user_id=body.user_id,
            text=body.text,
            media_type=body.media_type,
            media_url=body.media_url,
            file_name=body.file_name,
            reply_to_message_id=body.reply_to_message_id
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/upload", response_model=MessageResponse)
async def send_user_media_message(
    chat_id: int = Form(...),
    user_id: int = Form(...),
    media_type: str = Form(...),  # "photo" | "video" | "document"
    text: str = Form(None),
    reply_to_message_id: int = Form(None),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    if media_type not in ("photo", "video", "document"):
        raise HTTPException(status_code=400, detail="media_type must be one of: photo, video, document")

    filename = file.filename or media_type
    saved_name = f"{uuid.uuid4().hex}_{filename}"
    save_path = settings.upload_dir / saved_name
    content = await file.read()
    with open(save_path, "wb") as f:
        f.write(content)
    media_url = f"{settings.base_url}/uploads/{saved_name}"

    try:
        return await message_service.send_user_message(
            db=db,
            chat_id=chat_id,
            user_id=user_id,
            text=text,
            media_type=media_type,
            media_url=media_url,
            file_name=filename,
            reply_to_message_id=reply_to_message_id
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/inline-click")
async def click_inline_button(
    body: ClickInlineButtonRequest,
    db: AsyncSession = Depends(get_db)
):
    try:
        cbq_id = await message_service.click_inline_button(
            db=db,
            chat_id=body.chat_id,
            user_id=body.user_id,
            message_id=body.message_id,
            callback_data=body.callback_data
        )
        return {"ok": True, "callback_query_id": cbq_id}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
