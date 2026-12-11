import os
HERE=os.path.dirname(os.path.abspath(__file__))
rows=[l.split("|") for l in open(os.path.join(HERE,"data.txt"),encoding="utf-8").read().strip().split("\n")]
data="\n".join("|".join(r[:4]) for r in rows)
t=open(os.path.join(HERE,"template.html"),encoding="utf-8").read()
assert t.count("__DATA__")==1
open(os.path.join(HERE,"..","index.html"),"w",encoding="utf-8").write(t.replace("__DATA__",data).replace("__CID__","bfdc1ad3dea44fd883f077e619864342"))
print(len(rows),"songs written")
