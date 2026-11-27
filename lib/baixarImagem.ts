import { apiFetch } from '@/lib/mock'

/**
 * Utilitários de imagem: URL de acesso, abertura em nova aba com zoom/pan e download como blob.
 */

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
}

// URL do arquivo da imagem (PA/CM). Usada para abrir em nova aba.
export function urlImagem(tipo: 'PA' | 'CM', chave: string): string {
  const base = process.env.NEXT_PUBLIC_API_URL
  return `${base}/imagem/${tipo}/${chave}/arquivo`
}

const escaparHtml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c))

// Abre a imagem em uma nova aba com um título (nome da aba + cabeçalho).
// Sem título vira só a imagem crua; se o popup for bloqueado, cai no arquivo.
export function abrirImagemNovaAba(tipo: 'PA' | 'CM', chave: string, titulo?: string): void {
  const url = urlImagem(tipo, chave)
  if (!titulo) {
    window.open(url, '_blank', 'noopener')
    return
  }

  const win = window.open('', '_blank')
  if (!win) {
    window.open(url, '_blank', 'noopener') // popup bloqueado → abre o arquivo
    return
  }

  const t = escaparHtml(titulo)
  win.document.write(`<!doctype html><html lang="pt-br"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title><style>
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{background:#111;color:#eee;font-family:system-ui,Segoe UI,sans-serif;display:flex;flex-direction:column}
header{display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:14px;font-weight:600;border-bottom:1px solid #333}
header .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
header button{width:34px;height:30px;border:0;border-radius:6px;background:rgba(255,255,255,.12);color:#fff;font-size:14px;cursor:pointer}
header button:hover{background:rgba(255,255,255,.22)}
main{flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:8px;touch-action:none}
img{max-width:100%;max-height:100%;object-fit:contain;transform-origin:center;user-select:none;-webkit-user-drag:none}
</style></head><body>
<header><span class="t">${t}</span>
<button id="zout" title="Diminuir">−</button>
<button id="zin" title="Aumentar">+</button>
<button id="rst" title="Redefinir" style="width:auto;padding:0 8px;font-size:12px">1:1</button>
</header>
<main id="area"><img id="img" src="${url}" alt="${t}"></main>
<script>
(function(){
  var area=document.getElementById('area'),img=document.getElementById('img');
  var scale=1,tx=0,ty=0,MIN=1,MAX=8,pointers=new Map(),pinch=0;
  function apply(){img.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';area.style.cursor=scale>1?'grab':'default';}
  function clamp(s){return Math.min(MAX,Math.max(MIN,s));}
  function centro(cx,cy){var r=area.getBoundingClientRect();return{x:cx-r.left-r.width/2,y:cy-r.top-r.height/2};}
  function zoom(f,cx,cy){var ns=clamp(scale*f),rel=ns/scale;tx=cx-(cx-tx)*rel;ty=cy-(cy-ty)*rel;scale=ns;apply();}
  function reset(){scale=1;tx=0;ty=0;apply();}
  area.addEventListener('wheel',function(e){e.preventDefault();var c=centro(e.clientX,e.clientY);zoom(e.deltaY<0?1.15:1/1.15,c.x,c.y);},{passive:false});
  area.addEventListener('dblclick',reset);
  area.addEventListener('pointerdown',function(e){area.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){var p=Array.from(pointers.values());pinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}});
  area.addEventListener('pointermove',function(e){var prev=pointers.get(e.pointerId);if(!prev)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){var p=Array.from(pointers.values());var d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(pinch>0){var mx=(p[0].x+p[1].x)/2,my=(p[0].y+p[1].y)/2,c=centro(mx,my);zoom(d/pinch,c.x,c.y);}pinch=d;}else if(pointers.size===1&&scale>1){tx+=e.clientX-prev.x;ty+=e.clientY-prev.y;apply();}});
  function up(e){pointers.delete(e.pointerId);if(pointers.size<2)pinch=0;}
  area.addEventListener('pointerup',up);area.addEventListener('pointercancel',up);
  document.getElementById('zin').onclick=function(){zoom(1.3,0,0);};
  document.getElementById('zout').onclick=function(){zoom(1/1.3,0,0);};
  document.getElementById('rst').onclick=reset;
})();
</script>
</body></html>`)
  win.document.close()
}

// Baixa a imagem (PA/CM) como arquivo, com nome amigável ({chave}.{ext}).
// Busca como blob para funcionar mesmo cross-origin (o atributo download é
// ignorado em links de outra origem).
export async function baixarImagem(tipo: 'PA' | 'CM', chave: string): Promise<void> {
  const res = await apiFetch(`/imagem/${tipo}/${chave}/arquivo`)
  if (!res.ok) throw new Error('Falha ao baixar a imagem')

  const blob = await res.blob()
  const ext = EXT[blob.type] ?? 'jpg'
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${chave}.${ext}`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
