"""Attendance maths. t is the target as a fraction (0.75)."""
import math


def percentage(attended: int, total: int) -> float:
    return round(attended * 100 / total, 1) if total else 0.0


def can_skip(attended: int, total: int, target: int) -> int:
    """Most lectures that can still be missed while staying at or above the target."""
    t = target / 100
    if total == 0:
        return 0
    return max(0, math.floor(attended / t - total + 1e-9))


def must_attend(attended: int, total: int, target: int):
    """Fewest consecutive lectures to attend to reach the target; None if impossible (target 100 and already below)."""
    t = target / 100
    if total == 0 or attended / total >= t - 1e-12:
        return 0
    if t >= 1:
        return None
    return math.ceil((t * total - attended) / (1 - t) - 1e-9)
