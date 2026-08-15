from google import genai
from config import GEMINI_API_KEY


client = genai.Client(api_key=GEMINI_API_KEY)


async def generate_optimized_prompt(
    user_prompt: str,
    style_prompt: str = "",
    headshot_url: str = ""
) -> str:

    prompt = f"""
You are an expert YouTube thumbnail prompt engineer.

Convert the user's request into a detailed prompt
for an AI image-generation model.

IMPORTANT: The generated thumbnail MUST promiently feature the headshot of the person in the provided headshot_url.
Keep their likeness accurate.

User's request:
{user_prompt}

Visual style:
{style_prompt}

Requirements:
- 16:9 composition
- Eye-catching
- High contrast
- Clear focal point
- Professional
- Clean and uncluttered
- Strong visual hierarchy
- Attractive colors
- Suitable for a YouTube thumbnail
- Return ONLY the final image-generation prompt
"""

    interaction = client.interactions.create(
        model="gemini-3.6-flash",
        input=[
            {
                "role": "user",
                "content": [
                    {"type": "image", "url": headshot_url},
                    {"type": "text", "text": prompt}
                ]
            }
        ],
    )

    return interaction.output_text