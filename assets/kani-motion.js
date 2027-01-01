/* KANI.NAVI — front page photographs and motion preferences */
(() => {
  'use strict';
  const root = document.getElementById('main');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const body = document.body;
  let userPaused = false, selected = 'roses', mounted = null, dispose = () => {};
  try { userPaused = localStorage.getItem('kaniStopMotion') === 'yes'; } catch {}
  const paused = () => userPaused || motion.matches;
  const sync = () => body.classList.toggle('kn-still', paused());
  sync();
  motion.addEventListener('change', sync);

  function places() {
    // Only use pictures that still belong to published articles.
    const slides = [
      {key:'roses', label:'バラのまち、可児', href:'kanko.html#park', src:'assets/roses.webp', pos:'81% 49%'}
    ];
    function story(id, image, key, label, pos) {
      const a = articles10.find(row => row.id === id && row.status === '公開' && row.kind !== 'PR');
      const src = a?.images?.find(url => typeof url === 'string' && url === 'blog-images/'+id+'-'+image+'.jpg');
      if (src) slides.push({key, label, src, href:'#blog-'+id, pos, id});
    }
    story(1798812086932,'c114e2e3-4435-4277-85be-2b77f6c0adb6','nangu','矢戸・南宮神社の竹明かり','54% 62%');
    story(1798116554243,'34d33ba1-713f-4d0b-a80e-a8fdd2ef2b82','lights','アーラのイルミネーション','43% 58%');
    story(1797776010950,'8951ebe5-1865-44fb-844c-f99e384cc9e7','meal','美濃の郷でお食い初め','70% 55%');
    story(1797692543842,'04a9e68e-5825-4518-9d1d-b0869a1d7290','river','蘭丸亭から望む木曽川','80% 48%');
    slides.push({key:'city', label:'高台から見渡す可児のまち', href:'kanko.html#walk', src:'assets/city.webp', pos:'56% 61%'});
    return slides;
  }

  function mount(hero) {
    let slides = places();
    const pictures = hero.querySelector('.kn-pictures');
    const controls = hero.querySelector('.kn-controls');
    const thumbs = hero.querySelector('.kn-previews');
    const play = hero.querySelector('.kn-play');
    const caption = hero.querySelector('.kn-caption');
    const events = new AbortController();
    const listen = (el,name,fn,options={}) => el.addEventListener(name,fn,{...options,signal:events.signal});
    const still = () => document.hidden || paused() || !visible || hold || focused || touching;
    const images = [pictures.firstElementChild], buttons = [];
    let current=0, request=0, visible=true, focused=false, hold=false, touching=false;
    let timer, start, progress, observer, x=0, y=0;
    const duration=6500;
    function photo(i) {
      if (!images[i]) {
        const img = new Image();
        img.alt=''; img.decoding='async'; img.fetchPriority='low';
        img.style.objectPosition = slides[i].pos;
        img.src=slides[i].src;
        pictures.append(img); images[i]=img;
      }
      return images[i];
    }
    function advance(step, from=current, follow=false) {
      let i=from;
      do { i=(i+step+slides.length)%slides.length; } while (i!==from && buttons[i].disabled);
      if(buttons[i].disabled)return;
      if(follow)buttons[i].focus({preventScroll:true});
      if (i!==current) show(i);
    }
    function clock(reset=false) {
      clearTimeout(timer);
      const stopped=still();
      hero.classList.toggle('kn-rest',stopped);
      play.hidden=motion.matches;
      play.setAttribute('aria-label',userPaused?'動きを再生':'動きを一時停止');
      play.title=play.getAttribute('aria-label');
      play.querySelector('path').setAttribute('d',userPaused?'M6 4v16l14-8Z':'M6 5h4v14H6zm8 0h4v14h-4z');
      if(reset || !progress) {
        progress?.cancel();
        progress=buttons[current].querySelector('i').animate?.([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'both'});
      }
      if(stopped) { progress?.pause(); return; }
      if (progress) progress.play();
      timer=setTimeout(()=>advance(1),Math.max(16,duration-(progress?.currentTime||0)));
      if(!navigator.connection?.saveData && !navigator.connection?.effectiveType?.includes('2g')) {
        if (images[current]?.complete) photo((current+1)%slides.length);
        else if (images[current]) images[current].onload=()=>{if(hero.isConnected && !still()) photo((current+1)%slides.length);};
      }
    }
    async function show(i, manual=false) {
      const attempt=++request;
      const img=photo(i);
      if(!img.complete || !img.naturalWidth) {
        try { await img.decode(); }
        catch {
          if(!hero.isConnected || attempt!==request) return;
          buttons[i].disabled=true;
          if(i===current && buttons.some(b=>!b.disabled)) advance(1);
          else clock(true);
          return;
        }
      }
      if(!hero.isConnected || attempt!==request) return;
      current=i;
      selected=slides[i].key;
      images.forEach(el=>{
        const previous=el.classList.contains('kn-on');
        el.classList.toggle('kn-on',el===img);
        if(el===img) el.classList.add('kn-zoom');
        else if(previous) setTimeout(()=>{if(!el.classList.contains('kn-on')) el.classList.remove('kn-zoom');},1400);
      });
      buttons.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===i)));
      caption.href=slides[i].href;
      caption.querySelector('span').textContent=slides[i].label;
      if(manual && !paused()) caption.animate?.([{opacity:.4},{opacity:1}],{duration:300});
      clock(true);
    }
    function addButton(s,i) {
      const btn=document.createElement('button');
      btn.type='button';
      btn.setAttribute('aria-label',s.label+'の写真を表示');
      btn.setAttribute('aria-pressed',String(i===0));
      const img=new Image();
      img.alt=''; img.src=s.key==='nangu' ? s.src : 'assets/t-'+s.key+'.webp';
      btn.append(img,document.createElement('i'));
      thumbs.append(btn); buttons.push(btn);
      listen(btn,'click',()=>show(i,true));
    }
    slides.forEach(addButton);
    // Blog data may arrive later. Keep the headline and search form in place.
    listen(window,'kani:journal-loaded',()=>{
      const next=places();
      if(next.length===slides.length)return;
      const oldKey=slides[current].key;
      const oldByKey=new Map(slides.map((s,i)=>[s.key,images[i]]));
      slides=next;
      images.length=buttons.length=0;
      thumbs.replaceChildren();
      slides.forEach((s,i)=>{
        if(oldByKey.get(s.key))images[i]=oldByKey.get(s.key);
        addButton(s,i);
      });
      show(Math.max(0,slides.findIndex(s=>s.key===oldKey)));
    });
    controls.hidden=false;
    controls.querySelectorAll('[data-step]').forEach(btn=>listen(btn,'click',()=>advance(Number(btn.dataset.step))));
    listen(play,'click',()=>{
      userPaused=!userPaused;
      try { localStorage.setItem('kaniStopMotion',userPaused?'yes':'no'); } catch {}
      sync(); clock();
    });
    listen(caption,'click',e=>{
      if(e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||e.button!==0) return;
      const id=slides[current].id;
      if (id) { e.preventDefault(); openBlog(id); }
    });
    listen(hero,'keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const from=buttons.indexOf(e.target);
      advance(e.key==='ArrowLeft'?-1:1,from<0?current:from,from>=0);
    });
    listen(hero,'touchstart',e=>{
      if(e.touches.length!==1) { touching=false;clock();return; }
      x=e.touches[0].clientX; y=e.touches[0].clientY;
      touching=true;clock();
    },{passive:true});
    listen(hero,'touchend',e=>{
      if (!touching) return;
      touching=false;clock();
      const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
      if(Math.abs(dx)>46 && Math.abs(dx)>Math.abs(dy)*1.45) advance(dx<0?1:-1);
    },{passive:true});
    listen(hero,'touchcancel',()=>{touching=false;clock();},{passive:true});
    listen(caption,'pointerenter',e=>{ if(e.pointerType==='mouse'){hold=true;clock();} });
    listen(caption,'pointerleave',()=>{hold=false;clock();});
    listen(hero,'focusin',e=>{focused=e.target===caption || (e.target!==play && e.target.matches(':focus-visible'));clock();});
    listen(hero,'focusout',()=>{focused=false;clock();});
    listen(document,'visibilitychange',()=>clock());
    listen(motion,'change',()=>clock());
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;clock();});
      observer.observe(hero);
    }
    images[0].style.objectPosition=slides[0].pos;
    const initial=Math.max(0,slides.findIndex(s=>s.key===selected));
    show(initial);
    return ()=>{clearTimeout(timer);progress?.cancel();events.abort();observer?.disconnect();};
  }

  function init(){
    const hero=root.querySelector('.kn-feature');
    if(hero===mounted)return;
    dispose(); mounted=hero;
    dispose=hero?mount(hero):()=>{};
  }
  new MutationObserver(init).observe(root,{childList:true});
  init();
})();

/* The journal is finger-scrollable with ordinary links and native snap points. */
(() => {
  const root=document.getElementById('main');
  let last, resize, scene, railOffset=0;
  function init() {
    const rail=root.querySelector('.kn-rail');
    if(last===rail)return;
    resize?.disconnect();
    if(last?.isConnected) railOffset=last.scrollLeft;
    last=rail;
    if (!rail) return;
    const group=rail.parentElement.querySelector('.kn-browse');
    const buttons=group.querySelectorAll('button');
    const refresh=()=>{
      if (!rail.isConnected) return;
      const end=rail.scrollWidth-rail.clientWidth;
      railOffset=rail.scrollLeft;
      group.hidden=end<3;
      buttons[0].disabled=rail.scrollLeft<=2;
      buttons[1].disabled=rail.scrollLeft>=end-2;
    };
    group.addEventListener('click',e=>{
      const direction=Number(e.target.closest('button')?.dataset.browse);
      if(!direction)return;
      const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
      rail.scrollBy({left:direction*step,behavior:document.body.classList.contains('kn-still')?'instant':'smooth'});
    });
    if(railOffset>0) rail.scrollLeft=railOffset;
    rail.addEventListener('scroll',refresh,{passive:true});
    if('ResizeObserver' in window){resize=new ResizeObserver(refresh);resize.observe(rail);}
    refresh();
  }
  function scenes(){
    if(!('IntersectionObserver' in window))return;
    scene?.disconnect();
    scene=new IntersectionObserver(records=>{
      for(const entry of records) entry.target.classList.toggle('kn-in-view',entry.isIntersecting);
    },{rootMargin:'50px 0px'});
    root.querySelectorAll('.kn-find,.section:has(.day-picker),.editorial,.family15,.section:has(.kn-taste),.food-directory,.local-section').forEach(el=>scene.observe(el));
  }
  new MutationObserver(()=>{init();scenes()}).observe(root,{childList:true});
  init();scenes();
})();
