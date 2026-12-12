# Nutrition content: sources and status (v0.3)
**Status: DRAFT for professional review.** Class use only. Not medical or dietary advice.

## What was added
- **Food notes** shown with each brewed potion (`nut.fact.<food>` in `src/i18n/en.mjs`), one per food in the Journal and Brew shelf (27 foods).
- **Nutrient tags** per food (`nutrients` in `src/modules/nutrition/nutrition.mjs`): protein, carbohydrate, fat, fibre and the main vitamins and minerals. They are ready for the Brew redesign (balanced combinations), which is still waiting for the user's decision.
- **Nutrition Quest trivia pool** (`nutrition-quest/trivia.js`): 30 questions, 3 drawn at random per quest, with the source shown after each answer.

## Rules followed
- The notes say what a food **contains** ("is a source of", "is high in"). They never say what a food does for health. No calories, no scores, no good or bad foods.
- "High in" is used only where the food is a well-known rich source (carrot: vitamin A as beta-carotene; orange: vitamin C).
- Tofu: calcium only "when made with calcium sulfate"; brown rice, whole-wheat pasta and whole-grain bread: fibre only for the whole-grain versions.

## Sources
- USDA FoodData Central: https://fdc.nal.usda.gov (food composition).
- NIH Office of Dietary Supplements, fact sheets for health professionals: https://ods.od.nih.gov/factsheets/list-all/ (vitamin A, B12, C, D, K, calcium, folate, iron, magnesium, omega-3, potassium, thiamin).
- USDA Dietary Guidelines for Americans 2020–2025 and MyPlate: https://www.dietaryguidelines.gov, https://www.myplate.gov
- Harvard T.H. Chan School of Public Health, Healthy Eating Plate: https://www.hsph.harvard.edu/nutritionsource/healthy-eating-plate/
- CDC, water and healthier drinks: https://www.cdc.gov/healthy-weight-growth/water-healthy-drinks/

## To review (professional)
- Every food note and trivia answer.
- The Nutrition Quest "insight" texts (from the original Argyria page, not changed in v0.3) use strong wording such as "supports adrenal cortex homeostasis" and "adaptogenic". Suggest rewording or removing them.
- "Sugary Donut / Sugar" and the minus points for it: waiting for the user's decision (D4).
