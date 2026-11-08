"""BOSS design system — one CSS source of truth for the whole dashboard.

Palette logic (contrast-checked, not vibes):
  gold  #D4AF37 on BLACK  #0B0B0C  -> ~9:1  => display type, numbers, accents, hero borders
  gold  #D4AF37 on WHITE  #FFFFFF  -> ~2.1:1 => NEVER body text; borders/backgrounds only
  gold-dark #8A6A16 on WHITE        -> ~4.7:1 => small gold text that must stay readable
  navy  #0A1F44 on WHITE            -> ~13:1  => all reading text (the "blue fonts" ask)
Type: Space Grotesk (display) + Inter (UI/body, tabular numerals) + JetBrains Mono (data)
      + Instrument Serif (editorial accents on the hero).
"""

CSS = """
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap');

:root {
  --gold:#D4AF37; --gold-deep:#B8912C; --gold-dark:#8A6A16; --gold-soft:#F3E6B8;
  --black:#0B0B0C; --black-soft:#16161A; --navy:#0A1F44; --navy-soft:#25406E;
  --paper:#F7F4EC; --paper-2:#FBFAF6; --line:#E6DCAF; --line-soft:#EFE9DA;
  --green:#1F7A4D; --red:#B3261E; --amber:#C07A00; --muted:#6B6A66;
}

html, body, [class~="stApp"] { background:#FFFFFF; color:var(--navy); font-family:'Inter',sans-serif; }
[class~="stApp"] h1, [class~="stApp"] h2, [class~="stApp"] h3 {
  font-family:'Space Grotesk',sans-serif; color:var(--black); font-weight:700; letter-spacing:-.4px; }
[data-testid="stMarkdownContainer"] p, [data-testid="stMarkdownContainer"] li { color:var(--navy); }
[data-testid="stMarkdownContainer"] strong { color:var(--black); }
code, pre, [data-testid="stCode"] { font-family:'JetBrains Mono',monospace !important; }
code { background:var(--paper) !important; color:var(--navy) !important; }
a { color:var(--navy-soft) !important; }

/* ---- sidebar: black panel, gold type ---- */
[data-testid="stSidebar"] { background:var(--black); border-right:3px solid var(--gold); }
[data-testid="stSidebar"] * { color:#EDEBE4; }
[data-testid="stSidebar"] .stRadio label, [data-testid="stSidebar"] .stSelectbox label,
[data-testid="stSidebar"] .stTextInput label { color:var(--gold) !important; font-weight:600;
  font-family:'Space Grotesk',sans-serif; letter-spacing:.3px; }
[data-testid="stSidebar"] [data-testid="stCaptionContainer"] { color:#9C9A93 !important; }
[data-testid="stSidebar"] hr { border-color:#26262B; }
[data-testid="stSidebar"] .stButton > button { background:transparent; border:1px solid var(--gold);
  color:var(--gold); border-radius:9px; font-weight:600; }
[data-testid="stSidebar"] .stButton > button:hover { background:rgba(212,175,55,.14); color:#fff; }

/* ---- buttons ---- */
.stButton > button { border-radius:10px; border:1px solid var(--line); background:var(--paper-2);
  color:var(--navy); font-family:'Space Grotesk',sans-serif; font-weight:600; }
.stButton > button:hover { border-color:var(--gold-deep); background:var(--gold-soft); color:var(--black); }
.stButton > button[kind="primary"] { background:var(--gold) !important; border-color:var(--gold-deep) !important;
  color:var(--black) !important; }

/* ---- inputs ---- */
.stTextInput input, .stTextArea textarea, .stNumberInput input, .stSelectbox div[data-baseweb="select"] > div {
  border-color:var(--line) !important; border-radius:9px !important; color:var(--navy) !important;
  background:#fff !important; font-family:'Inter',sans-serif; }
.stTextArea textarea:focus, .stTextInput input:focus { border-color:var(--gold-deep) !important;
  box-shadow:0 0 0 1px var(--gold-deep) !important; }
label { color:var(--navy) !important; font-weight:600; font-size:.82rem; letter-spacing:.2px; }

/* ---- metrics -> gold cards ---- */
div[data-testid="stMetric"] { background:var(--paper) !important; border:1px solid var(--line) !important;
  border-radius:14px !important; padding:14px 18px !important; }
div[data-testid="stMetric"] label div { color:var(--navy) !important; font-size:.72rem !important;
  text-transform:uppercase; letter-spacing:.12em; font-weight:700; }
div[data-testid="stMetric"] [data-testid="stMetricValue"] { color:var(--black) !important;
  font-family:'Space Grotesk',sans-serif !important; font-weight:700 !important;
  font-variant-numeric:tabular-nums; }

/* ---- tabs ---- */
button[data-baseweb="tab"] { font-family:'Space Grotesk',sans-serif; font-weight:600; color:var(--muted); }
button[data-baseweb="tab"][aria-selected="true"] { color:var(--black) !important; }
[data-baseweb="tab-highlight"], [data-baseweb="tab-border"] { background:var(--gold) !important; }

/* ---- chat ---- */
[data-testid="stChatMessage"] { background:var(--paper-2); border:1px solid var(--line-soft);
  border-radius:14px; padding:10px 14px; }
[data-testid="stChatInput"] { border-color:var(--line) !important; border-radius:12px !important; }
[data-testid="stChatInput"] textarea { font-family:'Inter',sans-serif !important; color:var(--navy) !important; }

/* ---- BOSS custom components ---- */
.boss-hero { background:linear-gradient(135deg,#FFFFFF 0%,#FBF6E7 100%); border:1px solid var(--line);
  border-left:8px solid var(--gold); border-radius:16px; padding:20px 24px; margin:6px 0 18px 0; }
.boss-hero .kicker { font-family:'Space Grotesk',sans-serif; font-size:.72rem; letter-spacing:.22em;
  text-transform:uppercase; color:var(--gold-dark); font-weight:700; }
.boss-hero h2 { font-family:'Instrument Serif',serif !important; font-size:2.05rem !important;
  line-height:1.15 !important; margin:.25rem 0 .4rem 0; color:var(--black) !important; font-weight:400 !important; }
.boss-hero p { margin:0; color:var(--navy); font-size:.95rem; }
.boss-hero .sub { margin-top:.5rem; color:var(--muted); font-size:.82rem; }

.boss-grid { display:grid; gap:14px; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); margin:10px 0 18px; }
.boss-card { background:var(--paper-2); border:1px solid var(--line); border-radius:16px; padding:16px 18px; }
.boss-card .label { font-family:'Space Grotesk',sans-serif; font-size:.68rem; letter-spacing:.16em;
  text-transform:uppercase; color:var(--gold-dark); font-weight:700; }
.boss-card .value { font-family:'Space Grotesk',sans-serif; font-size:2.1rem; font-weight:700;
  color:var(--black); line-height:1.1; font-variant-numeric:tabular-nums; margin-top:6px; }
.boss-card .sub { font-size:.78rem; color:var(--muted); margin-top:4px; }
.boss-card.dark { background:var(--black); border-color:var(--black); }
.boss-card.dark .label { color:var(--gold); }
.boss-card.dark .value { color:var(--gold); }
.boss-card.dark .sub { color:#A9A7A0; }

.boss-ring { display:flex; align-items:center; gap:16px; }
.boss-ring .dial { width:104px; height:104px; border-radius:50%; display:flex; align-items:center;
  justify-content:center; position:relative; }
.boss-ring .dial::after { content:''; position:absolute; inset:11px; background:#fff; border-radius:50%; }
.boss-ring .dial span { position:relative; z-index:2; font-family:'Space Grotesk',sans-serif;
  font-weight:700; font-size:1.45rem; color:var(--black); font-variant-numeric:tabular-nums; }
.boss-ring .meta .label { font-family:'Space Grotesk',sans-serif; font-size:.68rem; letter-spacing:.16em;
  text-transform:uppercase; color:var(--gold-dark); font-weight:700; }
.boss-ring .meta .note { font-size:.85rem; color:var(--navy); margin-top:4px; }

.boss-heat { display:grid; grid-auto-flow:column; grid-template-rows:repeat(7,15px); gap:4px; }
.boss-heat .cell { width:15px; height:15px; border-radius:4px; background:#F3F1EA; border:1px solid #EFEBE0; }
.boss-heat .cell.l1 { background:#F6EBC6; border-color:#F1E2AE; }
.boss-heat .cell.l2 { background:#E9D287; border-color:#E2C86E; }
.boss-heat .cell.l3 { background:#D4AF37; border-color:#B8912C; }
.boss-heat .cell.today { outline:2px solid var(--black); outline-offset:1px; }
.boss-days { display:grid; grid-auto-flow:column; grid-template-rows:repeat(7,15px); gap:4px;
  font-size:.58rem; color:var(--muted); }

.boss-pipe { display:flex; flex-wrap:wrap; gap:10px; align-items:stretch; margin:8px 0 16px; }
.boss-pipe .stage { flex:1 1 150px; background:var(--paper-2); border:1px solid var(--line);
  border-radius:13px; padding:12px 14px; position:relative; }
.boss-pipe .stage.done { border-color:var(--green); }
.boss-pipe .stage.todo { opacity:.72; border-style:dashed; }
.boss-pipe .stage .dot { width:9px; height:9px; border-radius:50%; display:inline-block;
  margin-right:7px; vertical-align:middle; }
.boss-pipe .stage.done .dot { background:var(--green); box-shadow:0 0 0 3px rgba(31,122,77,.16); }
.boss-pipe .stage.todo .dot { background:var(--line); }
.boss-pipe .stage .name { font-family:'Space Grotesk',sans-serif; font-weight:700; color:var(--black);
  font-size:.86rem; letter-spacing:.06em; }
.boss-pipe .stage .note { font-size:.72rem; color:var(--muted); margin-top:5px; line-height:1.35; }

.boss-timeline { border-left:2px solid var(--line); margin-left:7px; padding-left:18px; }
.boss-timeline .ev { position:relative; padding:0 0 14px 0; }
.boss-timeline .ev::before { content:''; position:absolute; left:-25px; top:5px; width:9px; height:9px;
  border-radius:50%; background:var(--gold); box-shadow:0 0 0 3px #FFF6DC; }
.boss-timeline .ev .time { font-family:'JetBrains Mono',monospace; font-size:.72rem; color:var(--gold-dark); }
.boss-timeline .ev .title { font-weight:600; color:var(--black); font-size:.94rem; }
.boss-timeline .ev .meta { font-size:.74rem; color:var(--muted); }

.boss-tag { display:inline-block; background:var(--paper); border:1px solid var(--line); color:var(--navy);
  border-radius:999px; padding:3px 11px; font-size:.72rem; margin:2px 4px 2px 0; font-weight:600; }
.boss-tag.gold { background:var(--gold-soft); border-color:var(--gold); color:var(--black); }
.boss-tag.dark { background:var(--black); border-color:var(--black); color:var(--gold); }

.boss-health { display:flex; align-items:center; gap:9px; padding:8px 2px; border-bottom:1px solid var(--line-soft); }
.boss-health .dot { width:9px; height:9px; border-radius:50%; background:var(--muted); }
.boss-health .dot.ok { background:var(--green); } .boss-health .dot.bad { background:var(--red); }
.boss-health .name { font-family:'Space Grotesk',sans-serif; font-weight:600; color:var(--black); width:92px; }
.boss-health .info { font-size:.75rem; color:var(--muted); font-family:'JetBrains Mono',monospace; }

.boss-brief { background:var(--black); color:#EFEDE6; border-radius:16px; padding:18px 22px;
  font-size:.92rem; line-height:1.55; border:1px solid #24242A; }
.boss-brief .kicker { font-family:'Space Grotesk',sans-serif; font-size:.68rem; letter-spacing:.2em;
  text-transform:uppercase; color:var(--gold); font-weight:700; margin-bottom:10px; }
.boss-brief strong { color:var(--gold); }
.boss-brief p { color:#E7E5DE; margin:.3rem 0; }

.boss-fact { background:var(--paper-2); border:1px solid var(--line-soft); border-left:4px solid var(--gold);
  border-radius:12px; padding:10px 14px; margin-bottom:8px; font-size:.88rem; color:var(--navy); }
.boss-fact .kind { font-family:'Space Grotesk',sans-serif; font-size:.64rem; letter-spacing:.14em;
  text-transform:uppercase; color:var(--gold-dark); font-weight:700; margin-right:8px; }

hr { border-color:var(--line-soft); }
.stCaption { color:var(--muted) !important; }
::-webkit-scrollbar { width:10px; height:10px; }
::-webkit-scrollbar-thumb { background:#E3DCC8; border-radius:8px; }
::-webkit-scrollbar-track { background:#FAF9F5; }
"""
