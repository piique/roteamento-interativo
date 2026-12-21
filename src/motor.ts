// Motor da apresentação: mostra uma tela por vez e cuida dos botões, do teclado,
// do gesto de arrastar, da faixa de capítulos e do endereço (#12 abre a tela 12,
// #c3 abre o capítulo 3).
//
// Cada tela aponta para uma cena (o que aparece no palco) e para um estado dessa cena.
// Quando duas telas seguidas usam a mesma cena, ela não é recriada: só recebe o novo
// estado e faz a transição. É isso que deixa a passagem entre telas contínua.

export interface Contexto { reduzMovimento: boolean }
export interface Cena {
  atualiza(estado: any, animar: boolean): void;
  destroi(): void;
}
export type FabricaDeCena = (el: HTMLElement, ctx: Contexto) => Cena;
export interface Tela {
  cap: string;
  titulo: string;
  texto: string;
  cena: string;
  estado?: unknown;
  fonte?: string;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function apresentacao(telas: Tela[], cenas: Record<string, FabricaDeCena>) {
  const ctx: Contexto = { reduzMovimento: matchMedia('(prefers-reduced-motion: reduce)').matches };
  const capitulos: { nome: string; inicio: number }[] = [];
  telas.forEach((t, i) => { if (!capitulos.length || capitulos.at(-1)!.nome !== t.cap) capitulos.push({ nome: t.cap, inicio: i }); });

  let atual = -1;
  let cena: Cena | null = null;
  let nomeDaCena = '';
  let relogio: number | null = null;

  const nav = $('capitulos');
  capitulos.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<b>${i + 1}</b> ${c.nome}`;
    b.onclick = () => { para(); mostra(c.inicio); };
    nav.appendChild(b);
  });

  function mostra(k: number) {
    const novo = Math.max(0, Math.min(telas.length - 1, k));
    if (novo === atual) return;
    const primeira = atual < 0;
    atual = novo;
    const t = telas[atual];

    if (t.cena !== nomeDaCena) {
      cena?.destroi();
      $('palco').replaceChildren();
      cena = cenas[t.cena]($('palco'), ctx);
      nomeDaCena = t.cena;
      cena.atualiza(t.estado ?? {}, false);
    } else {
      cena!.atualiza(t.estado ?? {}, !ctx.reduzMovimento);
    }

    const painel = $('painel');
    $('titulo').textContent = t.titulo;
    $('texto').innerHTML = t.texto;
    $('fonte').innerHTML = t.fonte ?? '';
    $('fonte').hidden = !t.fonte;
    if (!primeira && !ctx.reduzMovimento) {
      painel.classList.remove('entra');
      void painel.offsetWidth; // reinicia a animação
      painel.classList.add('entra');
    }
    painel.scrollTop = 0;

    $('pos').textContent = `${atual + 1} de ${telas.length}`;
    ($('barra').firstElementChild as HTMLElement).style.width = `${((atual + 1) / telas.length) * 100}%`;
    $<HTMLButtonElement>('prev').disabled = atual === 0;
    $<HTMLButtonElement>('next').disabled = atual === telas.length - 1;
    [...nav.children].forEach((b, i) => {
      const ativo = capitulos[i].nome === t.cap;
      b.classList.toggle('ativo', ativo);
      if (ativo) {
        b.setAttribute('aria-current', 'step');
        // rola só a faixa, nunca a página
        const el = b as HTMLElement;
        nav.scrollTo({ left: el.offsetLeft - nav.clientWidth / 2 + el.clientWidth / 2, behavior: ctx.reduzMovimento ? 'auto' : 'smooth' });
      } else b.removeAttribute('aria-current');
    });
    document.title = `${t.titulo} · Roteamento de mínimo atraso`;
    history.replaceState(null, '', `#${atual + 1}`);
    if (atual === telas.length - 1) para();
    if (relogio !== null) agenda();
  }

  // "Passar sozinho": o tempo de cada tela acompanha o tamanho do texto.
  function agenda() {
    if (relogio !== null) clearTimeout(relogio);
    const letras = $('texto').textContent?.length ?? 0;
    relogio = window.setTimeout(() => mostra(atual + 1), Math.min(16000, 3500 + letras * 45));
  }
  function para() {
    if (relogio !== null) clearTimeout(relogio);
    relogio = null;
    $('play').textContent = 'Passar sozinho';
    $('play').setAttribute('aria-pressed', 'false');
  }
  function toca() {
    if (relogio !== null) { para(); return; }
    if (atual === telas.length - 1) mostra(0);
    $('play').textContent = 'Pausar';
    $('play').setAttribute('aria-pressed', 'true');
    relogio = 0;
    agenda();
  }

  function doEndereco(): number {
    const h = location.hash.slice(1);
    if (/^c\d+$/.test(h)) return capitulos[parseInt(h.slice(1), 10) - 1]?.inicio ?? 0;
    return (parseInt(h, 10) || 1) - 1;
  }

  $('prev').onclick = () => { para(); mostra(atual - 1); };
  $('next').onclick = () => { para(); mostra(atual + 1); };
  $('play').onclick = toca;
  document.querySelector<HTMLAnchorElement>('.marca')!.onclick = e => { e.preventDefault(); para(); mostra(0); };

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const alvo = e.target as HTMLElement;
    const emControle = alvo.matches('input, select, textarea');
    if (e.key === 'ArrowRight' && !emControle || e.key === 'PageDown') { para(); mostra(atual + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' && !emControle || e.key === 'PageUp') { para(); mostra(atual - 1); e.preventDefault(); }
    else if (e.key === 'Home' && !emControle) { para(); mostra(0); }
    else if (e.key === 'End' && !emControle) { para(); mostra(telas.length - 1); }
    else if (e.key === ' ' && !alvo.matches('button, input, a')) { para(); mostra(atual + 1); e.preventDefault(); }
  });

  // Arrastar para o lado troca de tela. Vale no painel de texto; no palco o toque
  // pertence à cena (girar a rede, mexer nos controles).
  let x0 = 0, y0 = 0, rastreando = false;
  const painel = $('painel');
  painel.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; rastreando = true; }, { passive: true });
  painel.addEventListener('touchend', e => {
    if (!rastreando) return;
    rastreando = false;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.8 * Math.abs(dy)) { para(); mostra(atual + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  addEventListener('hashchange', () => mostra(doEndereco()));
  mostra(doEndereco());
}
