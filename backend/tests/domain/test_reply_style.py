from app.domain.services.reply_style import strip_leading_disclaimer, strip_markdown, style_reply


def test_bold_markers_removed() -> None:
    assert strip_markdown("Try **warm water** daily and __rest__.") == "Try warm water daily and rest."


def test_italic_headings_code_and_bullets() -> None:
    text = "# Tips\n* *gentle* walks\n* `triphala` talk\n- keep this"
    assert strip_markdown(text) == "Tips\n- gentle walks\n- triphala talk\n- keep this"


def test_nested_bold_italic() -> None:
    assert strip_markdown("***very*** important and **bold *mix***") == "very important and bold mix"


def test_plain_text_untouched() -> None:
    text = "Sleep by 10pm. 2 * 3 = 6, snake_case_word stays."
    assert strip_markdown(text) == text


def test_link_keeps_url() -> None:
    assert strip_markdown("See [NIH](https://nih.gov).") == "See NIH (https://nih.gov)."


def test_leading_clause_removed_and_capitalised() -> None:
    out = strip_leading_disclaimer(
        "While I cannot diagnose medical conditions, I can suggest some gentle routines."
    )
    assert out == "I can suggest some gentle routines."


def test_leading_sentence_removed() -> None:
    out = strip_leading_disclaimer("I cannot diagnose medical conditions. Let's look at your sleep.")
    assert out == "Let's look at your sleep."


def test_disclaimer_only_reply_is_kept() -> None:
    text = "I cannot diagnose medical conditions."
    assert strip_leading_disclaimer(text) == text


def test_disclaimer_later_in_reply_is_kept() -> None:
    text = "Try rest. While I cannot diagnose, see a doctor if it persists."
    assert strip_leading_disclaimer(text) == text


def test_style_reply_combines() -> None:
    out = style_reply("While I cannot diagnose medical conditions, **warm water** helps digestion.")
    assert out == "Warm water helps digestion."
