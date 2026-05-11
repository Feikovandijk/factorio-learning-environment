import random
import requests
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

SUBREDDITS = [
    "EarthPorn", "spaceporn", "SkyPorn", "WaterPorn", "CityPorn",
    "AbandonedPorn", "ArchitecturePorn", "NatureIsFuckingLit",
    "cats", "dogs", "aww", "Eyebleach", "rarepuppers",
    "food", "FoodPorn", "mildlyinteresting", "mildlyinfuriating",
    "oddlysatisfying", "interestingasfuck", "BeAmazed",
    "gaming", "battlestations", "pcmasterrace",
    "art", "ImaginaryLandscapes", "ImaginaryArchitecture",
    "cozyplaces", "cabin", "HousePorn",
    "snowboarding", "surfing", "climbingphotography",
]

HEADERS = {"User-Agent": "SubredditGuessr/1.0"}


def fetch_images(subreddit: str, limit: int = 50) -> list[str]:
    url = f"https://www.reddit.com/r/{subreddit}/hot.json?limit={limit}"
    try:
        resp = requests.get(url, headers=HEADERS, timeout=8)
        resp.raise_for_status()
        posts = resp.json()["data"]["children"]
    except Exception:
        return []

    images = []
    for post in posts:
        data = post["data"]
        if data.get("is_video") or data.get("stickied"):
            continue
        url = data.get("url", "")
        # Direct image links
        if url.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            images.append(url)
            continue
        # Reddit-hosted images
        preview = data.get("preview", {})
        resolutions = preview.get("images", [{}])[0].get("resolutions", [])
        if resolutions:
            # Pick medium resolution
            idx = min(2, len(resolutions) - 1)
            images.append(resolutions[idx]["url"].replace("&amp;", "&"))
    return images


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/round")
def new_round():
    correct = random.choice(SUBREDDITS)
    images = []
    attempts = 0
    # Retry with different subreddits if the chosen one has no images
    while len(images) < 3 and attempts < 5:
        correct = random.choice(SUBREDDITS)
        images = fetch_images(correct)
        attempts += 1

    if len(images) < 3:
        return jsonify({"error": "Could not fetch images"}), 503

    selected = random.sample(images, min(4, len(images)))

    # Build 4 multiple-choice options
    wrong = [s for s in SUBREDDITS if s != correct]
    options = random.sample(wrong, 3) + [correct]
    random.shuffle(options)

    return jsonify({
        "images": selected,
        "options": options,
        "correct": correct,
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
