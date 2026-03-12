import os
import json
import re

NARRATION_PROMPT = """You are a historian chronicling faction politics in a game world.

Current world state:
{state_snapshot_json}

A {event_type} event is occurring between {actor_name} and {target_name}.

Write a 2-3 sentence prose description of this event as it would appear in a history chronicle.
Then provide the state changes as JSON.

Response format:
NARRATION: <prose description>
DELTAS: {{"tension_delta": <int -30 to +30>, "strength_delta_actor": <int -20 to +20>, "strength_delta_target": <int -20 to +20>}}"""

QUERY_PROMPT = """You are an NPC in a game world answering a player's question about faction history.
Answer using ONLY the events listed below. Do not invent facts.

Chronicle events involving the relevant factions:
{events_as_numbered_list}

Player question: {query}

Respond with:
ANSWER: <2-4 sentence historically grounded answer>
SOURCE_EVENTS: <comma-separated event numbers from the list above that support your answer>"""


def _get_client():
    provider = os.environ.get("LLM_PROVIDER", "anthropic").lower()
    if provider == "openai":
        from openai import AsyncOpenAI
        return "openai", AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
    else:
        from anthropic import AsyncAnthropic
        return "anthropic", AsyncAnthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))


def check_api_key_status() -> dict:
    provider = os.environ.get("LLM_PROVIDER", "anthropic").lower()
    if provider == "openai":
        key = os.environ.get("OPENAI_API_KEY", "")
        valid = bool(key and key.strip())
    else:
        key = os.environ.get("ANTHROPIC_API_KEY", "")
        valid = bool(key and key.strip())
    return {"provider": provider, "valid": valid}


def parse_narration_response(text: str) -> tuple[str, dict]:
    narration = ""
    deltas = {"tension_delta": 0, "strength_delta_actor": 0, "strength_delta_target": 0}

    narration_match = re.search(r"NARRATION:\s*(.+?)(?=DELTAS:|$)", text, re.DOTALL)
    if narration_match:
        narration = narration_match.group(1).strip()

    deltas_match = re.search(r"DELTAS:\s*(\{.+?\})", text, re.DOTALL)
    if deltas_match:
        try:
            parsed = json.loads(deltas_match.group(1))
            for key in ["tension_delta", "strength_delta_actor", "strength_delta_target"]:
                if key in parsed:
                    val = int(parsed[key])
                    # Clamp to ±30
                    deltas[key] = max(-30, min(30, val))
        except (json.JSONDecodeError, ValueError):
            pass

    if not narration:
        narration = text.strip()

    return narration, deltas


def parse_query_response(text: str, events: list) -> tuple[str, list[str]]:
    answer = ""
    source_event_ids = []

    answer_match = re.search(r"ANSWER:\s*(.+?)(?=SOURCE_EVENTS:|$)", text, re.DOTALL)
    if answer_match:
        answer = answer_match.group(1).strip()

    source_match = re.search(r"SOURCE_EVENTS:\s*(.+?)$", text, re.DOTALL)
    if source_match:
        raw_sources = source_match.group(1).strip()
        # Parse comma-separated event numbers
        number_strs = re.findall(r"\d+", raw_sources)
        for num_str in number_strs:
            idx = int(num_str) - 1  # 1-indexed in prompt
            if 0 <= idx < len(events):
                event_id = events[idx].get("event_id")
                if event_id:
                    source_event_ids.append(event_id)

    if not answer:
        answer = text.strip()

    return answer, source_event_ids


async def narrate_event(
    state_snapshot: dict,
    event_type: str,
    actor_name: str,
    target_name: str,
) -> tuple[str, dict]:
    prompt = NARRATION_PROMPT.format(
        state_snapshot_json=json.dumps(state_snapshot, indent=2),
        event_type=event_type,
        actor_name=actor_name,
        target_name=target_name if target_name else "no specific target",
    )

    provider, client = _get_client()

    if provider == "openai":
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
        )
        text = response.choices[0].message.content or ""
    else:
        response = await client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=300,
            messages=[{"role": "user", "content": prompt}],
        )
        text = response.content[0].text if response.content else ""

    narration, deltas = parse_narration_response(text)
    return narration, deltas


async def answer_query(events: list[dict], query: str) -> tuple[str, list[str]]:
    numbered_events = "\n".join(
        f"{i+1}. [Tick {e.get('tick', '?')}] {e.get('event_type', 'event')}: {e.get('narration', '')}"
        for i, e in enumerate(events)
    )

    prompt = QUERY_PROMPT.format(
        events_as_numbered_list=numbered_events if numbered_events else "(no events found)",
        query=query,
    )

    provider, client = _get_client()

    if provider == "openai":
        response = await client.chat.completions.create(
            model="gpt-4o",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=500,
        )
        text = response.choices[0].message.content or ""
    else:
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=500,
            messages=[{"role": "user", "content": prompt}],
        )
        text = response.content[0].text if response.content else ""

    answer, source_event_ids = parse_query_response(text, events)
    return answer, source_event_ids
