t=open('template.html').read()
for k,f in [('CSS','style.css'),('DATA','data.js'),('ENGINE','engine.js'),('GL','gl.js'),('SCENE','scene.js'),('MUSIC','music.js'),('APP','app.js')]:
    src=open(f).read()
    if f.endswith('.js'): src=src.replace('</script','<\\/script')
    t=t.replace('/*'+k+'*/',src,1)
open('index.html','w').write(t); print(len(t))
# artifact variant: player data as its own file beside the page
t2=open('template.html').read()
for k,f in [('CSS','style.css'),('ENGINE','engine.js'),('GL','gl.js'),('SCENE','scene.js'),('MUSIC','music.js'),('APP','app.js')]:
    src=open(f).read()
    if f.endswith('.js'): src=src.replace('</script','<\\/script')
    t2=t2.replace('/*'+k+'*/',src,1)
t2=t2.replace('<script>/*DATA*/</script>','<script src="players.js"></script>')
import os; os.makedirs('artifact',exist_ok=True)
open('artifact/index.html','w').write(t2); open('artifact/players.js','w').write(open('data.js').read()); print('artifact',len(t2))
