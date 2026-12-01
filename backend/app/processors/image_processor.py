"""Image validation, quality scoring, and preprocessing using Pillow and NumPy."""

import io
from dataclasses import dataclass

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps, UnidentifiedImageError

from app.core.config import get_settings
from app.core.exceptions import ValidationAppError


@dataclass
class ImageAssessment:
    width: int
    height: int
    quality_score: float
    issues: list[str]
    preprocessed_image: Image.Image


def assess_and_preprocess_image(data: bytes) -> ImageAssessment:
    """Validate an image, compute an objective quality score (0-100), and preprocess for OCR."""
    settings = get_settings()
    try:
        with Image.open(io.BytesIO(data)) as probe:
            probe.verify()
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img)
        img.load()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValidationAppError(
            message="Uploaded image appears corrupted or unreadable.",
            code="CORRUPT_IMAGE",
            field="file",
        ) from exc

    width, height = img.size
    issues: list[str] = []

    # 1. Resolution score (max 40 pts)
    min_w = settings.MIN_IMAGE_WIDTH
    min_h = settings.MIN_IMAGE_HEIGHT
    if width < min_w or height < min_h:
        res_ratio = min(width / max(min_w, 1), height / max(min_h, 1))
        res_score = max(10.0, 40.0 * res_ratio)
        issues.append(f"Low resolution ({width}x{height}px; recommended >= {min_w}x{min_h}px)")
    else:
        res_score = 40.0

    # Grayscale for quality metrics and OCR preprocessing
    gray = img.convert("L")
    arr = np.asarray(gray, dtype=np.float32)

    # 2. Contrast & brightness score (max 30 pts)
    mean_lum = float(arr.mean())
    std_lum = float(arr.std())
    contrast_score = 30.0
    if mean_lum < 45.0:
        contrast_score -= 15.0
        issues.append("Image appears too dark")
    elif mean_lum > 235.0:
        contrast_score -= 12.0
        issues.append("Image appears overexposed or washed out")
    if std_lum < 20.0:
        contrast_score -= 15.0
        issues.append("Very low contrast; text may be hard to read")
    contrast_score = max(0.0, contrast_score)

    # 3. Sharpness / edge variance score (max 30 pts)
    if arr.shape[0] >= 4 and arr.shape[1] >= 4:
        gx = np.diff(arr, axis=1)
        gy = np.diff(arr, axis=0)
        edge_energy = float(np.mean(np.abs(gx)) + np.mean(np.abs(gy)))
        if edge_energy < 6.0:
            sharpness_score = max(5.0, (edge_energy / 6.0) * 20.0)
            issues.append("Image appears blurry or lacks sharp text edges")
        else:
            sharpness_score = min(30.0, 15.0 + (edge_energy / 20.0) * 15.0)
    else:
        sharpness_score = 10.0
        issues.append("Image dimensions are too small for sharpness analysis")

    quality_score = round(min(100.0, max(0.0, res_score + contrast_score + sharpness_score)), 2)

    # Preprocessing pipeline for OCR: upscale small images, autocontrast, denoise, sharpen
    processed = gray
    if width < 1200:
        scale = min(2.0, 1200.0 / max(width, 1))
        new_size = (max(1, int(width * scale)), max(1, int(height * scale)))
        processed = processed.resize(new_size, Image.Resampling.LANCZOS)

    processed = ImageOps.autocontrast(processed, cutoff=1)
    processed = processed.filter(ImageFilter.MedianFilter(size=3))
    processed = ImageEnhance.Contrast(processed).enhance(1.3)

    return ImageAssessment(
        width=width,
        height=height,
        quality_score=quality_score,
        issues=issues,
        preprocessed_image=processed,
    )

