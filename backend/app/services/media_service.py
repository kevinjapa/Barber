from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

UPLOAD_DIR = Path("uploads/services")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
PROFILE_UPLOAD_DIR = Path("uploads/profiles")
PROFILE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024


def upload_image(image: UploadFile) -> str:
    if image:
        filename = Path(image.filename or "image").name
        unique_filename = f"{uuid4().hex}_{filename}"
        image_path = UPLOAD_DIR / unique_filename
        with open(image_path, "wb") as file:
            file.write(image.file.read())

        return str(image_path)


def upload_profile_image(image: UploadFile) -> str:
    content = image.file.read(MAX_PROFILE_IMAGE_SIZE + 1)
    if not content:
        raise ValueError("La imagen está vacía.")
    if len(content) > MAX_PROFILE_IMAGE_SIZE:
        raise ValueError("La foto de perfil no puede superar 5 MB.")

    if content.startswith(b"\xff\xd8\xff"):
        extension = ".jpg"
    elif content.startswith(b"\x89PNG\r\n\x1a\n"):
        extension = ".png"
    elif content.startswith(b"RIFF") and content[8:12] == b"WEBP":
        extension = ".webp"
    else:
        raise ValueError("La foto debe estar en formato JPG, PNG o WebP.")

    image_path = PROFILE_UPLOAD_DIR / f"{uuid4().hex}{extension}"
    with open(image_path, "wb") as file:
        file.write(content)
    return str(image_path)


def delete_image(image_path: str) -> None:
    path = Path(image_path)
    if path.exists():
        path.unlink()
