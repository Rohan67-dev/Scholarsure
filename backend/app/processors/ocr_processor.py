"""OCR provider abstraction with Tesseract implementation and availability checks."""

import shutil
from abc import ABC, abstractmethod
from dataclasses import dataclass

import pytesseract
from PIL import Image
from pytesseract import Output

from app.core.config import get_settings
from app.core.logging import get_logger


logger = get_logger(__name__)


@dataclass
class OCRPageResult:
    text: str
    confidence: float
    engine: str
    language_used: str
    warnings: list[str]


class OCRProvider(ABC):
    """Abstract OCR provider interface to support Tesseract or future AI/cloud OCR."""

    @abstractmethod
    def is_available(self) -> bool:
        """Return True if the OCR backend is ready on this host."""

    @abstractmethod
    def extract_text(self, image: Image.Image) -> OCRPageResult:
        """Run OCR on a preprocessed PIL image."""


def _resolve_tesseract_cmd() -> str | None:
    settings = get_settings()
    if settings.TESSERACT_PATH:
        return settings.TESSERACT_PATH
    return shutil.which("tesseract")


class TesseractOCRProvider(OCRProvider):
    """Tesseract-based OCR provider supporting eng and eng+mar when traineddata is installed."""

    def __init__(self, language: str | None = None) -> None:
        settings = get_settings()
        self.language = language or settings.OCR_LANGUAGE
        cmd = _resolve_tesseract_cmd()
        if cmd:
            pytesseract.pytesseract.tesseract_cmd = cmd

    def is_available(self) -> bool:
        cmd = _resolve_tesseract_cmd()
        if not cmd:
            return False
        try:
            pytesseract.get_tesseract_version()
            return True
        except Exception:
            return False

    def _pick_language(self) -> tuple[str, list[str]]:
        warnings: list[str] = []
        try:
            available = set(pytesseract.get_languages(config=""))
        except Exception:
            return "eng", ["Could not query Tesseract language packs; defaulting to eng."]

        requested = [lang.strip() for lang in self.language.split("+") if lang.strip()]
        supported = [lang for lang in requested if lang in available]
        missing = [lang for lang in requested if lang not in available]
        if missing:
            warnings.append(f"OCR language pack(s) not installed: {', '.join(missing)}")
        if not supported:
            return "eng", warnings
        return "+".join(supported), warnings

    def extract_text(self, image: Image.Image) -> OCRPageResult:
        if not self.is_available():
            return OCRPageResult(
                text="",
                confidence=0.0,
                engine="tesseract",
                language_used="none",
                warnings=["Tesseract OCR executable is not installed or not found in PATH."],
            )

        lang, warnings = self._pick_language()
        try:
            data = pytesseract.image_to_data(image, lang=lang, output_type=Output.DICT)
            words: list[str] = []
            confs: list[float] = []
            for txt, conf_raw in zip(data.get("text", []), data.get("conf", [])):
                cleaned = (txt or "").strip()
                if not cleaned:
                    continue
                words.append(cleaned)
                try:
                    conf_val = float(conf_raw)
                    if conf_val >= 0:
                        confs.append(conf_val)
                except (TypeError, ValueError):
                    pass

            full_text = pytesseract.image_to_string(image, lang=lang).strip()
            avg_conf = round(sum(confs) / len(confs), 2) if confs else (50.0 if full_text else 0.0)
            return OCRPageResult(
                text=full_text,
                confidence=avg_conf,
                engine="tesseract",
                language_used=lang,
                warnings=warnings,
            )
        except Exception as exc:
            logger.warning("Tesseract OCR execution failed: %s", str(exc))
            return OCRPageResult(
                text="",
                confidence=0.0,
                engine="tesseract",
                language_used=lang,
                warnings=[f"Tesseract OCR failed: {exc}"],
            )


class MockOCRProvider(OCRProvider):
    """Deterministic mock OCR provider for environments without Tesseract."""

    def is_available(self) -> bool:
        return True

    def extract_text(self, image: Image.Image) -> OCRPageResult:
        return OCRPageResult(
            text="",
            confidence=0.0,
            engine="mock",
            language_used="eng",
            warnings=["MockOCRProvider active; no real OCR performed on raster images."],
        )


def get_ocr_provider() -> OCRProvider:
    settings = get_settings()
    if settings.OCR_PROVIDER == "mock":
        return MockOCRProvider()
    return TesseractOCRProvider()

