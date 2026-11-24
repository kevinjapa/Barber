from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

UPLOAD_DIR = Path("uploads/services")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def upload_image(image: UploadFile) -> str:
    if image:
        filename = Path(image.filename or "image").name
        unique_filename = f"{uuid4().hex}_{filename}"
        image_path = UPLOAD_DIR / unique_filename
        with open(image_path, "wb") as file:
            file.write(image.file.read())

        return str(image_path)


def delete_image(image_path: str) -> None:
    path = Path(image_path)
    if path.exists():
        path.unlink()
