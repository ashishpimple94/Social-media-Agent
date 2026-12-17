from app.db.models import User
from app.services.brand_knowledge import retrieve_brand_context


def test_specific_topic_wins_and_general_style_is_preserved():
    user = User(brand_guide="Visual: navy\nPrompt[Diwali]: candles\nPrompt[Diwali lamp]: brass diyas")
    context = retrieve_brand_context(user, "Deepavali lamp offer")
    assert context["visual"] == "navy. brass diyas"
    assert context["sources"] == ["Brand guide"]
    assert retrieve_brand_context(user, "Summer")["visual"] == "navy"


def test_faq_alias_and_adjacent_questions_do_not_mix_products():
    user = User(product_faq=(
        "Q: Lantern price?\nA: $30\nQuestion: Kettle price?\nAnswer: $40\n"
        "Q: Kettle delivery?\nA: Five days"
    ))
    assert retrieve_brand_context(user, "Kettle cost")["facts"] == ["$40"]
    assert retrieve_brand_context(user, "Kettle shipping")["facts"] == ["Five days"]


def test_unmatched_or_anonymous_brief_has_no_context():
    user = User(brand_guide="Prompt[Trail Lantern]: woodland", product_faq="Q: What is shipping?\nA: Free")
    assert retrieve_brand_context(user, "What is a trail map?") is None
    assert retrieve_brand_context(None, "Trail Lantern") is None
    assert retrieve_brand_context(user, "") is None
