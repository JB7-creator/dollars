"""Google sync: pulls calendar (±7 days) and last inbox emails into local facts.

Read-only scopes for v1. OAuth first run opens your browser; token saved under tokens/.
Based on Google's official quickstart pattern (fetched Nov 2026).
"""
import base64
import os
from datetime import datetime, timedelta, timezone

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

import config
import db

SCOPES = [
    "https://www.googleapis.com/auth/calendar.readonly",
    "https://www.googleapis.com/auth/gmail.readonly",
]


def _creds(name, scopes):
    os.makedirs(config.TOKEN_DIR, exist_ok=True)
    token_path = os.path.join(config.TOKEN_DIR, name)
    creds = None
    if os.path.exists(token_path):
        creds = Credentials.from_authorized_user_file(token_path, scopes)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(config.CREDS_PATH, scopes)
            creds = flow.run_local_server(port=0)  # opens browser, then closes
        with open(token_path, "w", encoding="utf-8") as f:
            f.write(creds.to_json())
    return creds, token_path


def _svc(kind):
    token = f"token_{kind}.json"
    scopes = [f"https://www.googleapis.com/auth/{kind}.readonly"]
    creds, _ = _creds(token, scopes)
    if kind == "calendar":
        return build("calendar", "v3", credentials=creds)
    return build("gmail", "v1", credentials=creds)


# ---------------- calendar ----------------
def get_events(days_ahead=7, days_back=7):
    service = _svc("calendar")
    now = datetime.now(timezone.utc)
    out = []
    resp = service.events().list(
        calendarId="primary",
        timeMin=(now - timedelta(days=days_back)).isoformat(),
        timeMax=(now + timedelta(days=days_ahead)).isoformat(),
        singleEvents=True, orderBy="startTime", showDeleted=False,
    ).execute()
    for ev in resp.get("items", []):
        start = ev["start"].get("dateTime", ev["start"].get("date", ""))
        end = ev["end"].get("dateTime", ev["end"].get("date", ""))
        if ev.get("summary") == "" or ev.get("transparency") == "transparent":
            continue
        out.append({"start": start, "end": end, "title": ev.get("summary", "(untitled)"),
                    "attendees": len(ev.get("attendees") or [])})
    return out


def format_events(events):
    if not events:
        return "No events found. (Calendar empty = total control of every hour.)"
    lines = []
    for ev in events:
        s = ev["start"][:16].replace("T", " ")
        gap = f"attendees={ev['attendees']}" if ev["attendees"] else "solo"
        lines.append(f"- {s}  {ev['title']}  ({gap})")
    return "\n".join(lines)


# ---------------- gmail ----------------
def get_inbox(max_results=30):
    service = _svc("gmail")
    ids = service.users().messages().list(userId="me", labelIds=["INBOX"],
                                          maxResults=max_results).execute().get("messages", [])
    rows = []
    for m in ids:
        msg = service.users().messages().get(userId="me", id=m["id"],
                                             format="metadata").execute()
        headers = {h["name"].lower(): h["value"] for h in
                   msg["payload"]["headers"]}
        snippet = msg.get("snippet", "")[:160]
        # needs action heuristic: unread, or sender-side flags — kept conservative
        needs = 1 if "UNREAD" in msg.get("labelIds", []) else 0
        rows.append((headers.get("from", "?"), headers.get("subject", "(no subject)"),
                     snippet, needs))
    return rows


def sync_all():
    events = get_events()
    db.set_kv("last_calendar_sync", datetime.now().isoformat(timespec="minutes"))
    email_count = 0
    try:
        rows = get_inbox()
        db.set_email_facts(rows)
        email_count = len(rows)
    except Exception as e:  # inbox failure must not kill the whole sync
        db.set_kv("last_email_sync_error", str(e))
    db.set_kv("last_sync", datetime.now().isoformat(timespec="minutes"))
    return len(events), email_count


if __name__ == "__main__":
    n_events, n_emails = sync_all()
    print(f"[sync] calendar events cached: {n_events} | email facts cached: {n_emails}")
