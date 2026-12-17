import json, urllib.request
texts = [
 "प्रकाश सीधी रेखा में चलता है।",                       # hi: light travels in a straight line
 "प्रकाश सरळ रेषेत प्रवास करतो.",                        # mr: same meaning
 "Light travels in a straight line.",                   # en: same meaning
 "रोशनी हमेशा सीधे चलती है इसलिए छाया बनती है।",          # hi: same idea, different words
 "पौधे सूर्य के प्रकाश से अपना भोजन बनाते हैं।",            # hi: plants make food (different topic)
 "Bones protect our heart and lungs.",                  # en: unrelated
]
req = urllib.request.Request("http://127.0.0.1:8000/v1/embeddings",
    data=json.dumps({"input": texts}).encode(), headers={"Content-Type": "application/json"})
d = json.load(urllib.request.urlopen(req))["data"]
v = [x["embedding"] for x in d]
print("dims:", len(v[0]))
names = ["hi straight","mr straight","en straight","hi reworded","hi plants","en bones"]
for i in range(1, len(v)):
    print(f"{names[0]:>11} vs {names[i]:<12} similarity {sum(a*b for a,b in zip(v[0],v[i])):.3f}")
