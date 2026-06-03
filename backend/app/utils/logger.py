import logging
import sys
from app.config import get_settings


def setup_logger(name: str = "netra") -> logging.Logger:
    """
    Configure and return a structured logger instance.
    Log level is driven by the DEBUG env flag.
    """
    settings = get_settings()
    level = logging.DEBUG if settings.DEBUG else logging.INFO

    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)

    logger = logging.getLogger(name)
    logger.setLevel(level)

    # Prevent duplicate handlers on reload
    if not logger.handlers:
        logger.addHandler(handler)

    return logger


# Shared application logger
logger = setup_logger()
