"""Deterministic reply styling. Runs on every LLM chat reply before it is shown or stored.

The prompts already ask the model for plain text with no boilerplate opener, but
models drift, so this is the safety net:

* strips Markdown (the chat UI renders plain text, so `**bold**` would show as
  literal asterisks);
* drops a leading "While I cannot diagnose..." style opener. That caveat now lives
  as a standing disclaimer in the UI instead of being repeated on every reply.

Pure functions only (no DB/HTTP/SDK), like the rest of `domain/services`.
"""

from __future__ import annotations

import re

# "While I cannot diagnose medical conditions, <rest>" -> "<Rest>"
_LEADING_CLAUSE = re.compile(
    r"^\s*(?:while|although|though|whilst)\s+i\s+(?:can\s?not|can't|am\s+not\s+able\s+to|am\s+unable\s+to|"
    r"do\s+not|don't)\s+(?:diagnose|provide\s+(?:a\s+)?(?:medical\s+)?diagnos[ie]s)[^,.;:!?\n]*[,;:]\s*",
    re.IGNORECASE,
)
# "I cannot diagnose medical conditions." as a standalone opening sentence.
_LEADING_SENTENCE = re.compile(
    r"^\s*(?:as\s+an?\s+[^,.\n]{0,60},\s*)?i\s+(?:can\s?not|can't|am\s+not\s+able\s+to|am\s+unable\s+to)\s+"
    r"(?:diagnose|provide\s+(?:a\s+)?(?:medical\s+)?diagnos[ie]s)[^.!?\n]*[.!?]+\s*",
    re.IGNORECASE,
)

_FENCE = re.compile(r"```[^\n]*\n?(.*?)```", re.DOTALL)
_HEADING = re.compile(r"^[ \t]{0,3}#{1,6}[ \t]+", re.MULTILINE)
_BLOCKQUOTE = re.compile(r"^[ \t]{0,3}>[ \t]?", re.MULTILINE)
_STAR_BULLET = re.compile(r"^([ \t]*)[*+][ \t]+", re.MULTILINE)
_HRULE = re.compile(r"^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$\n?", re.MULTILINE)
_BOLD = re.compile(r"(\*\*|__)(?=\S)(.+?)(?<=\S)\1", re.DOTALL)
_ITALIC_STAR = re.compile(r"(?<![*\w])\*(?=[^\s*])([^*\n]+?)(?<=[^\s*])\*(?![*\w])")
_ITALIC_UNDERSCORE = re.compile(r"(?<![_\w])_(?=[^\s_])([^_\n]+?)(?<=[^\s_])_(?![_\w])")
_INLINE_CODE = re.compile(r"`([^`\n]+)`")
_LINK = re.compile(r"\[([^\]\n]+)\]\((https?://[^)\s]+)\)")


def strip_markdown(text: str) -> str:
    """Convert common Markdown to clean plain text (bullets become `- `)."""
    if not text:
        return text
    out = _FENCE.sub(lambda m: m.group(1).strip("\n"), text)
    out = _HRULE.sub("", out)
    out = _HEADING.sub("", out)
    out = _BLOCKQUOTE.sub("", out)
    out = _STAR_BULLET.sub(r"\1- ", out)
    out = _LINK.sub(r"\1 (\2)", out)
    # Bold may nest around italics, so run until stable.
    previous = None
    while previous != out:
        previous = out
        out = _BOLD.sub(r"\2", out)
    out = _ITALIC_STAR.sub(r"\1", out)
    out = _ITALIC_UNDERSCORE.sub(r"\1", out)
    out = _INLINE_CODE.sub(r"\1", out)
    return out


def strip_leading_disclaimer(text: str) -> str:
    """Remove a boilerplate "I cannot diagnose..." opener, keeping the rest of the reply."""
    if not text:
        return text
    cleaned = _LEADING_CLAUSE.sub("", text, count=1)
    if cleaned == text:
        cleaned = _LEADING_SENTENCE.sub("", text, count=1)
    if cleaned == text:
        return text
    cleaned = cleaned.lstrip()
    if not cleaned:
        # The whole reply was the disclaimer; leave it rather than return nothing.
        return text
    return cleaned[0].upper() + cleaned[1:]


def style_reply(text: str) -> str:
    """Plain text, no boilerplate opener."""
    if not text or not text.strip():
        return text
    return strip_leading_disclaimer(strip_markdown(text)).strip()
