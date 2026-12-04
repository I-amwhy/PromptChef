
import csv
from pathlib import Path
import os
import re
def GetIngredients(row):
    ingredients = []
    with open("ingredients.json", 'r') as file:
        content = file.read()
        content = content.split('"')
        ret = []
        ingredients = row[8].split(';')
        for ingredient in range(len(ingredients)):
            ret.append(["", ""])
            hits = 0
            for i in range(int(len(content)/2)):
                if content[i*2+1].strip().lower() in ingredients[ingredient].strip().lower():
                    hits += 1
                    ret[ingredient][0] = content[i*2+1].strip()
                    #ret[ingredient][1] = ingredients[ingredient].lower().replace(content[i*2+1].lower(), "").strip()
                    ret[ingredient][1] = ingredients[ingredient].strip()
            if hits >1:
                print(f"Multiple hits for {ingredients[ingredient]} in {row[0]}")
                return None
            if hits == 0:
                print(f"No hits for {ingredients[ingredient]} in {row[0]}")
                return None
        return ret



def PutInfo(row):
    ingredients = GetIngredients(row)
    if ingredients is None:
        return
    fp = Path(row[0] + "/data.json")
    fp.parent.mkdir(parents=True, exist_ok=True)
    text = ""
    text += ("{\n")
    text += (f'    "name": "{row[0]}",\n')
    text += (f'    "cuisine": "Unknown",\n')
    text += (f'    "timeRequired": {int(re.sub(r"[^0-9]", "", row[12]))},\n')
    text += (f'    "description": "{row[4]}",\n')
    text += (f'    "instructions": [\n')
    steps = row[9].split('.')
    for step in steps:
        text += ('        {\n')
        text += (f'            "text": "{step.strip()}",\n')
        text += (f'            "timeRequired": 1\n')
        text += ('        },\n')
    text = text[:-2] + "\n"
    text += ("    ],\n")
    text += (f'    "ingredientList": [\n')
    for ingredient in ingredients:
        text += ('        {\n')
        text += (f'        "Ingredient": "{ingredient[0]}",\n')
        text += (f'        "amount": "{ingredient[1]}"\n')
        text += ('        },\n')
    text = text[:-2] + "\n"
    text += ("    ]\n")
    text += ("}")
    fp.write_text(text, encoding='utf-8')


def parse_input(input_string):
    with open(input_string, mode='r', newline='', encoding='utf-8') as file:
        reader = csv.reader(file)
        header = next(reader) 
        PutInfo(next(reader))  
        return list(reader)




print(parse_input("scraped-07-05-21.csv")[0])




