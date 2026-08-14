from services.gemini_service import generate_optimized_prompt
from services.huggingface_service import generate_thumbnail


# Simulate user input
user_prompt = """
Create a YouTube thumbnail for a video about learning ReactJS
from beginner to advanced.
"""

style_name = "Modern Tech"


# Step 1: Gemini optimizes the user's request
optimized_prompt = generate_optimized_prompt(
    user_prompt,
    style_name
)

print("\n--- OPTIMIZED PROMPT ---")
print(optimized_prompt)


# Step 2: FLUX generates the thumbnail
image_bytes = generate_thumbnail(optimized_prompt)


# Step 3: Save locally for testing
with open("test_thumbnail.png", "wb") as file:
    file.write(image_bytes)


print("\nThumbnail generated successfully!")